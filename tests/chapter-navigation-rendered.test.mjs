/**
 * The chapter's table of contents in a real browser: one list of chapters at
 * every width, the current chapter and section marked, previous/next derived
 * from the same order, and a rail the reader can fold away to give code and
 * waveforms the width.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { parse } from "yaml";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const course = parse(readFileSync(join(ROOT, "learn/bsv/course.yaml"), "utf8"));
const chapters = course.parts.flatMap((part) => part.chapters);
const CURRENT = chapters[Math.floor(chapters.length / 2)];
const harness = createRenderedNext("chapter-navigation");

const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);
const href = (id) => `/learn/en/bsv/${id}`;

async function navigate(width = 375, chapter = CURRENT) {
  await harness.navigate(href(chapter), {
    width,
    ready: `(() => { const trigger = document.querySelector("[data-chapter-disclosure] button"); if (!trigger || !document.querySelector("next-route-announcer")?.shadowRoot) return false; const key = Object.keys(trigger).find((item) => item.startsWith("__reactProps$")); return key && typeof trigger[key]?.onClick === "function"; })()`,
  });
  if (await evaluate(`document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-expanded") === "true"`)) {
    await evaluate(`document.querySelector("[data-chapter-disclosure] button").click()`);
    await waitFor(`document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-expanded") === "false"`);
  }
}

async function clickTrigger() {
  const interaction = await evaluate(`(() => {
    const button = document.querySelector("[data-chapter-disclosure] button");
    let clicked = false; button.addEventListener("click", () => { clicked = true; }, { once: true }); button.click();
    return { clicked, disabled: button.disabled, inert: button.inert };
  })()`);
  assert.deepEqual(interaction, { clicked: true, disabled: false, inert: false });
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("rendered chapter navigation exposes complete responsive structure", async () => {
  // Given the same chapter at mobile and desktop widths
  await navigate(375);
  const mobile = await evaluate(`(() => {
    const disclosure = document.querySelector("[data-chapter-disclosure]");
    const adjacent = document.querySelector("[data-chapter-adjacent]");
    const trigger = disclosure.querySelector("button");
    const panel = document.getElementById(trigger.getAttribute("aria-controls"));
    const sequence = document.querySelector("[data-chapter-sequence]");
    return {
      disclosureVisible: disclosure.getClientRects().length > 0,
      adjacentHrefs: [...adjacent.querySelectorAll("a")].map((link) => link.getAttribute("href")),
      sequenceHrefs: [...sequence.querySelectorAll("a")].map((link) => link.getAttribute("href")),
      expanded: trigger.getAttribute("aria-expanded"), panelHidden: panel.hidden,
      current: panel.querySelectorAll('[aria-current="page"]').length,
    };
  })()`);
  const position = chapters.indexOf(CURRENT);
  const expected = [chapters[position - 1], chapters[position + 1]].filter(Boolean).map(href);

  // When navigation structure is observed rather than source spellings
  // Then compact and terminal links share the course order and the panel starts closed
  assert.deepEqual(mobile, {
    disclosureVisible: true, adjacentHrefs: expected, sequenceHrefs: expected,
    expanded: "false", panelHidden: true, current: 1,
  });

  await navigate(1280);
  const desktop = await evaluate(`(() => {
    const rail = document.querySelector("[data-chapter-toc]");
    const nav = rail.querySelector("nav");
    return {
      disclosureVisible: document.querySelector("[data-chapter-disclosure]").getClientRects().length > 0,
      railVisible: rail.getClientRects().length > 0,
      state: rail.getAttribute("data-toc-state"),
      links: [...nav.querySelectorAll("[data-toc-chapter]")].map((link) => link.getAttribute("href")),
      current: nav.querySelectorAll('[aria-current="page"]').length,
      sections: nav.querySelectorAll("[data-toc-sections] a").length,
      sticky: getComputedStyle(rail.firstElementChild).position,
    };
  })()`);
  assert.equal(desktop.disclosureVisible, false);
  assert.equal(desktop.railVisible, true);
  assert.equal(desktop.state, "open");
  assert.deepEqual(desktop.links, chapters.map(href));
  assert.equal(desktop.current, 1);
  assert.ok(desktop.sections > 0, "the current chapter lists no sections");
  assert.equal(desktop.sticky, "sticky");
});

test("panel visibility follows trigger state without an always-visible regression", async () => {
  await navigate();
  await clickTrigger();
  await waitFor(`document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-expanded") === "true"`);
  assert.deepEqual(
    await evaluate(`(() => { const button = document.querySelector("[data-chapter-disclosure] button"); const panel = document.getElementById(button.getAttribute("aria-controls")); return { hidden: panel.hidden, display: getComputedStyle(panel).display }; })()`),
    { hidden: false, display: "block" }
  );

  await clickTrigger();
  await waitFor(`document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-expanded") === "false"`);
  assert.equal(
    await evaluate(`document.getElementById(document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-controls")).hidden`),
    true
  );
});

test("Escape closes the disclosure and restores trigger focus", async () => {
  await navigate();
  await clickTrigger();
  await waitFor(`document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-expanded") === "true"`);
  await evaluate(`document.querySelector("[data-chapter-disclosure] [data-toc-chapter]").focus()`);
  await harness.key("Escape");
  await waitFor(`document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-expanded") === "false"`);
  assert.equal(
    await evaluate(`document.activeElement === document.querySelector("[data-chapter-disclosure] button")`),
    true
  );
});

test("open chapter list remains in document flow without internal scroll ownership", async () => {
  await navigate();
  await clickTrigger();
  await waitFor(`document.querySelector("[data-chapter-disclosure] button").getAttribute("aria-expanded") === "true"`);
  const panel = await evaluate(`(() => { const button = document.querySelector("[data-chapter-disclosure] button"); const node = document.getElementById(button.getAttribute("aria-controls")); const style = getComputedStyle(node); return { overflowY: style.overflowY, maxHeight: style.maxHeight, clientHeight: node.clientHeight, scrollHeight: node.scrollHeight }; })()`);
  assert.equal(panel.overflowY, "visible");
  assert.equal(panel.maxHeight, "none");
  assert.equal(panel.clientHeight, panel.scrollHeight);
});

test("the desktop rail folds away and stays folded on the next chapter", async () => {
  await navigate(1280);
  await evaluate(`document.querySelector("[data-chapter-toc] [data-toc-toggle]").click()`);
  await waitFor(`document.querySelector("[data-chapter-toc]").getAttribute("data-toc-state") === "closed"`);
  const folded = await evaluate(`(() => {
    const rail = document.querySelector("[data-chapter-toc]");
    const nav = rail.querySelector("nav");
    return { navHidden: nav.hidden, width: rail.getBoundingClientRect().width, label: rail.querySelector("[data-toc-toggle]").getAttribute("aria-expanded") };
  })()`);
  assert.equal(folded.navHidden, true);
  assert.equal(folded.label, "false");
  assert.ok(folded.width < 80, `folded rail is ${folded.width}px wide`);

  // The fold is a reader preference, so it survives moving to another chapter.
  await navigate(1280, chapters[chapters.indexOf(CURRENT) + 1]);
  assert.equal(await evaluate(`document.querySelector("[data-chapter-toc]").getAttribute("data-toc-state")`), "closed");

  await evaluate(`document.querySelector("[data-chapter-toc] [data-toc-toggle]").click()`);
  await waitFor(`document.querySelector("[data-chapter-toc]").getAttribute("data-toc-state") === "open"`);
});
