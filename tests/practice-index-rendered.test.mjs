import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { problemHome } from "../lib/learn.ts";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const PROGRESS = "code0hdl:practice-progress:v1";
const DRAFTS = "code0hdl:practice-drafts:v1";
const FIRST = "first-steps/intro-counter";
const SECOND = "first-steps/guarded-counter";
const THIRD = "first-steps/rule-order";
// A Practice group is the chapter that teaches it, so the heading id is the chapter id.
const FIRST_GROUP_HEADING = `${problemHome("bsv", FIRST).id}-heading`;
const harness = createRenderedNext("practice-index");
const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);

async function navigate() {
  await harness.navigate("/practice/en/bsv", {
    width: 375,
    ready: `document.querySelector('a[href$="${FIRST}"]') !== null && Object.keys(document.querySelector('a[href$="${FIRST}"]')).some((key) => key.startsWith("__reactProps$"))`,
  });
}

function browserState(progress, drafts, eventType, storageKey = null) {
  return evaluate(`(() => {
    localStorage.setItem(${JSON.stringify(PROGRESS)}, ${JSON.stringify(JSON.stringify(progress))});
    localStorage.setItem(${JSON.stringify(DRAFTS)}, ${JSON.stringify(JSON.stringify(drafts))});
    window.dispatchEvent(${eventType === "storage"
      ? `new StorageEvent("storage", { key: ${JSON.stringify(storageKey)} })`
      : `new CustomEvent(${JSON.stringify(eventType)})`});
  })()`);
}

function snapshot() {
  return evaluate(`(() => {
    const link = document.querySelector("[data-practice-continue]");
    const row = (id) => document.querySelector('a[data-curriculum-number]:not([data-practice-continue])[href$="' + id + '"]');
    const first = row(${JSON.stringify(FIRST)});
    return {
      count: document.querySelectorAll("[data-practice-continue]").length,
      href: link?.getAttribute("href") ?? null,
      text: link?.innerText ?? "",
      number: link?.dataset.curriculumNumber ?? null,
      title: link?.querySelector("[data-practice-title]")?.textContent ?? null,
      group: link?.querySelector("[data-practice-group]")?.textContent ?? null,
      firstNumber: first?.dataset.curriculumNumber ?? null,
      firstTitle: first?.querySelector("[data-practice-title]")?.textContent ?? null,
      statuses: [${JSON.stringify(FIRST)}, ${JSON.stringify(SECOND)}, ${JSON.stringify(THIRD)}].map((id) => ({
        id, kind: row(id)?.querySelector("[data-practice-status]")?.dataset.practiceStatus ?? null,
        text: row(id)?.querySelector("[data-practice-status]")?.textContent.trim() ?? "",
      })),
    };
  })()`);
}

before(async () => {
  await harness.start();
  await harness.viewport(375);
}, { timeout: 60_000 });
after(() => harness.close());

