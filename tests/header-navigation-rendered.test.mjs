import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const LANGUAGES = ["bsv", "verilog", "chisel"];
const harness = createRenderedNext("header-navigation");

function firstTopic(language) {
  return readdirSync(join(ROOT, "docs", language), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(ROOT, "docs", language, entry.name, "en.mdx")))
    .map((entry) => ({
      slug: entry.name,
      order: Number(readFileSync(join(ROOT, "docs", language, entry.name, "en.mdx"), "utf8").match(/^order:\s*(\d+)/m)?.[1] ?? Infinity),
    }))
    .sort((left, right) => left.order - right.order || left.slug.localeCompare(right.slug))[0].slug;
}

// Learn and the HDL tabs land on a course overview; the first chapter is one click further.
const learnHref = (locale, language) => `/docs/${locale}/${language}`;
const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);

const TABS_READY = `(() => { const tab = document.querySelector("[data-hdl-tab]"); if (!tab || !document.querySelector("next-route-announcer")?.shadowRoot) return false; const key = Object.keys(tab).find((item) => item.startsWith("__reactProps$")); return key && typeof tab[key]?.onClick === "function"; })()`;

async function navigate(path, width = 375) {
  await harness.navigate(path, { width, ready: TABS_READY });
}

const headerState = `(() => {
  const tabs = [...document.querySelectorAll("[data-hdl-tab]")];
  const nav = document.querySelector("[data-hdl-tabs]").getBoundingClientRect();
  const wordmark = document.querySelector("header a[href='/']").getBoundingClientRect();
  const site = [...document.querySelectorAll("header nav")].find((node) => !node.hasAttribute("data-hdl-tabs"));
  const widths = tabs.map((tab) => tab.getBoundingClientRect().width);
  return {
    order: tabs.map((tab) => tab.dataset.hdlTab),
    current: tabs.filter((tab) => tab.getAttribute("aria-current") === "true").map((tab) => tab.dataset.hdlTab),
    hrefs: tabs.map((tab) => tab.getAttribute("href")),
    labelsFit: tabs.every((tab) => tab.scrollWidth <= tab.clientWidth),
    siteLinks: [...site.querySelectorAll("a")].map((link) => link.getAttribute("href")),
    secondRow: nav.top >= wordmark.bottom - 1,
    equalTabs: Math.max(...widths) - Math.min(...widths) <= 1,
    headerHeight: document.querySelector("header").getBoundingClientRect().height,
    bounded: nav.left >= 0 && nav.right <= innerWidth,
    overflow: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("HDL tabs present three equal languages and follow the docs route", async () => {
  for (const width of [375, 768, 1280]) {
    await navigate(learnHref("en", "chisel"), width);
    const state = await evaluate(headerState);
    assert.deepEqual(state.order, LANGUAGES);
    assert.deepEqual(state.current, ["chisel"]);
    assert.deepEqual(state.hrefs, LANGUAGES.map((language) => learnHref("en", language)));
    assert.deepEqual(state.siteLinks, [learnHref("en", "chisel"), "/practice/en/chisel"]);
    assert.equal(state.labelsFit, true, `labels clip at ${width}px`);
    assert.equal(state.bounded, true);
    assert.equal(state.overflow, false);
    if (width === 375) {
      assert.equal(state.secondRow, true, "tabs take their own row at 375px");
      assert.equal(state.equalTabs, true);
    } else {
      assert.equal(state.secondRow, false, `tabs share the bar at ${width}px`);
      assert.equal(state.headerHeight, 57);
    }
  }
});

test("HDL tabs keep the reader in Practice and Korean labels stay whole at 375px", async () => {
  await navigate("/practice/ko/verilog", 375);
  const state = await evaluate(headerState);
  assert.deepEqual(state.current, ["verilog"]);
  assert.deepEqual(state.hrefs, LANGUAGES.map((language) => `/practice/ko/${language}`));
  assert.deepEqual(state.siteLinks, [learnHref("ko", "verilog"), "/practice/ko/verilog"]);
  assert.equal(state.labelsFit, true);
  assert.equal(state.overflow, false);
  assert.equal(
    await evaluate(`[...document.querySelectorAll("header nav:not([data-hdl-tabs]) a")].every((link) => link.scrollWidth <= link.clientWidth)`),
    true
  );
});

test("a first visit selects no HDL anywhere on the home page", async () => {
  await navigate("/", 1280);
  assert.deepEqual(
    await evaluate(`({
      tabs: document.querySelectorAll('[data-hdl-tab][aria-current="true"]').length,
      demo: document.querySelectorAll('[data-home-demo-language][aria-selected="true"]').length,
      neutral: document.querySelector("[data-home-demo-neutral]") !== null,
      start: document.querySelector("[data-home-start]").getAttribute("href"),
      learn: [...document.querySelectorAll("header nav")].find((node) => !node.hasAttribute("data-hdl-tabs")).querySelector("a").getAttribute("href"),
      courses: [...document.querySelectorAll("#home-tracks [data-course-action]")].map((link) => link.getAttribute("href")),
    })`),
    { tabs: 0, demo: 0, neutral: true, start: "#home-tracks", learn: "/docs/en", courses: LANGUAGES.map((language) => learnHref("en", language)) }
  );
});

test("a chosen HDL carries to the home page demo and header, not to the neutral actions", async () => {
  await navigate(learnHref("en", "bsv"), 1280);
  await evaluate(`document.querySelector('[data-hdl-tab="verilog"]').click()`);
  await waitFor(`location.pathname === ${JSON.stringify(learnHref("en", "verilog"))}`);
  await evaluate(`document.querySelector("header a[href='/']").click()`);
  await waitFor(`location.pathname === "/" && document.querySelector('[data-home-demo-language][aria-selected="true"]')`);
  assert.deepEqual(
    await evaluate(`({
      demo: document.querySelector('[data-home-demo-language][aria-selected="true"]').dataset.homeDemoLanguage,
      start: document.querySelector("[data-home-start]").getAttribute("href"),
      tab: document.querySelector('[data-hdl-tab][aria-current="true"]').dataset.hdlTab,
    })`),
    { demo: "verilog", start: "#home-tracks", tab: "verilog" }
  );

  await evaluate(`document.querySelector('[data-home-demo-language="chisel"]').click()`);
  await waitFor(`document.querySelector('[data-hdl-tab][aria-current="true"]')?.dataset.hdlTab === "chisel"`);
  assert.equal(await evaluate(`document.cookie.includes("hdl=chisel")`), true);
});

test("keyboard order runs wordmark, HDL tabs, then Learn and Practice", async () => {
  await navigate(learnHref("en", "bsv"), 1280);
  await evaluate(`document.querySelector("header a[href='/']").focus()`);
  const expected = [
    ...LANGUAGES.map((language) => learnHref("en", language)),
    learnHref("en", "bsv"),
    "/practice/en/bsv",
  ];
  for (const href of expected) {
    await harness.key("Tab");
    assert.equal(await evaluate(`document.activeElement?.getAttribute("href")`), href);
  }
});
