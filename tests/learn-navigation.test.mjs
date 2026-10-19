/**
 * The one reading order. course.yaml decides it, and everything that moves a
 * reader — previous/next, the table of contents, the position number, the old
 * addresses — is derived from that list rather than kept beside it.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { chaptersFor, courses, legacyDocsTargets, legacyFor, legacyLessonTarget, readChapter, sectionsOf } =
  await import("../lib/learn.ts");
const { courseLanguage } = await import("../lib/learn.ts");

test("a chapter's neighbours come from the course order, in both locales", () => {
  for (const course of courses()) {
    const order = chaptersFor(course).map((chapter) => chapter.id);
    for (const [index, id] of order.entries()) {
      for (const locale of ["en", "ko"]) {
        const chapter = readChapter(course, id, locale);
        assert.equal(chapter.position, index, `${course}/${id}: position`);
        assert.equal(chapter.previous?.id ?? null, order[index - 1] ?? null, `${course}/${id}: previous`);
        assert.equal(chapter.next?.id ?? null, order[index + 1] ?? null, `${course}/${id}: next`);
      }
    }
  }
});

test("the ends of a course link only inward", () => {
  for (const course of courses()) {
    const order = chaptersFor(course).map((chapter) => chapter.id);
    assert.equal(readChapter(course, order[0], "en").previous, null);
    assert.equal(readChapter(course, order.at(-1), "en").next, null);
  }
});

test("a chapter's sections are the ones its prose carries, shared by both locales", () => {
  for (const course of courses()) {
    for (const { id } of chaptersFor(course)) {
      const en = readChapter(course, id, "en");
      const ko = readChapter(course, id, "ko");
      assert.deepEqual(
        en.sections.map((section) => `${section.level}:${section.id}`),
        sectionsOf(en.source).map((section) => `${section.level}:${section.id}`)
      );
      assert.deepEqual(
        en.sections.map((section) => section.id),
        ko.sections.map((section) => section.id),
        `${course}/${id}: the locales disagree on section ids`
      );
      for (const section of en.sections) assert.match(section.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  }
});

test("an old lesson address resolves, and a chapter id is never also a lesson id", () => {
  for (const course of courses()) {
    const ids = new Set(chaptersFor(course).map((chapter) => chapter.id));
    for (const [lesson, target] of Object.entries(legacyFor(course).lessons)) {
      assert.equal(legacyLessonTarget(course, lesson), target);
      assert.ok(ids.has(target), `${course}: lesson ${lesson} points at ${target}`);
      assert.equal(ids.has(lesson), false, `${course}: ${lesson} is both a lesson id and a chapter id`);
    }
    assert.equal(legacyLessonTarget(course, "not-a-lesson"), null);
  }
});

test("an old reference topic names its chapters, primary first", () => {
  for (const course of courses()) {
    const language = courseLanguage(course);
    if (!language) continue;
    for (const [topic, targets] of Object.entries(legacyFor(course).docs)) {
      const resolved = legacyDocsTargets(language, topic);
      assert.deepEqual(resolved.map((chapter) => chapter.id), targets, `${course}/${topic}`);
      assert.ok(resolved.length > 0, `${course}/${topic} leads nowhere`);
    }
    assert.deepEqual(legacyDocsTargets(language, "not-a-topic"), []);
  }
});