test("hydrated continuity follows canonical progress, draft, event, and storage precedence", async () => {
  await navigate();
  assert.equal((await snapshot()).count, 0);

  await browserState({ [FIRST]: { status: "attempted", attempts: 1 } }, {}, "code0hdl:practice-progress");
  await waitFor(`document.querySelector("[data-practice-continue]")?.getAttribute("href").endsWith(${JSON.stringify(FIRST)})`);
  let state = await snapshot();
  const inProgress = state.statuses.find(({ id }) => id === FIRST);
  assert.equal(inProgress.kind, "in-progress");
  assert.notEqual(inProgress.text, "");
  assert.equal(state.number, state.firstNumber);
  assert.equal(state.title, state.firstTitle);
  assert.equal(state.group, await evaluate(`document.getElementById(${JSON.stringify(FIRST_GROUP_HEADING)}).textContent`));
  const accessible = await harness.accessibleName(`a[data-curriculum-number]:not([data-practice-continue])[href$="${FIRST}"]`, "link");
  assert.equal(accessible.includes(inProgress.text), true);
  for (const value of [state.number, state.title, state.group]) assert.equal(state.text.includes(value), true);

  await browserState({}, { [SECOND]: "edited" }, "code0hdl:practice-draft-change");
  await waitFor(`document.querySelector("[data-practice-continue]")?.getAttribute("href").endsWith(${JSON.stringify(SECOND)})`);
  await browserState({}, { [THIRD]: "" }, "code0hdl:practice-draft-change");
  await waitFor(`document.querySelector("[data-practice-continue]")?.getAttribute("href").endsWith(${JSON.stringify(THIRD)})`);

  await browserState({ [SECOND]: { status: "solved", attempts: 2 } }, { [SECOND]: "edited" }, "code0hdl:practice-progress");
  await waitFor(`!document.querySelector("[data-practice-continue]") && document.querySelector('a[href$="${SECOND}"] [data-practice-status="solved"]')`);
  state = await snapshot();
  assert.equal(state.statuses.find(({ id }) => id === SECOND).kind, "solved");

  await browserState({ [THIRD]: { status: "attempted", attempts: 1 } }, { [SECOND]: "edited" }, "storage", DRAFTS);
  await waitFor(`document.querySelector("[data-practice-continue]")?.getAttribute("href").endsWith(${JSON.stringify(SECOND)})`);
  assert.equal((await snapshot()).count, 1);

  await evaluate(`localStorage.setItem(${JSON.stringify(PROGRESS)}, "{"); localStorage.setItem(${JSON.stringify(DRAFTS)}, "{"); window.dispatchEvent(new StorageEvent("storage", { key: ${JSON.stringify(PROGRESS)} }));`);
  await waitFor(`!document.querySelector("[data-practice-continue]")`);
  await evaluate(`localStorage.setItem(${JSON.stringify(DRAFTS)}, JSON.stringify({ ${JSON.stringify(FIRST)}: "edited" })); window.dispatchEvent(new StorageEvent("storage", { key: "unrelated" }));`);
  assert.equal((await snapshot()).count, 0);
  await evaluate(`window.dispatchEvent(new StorageEvent("storage", { key: ${JSON.stringify(DRAFTS)} }));`);
  await waitFor(`document.querySelector("[data-practice-continue]")?.getAttribute("href").endsWith(${JSON.stringify(FIRST)})`);
});

test("native chapter jump stays closed by default, focuses targets, and uses normal-flow columns", async () => {
  await navigate();
  await evaluate(`localStorage.clear(); window.dispatchEvent(new CustomEvent("code0hdl:practice-progress")); window.dispatchEvent(new CustomEvent("code0hdl:practice-draft-change"));`);
  await waitFor(`!document.querySelector("[data-practice-continue]")`);
  const initial = await evaluate(`(() => { const details = document.querySelector("[data-practice-chapter-jump]"); const firstGroup = document.querySelector("section[id]"); return { open: details.open, continueCount: document.querySelectorAll("[data-practice-continue]").length, detailsBeforeGroups: details.compareDocumentPosition(firstGroup) & Node.DOCUMENT_POSITION_FOLLOWING ? true : false }; })()`);
  assert.deepEqual(initial, { open: false, continueCount: 0, detailsBeforeGroups: true });

  await evaluate(`document.querySelector("[data-practice-chapter-jump] summary").click(); document.querySelector("[data-practice-chapter-jump] a").click();`);
  await waitFor(`location.hash.length > 1 && document.activeElement.id === location.hash.slice(1)`);
  assert.equal(await evaluate(`document.querySelector("[data-practice-chapter-jump]").open`), true);
  for (const [width, columns] of [[375, 1], [768, 2], [1280, 4]]) {
    await harness.viewport(width);
    const layout = await evaluate(`(() => { const nav = document.querySelector("[data-practice-chapter-jump] nav"); const style = getComputedStyle(nav); return { columns: style.gridTemplateColumns.split(" ").filter(Boolean).length, overflowY: style.overflowY, pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }; })()`);
    assert.deepEqual(layout, { columns, overflowY: "visible", pageOverflow: false });
  }
});
