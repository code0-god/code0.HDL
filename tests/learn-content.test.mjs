import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const {
  COURSES,
  allChapters,
  concepts,
  countChecks,
  courses,
  chaptersFor,
  exampleAnchor,
  legacyDocsAnchors,
  legacyDocsTargets,
  legacyFor,
  legacyLessonTarget,
  readChapter,
  resolveExampleRef,
  sectionsOf,
  validateTextbook,
} = await import("../lib/learn.ts");
const { courseLanguage } = await import("../lib/learn.ts");
const { isCircuitName, isSequentialName, parseCycles } = await import("../lib/learn/circuits.ts");
const { parse } = await import("yaml");

const LOCALES = ["en", "ko"];

/** The files an example declares, read the way lib/docs.ts reads them. */
function exampleFiles(ref) {
  return parse(readFileSync(join("examples", ref.language, ref.set, ref.id, "example.yaml"), "utf-8")).files;
}

test("the textbook is sound", () => {
  assert.deepEqual(validateTextbook(), []);
});

test("every concept in the registry is taught by some chapter", () => {
  const taught = new Set(allChapters().flatMap((chapter) => chapter.meta.provides));
  const untaught = Object.keys(concepts()).filter((concept) => !taught.has(concept));
  assert.deepEqual(untaught, []);
});

test("every chapter carries finished prose in both locales", () => {
  for (const course of courses()) {
    for (const summary of chaptersFor(course)) {
      assert.doesNotMatch(summary.meta.summary.en, /^TODO/, `${course}/${summary.id}: en summary is a placeholder`);
      assert.doesNotMatch(summary.meta.summary.ko, /^TODO/, `${course}/${summary.id}: ko summary is a placeholder`);
      for (const locale of LOCALES) {
        const chapter = readChapter(course, summary.id, locale);
        const where = `${course}/${summary.id}/${locale}`;
        assert.ok(!chapter.source.includes("{#todo}"), `${where}: still the scaffold placeholder`);
        assert.ok(sectionsOf(chapter.source).length >= 2, `${where}: a chapter needs sections`);
        assert.ok(chapter.source.length > 1200, `${where}: prose is too short to be the merged chapter`);
      }
    }
  }
});

test("every chapter's checkpoint matches its prose, in both locales", () => {
  for (const course of courses()) {
    for (const summary of chaptersFor(course)) {
      const english = readChapter(course, summary.id, "en");
      for (const locale of LOCALES) {
        const chapter = readChapter(course, summary.id, locale);
        const where = `${course}/${summary.id}/${locale}`;
        assert.equal(countChecks(chapter.source), countChecks(english.source), `${where}: a different number of checks than en`);
        if (summary.meta.checkpoint.kind === "concept") {
          assert.ok(countChecks(chapter.source) >= 3, `${where}: a concept checkpoint needs at least three checks`);
        }
        if (summary.meta.checkpoint.kind === "run") {
          assert.match(chapter.source, /<Example\b/, `${where}: a run checkpoint needs an <Example>`);
        }
        if (summary.meta.checkpoint.kind === "grade") {
          assert.ok(
            summary.meta.problems.includes(summary.meta.checkpoint.problem),
            `${course}/${summary.id}: the grade checkpoint names a problem the chapter does not list`
          );
        }
      }
    }
  }
});

