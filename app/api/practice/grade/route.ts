import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  executePiston,
  pistonErrorResponse,
  readJsonBody,
  withExecutionBoundary,
  withExecutionSlot,
} from "@/lib/lab/server";
import { LIMITS, utf8ByteLength, validateFiles } from "@/lib/lab/runtimes";
import { listPracticeProblems, loadPracticeGrader } from "@/lib/practice";

const GradeRequestSchema = z.strictObject({
    problemId: z.string().min(1),
    source: z
      .string()
      .refine((source) => utf8ByteLength(source) <= LIMITS.maxTotalBytes)
      .refine((source) => source.trim().length > 0, { message: "source must not be empty" }),
});

const PistonGradeResultSchema = z.looseObject({
    compile: z.looseObject({ stderr: z.string().optional() }).nullable().optional(),
    run: z
      .looseObject({
        code: z.number().nullable().optional(),
        signal: z.string().nullable().optional(),
        stdout: z.string().optional(),
        stderr: z.string().optional(),
      })
      .nullable()
      .optional(),
  });

const TOP_SUFFIX_MARKER = "(* synthesize *)\nmodule mkTop";
const MAX_DUT_VERILOG_BYTES = 32 * 1024;
const MAX_DUT_VERILOG_BASE64_BYTES = Math.ceil(MAX_DUT_VERILOG_BYTES / 3) * 4;
const BSC_DIRECTIVES = new Set([
  "`ifdef BSV_ASSIGNMENT_DELAY",
  "`define BSV_ASSIGNMENT_DELAY",
  "`ifdef BSV_POSITIVE_RESET",
  "`ifdef BSV_NO_INITIAL_BLOCKS",
  "`define BSV_RESET_VALUE 1'b1",
  "`define BSV_RESET_EDGE posedge",
  "`define BSV_RESET_VALUE 1'b0",
  "`define BSV_RESET_EDGE negedge",
  "`else",
  "`endif",
]);

type PracticeSource = Readonly<{ readonly source: string }>;

function splitTopSuffix(source: string): Readonly<{ readonly prefix: string; readonly suffix: string }> | null {
  const markerIndex = source.indexOf(TOP_SUFFIX_MARKER);
  if (markerIndex < 0 || source.indexOf(TOP_SUFFIX_MARKER, markerIndex + TOP_SUFFIX_MARKER.length) >= 0) return null;
  if ((source.match(/\(\*\s*synthesize\s*\*\)\s*module\s+mkTop\b/g) ?? []).length !== 1) return null;
  return { prefix: source.slice(0, markerIndex), suffix: source.slice(markerIndex) };
}

