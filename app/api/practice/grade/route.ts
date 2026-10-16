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
import { LANGUAGES } from "@/lib/i18n";
import { listPracticeProblems, loadPracticeGrader, type PublicPracticeProblem } from "@/lib/practice";
import {
  artifactFromStdout,
  artifactName,
  chiselEmitSource,
  compileDutCommand,
  gradeDutCommand,
  stripPassMarker,
  type PracticeLanguage,
} from "@/lib/practice-grading";
import {
  sanitizeChiselPracticeSource,
  sanitizePracticeSource,
  sanitizeVerilogPracticeSource,
} from "@/lib/practice-source";
import type { LabFile, LabToolchain } from "@/lib/lab/runtimes";

const GradeRequestSchema = z.strictObject({
    problemId: z.string().min(1),
    /** Absent means BSV, which is what every client sent before other languages existed. */
    language: z.enum(LANGUAGES).optional(),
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

const PHASE_ONE_TOOLCHAIN: Readonly<Record<PracticeLanguage, LabToolchain>> = {
  bsv: "bsv",
  verilog: "verilog",
  chisel: "chisel",
};

/**
 * What phase one receives from the learner. Verilog sends only the design above
 * the public testbench; Chisel sends the whole source plus the server-owned
 * entry point that elaborates the graded module.
 */
function phaseOneLearnerFiles(
  language: PracticeLanguage,
  problem: PublicPracticeProblem,
  source: string,
  top: string
): LabFile[] | null {
  switch (language) {
    case "bsv": {
      const clean = sanitizePracticeSource(source, problem.starter.content);
      return clean ? [{ name: "Main.bsv", content: clean.source }] : null;
    }
    case "verilog": {
      const clean = sanitizeVerilogPracticeSource(source, problem.starter.content);
      return clean ? [{ name: "Dut.v", content: clean.design }] : null;
    }
    case "chisel": {
      const clean = sanitizeChiselPracticeSource(source);
      return clean
        ? [
            { name: "Main.scala", content: clean.source },
            { name: "PracticeEmit.scala", content: chiselEmitSource(top) },
          ]
        : null;
    }
  }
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

    const language = parsed.data.language ?? "bsv";
    const knownProblem = listPracticeProblems("en", language).find((problem) => problem.id === parsed.data.problemId);
    if (!knownProblem) {
      return NextResponse.json({ error: "unknown practice problem" }, { status: 400, headers: cors });
    }

    const grader = loadPracticeGrader(knownProblem.id, language);
    const learnerFiles = phaseOneLearnerFiles(language, knownProblem, parsed.data.source, grader.top);
    if (!learnerFiles) {
      return NextResponse.json({ error: "invalid practice source" }, { status: 400, headers: cors });
    }

    const phaseOneFiles = [
      { name: "main.sh", content: compileDutCommand(language, grader.top, Boolean(grader.adapter)) },
      ...learnerFiles,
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
        toolchain: PHASE_ONE_TOOLCHAIN[language],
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

      const artifact = artifactFromStdout(language, phaseOne.data.run.stdout ?? "", grader.top);
      if (!artifact) {
        return pistonErrorResponse(
          { kind: "backend_error", message: "Piston returned an invalid DUT Verilog artifact." },
          cors
        );
      }

      const phaseTwoFiles = [
        { name: "main.sh", content: gradeDutCommand(language, grader.top) },
        grader.trustedTestbench,
        { name: artifactName(language, grader.top), content: artifact },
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
        toolchain: language === "bsv" ? "bsv" : "verilog",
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
