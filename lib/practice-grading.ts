import { LANGUAGES, type Language } from "./i18n.ts";
import { stripSynthesisExcludedVerilog } from "./practice-source.ts";

/**
 * The executor commands and artifact checks behind /api/practice/grade.
 *
 * Every language grades the same way: phase one runs learner code on the public
 * executor and yields one Verilog artifact; the server checks that artifact;
 * phase two runs only the artifact and a trusted Verilog testbench on the
 * grading executor. What differs is how phase one turns learner source into
 * Verilog, so that is what this module is organised around.
 */

export const PRACTICE_LANGUAGES = LANGUAGES;
export type PracticeLanguage = Language;

/** The testbench module every hand-written Verilog/Chisel grader declares. */
export const PRACTICE_TESTBENCH_TOP = "practice_tb";

export const MAX_DUT_VERILOG_BYTES = 32 * 1024;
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
const BSC_MACROS = ["`ifdef", "`else", "`endif", "`define", "`BSV_ASSIGNMENT_DELAY", "`BSV_RESET_VALUE"];

const ARTIFACT_BEGIN = "---BEGIN DUT VERILOG---";
const ARTIFACT_END = "---END DUT VERILOG---";

/** Shell lines that print `file` as the one base64 artifact block on stdout. */
function emitArtifact(file: string): string[] {
  return [
    `test "$(find . -maxdepth 1 -type f -name '${file}' -print | wc -l | tr -d ' ')" = 1`,
    `bytes="$(wc -c < '${file}' | tr -d ' ')"`,
    `test "$bytes" -gt 0 && test "$bytes" -le ${MAX_DUT_VERILOG_BYTES}`,
    `printf '%s\\n' '${ARTIFACT_BEGIN}'`,
    `printf '%s\\n%s\\n' '${file}' "$bytes"`,
    `base64 < '${file}' | tr -d '\\n'`,
    `printf '\\n%s\\n' '${ARTIFACT_END}'`,
  ];
}

const CHISEL_CLASSPATH = "CP=$(printf '%s:' $CHISEL_JARS/*.jar)";
const CHISEL_SCALAC =
  'java -cp "$CP" scala.tools.nsc.Main -classpath "$CP" -Xplugin:$(ls $CHISEL_JARS/chisel-plugin*.jar) -language:reflectiveCalls -d classes *.scala';

/**
 * firtool flags for an artifact iverilog 11 accepts. Layer specialization is
 * *disable* here, unlike the lab's chisel package: printf and assert live in the
 * verification layer, and a graded design must not carry a `$` system task.
 * ChiselEnum emits annotations firtool does not know; they carry no hardware.
 */
/**
 * Debug prints and assertions are simulation-only, and firtool would lower them
 * to `$fwrite` behind macros the artifact check rejects. Replacing each such
 * CHIRRTL statement with `skip` keeps the surrounding `when` blocks valid, so a
 * learner can keep printf in the design they submit.
 */
const STRIP_SIMULATION_STATEMENTS =
  "sed -E 's/^([[:space:]]*)(printf|fprintf|assert|assume|cover)\\(.*$/\\1skip/' Dut.fir > Dut.clean.fir && mv Dut.clean.fir Dut.fir";

const FIRTOOL =
  "firtool --format=fir --verilog --disable-all-randomization --default-layer-specialization=disable --disable-annotation-unknown " +
  "--lowering-options=disallowLocalVariables,disallowPackedArrays,locationInfoStyle=none,disallowDeclAssignments " +
  "--strip-debug-info Dut.fir -o Dut.v";

/** The server-owned Scala entry point that elaborates the graded module. */
export function chiselEmitSource(top: string): string {
  return [
    "object PracticeEmit {",
    "  def main(args: Array[String]): Unit = {",
    `    val fir = _root_.circt.stage.ChiselStage.emitCHIRRTL(new ${top})`,
    '    java.nio.file.Files.write(java.nio.file.Paths.get("Dut.fir"), fir.getBytes)',
    "  }",
    "}",
    "",
  ].join("\n");
}

export function compileDutCommand(language: PracticeLanguage, top: string, adapter: boolean): string {
  const fail = (step: string) => `if ! ${step} >compile.stdout 2>&1; then cat compile.stdout >&2; exit 1; fi`;
  switch (language) {
    case "bsv": {
      const compile = "bsc -remove-dollar -no-show-timestamps -no-show-version -verilog -u";
      const commands = ["set -eu", "rm -f -- *.v"];
      if (adapter) commands.push(fail(`${compile} Main.bsv`));
      commands.push(
        `if ! ${compile} -g ${top} ${adapter ? "PracticeDut.bsv" : "Main.bsv"} >>compile.stdout 2>&1; then cat compile.stdout >&2; exit 1; fi`,
        "rm -f compile.stdout",
        ...emitArtifact(`${top}.v`)
      );
      return commands.join("\n");
    }
    case "verilog":
      return [
        "set -eu",
        fail(`iverilog -g2012 -o dut.check -s ${top} Dut.v`),
        "rm -f compile.stdout dut.check",
        ...emitArtifact("Dut.v"),
      ].join("\n");
    case "chisel":
      return [
        "set -eu",
        "rm -f -- Dut.fir Dut.v",
        CHISEL_CLASSPATH,
        "mkdir -p classes",
        fail(CHISEL_SCALAC),
        fail('java -cp "$CP:classes" PracticeEmit'),
        STRIP_SIMULATION_STATEMENTS,
        fail(FIRTOOL),
        "rm -f compile.stdout",
        ...emitArtifact("Dut.v"),
      ].join("\n");
  }
}

