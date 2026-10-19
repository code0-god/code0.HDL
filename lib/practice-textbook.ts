import type { Locale } from "./i18n.ts";
import { chaptersFor, problemHome, type ChapterSummary } from "./learn.ts";
import { listPracticeProblems, type PracticeLanguage, type PublicPracticeProblem } from "./practice.ts";

/**
 * Where Practice meets the textbook. A problem's home is the first chapter in
 * course order that lists it; the Practice index groups problems by that
 * chapter, in that order, so the problem bank divides the curriculum where the
 * textbook does. Kept out of lib/practice.ts, which the textbook loader
 * imports, so the two modules do not import each other.
 */
export type PracticeChapterGroup = Readonly<{
  chapter: ChapterSummary;
  problems: readonly PublicPracticeProblem[];
}>;

export function groupPracticeProblemsByChapter(locale: Locale, language: PracticeLanguage): readonly PracticeChapterGroup[] {
  const problems = listPracticeProblems(locale, language);
  const chapters = chaptersFor(language);
  // One pass over the table of contents: the first chapter that lists a problem is its home, as problemHome decides.
  const home = new Map<string, string>();
  for (const chapter of chapters) {
    for (const id of chapter.meta.problems) if (!home.has(id)) home.set(id, chapter.id);
  }
  return chapters
    .map((chapter) => ({
      chapter,
      problems: problems.filter((problem) => home.get(problem.id) === chapter.id),
    }))
    .filter((group) => group.problems.length > 0);
}

/** The chapter a problem returns to, and the anchor of its callout there. */
export function practiceReturnHref(locale: Locale, language: PracticeLanguage, problemId: string): string | null {
  const home = problemHome(language, problemId);
  return home ? `/learn/${locale}/${language}/${home.id}#practice-${problemId.replace("/", "-")}` : null;
}