test("chapter prose names only components, circuits, models and examples that exist", () => {
  for (const course of courses()) {
    for (const summary of chaptersFor(course)) {
      for (const locale of LOCALES) {
        const chapter = readChapter(course, summary.id, locale);
        const where = `${course}/${summary.id}/${locale}`;
        for (const [, circuit] of chapter.source.matchAll(/<LogicLab\b[^>]*\bcircuit="([^"]+)"/g)) assert.ok(isCircuitName(circuit), `${where}: circuit ${circuit}`);
        for (const [, model] of chapter.source.matchAll(/<(?:StepLab|PredictTable)\b[^>]*\bmodel="([^"]+)"/g)) assert.ok(isSequentialName(model), `${where}: model ${model}`);
        for (const [, model, cycles] of chapter.source.matchAll(/<PredictTable\b[^>]*\bmodel="([^"]+)"[^>]*\bcycles="([^"]+)"/g)) assert.doesNotThrow(() => parseCycles(model, cycles), `${where}: cycles for ${model}`);
        const ids = [...chapter.source.matchAll(/<(?:Check|PredictTable)\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);
        assert.equal(new Set(ids).size, ids.length, `${where}: duplicate check ids`);
        for (const [, attributes] of chapter.source.matchAll(/<Example\b([^>]*)\/>/g)) {
          const id = /\bid="([^"]+)"/.exec(attributes)?.[1];
          const set = /\bset="([^"]+)"/.exec(attributes)?.[1];
          const file = /\bfile="([^"]+)"/.exec(attributes)?.[1];
          assert.ok(file, `${where}: <Example> needs a file`);
          const ref = resolveExampleRef(chapter.examples, id, set);
          assert.ok(ref, `${where}: <Example id=${id}> is not one of ${chapter.examples.map((entry) => entry.id).join(", ")}`);
          const files = exampleFiles(ref);
          assert.ok(files.includes(file), `${where}: ${file} is not a file of ${ref.key} (${files.join(", ")})`);
        }
        assert.doesNotMatch(chapter.source, /^```[a-zA-Z0-9+#-]*[ \t]+[^\s`]+[ \t]*$/m, `${where} carries its own copy of an example file`);
      }
      const dir = join("learn", course, summary.id);
      assert.ok(existsSync(join(dir, "chapter.yaml")));
      for (const locale of LOCALES) assert.ok(readFileSync(join(dir, `${locale}.mdx`), "utf-8").trim().length > 0);
    }
  }
});

test("duplicate example ids require their set and resolve to separate sources", () => {
  const chapter = readChapter("bsv", "typeclasses-and-provisos", "en");
  assert.equal(resolveExampleRef(chapter.examples, "width-proviso"), undefined);
  assert.equal(resolveExampleRef(chapter.examples, "width-proviso", "bsv/types")?.key, "bsv/types#width-proviso");
  assert.equal(resolveExampleRef(chapter.examples, "width-proviso", "bsv/typeclasses-and-provisos")?.key, "bsv/typeclasses-and-provisos#width-proviso");
  assert.equal(resolveExampleRef(chapter.examples, "width-proviso", "bsv/missing"), undefined);
  assert.equal(exampleAnchor(chapter.examples, "bsv/types#width-proviso"), "example-width-proviso");
  assert.equal(exampleAnchor(chapter.examples, "bsv/typeclasses-and-provisos#width-proviso"), "example-typeclasses-and-provisos-width-proviso");
  for (const locale of LOCALES) {
    assert.equal(
      legacyDocsAnchors("bsv", "typeclasses-and-provisos", locale)["example-width-proviso"],
      `/learn/${locale}/bsv/typeclasses-and-provisos#example-typeclasses-and-provisos-width-proviso`,
    );
  }
});

test("every old lesson address resolves to a chapter of the same course", () => {
  for (const course of courses()) {
    const ids = new Set(chaptersFor(course).map((chapter) => chapter.id));
    const lessons = legacyFor(course).lessons;
    assert.ok(Object.keys(lessons).length > 0, `${course}: legacy.yaml maps no lesson`);
    for (const old of Object.keys(lessons)) {
      const target = legacyLessonTarget(course, old);
      assert.ok(target && ids.has(target), `${course}: lesson ${old} has no chapter`);
    }
  }
});

test("every old docs topic lands on chapters, and its anchors stay on this site", () => {
  for (const course of courses()) {
    const language = courseLanguage(course);
    if (!language) continue;
    const ids = new Set(chaptersFor(course).map((chapter) => chapter.id));
    for (const topic of Object.keys(legacyFor(course).docs)) {
      const targets = legacyDocsTargets(language, topic);
      assert.ok(targets.length > 0, `${course}: docs topic ${topic} has no chapter`);
      for (const target of targets) assert.ok(ids.has(target.id), `${course}: docs topic ${topic} names ${target.id}`);
      for (const locale of LOCALES) {
        for (const [anchor, href] of Object.entries(legacyDocsAnchors(language, topic, locale))) {
          assert.match(href, new RegExp(`^/learn/${locale}/${language}/[a-z0-9-]+#[a-z0-9-]+$`), `${course}/${topic}: anchor ${anchor} leaves the textbook`);
        }
      }
    }
  }
});

