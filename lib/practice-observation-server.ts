import { readFileSync } from "node:fs";
import { join } from "node:path";
import { listPracticeProblems } from "./practice.ts";
import { ObservationPlanSchema } from "./practice-observation.ts";
import { ExpectedSchema } from "./practice-compare.ts";
import type { Language } from "./i18n.ts";

function problemPath(language: Language, id: string): string | null {
  return listPracticeProblems("en", language).some((problem) => problem.id === id)
    ? join(process.cwd(), "practice", language, id) : null;
}

export function loadObservationPlan(language: Language, id: string) {
  const path = problemPath(language, id);
  return path ? ObservationPlanSchema.parse(JSON.parse(readFileSync(join(path, "observation/plan.json"), "utf8"))) : null;
}

export function loadExpected(language: Language, id: string) {
  const path = problemPath(language, id);
  return path ? ExpectedSchema.parse(JSON.parse(readFileSync(join(path, "grader/expected.json"), "utf8"))) : null;
}
