import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const { TRACKS, allLessons, concepts, countChecks, lessonsFor, readLesson, validateLearnGraph } = await import("../lib/learn.ts");
const { isCircuitName, isSequentialName, parseCycles } = await import("../lib/learn/circuits.ts");
const { parse } = await import("yaml");

/** The files an example declares, read the way lib/docs.ts reads them. */
function exampleFiles(ref) {
  const dir = join("docs", ref.language, ref.topic);
  const path = ref.id === "default" && !existsSync(join(dir, "examples")) ? join(dir, "example.yaml") : join(dir, "examples", ref.id, "example.yaml");
  return parse(readFileSync(path, "utf-8")).files;
}

test("the lesson graph is sound", () => {
  assert.deepEqual(validateLearnGraph(), []);
});

test("every concept in the registry is taught by some lesson", () => {
  const taught = new Set(allLessons().flatMap((lesson) => lesson.meta.provides));
  const untaught = Object.keys(concepts()).filter((concept) => !taught.has(concept));
  assert.deepEqual(untaught, []);
});

test("every lesson carries a judged activity or a run, in both locales", () => {
  for (const track of TRACKS) {
    for (const summary of lessonsFor(track)) {
      for (const locale of ["en", "ko"]) {
        const lesson = readLesson(track, summary.id, locale);
        assert.equal(lesson.fellBack, false, `${track}/${summary.id} has no ${locale} prose`);
        assert.equal(countChecks(lesson.source), countChecks(readLesson(track, summary.id, "en").source), `${track}/${summary.id}: ${locale} has a different number of checks than en`);
        if (summary.meta.checkpoint.kind === "concept") {
          assert.ok(countChecks(lesson.source) >= 3, `${track}/${summary.id}: a concept checkpoint needs at least three checks`);
        }
        if (summary.meta.checkpoint.kind === "run") {
          assert.match(lesson.source, /<Example\b/, `${track}/${summary.id}: a run checkpoint needs an <Example>`);
        }
      }
    }
  }
});

test("lesson prose names only components, circuits, models and examples that exist", () => {
  for (const track of TRACKS) {
    for (const summary of lessonsFor(track)) {
      for (const locale of ["en", "ko"]) {
        const lesson = readLesson(track, summary.id, locale);
        const where = `${track}/${summary.id}/${locale}`;
        for (const [, circuit] of lesson.source.matchAll(/<LogicLab\b[^>]*\bcircuit="([^"]+)"/g)) assert.ok(isCircuitName(circuit), `${where}: circuit ${circuit}`);
        for (const [, model] of lesson.source.matchAll(/<(?:StepLab|PredictTable)\b[^>]*\bmodel="([^"]+)"/g)) assert.ok(isSequentialName(model), `${where}: model ${model}`);
        for (const [, model, cycles] of lesson.source.matchAll(/<PredictTable\b[^>]*\bmodel="([^"]+)"[^>]*\bcycles="([^"]+)"/g)) assert.doesNotThrow(() => parseCycles(model, cycles), `${where}: cycles for ${model}`);
        const ids = [...lesson.source.matchAll(/<(?:Check|PredictTable)\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);
        assert.equal(new Set(ids).size, ids.length, `${where}: duplicate check ids`);
        for (const [, attributes] of lesson.source.matchAll(/<Example\b([^>]*)\/>/g)) {
          const id = /\bid="([^"]+)"/.exec(attributes)?.[1];
          const file = /\bfile="([^"]+)"/.exec(attributes)?.[1];
          assert.ok(file, `${where}: <Example> needs a file`);
          const ref = id ? lesson.examples.find((entry) => entry.id === id) : lesson.examples.length === 1 ? lesson.examples[0] : undefined;
          assert.ok(ref, `${where}: <Example id=${id}> is not one of ${lesson.examples.map((entry) => entry.id).join(", ")}`);
          const files = exampleFiles(ref);
          assert.ok(files.includes(file), `${where}: ${file} is not a file of ${ref.docs}#${ref.id} (${files.join(", ")})`);
        }
        assert.doesNotMatch(lesson.source, /^```[a-zA-Z0-9+#-]*[ \t]+[^\s`]+[ \t]*$/m, `${where} carries its own copy of an example file`);
      }
      const dir = join("learn", track, summary.id);
      assert.ok(existsSync(join(dir, "lesson.yaml")));
      for (const locale of ["en", "ko"]) assert.ok(readFileSync(join(dir, `${locale}.mdx`), "utf-8").trim().length > 0);
    }
  }
});

test("Korean lesson prose avoids the phrasings STYLE-ko rules out", () => {
  const banned = ["내놓", "박아 넣", "감당하", "돌아온다", "층이 다르", "근거가 여기", "여기서 두 가지", "호출 지점마다", "살펴보자", "정리하면", "실행 결과는 다음과 같다"];
  for (const track of TRACKS) {
    for (const summary of lessonsFor(track)) {
      const prose = readLesson(track, summary.id, "ko").source;
      for (const phrase of banned) assert.ok(!prose.includes(phrase), `${track}/${summary.id}/ko: "${phrase}"`);
    }
  }
});
