/**
 * Teaching contracts on top of the structural ones in learn-content: each
 * course leads from a combinational circuit through state to a state machine
 * and an independent design, every chapter asks the reader to do something,
 * the two locales offer the same activities, and a prediction the prose asks
 * for agrees with both the browser model and the runnable example.
 *
 * Static only; the examples themselves run in lab-doc-examples.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";

const { chaptersFor, checkIds, courses, readChapter, sectionsOf } = await import("../lib/learn.ts");
const { listPracticeProblems } = await import("../lib/practice.ts");
const { runCycles, parseCycles } = await import("../lib/learn/circuits.ts");

const LOCALES = ["en", "ko"];
const HDLS = ["bsv", "verilog", "chisel"];

/**
 * The design path every HDL course has to offer on its own, without another
 * HDL: a graded combinational circuit, a graded sequential one, a state
 * machine, and an independent design from a requirement. The chapters differ
 * per language; the stages and their order do not.
 */
const DESIGN_PATH = {
  bsv: {
    combinational: "bool-bit-and-functions",
    sequential: "registers-and-one-rule",
    fsm: "state-machines",
    capstone: "design-from-a-requirement",
  },
  verilog: {
    combinational: "nets-variables-and-combinational-always",
    sequential: "reset-enable-and-counters",
    fsm: "state-machines",
    capstone: "design-from-a-requirement",
  },
  chisel: {
    combinational: "bool-uint-and-operators",
    sequential: "regnext-delays-and-waveforms",
    fsm: "enums-and-state-machines",
    capstone: "design-from-a-requirement",
  },
};

test("every HDL course leads from a combinational circuit to an independent design, in that order", () => {
  for (const language of HDLS) {
    const chapters = chaptersFor(language);
    const problems = new Map(listPracticeProblems("en", language).map((problem) => [problem.id, problem]));
    let previous = -1;
    for (const [stage, id] of Object.entries(DESIGN_PATH[language])) {
      const chapter = chapters.find((candidate) => candidate.id === id);
      assert.ok(chapter, `${language}: the ${stage} stage names ${id}, which is not a chapter`);
      assert.ok(chapter.position > previous, `${language}/${id}: the ${stage} stage comes before an earlier stage`);
      previous = chapter.position;
      assert.ok(chapter.meta.problems.length > 0, `${language}/${id}: the ${stage} stage leads to no Practice problem`);
      assert.ok(
        chapter.meta.problems.some((problem) => problems.get(problem)?.metadata.kind === "implementation"),
        `${language}/${id}: the ${stage} stage has no problem where the reader writes the design`
      );
    }
    const capstone = chapters.find((chapter) => chapter.id === DESIGN_PATH[language].capstone);
    assert.equal(capstone.meta.checkpoint.kind, "grade", `${language}: the independent design is completed by grading`);
  }
});

test("every chapter states objectives and prerequisites, and asks the reader to answer something", () => {
  for (const course of courses()) {
    for (const chapter of chaptersFor(course)) {
      const where = `${course}/${chapter.id}`;
      assert.ok(chapter.meta.objectives, `${where}: no objectives`);
      for (const locale of LOCALES) assert.ok(chapter.meta.objectives[locale].length >= 2, `${where}: fewer than two ${locale} objectives`);
      assert.equal(chapter.meta.objectives.en.length, chapter.meta.objectives.ko.length, `${where}: en and ko objectives differ in number`);
      if (course !== "fundamentals" || chapter.position > 0) {
        assert.ok(chapter.meta.requires.length > 0, `${where}: names no prerequisite concept`);
      }
      const source = readChapter(course, chapter.id, "en").source;
      assert.ok(checkIds(source).length > 0, `${where}: no judged activity; the reader only reads`);
    }
  }
});

test("both locales run the same examples and link the same chapters and sections", () => {
  const exampleTags = (source) => [...source.matchAll(/<Example\b([^>]*)\/>/g)].map(([, attributes]) => `${/\bid="([^"]+)"/.exec(attributes)?.[1] ?? ""}:${/\bfile="([^"]+)"/.exec(attributes)?.[1]}`);
  const refs = (source) => [...source.matchAll(/<Ref\b([^>]*)>/g)].map(([, attributes]) => `${/\bdocs="([^"]+)"/.exec(attributes)?.[1]}#${/\bsection="([^"]+)"/.exec(attributes)?.[1] ?? ""}`).sort();
  const labs = (source) => [...source.matchAll(/<(StepLab|LogicLab|PredictTable)\b([^>]*)\/>/g)].map(([, kind, attributes]) => `${kind}:${/\b(?:model|circuit)="([^"]+)"/.exec(attributes)?.[1]}`);
  for (const course of courses()) {
    for (const chapter of chaptersFor(course)) {
      const en = readChapter(course, chapter.id, "en").source;
      const ko = readChapter(course, chapter.id, "ko").source;
      const where = `${course}/${chapter.id}`;
      assert.deepEqual(exampleTags(ko), exampleTags(en), `${where}: ko and en show different examples`);
      assert.deepEqual(refs(ko), refs(en), `${where}: ko and en cross-reference different places`);
      assert.deepEqual(labs(ko), labs(en), `${where}: ko and en offer different labs`);
    }
  }
});