export function gradeDutCommand(language: PracticeLanguage, top: string): string {
  if (language === "bsv") {
    return [
      "set -eu",
      "mv -- TrustedTestbench.v mkTestbench.v",
      "bsc -verilog -e mkTestbench -vsim iverilog -o sim.out",
      `rm -f -- main.sh mkTestbench.v '${top}.v'`,
      "vvp sim.out",
    ].join("\n");
  }
  return [
    "set -eu",
    `iverilog -g2012 -s ${PRACTICE_TESTBENCH_TOP} -o sim.out TrustedTestbench.v Dut.v`,
    "rm -f -- main.sh TrustedTestbench.v Dut.v",
    "vvp sim.out",
  ].join("\n");
}

export function artifactName(language: PracticeLanguage, top: string): string {
  return language === "bsv" ? `${top}.v` : "Dut.v";
}

function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

/**
 * Shared shape rules: no system tasks, strings, escapes, hierarchical
 * references, or simulation-control constructs. A design that cannot name a
 * testbench signal or print cannot forge the pass marker.
 */
function hasUnsafeConstruct(source: string, code: string): boolean {
  if (source.includes("$") || source.includes('"') || source.includes("\\")) return true;
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(source)) return true;
  if (/\b(?:force|release|bind|config|library|primitive|specify|defparam|deassign)\b/i.test(code)) return true;
  return /\b[A-Za-z_][A-Za-z0-9_]*\s*\.\s*[A-Za-z_][A-Za-z0-9_]*/.test(code);
}

function moduleNames(code: string): string[] {
  return [...code.matchAll(/\bmodule\s+([A-Za-z_][A-Za-z0-9_]*)\b/g)].map((match) => match[1]);
}

/** bsc output: exactly the requested module, only bsc's own directives. */
export function isSafeBsvVerilog(source: string, top: string): boolean {
  const code = withoutComments(source);
  if (hasUnsafeConstruct(source, code)) return false;
  for (const line of code.split("\n")) {
    const directive = line.trim();
    if (directive.startsWith("`") && !BSC_DIRECTIVES.has(directive)) return false;
  }
  const macros = code.match(/`[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
  if (!macros.every((macro) => BSC_MACROS.includes(macro))) return false;
  const modules = moduleNames(code);
  return modules.length === 1 && modules[0] === top && (code.match(/\bendmodule\b/g) ?? []).length === 1;
}

/**
 * Hand-written or firtool Verilog: any number of uniquely named modules, one of
 * them the graded top, none the trusted testbench, and no compiler directives.
 */
export function isSafeHdlVerilog(source: string, top: string): boolean {
  const code = withoutComments(source);
  if (hasUnsafeConstruct(source, code) || code.includes("`")) return false;
  const modules = moduleNames(code);
  return (
    modules.includes(top) &&
    !modules.includes(PRACTICE_TESTBENCH_TOP) &&
    new Set(modules).size === modules.length &&
    (code.match(/\bendmodule\b/g) ?? []).length === modules.length
  );
}

/** Parses and checks the one artifact block; anything else is a backend fault. */
export function artifactFromStdout(language: PracticeLanguage, stdout: string, top: string): string | null {
  const name = artifactName(language, top).replace(/\./g, "\\.");
  const pattern = new RegExp(
    `^${ARTIFACT_BEGIN}\\n(${name})\\n([1-9][0-9]*)\\n([A-Za-z0-9+/]+={0,2})\\n${ARTIFACT_END}\\n$`
  );
  const match = pattern.exec(stdout);
  if (!match) return null;

  const encoded = match[3];
  if (encoded.length > MAX_DUT_VERILOG_BASE64_BYTES) return null;
  const artifact = Buffer.from(encoded, "base64");
  if (
    artifact.length === 0 ||
    artifact.length > MAX_DUT_VERILOG_BYTES ||
    artifact.length !== Number(match[2]) ||
    artifact.toString("base64") !== encoded
  ) return null;

  const text = artifact.toString("utf-8");
  if (language === "bsv") {
    const safe = stripSynthesisExcludedVerilog(text);
    return safe && isSafeBsvVerilog(safe, top) ? safe : null;
  }
  return isSafeHdlVerilog(text, top) ? text : null;
}

export function stripPassMarker(stdout: string): Readonly<{ readonly found: boolean; readonly stdout: string }> {
  let count = 0;
  const visible = stdout.split("\n").filter((line) => {
    const marker = line === "PRACTICE_PASS" || line === "PRACTICE_PASS\r";
    if (marker) count++;
    return !marker;
  });
  return { found: count === 1, stdout: visible.join("\n") };
}
