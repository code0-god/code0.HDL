import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const LANGUAGES = ["bsv", "verilog", "chisel"];
const harness = createRenderedNext("header-navigation");

function topics(language) {
  return readdirSync(join(ROOT, "docs", language), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(ROOT, "docs", language, entry.name, "en.mdx")))
    .map((entry) => ({
      slug: entry.name,
      order: Number(readFileSync(join(ROOT, "docs", language, entry.name, "en.mdx"), "utf8").match(/^order:\s*(\d+)/m)?.[1]),
    }))
    .sort((left, right) => left.order - right.order || left.slug.localeCompare(right.slug))
    .map(({ slug }) => slug);
}

const expectedHrefs = LANGUAGES.flatMap((language) => topics(language).map((topic) => `/docs/en/${language}/${topic}`));
const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);

async function navigate(path = "/docs/en/bsv/introduction", width = 375) {
  await harness.navigate(path, {
    width,
    ready: `(() => { const trigger = document.querySelector("[data-hdl-trigger]"); if (!trigger || !document.querySelector("next-route-announcer")?.shadowRoot) return false; const key = Object.keys(trigger).find((item) => item.startsWith("__reactProps$")); return key && typeof trigger[key]?.onClick === "function"; })()`, 
  });
  if (await evaluate(`document.querySelector("[data-hdl-trigger]").getAttribute("aria-expanded") === "true"`)) {
    await evaluate(`document.querySelector("[data-hdl-trigger]").click()`);
    await waitFor(`document.querySelector("[data-hdl-trigger]").getAttribute("aria-expanded") === "false"`);
  }
}

async function openMenu() {
  const clicked = await evaluate(`(() => { const trigger = document.querySelector("[data-hdl-trigger]"); let fired = false; trigger.addEventListener("click", () => { fired = true; }, { once: true }); trigger.click(); return { fired, inert: trigger.inert, disabled: trigger.disabled }; })()`);
  assert.deepEqual(clicked, { fired: true, inert: false, disabled: false });
  await waitFor(`document.querySelector("[data-hdl-trigger]").getAttribute("aria-expanded") === "true" && document.querySelector("[data-hdl-menu]")`);
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("rendered HDL menu preserves canonical inventory, semantics, hierarchy, and viewport bounds", async () => {
  await navigate();
  assert.deepEqual(await evaluate(`(() => { const trigger = document.querySelector("[data-hdl-trigger]"); const header = document.querySelector("header").getBoundingClientRect(); const bar = document.querySelector("[data-chrome-width]").getBoundingClientRect(); return { expanded: trigger.getAttribute("aria-expanded"), popup: trigger.getAttribute("aria-haspopup"), headerHeight: header.height, barHeight: bar.height, barTop: bar.top }; })()`), {
    expanded: "false", popup: "true", headerHeight: 57, barHeight: 56, barTop: 0,
  });

  await openMenu();
  assert.deepEqual(await evaluate(`[...document.querySelectorAll("[data-hdl-topic]")].map((link) => link.getAttribute("href"))`), expectedHrefs);
  assert.deepEqual(await evaluate(`[...document.querySelectorAll("[data-hdl-language]")].map((node) => node.dataset.hdlLanguage)`), LANGUAGES);
  assert.equal(await evaluate(`document.querySelectorAll('[data-hdl-topic][aria-current="page"]').length`), 1);
  for (const width of [375, 768, 1280]) {
    await harness.viewport(width);
    const layout = await evaluate(`(() => { const menu = document.querySelector("[data-hdl-menu]").getBoundingClientRect(); const primary = document.querySelector('[data-hdl-pane="primary"]').getBoundingClientRect(); const references = document.querySelector('[data-hdl-pane="references"]').getBoundingClientRect(); const columns = getComputedStyle(document.querySelector('[data-hdl-language="bsv"] ul')).gridTemplateColumns.split(" ").filter(Boolean).length; return { bounded: menu.left >= 0 && menu.right <= innerWidth, primaryBefore: primary.top <= references.top, stacked: references.top >= primary.bottom - 1, primaryWider: primary.width > references.width, columns, overflow: document.documentElement.scrollWidth > innerWidth }; })()`);
    assert.deepEqual(layout, {
      bounded: true, primaryBefore: true, stacked: width === 375,
      primaryWider: width !== 375, columns: width === 375 ? 1 : 2, overflow: false,
    });
  }
});

test("Escape closes the HDL menu and restores trigger focus", async () => {
  await navigate();
  await openMenu();
  await evaluate(`document.querySelector("[data-hdl-topic]").focus()`);
  await harness.key("Escape");
  await waitFor(`document.querySelector("[data-hdl-trigger]").getAttribute("aria-expanded") === "false"`);
  assert.equal(await evaluate(`document.activeElement === document.querySelector("[data-hdl-trigger]")`), true);
  assert.equal(await evaluate(`document.querySelector("header").getBoundingClientRect().height`), 57);
});

test("outside pointer input closes the HDL menu", async () => {
  await navigate();
  await openMenu();
  await harness.mouse({ type: "mousePressed", x: 370, y: 890, button: "left", clickCount: 1 });
  await harness.mouse({ type: "mouseReleased", x: 370, y: 890, button: "left", clickCount: 1 });
  await waitFor(`document.querySelector("[data-hdl-trigger]").getAttribute("aria-expanded") === "false"`);
});

test("keyboard order starts with BSV and route navigation closes the menu", async () => {
  await navigate();
  await openMenu();
  const hrefs = await evaluate(`[...document.querySelectorAll("[data-hdl-menu] a")].map((link) => link.getAttribute("href"))`);
  assert.match(hrefs[0], /^\/docs\/en\/bsv\//);
  await evaluate(`document.querySelector("[data-hdl-menu] a").focus()`);
  for (const href of hrefs.slice(1)) {
    await harness.key("Tab");
    assert.equal(await evaluate(`document.activeElement?.getAttribute("href")`), href);
  }
  const destination = expectedHrefs.find((href) => href !== "/docs/en/bsv/introduction");
  await evaluate(`document.querySelector('[data-hdl-topic][href="${destination}"]').click()`);
  await waitFor(`location.pathname === ${JSON.stringify(destination)} && document.querySelector("[data-hdl-trigger]").getAttribute("aria-expanded") === "false"`);
});
