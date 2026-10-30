import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Put the reference design into the editor's unchanged read-only framing. */
export function referenceSource(problem) {
  const reference = readFileSync(join("practice", problem.language, problem.id, "grader",
    `Reference.${problem.starter.name.split(".").at(-1)}`), "utf8");
  if (problem.language === "verilog") {
    const marker = "// ---- public testbench: read-only below this line ----";
    return reference.includes(marker) ? reference :
      `${reference}\n${problem.starter.content.slice(problem.starter.content.indexOf(marker))}`;
  }
  if (problem.language === "bsv") {
    const marker = "(* synthesize *)\nmodule mkTop";
    if (reference.includes(marker)) return reference;
    const suffix = problem.starter.content.slice(problem.starter.content.indexOf(marker));
    const lockedModule = suffix.slice(suffix.indexOf("endmodule") + 9).match(/\bmodule\s+(\w+)/)?.[1];
    const prefix = lockedModule ? reference.slice(0, reference.indexOf(`module ${lockedModule}`)) :
      reference.replace(/\s*endpackage\s*$/, "\n");
    return `${prefix}\n${suffix}`;
  }
  return reference;
}