function sanitizePracticeSource(submitted: string, starter: string): PracticeSource | null {
  const starterParts = splitTopSuffix(starter);
  const submittedParts = splitTopSuffix(submitted);
  if (!starterParts || !submittedParts || submittedParts.suffix !== starterParts.suffix) return null;

  const prefix = submittedParts.prefix;
  if (!prefix.startsWith("package Main;")) return null;
  const editable = prefix.slice("package Main;".length);
  if (/[$`"]/.test(editable)) return null;
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(editable)) return null;
  if (/\b(?:package|endpackage|import|export)\b/.test(editable)) return null;
  if (/\b(?:BVI|BDPI|foreign|mkTop)\b/i.test(editable)) return null;

  return { source: `${prefix}${starterParts.suffix}` };
}

function compileDutCommand(top: string, adapter: boolean): string {
  const compile = "bsc -remove-dollar -no-show-timestamps -no-show-version -verilog -u";
  const commands = ["set -eu", "rm -f -- *.v"];
  if (adapter) commands.push(`if ! ${compile} Main.bsv >compile.stdout 2>&1; then cat compile.stdout >&2; exit 1; fi`);
  commands.push(`if ! ${compile} -g ${top} ${adapter ? "PracticeDut.bsv" : "Main.bsv"} >>compile.stdout 2>&1; then cat compile.stdout >&2; exit 1; fi`);
  commands.push(
    "rm -f compile.stdout",
    `test "$(find . -maxdepth 1 -type f -name '${top}.v' -print | wc -l | tr -d ' ')" = 1`,
    `bytes="$(wc -c < '${top}.v' | tr -d ' ')"`,
    `test "$bytes" -gt 0 && test "$bytes" -le ${MAX_DUT_VERILOG_BYTES}`,
    "printf '%s\\n' '---BEGIN DUT VERILOG---'",
    `printf '%s\\n%s\\n' '${top}.v' "$bytes"`,
    `base64 < '${top}.v' | tr -d '\\n'`,
    "printf '\\n%s\\n' '---END DUT VERILOG---'"
  );
  return commands.join("\n");
}

function gradeDutCommand(top: string): string {
  return [
    "set -eu",
    "mv -- TrustedTestbench.v mkTestbench.v",
    "bsc -verilog -e mkTestbench -vsim iverilog -o sim.out",
    `rm -f -- main.sh mkTestbench.v '${top}.v'`,
    "vvp sim.out",
  ].join("\n");
}

function isSafeDutVerilog(source: string, top: string): boolean {
  if (source.includes("$") || source.includes('"') || source.includes("\\")) return false;
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  if (/\b(?:force|release|bind|config|library|primitive|specify)\b/i.test(code)) return false;
  if (/\\/.test(code) || /\b[A-Za-z_][A-Za-z0-9_]*\s*\.\s*[A-Za-z_][A-Za-z0-9_]*/.test(code)) return false;
  for (const line of code.split("\n")) {
    const directive = line.trim();
    if (directive.startsWith("`") && !BSC_DIRECTIVES.has(directive)) return false;
  }
  const macros = code.match(/`[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
  if (!macros.every((macro) => ["`ifdef", "`else", "`endif", "`define", "`BSV_ASSIGNMENT_DELAY", "`BSV_RESET_VALUE"].includes(macro))) return false;
  const modules = [...code.matchAll(/\bmodule\s+([A-Za-z_][A-Za-z0-9_]*)\b/g)].map((match) => match[1]);
  return modules.length === 1 && modules[0] === top && (code.match(/\bendmodule\b/g) ?? []).length === 1;
}

function artifactFromStdout(stdout: string, top: string): string | null {
  const pattern = new RegExp(`^---BEGIN DUT VERILOG---\\n(${top}\\.v)\\n([1-9][0-9]*)\\n([A-Za-z0-9+/]+={0,2})\\n---END DUT VERILOG---\\n$`);
  const match = pattern.exec(stdout);
  if (!match) return null;

  const encoded = match[3];
  if (encoded.length > MAX_DUT_VERILOG_BASE64_BYTES) return null;
  const artifact = Buffer.from(encoded, "base64");
  if (
    artifact.length === 0 ||
    artifact.length > MAX_DUT_VERILOG_BYTES ||
    artifact.length !== Number(match[2]) ||
    artifact.toString("base64") !== encoded ||
    !isSafeDutVerilog(artifact.toString("utf-8"), top)
  ) return null;
  return artifact.toString("utf-8");
}

function stripPassMarker(stdout: string): Readonly<{ readonly found: boolean; readonly stdout: string }> {
  let count = 0;
  const visible = stdout.split("\n").filter((line) => {
    const marker = line === "PRACTICE_PASS" || line === "PRACTICE_PASS\r";
    if (marker) count++;
    return !marker;
  });
  return { found: count === 1, stdout: visible.join("\n") };
}

function gradeResponse(
  cors: Readonly<Record<string, string>>,
  passed: boolean,
  stdout: string,
  stderr: string,
  compileStderr: string
): NextResponse {
  return NextResponse.json({ passed, stdout, stderr, compileStderr }, { headers: cors });
}

export { OPTIONS } from "@/lib/lab/server";

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withExecutionBoundary(request, async (cors, client) => {
    const bodyResult = await readJsonBody(request);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status, headers: cors });
    }

    const parsed = GradeRequestSchema.safeParse(bodyResult.value);
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid grade request" }, { status: 400, headers: cors });
    }

    const knownProblem = listPracticeProblems("en").find((problem) => problem.id === parsed.data.problemId);
    if (!knownProblem) {
      return NextResponse.json({ error: "unknown practice problem" }, { status: 400, headers: cors });
    }

    const practiceSource = sanitizePracticeSource(parsed.data.source, knownProblem.starter.content);
    if (!practiceSource) {
      return NextResponse.json({ error: "invalid practice source" }, { status: 400, headers: cors });
    }

    const grader = loadPracticeGrader(knownProblem.id);
    const phaseOneFiles = [
      { name: "main.sh", content: compileDutCommand(grader.top, Boolean(grader.adapter)) },
      { name: "Main.bsv", content: practiceSource.source },
      ...(grader.adapter ? [grader.adapter] : []),
    ];
    const phaseOneFilesResult = validateFiles(phaseOneFiles);
    if (!phaseOneFilesResult.ok) {
      return NextResponse.json({ error: phaseOneFilesResult.error }, { status: 400, headers: cors });
    }

    return withExecutionSlot(cors, client, async () => {
      const phaseOneExecution = await executePiston("public", {
        language: "lab",
        files: phaseOneFilesResult.files,
        stdin: "",
        toolchain: "bsv",
      });
      if (phaseOneExecution.kind === "backend_error") return pistonErrorResponse(phaseOneExecution, cors);

      const phaseOne = PistonGradeResultSchema.safeParse(phaseOneExecution.result);
      if (!phaseOne.success || !phaseOne.data.run) {
        return pistonErrorResponse(
          { kind: "backend_error", message: "Piston returned an invalid compile response." },
          cors
        );
      }
      if (phaseOne.data.run.code !== 0 || phaseOne.data.run.signal) {
        return gradeResponse(
          cors,
          false,
          "",
          "",
          [phaseOne.data.compile?.stderr, phaseOne.data.run.stderr].filter(Boolean).join("\n")
        );
      }

      const artifact = artifactFromStdout(phaseOne.data.run.stdout ?? "", grader.top);
      if (!artifact) {
        return pistonErrorResponse(
          { kind: "backend_error", message: "Piston returned an invalid DUT Verilog artifact." },
          cors
        );
      }

      const phaseTwoFiles = [
        { name: "main.sh", content: gradeDutCommand(grader.top) },
        grader.trustedTestbench,
        { name: `${grader.top}.v`, content: artifact },
      ];
      const phaseTwoFilesResult = validateFiles(phaseTwoFiles);
      if (!phaseTwoFilesResult.ok) {
        return pistonErrorResponse(
          { kind: "backend_error", message: "Practice grader payload is invalid." },
          cors
        );
      }

      const phaseTwoExecution = await executePiston("grading", {
        language: "lab",
        files: phaseTwoFilesResult.files,
        stdin: "",
        toolchain: "bsv",
      });
      if (phaseTwoExecution.kind === "backend_error") return pistonErrorResponse(phaseTwoExecution, cors);

      const phaseTwo = PistonGradeResultSchema.safeParse(phaseTwoExecution.result);
      if (!phaseTwo.success) {
        return pistonErrorResponse(
          { kind: "backend_error", message: "Piston returned an invalid grading response." },
          cors
        );
      }
      const marker = stripPassMarker(phaseTwo.data.run?.stdout ?? "");
      return gradeResponse(
        cors,
        phaseTwo.data.run?.code === 0 && !phaseTwo.data.run.signal && marker.found,
        marker.stdout,
        phaseTwo.data.run?.stderr ?? "",
        phaseTwo.data.compile?.stderr ?? ""
      );
    });
  });
}