test("chapter prose carries no leftover document title", () => {
  for (const course of courses()) {
    for (const chapter of chaptersFor(course)) {
      for (const locale of LOCALES) {
        const source = readChapter(course, chapter.id, locale).source;
        const where = `${course}/${chapter.id}/${locale}`;
        // The page renders the chapter title itself; a merged document's own # title repeats it.
        assert.doesNotMatch(source, /^# /m, `${where}: a top-level # title repeats the chapter title`);
      }
    }
  }
});

test("every in-prose link to the textbook names this locale, a chapter, and a section that exist", () => {
  const sections = new Map();
  const sectionIds = (course, id) => {
    const key = `${course}/${id}`;
    if (!sections.has(key)) sections.set(key, new Set(sectionsOf(readChapter(course, id, "en").source).map((section) => section.id)));
    return sections.get(key);
  };
  for (const course of courses()) {
    for (const chapter of chaptersFor(course)) {
      for (const locale of LOCALES) {
        const source = readChapter(course, chapter.id, locale).source;
        for (const [, href] of source.matchAll(/\]\((\/learn\/[^)\s]+)\)/g)) {
          const where = `${course}/${chapter.id}/${locale}: ${href}`;
          const match = /^\/learn\/([a-z]+)\/([a-z]+)\/([a-z0-9-]+)(?:#([a-z0-9-]+))?$/.exec(href);
          assert.ok(match, `${where} is not a chapter link`);
          const [, linkLocale, linkCourse, linkChapter, section] = match;
          assert.equal(linkLocale, locale, `${where} leaves the reader's locale`);
          assert.ok(chaptersFor(linkCourse).some((candidate) => candidate.id === linkChapter), `${where} names no chapter`);
          if (section) assert.ok(sectionIds(linkCourse, linkChapter).has(section) || /^(example|practice)-/.test(section), `${where} names no section`);
        }
      }
    }
  }
});

/** The answer a chapter's <Check id> expects, per locale. */
function checkAnswer(source, id) {
  const tag = new RegExp(`<Check\\s+id="${id}"[\\s\\S]*?\\banswer="([^"]+)"`).exec(source);
  assert.ok(tag, `no check ${id}`);
  return tag[1];
}

/** The `cycle N: ...` lines an example pins in expect.stdout, as field maps. */
function expectedCycles(set, id) {
  const meta = parse(readFileSync(join("examples", set.split("/")[0], set.split("/")[1], id, "example.yaml"), "utf-8"));
  return meta.expect.stdout
    .split("\\n")
    .filter((line) => line.startsWith("cycle "))
    .map((line) => Object.fromEntries([...line.matchAll(/(\w+)=(\S+)/g)].map(([, key, value]) => [key, value])));
}

test("the Verilog state-machine predictions agree with the browser model and with the run", () => {
  const trace = expectedCycles("verilog/waveform", "rise-fsm");
  const levels = trace.map((row) => row.level).join("; ");
  const rows = runCycles("rise-detect", parseCycles("rise-detect", levels));
  assert.equal(rows.length, 10);
  rows.forEach((row, index) => {
    // The model's state is the remembered level: 0 is LOW, 1 is HIGH.
    assert.equal(trace[index].state, row.before.prev ? "HIGH" : "LOW", `cycle ${index}: state`);
    assert.equal(Number(trace[index].rise), row.outputs.rise, `cycle ${index}: rise`);
    // pulse is rise registered: what the previous cycle's rise was.
    assert.equal(Number(trace[index].pulse), index === 0 ? 0 : rows[index - 1].outputs.rise, `cycle ${index}: pulse`);
  });
  const rises = rows.filter((row) => row.outputs.rise === 1).length;
  const firstPulse = rows.findIndex((row) => row.outputs.rise === 1) + 1;
  for (const locale of LOCALES) {
    const source = readChapter("verilog", "state-machines", locale).source;
    assert.equal(checkAnswer(source, "rise-count"), String(rises), `${locale}: rise-count`);
    assert.equal(checkAnswer(source, "first-pulse"), String(firstPulse), `${locale}: first-pulse`);
  }
});
