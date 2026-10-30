import { executeLab } from "./lab/client";
import { executionFailure } from "./lab/execution.ts";
import type { LabExecutionOptions, LabExecutionResult } from "./lab/execution.ts";
import type { Language, Locale } from "./i18n.ts";
import { ObservationPlanSchema, observationsFromOutput } from "./practice-observation.ts";
import type { ObservationPlan } from "./practice-observation.ts";
import { sanitizePracticeSource, sanitizeVerilogPracticeSource, sanitizeChiselPracticeSource } from "./practice-source.ts";

export async function observePractice(
  plan: ObservationPlan,
  source: Readonly<{ submitted: string; starter: string }>,
  options: LabExecutionOptions = {},
): Promise<LabExecutionResult> {
  switch (plan.language) {
    case "bsv": {
      const clean = sanitizePracticeSource(source.submitted, source.starter);
      if (!clean) return executionFailure("invalid-input");
      // The editor's public mkTop must not become a second simulation root.
      // Locked supporting modules after mkTop remain part of the design.
      const design = clean.source.replace(/\(\* synthesize \*\)\s*module mkTop\b[\s\S]*?\bendmodule\b/, "");
      return executeLab(plan.command, [{ name: "Main.bsv", content: design }, ...plan.files], "bsv", options);
    }
    case "verilog": {
      const clean = sanitizeVerilogPracticeSource(source.submitted, source.starter);
      return clean ? executeLab(plan.command, [{ name: "Dut.v", content: clean.design }, ...plan.files], "verilog", options) :
        executionFailure("invalid-input");
    }
    case "chisel": {
      const clean = sanitizeChiselPracticeSource(source.submitted);
      if (!clean || !/\bobject\s+Main\b/.test(clean.source)) return executionFailure("invalid-input");
      return executeLab(plan.command, [
        { name: "Learner.scala", content: clean.source.replace(/\bobject\s+Main\b/, "object PracticePreview") }, ...plan.files,
      ], "chisel", options);
    }
  }
}

export async function submitPractice(
  submission: Readonly<{ problemId: string; language: Language; locale: Locale; source: string; starter: string }>,
  options: LabExecutionOptions = {},
): Promise<Readonly<{ response: Response | null; execution: LabExecutionResult | null }>> {
  const query = new URLSearchParams({ problemId: submission.problemId, language: submission.language });
  const definition = await fetch(`/api/practice/observation?${query}`, { signal: options.signal });
  if (!definition.ok) return { response: definition, execution: null };
  const plan = ObservationPlanSchema.parse(await definition.json());
  const execution = await observePractice(plan, { submitted: submission.source, starter: submission.starter }, options);
  if (execution.failed) return { response: null, execution };
  const records = observationsFromOutput(execution.stdout);
  if (!records) return { response: null, execution: { ...execution, failed: true, failure: "engine-error" } };
  options.onPhase?.("finishing");
  const response = await fetch("/api/practice/grade", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version: 1, revision: plan.revision, problemId: submission.problemId,
      language: submission.language, locale: submission.locale, complete: true, records }),
    signal: options.signal,
  });
  return { response, execution: null };
}
