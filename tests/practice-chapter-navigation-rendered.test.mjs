import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { listPracticeProblems } from "../lib/practice.ts";
import { chaptersFor } from "../lib/learn.ts";
import { readDocExamples } from "./lab-helpers.mjs";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

// The chapter that teaches BSV's types: it shows the examples the old `types`
// reference chapter carried, so its Practice callouts are the dense case.
const CHAPTER = "types-widths-and-conversion";
const chapter = chaptersFor("bsv").find((candidate) => candidate.id === CHAPTER);
const chapterExamples = new Set(chapter.meta.examples);
const relatedProblems = listPracticeProblems("en").filter(({ metadata }) => chapterExamples.has(metadata.relatedExample));
const examples = new Map(
  [...chapterExamples].map((key) => {
    const [set, id] = key.split("#");
    const [language, name] = set.split("/");
    return [key, readDocExamples(language, name).find((example) => example.id === id)];
  })
);
const expectedFiles = Object.fromEntries(relatedProblems.map((problem) => [
  problem.id,
  examples.get(problem.metadata.relatedExample)?.files.at(-1)?.name,
]));
const harness = createRenderedNext("practice-chapter-navigation");
const evaluate = (expression) => harness.evaluate(expression);

async function navigate(locale, width) {
  await harness.navigate(`/learn/${locale}/bsv/${CHAPTER}`, {
    width,
    ready: `document.querySelector("article") !== null && document.querySelector("footer") !== null && document.documentElement.lang === ${JSON.stringify(locale)}`,
  });
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("the chapter locale boundary rejects an unknown locale and renders localized chrome", async () => {
  // Given
  await navigate("ko", 375);

  // When
  const localized = await evaluate(`(() => ({
    lang: document.documentElement.lang,
    internalHrefs: [...document.querySelectorAll('main a[href^="/learn/"]')].map((link) => link.getAttribute('href')),
    footerLinks: [...document.querySelectorAll('footer a[href]')].map((link) => link.getAttribute('href')),
  }))()`);
  const invalidStatus = await evaluate(`fetch('/learn/fr/bsv/${CHAPTER}').then((response) => response.status)`);

  // Then
  assert.equal(localized.lang, "ko");
  // Every textbook link stays in Korean: the course chooser itself (/learn/ko) or a page under it.
  assert.deepEqual(localized.internalHrefs.filter((href) => !/^\/learn\/ko(?:[/?#]|$)/.test(href)), []);
  assert.equal(localized.footerLinks.every((href) => href.startsWith("/ko/")), true);
  assert.equal(invalidStatus, 404);
});

test("the chapter groups Practice callouts after each exact mapped example", async () => {
  // Given
  await navigate("en", 1280);

  // When
  const callouts = await evaluate(`[...document.querySelectorAll('li[id^="practice-"]')].map((item) => ({
    id: item.querySelector('a').getAttribute('href').split('?')[0].split('/').slice(-2).join('/'),
    file: item.closest('section').previousElementSibling.querySelector('figcaption span').textContent,
    linkText: item.querySelector('a').textContent.trim(),
    section: [...item.closest('article').querySelectorAll('section')].indexOf(item.closest('section')),
  }))`);

  // Then
  assert.equal(callouts.length, relatedProblems.length);
  assert.deepEqual(Object.fromEntries(callouts.map(({ id, file }) => [id, file])), expectedFiles);
  assert.equal(callouts.every(({ linkText }) => linkText.length > 0), true);
  assert.equal(
    new Set(callouts.map(({ section }) => section)).size,
    new Set(relatedProblems.map(({ metadata }) => metadata.relatedExample)).size
  );
});

test("the rendered chapter sequence follows the table of contents in each responsive surface", async () => {
  for (const width of [375, 768, 1280]) {
    // Given / When
    await navigate("en", width);
    const state = await evaluate(`(() => {
      const sequence = document.querySelector('[data-chapter-sequence]');
      const compact = document.querySelector('[data-chapter-adjacent]');
      const rail = document.querySelector('[data-chapter-toc] nav');
      const railLinks = [...rail.querySelectorAll('[data-toc-chapter]')];
      const current = railLinks.findIndex((link) => link.getAttribute('aria-current') === 'page');
      const expected = [railLinks[current - 1], railLinks[current + 1]].filter(Boolean).map((link) => link.getAttribute('href'));
      const railVisible = document.querySelector('[data-chapter-toc]').getClientRects().length > 0;
      return {
        expected,
        sequence: [...sequence.querySelectorAll('a')].map((link) => link.getAttribute('href')),
        compact: compact?.getClientRects().length ? [...compact.querySelectorAll('a')].map((link) => link.getAttribute('href')) : null,
        railCurrent: railVisible ? rail.querySelectorAll('[data-toc-chapter][aria-current="page"]').length : null,
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    })()`);

    // Then
    assert.deepEqual(state.sequence, state.expected);
    assert.deepEqual(state.compact, width < 1024 ? state.expected : null);
    assert.equal(state.railCurrent, width >= 1024 ? 1 : null);
    assert.equal(state.pageOverflow, false);
  }
});
