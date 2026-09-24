import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const CURRENT = "variable-declarations-and-statements";
const topics = readdirSync(join(ROOT, "docs/bsv"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(ROOT, "docs/bsv", entry.name, "en.mdx")))
  .map((entry) => ({
    slug: entry.name,
    order: Number(readFileSync(join(ROOT, "docs/bsv", entry.name, "en.mdx"), "utf8").match(/^order:\s*(\d+)/m)?.[1]),
  }))
  .sort((left, right) => left.order - right.order || left.slug.localeCompare(right.slug));
const harness = createRenderedNext("docs-navigation");

const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);

async function navigate(width = 375, topic = CURRENT) {
  await harness.navigate(`/docs/en/bsv/${topic}`, {
    width,
    ready: `(() => { const trigger = document.querySelector("[data-doc-disclosure] button"); if (!trigger || !document.querySelector("next-route-announcer")?.shadowRoot) return false; const key = Object.keys(trigger).find((item) => item.startsWith("__reactProps$")); return key && typeof trigger[key]?.onClick === "function"; })()`,
  });
  if (await evaluate(`document.querySelector("[data-doc-disclosure] button").getAttribute("aria-expanded") === "true"`)) {
    await evaluate(`document.querySelector("[data-doc-disclosure] button").click()`);
    await waitFor(`document.querySelector("[data-doc-disclosure] button").getAttribute("aria-expanded") === "false"`);
  }
}

async function clickTrigger() {
  const interaction = await evaluate(`(() => {
    const button = document.querySelector("[data-doc-disclosure] button");
    let clicked = false; button.addEventListener("click", () => { clicked = true; }, { once: true }); button.click();
    return { clicked, disabled: button.disabled, inert: button.inert };
  })()`);
  assert.deepEqual(interaction, { clicked: true, disabled: false, inert: false });
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("rendered docs navigation exposes complete responsive chapter and sequence structure", async () => {
  // Given the same chapter at mobile and desktop widths
  await navigate(375);
  const mobile = await evaluate(`(() => {
    const disclosure = document.querySelector("[data-doc-disclosure]");
    const adjacent = document.querySelector("[data-doc-adjacent-navigation]");
    const trigger = disclosure.querySelector("button");
    const panel = document.getElementById(trigger.getAttribute("aria-controls"));
    const sequence = [...document.querySelectorAll("article nav")].at(-1);
    return {
      disclosureVisible: disclosure.getClientRects().length > 0,
      adjacentHrefs: [...adjacent.querySelectorAll("a")].map((link) => link.getAttribute("href")),
      sequenceHrefs: [...sequence.querySelectorAll("a")].map((link) => link.getAttribute("href")),
      expanded: trigger.getAttribute("aria-expanded"), panelHidden: panel.hidden,
      current: panel.querySelectorAll('[aria-current="page"]').length,
    };
  })()`);
  const position = topics.findIndex(({ slug }) => slug === CURRENT);
  const expected = [topics[position - 1]?.slug, topics[position + 1]?.slug]
    .filter(Boolean).map((slug) => `/docs/en/bsv/${slug}`);

  // When navigation structure is observed rather than source spellings
  // Then compact and terminal links share canonical order and the panel starts closed
  assert.deepEqual(mobile, {
    disclosureVisible: true, adjacentHrefs: expected, sequenceHrefs: expected,
    expanded: "false", panelHidden: true, current: 1,
  });

  await navigate(1280);
  const desktop = await evaluate(`(() => {
    const disclosure = document.querySelector("[data-doc-disclosure]");
    const rails = [...document.querySelectorAll("main aside nav")];
    const rail = rails.find((node) => getComputedStyle(node).display !== "none");
    return {
      disclosureVisible: disclosure.getClientRects().length > 0,
      links: [...rail.querySelectorAll("a")].map((link) => link.getAttribute("href")),
      current: rail.querySelectorAll('[aria-current="page"]').length,
      sticky: getComputedStyle(rail.parentElement).position,
    };
  })()`);
  assert.equal(desktop.disclosureVisible, false);
  assert.deepEqual(desktop.links, topics.map(({ slug }) => `/docs/en/bsv/${slug}`));
  assert.equal(desktop.current, 1);
  assert.equal(desktop.sticky, "sticky");
});

test("panel visibility follows trigger state without an always-visible regression", async () => {
  await navigate();
  await clickTrigger();
  await waitFor(`document.querySelector("[data-doc-disclosure] button").getAttribute("aria-expanded") === "true"`);
  assert.deepEqual(await evaluate(`(() => { const button = document.querySelector("[data-doc-disclosure] button"); const panel = document.getElementById(button.getAttribute("aria-controls")); return { hidden: panel.hidden, display: getComputedStyle(panel).display }; })()`), { hidden: false, display: "block" });

  await clickTrigger();
  await waitFor(`document.querySelector("[data-doc-disclosure] button").getAttribute("aria-expanded") === "false"`);
  assert.equal(await evaluate(`document.getElementById(document.querySelector("[data-doc-disclosure] button").getAttribute("aria-controls")).hidden`), true);
});

test("Escape closes the disclosure and restores trigger focus", async () => {
  await navigate();
  await clickTrigger();
  await waitFor(`document.querySelector("[data-doc-disclosure] button").getAttribute("aria-expanded") === "true"`);
  await evaluate(`document.querySelector("[data-doc-disclosure] a").focus()`);
  await harness.key("Escape");
  await waitFor(`document.querySelector("[data-doc-disclosure] button").getAttribute("aria-expanded") === "false"`);
  assert.equal(await evaluate(`document.activeElement === document.querySelector("[data-doc-disclosure] button")`), true);
});

test("open chapter list remains in document flow without internal scroll ownership", async () => {
  await navigate();
  await clickTrigger();
  await waitFor(`document.querySelector("[data-doc-disclosure] button").getAttribute("aria-expanded") === "true"`);
  const panel = await evaluate(`(() => { const button = document.querySelector("[data-doc-disclosure] button"); const node = document.getElementById(button.getAttribute("aria-controls")); const style = getComputedStyle(node); return { overflowY: style.overflowY, maxHeight: style.maxHeight, clientHeight: node.clientHeight, scrollHeight: node.scrollHeight }; })()`);
  assert.equal(panel.overflowY, "visible");
  assert.equal(panel.maxHeight, "none");
  assert.equal(panel.clientHeight, panel.scrollHeight);
});