test("every section of the old lessons and reference chapters has a destination in the textbook", () => {
  const ACTIONS = ["keep", "merge", "relocate", "rewrite", "dedupe"];
  for (const course of courses()) {
    const path = join("learn", course, "migration.yaml");
    assert.ok(existsSync(path), `${course}: no migration.yaml`);
    const rows = parse(readFileSync(path, "utf-8")).sections;
    assert.ok(rows.length > 0, `${course}: migration.yaml maps no section`);
    const chapters = new Map(chaptersFor(course).map((chapter) => [chapter.id, chapter]));
    const sectionIds = new Map();
    for (const row of rows) {
      const where = `${course}: ${row.sourcePath} "${row.sourceSection}"`;
      assert.ok(["lesson", "docs"].includes(row.sourceType), `${where}: sourceType`);
      assert.ok(ACTIONS.includes(row.migrationAction), `${where}: migrationAction ${row.migrationAction}`);
      assert.ok(row.reason?.length > 0, `${where}: no reason`);
      const chapter = chapters.get(row.targetChapter);
      assert.ok(chapter, `${where}: target chapter ${row.targetChapter} does not exist`);
      if (row.targetSection !== null) {
        if (!sectionIds.has(row.targetChapter)) sectionIds.set(row.targetChapter, new Set(sectionsOf(readChapter(course, row.targetChapter, "en").source).map((section) => section.id)));
        assert.ok(sectionIds.get(row.targetChapter).has(row.targetSection), `${where}: ${row.targetChapter}#${row.targetSection} is not a section`);
      } else {
        assert.ok(["merge", "dedupe"].includes(row.migrationAction), `${where}: only merged or deduplicated material may land on a chapter as a whole`);
      }
      for (const key of row.examples ?? []) {
        assert.ok(chapter.meta.examples.includes(key), `${where}: example ${key} is not shown by ${row.targetChapter}`);
      }
    }
    // Every old lesson and every old docs topic contributed sections, so nothing was mapped by address alone.
    const mapped = new Set(rows.map((row) => row.sourcePath));
    for (const lesson of Object.keys(legacyFor(course).lessons)) assert.ok(mapped.has(`learn/${course}/${lesson}`), `${course}: lesson ${lesson} has no section map`);
    for (const topic of Object.keys(legacyFor(course).docs)) assert.ok(mapped.has(`docs/${course}/${topic}`), `${course}: docs topic ${topic} has no section map`);
  }
});

test("every cross-reference in the prose names a chapter and section that exist", () => {
  const sectionsByChapter = new Map();
  const sectionsFor = (course, id) => {
    const key = `${course}/${id}`;
    if (!sectionsByChapter.has(key)) sectionsByChapter.set(key, new Set(sectionsOf(readChapter(course, id, "en").source).map((section) => section.id)));
    return sectionsByChapter.get(key);
  };
  for (const course of courses()) {
    for (const summary of chaptersFor(course)) {
      for (const locale of LOCALES) {
        const chapter = readChapter(course, summary.id, locale);
        const where = `${course}/${summary.id}/${locale}`;
        for (const [, attributes] of chapter.source.matchAll(/<Ref\b([^>]*)>/g)) {
          const target = /\bdocs="([^"]+)"/.exec(attributes)?.[1];
          const section = /\bsection="([^"]+)"/.exec(attributes)?.[1];
          assert.ok(target, `${where}: <Ref> without docs`);
          const [targetCourse, targetChapter] = target.split("/");
          assert.ok(COURSES.includes(targetCourse) && chaptersFor(targetCourse).some((candidate) => candidate.id === targetChapter), `${where}: <Ref docs="${target}"> is not a chapter`);
          if (section) assert.ok(sectionsFor(targetCourse, targetChapter).has(section), `${where}: <Ref docs="${target}" section="${section}"> names no section`);
        }
      }
    }
  }
});

test("the courses are the fundamentals and one per HDL", () => {
  assert.deepEqual(courses(), [...COURSES]);
});
