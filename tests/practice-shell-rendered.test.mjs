import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { groupPracticeProblems } from "../lib/practice.ts";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const FIRST = "first-steps/intro-counter";
const SECOND = "first-steps/guarded-counter";
const expectedGroups = groupPracticeProblems("en").filter(({ problems }) => problems.length > 0).length;
const harness = createRenderedNext("practice-shell");
const evaluate = (expression) => harness.evaluate(expression);

async function detail(locale, width = 1280, id = FIRST) {
  await harness.navigate(`/practice/${locale}/bsv/${id}`, {
    width,
    ready: `document.querySelector("[data-practice-workspace]") !== null && document.querySelector(".cm-editor") !== null`,
  });
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("detail shell gives desktop rail bounded scroll while the page remains root scroll owner", async () => {
  // Given
  await detail("en");
  await harness.viewport(1280, 400);

  // When
  const desktop = await evaluate(`(() => {
    const rail = document.querySelector('aside nav');
    const root = document.querySelector('main');
    const rootBefore = root.scrollTop;
    root.scrollTop = 300;
    const style = getComputedStyle(rail);
    return {
      groupCount: rail.querySelectorAll(':scope > div > section').length,
      overflowY: style.overflowY,
      railBounded: rail.scrollHeight > rail.clientHeight && rail.clientHeight <= innerHeight,
      rootScrolled: root.scrollTop > rootBefore,
      documentOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  })()`);

  // Then
  assert.deepEqual(desktop, {
    groupCount: expectedGroups,
    overflowY: "auto",
    railBounded: true,
    rootScrolled: true,
    documentOverflow: false,
  });

  await detail("en", 768);
  const stacked = await evaluate(`(() => {
    const rail = document.querySelector('aside nav');
    const aside = rail.closest('aside').getBoundingClientRect();
    const workspace = document.querySelector('[data-practice-workspace]').getBoundingClientRect();
    return { overflowY: getComputedStyle(rail).overflowY, railAfterWorkspace: aside.top >= workspace.bottom };
  })()`);
  assert.deepEqual(stacked, { overflowY: "visible", railAfterWorkspace: true });
});

test("detail chrome is full width while the Practice index stays contained", async () => {
  // Given
  await detail("en", 1280);

  // When
  const detailWidths = await evaluate(`[document.querySelector('header [data-chrome-width]').dataset.chromeWidth, document.querySelector('footer [data-chrome-width]').dataset.chromeWidth]`);
  await harness.navigate("/practice/en/bsv", { width: 1280, ready: `document.querySelector("[data-practice-chapter-jump]") !== null` });
  const index = await evaluate(`({
    widths: [document.querySelector('header [data-chrome-width]').dataset.chromeWidth, document.querySelector('footer [data-chrome-width]').dataset.chromeWidth],
    renderedGroups: document.querySelectorAll('main section[id]').length,
    jumpTargets: document.querySelectorAll('[data-practice-chapter-jump] a').length,
  })`);

  // Then
  assert.deepEqual(detailWidths, ["full", "full"]);
  assert.deepEqual(index.widths, ["contained", "contained"]);
  assert.equal(index.renderedGroups, expectedGroups);
  assert.equal(index.jumpTargets, expectedGroups);
});

test("sticky toolbar remains pinned during root scrolling without becoming a scroll owner", async () => {
  // Given
  await detail("en", 1280, "types/bit-width");
  await harness.viewport(1280, 400);

  // When
  const state = await evaluate(`(() => {
    const root = document.querySelector('main');
    const workspace = document.querySelector('[data-practice-workspace]');
    const toolbar = document.querySelector('[data-practice-toolbar]');
    root.scrollTop += workspace.getBoundingClientRect().top - root.getBoundingClientRect().top + 80;
    const toolbarStyle = getComputedStyle(toolbar);
    const shellStyle = getComputedStyle(workspace);
    return {
      position: toolbarStyle.position,
      top: Math.round(toolbar.getBoundingClientRect().top - root.getBoundingClientRect().top),
      shellOverflowY: shellStyle.overflowY,
      rootScrolled: root.scrollTop > 0,
    };
  })()`);

  // Then
  assert.deepEqual(state, { position: "sticky", top: 0, shellOverflowY: "clip", rootScrolled: true });
});

test("localized detail wraps Korean without horizontal overflow and owns one canonical sequence", async () => {
  for (const width of [375, 768, 1280]) {
    // Given / When
    await detail("ko", width, SECOND);
    const state = await evaluate(`(() => {
      const article = document.querySelector('#practice-problem-article');
      const split = document.querySelector('[data-width-resize="practice"]').parentElement;
      const navs = [...split.querySelectorAll('nav')].filter((nav) => nav.querySelector('a[href*="/practice/ko/bsv/"]'));
      const nav = navs[0];
      const workspace = document.querySelector('[data-practice-workspace]');
      return {
        wordBreak: getComputedStyle(article).wordBreak,
        gutterColor: getComputedStyle(document.querySelector('.cm-gutters')).color,
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        sequenceCount: navs.length,
        links: [...nav.querySelectorAll('a')].map((link) => link.getAttribute('href')),
        beforeWorkspace: nav.compareDocumentPosition(workspace) & Node.DOCUMENT_POSITION_FOLLOWING ? true : false,
      };
    })()`);

    // Then
    assert.equal(state.wordBreak, "keep-all");
    assert.equal(state.gutterColor, "rgb(139, 149, 161)");
    assert.equal(state.pageOverflow, false);
    assert.equal(state.sequenceCount, 1);
    assert.deepEqual(state.links, [
      "/practice/ko/bsv/first-steps/intro-counter",
      "/practice/ko/bsv/first-steps/rule-order",
    ]);
    assert.equal(state.beforeWorkspace, true);
  }
});

test("rail restores tab-scoped scroll state while keeping the current problem visible", async () => {
  // Given
  await detail("en", 1280);
  await evaluate(`sessionStorage.setItem("code0hdl:practice-rail-scroll:v1", "320")`);

  // When
  await detail("en", 1280, SECOND);
  const state = await evaluate(`(() => {
    const rail = document.querySelector('aside nav');
    const current = rail.querySelector('[aria-current="page"]');
    const railRect = rail.getBoundingClientRect();
    const currentRect = current.getBoundingClientRect();
    return {
      stored: Number(sessionStorage.getItem("code0hdl:practice-rail-scroll:v1")),
      scrollTop: rail.scrollTop,
      currentVisible: currentRect.top >= railRect.top && currentRect.bottom <= railRect.bottom,
    };
  })()`);

  // Then
  assert.equal(state.scrollTop, state.stored);
  assert.equal(state.currentVisible, true);
  assert.ok(state.stored >= 0);
});
