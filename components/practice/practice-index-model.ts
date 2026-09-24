import type { PracticeDrafts, PracticeProgress } from "@/lib/practice-storage";

export type PracticeIndexStatus = "solved" | "in-progress" | "untouched";

type PracticeIndexProblem = Readonly<{ id: string }>;
type PracticeIndexGroup = Readonly<{ problems: readonly PracticeIndexProblem[] }>;

export type PracticeIndexModel = Readonly<{
  statusByProblemId: Readonly<Record<string, PracticeIndexStatus>>;
  continueProblemId: string | null;
}>;

export function createPracticeIndexModel(
  groups: readonly PracticeIndexGroup[],
  progress: PracticeProgress,
  drafts: PracticeDrafts,
): PracticeIndexModel {
  const statusByProblemId: Record<string, PracticeIndexStatus> = {};
  let continueProblemId: string | null = null;

  for (const group of groups) {
    for (const problem of group.problems) {
      const stored = progress[problem.id];
      const status: PracticeIndexStatus = stored?.status === "solved"
        ? "solved"
        : stored?.status === "attempted" || Object.prototype.hasOwnProperty.call(drafts, problem.id)
          ? "in-progress"
          : "untouched";
      statusByProblemId[problem.id] = status;
      if (continueProblemId === null && status === "in-progress") {
        continueProblemId = problem.id;
      }
    }
  }

  return { statusByProblemId, continueProblemId };
}
