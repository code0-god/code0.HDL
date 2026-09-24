import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { listPracticeProblems } from "../lib/practice.ts";
import { readDocExamples } from "./lab-helpers.mjs";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const TOPIC = "types";
const relatedProblems = listPracticeProblems("en").filter(({ metadata }) => metadata.relatedDocsPath === `bsv/${TOPIC}`);
const examples = new Map(readDocExamples("bsv", TOPIC).map((example) => [example.id, example]));
const expectedFiles = Object.fromEntries(relatedProblems.map((problem) => [
  problem.id,
  examples.get(problem.metadata.relatedExampleId)?.files.at(-1)?.name,
]));
const harness = createRenderedNext("practice-docs-navigation");
const evaluate = (expression) => harness.evaluate(expression);

async function navigate(locale, width) {
  await harness.navigate(`/docs/${locale}/bsv/${TOPIC}`, {
    width,
    ready: `document.querySelector("article") !== null && document.querySelector("footer") !== null && document.documentElement.lang === ${JSON.stringify(locale)}`,
  });
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("Docs locale boundary rejects unknown locale and renders localized chrome", async () => {
  // Given
  await navigate("ko", 375);

  // When
  const localized = await evaluate(`(() => ({
    lang: document.documentElement.lang,
    internalHrefs: [...document.querySelectorAll('main a[href^="/docs/"]')].map((link) => link.getAttribute('href')),
    footerLinks: [...document.querySelectorAll('footer a[href]')].map((link) => link.getAttribute('href')),
  }))()`);
  const invalidStatus = await evaluate(`fetch('/docs/fr/bsv/${TOPIC}').then((response) => response.status)`);

  // Then
  assert.equal(localized.lang, "ko");
  assert.equal(localized.internalHrefs.every((href) => href.startsWith("/docs/ko/")), true);
  assert.equal(localized.footerLinks.every((href) => href.startsWith("/ko/")), true);
  assert.equal(invalidStatus, 404);
});

test("Docs groups Practice callouts after each exact mapped example", async () => {
  // Given
  await navigate("en", 1280);

  // When
  const callouts = await evaluate(`[...document.querySelectorAll('li[id^="practice-"]')].map((item) => ({
    id: item.querySelector('a').getAttribute('href').split('/').slice(-2).join('/'),
    file: item.closest('section').previousElementSibling.querySelector('figcaption span').textContent,
    linkText: item.querySelector('a').textContent.trim(),
    section: [...item.closest('article').querySelectorAll('section')].indexOf(item.closest('section')),
  }))`);

  // Then
  assert.equal(callouts.length, relatedProblems.length);
  assert.deepEqual(Object.fromEntries(callouts.map(({ id, file }) => [id, file])), expectedFiles);
  assert.equal(callouts.every(({ linkText }) => linkText.length > 0), true);
  assert.equal(new Set(callouts.map(({ section }) => section)).size, new Set(relatedProblems.map(({ metadata }) => metadata.relatedExampleId)).size);
});

test("rendered Docs sequence follows rail order in each responsive surface", async () => {
  for (const width of [375, 768, 1280]) {
    // Given / When
    await navigate("en", width);
    const state = await evaluate(`(() => {
      const articleSequence = [...document.querySelectorAll('article nav')].at(-1);
      const compact = document.querySelector('[data-doc-adjacent-navigation]');
      const rail = document.querySelector('main aside nav');
      const railLinks = [...rail.querySelectorAll('a')];
      const current = railLinks.findIndex((link) => link.getAttribute('aria-current') === 'page');
      const expected = [railLinks[current - 1], railLinks[current + 1]].filter(Boolean).map((link) => link.getAttribute('href'));
      return {
        expected,
        article: [...articleSequence.querySelectorAll('a')].map((link) => link.getAttribute('href')),
        compact: compact?.getClientRects().length ? [...compact.querySelectorAll('a')].map((link) => link.getAttribute('href')) : null,
        railCurrent: rail.getClientRects().length ? rail.querySelectorAll('[aria-current="page"]').length : null,
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    })()`);

    // Then
    assert.deepEqual(state.article, state.expected);
    assert.deepEqual(state.compact, width < 1024 ? state.expected : null);
    assert.equal(state.railCurrent, width >= 1024 ? 1 : null);
    assert.equal(state.pageOverflow, false);
  }
});
