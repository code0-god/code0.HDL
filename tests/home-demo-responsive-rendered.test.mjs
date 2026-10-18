import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const EVIDENCE_FRAMES = resolve(ROOT, ".omo/evidence/task-8-frames");
const HERO_EVIDENCE = resolve(ROOT, ".omo/evidence/home-stage");
const harness = createRenderedNext("home-demo-responsive");
const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);

// The widths the hero is specified at. From SIDE_BY_SIDE the source and the
// result share one row; below it they are tabs.
const WIDTHS = [320, 768, 1024, 1440];
const SIDE_BY_SIDE = 1024;

function contrastRatio(foreground, background) {
  const channels = (color) => color.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(Number);
  const luminance = (color) => {
    const linear = channels(color).map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

// The geometry below needs an open tab, so these visits carry a choice the
// reader made earlier; a first visit opens on no language at all.
async function navigate(locale, width) {
  await harness.send("Network.setCookie", { name: "hdl", value: "bsv", url: `http://127.0.0.1:${harness.state.port}` });
  await harness.navigate("/", {
    locale,
    width,
    ready: `document.querySelector("#home-demo-result") !== null && document.querySelector(".cm-editor") !== null && Object.keys(document.querySelector("#home-demo-result")).some((key) => key.startsWith("__reactProps$"))`,
  });
}

function assertResponsiveGeometry(layout, width) {
  const tolerance = 1;
  assert.equal(layout.documentWidth, layout.viewport);
  // The panel takes the whole content width at every size.
  assert.ok(layout.shell.left >= layout.stage.left && layout.shell.right <= layout.stage.right);
  assert.ok(Math.abs(layout.shell.width - layout.stageContentWidth) <= tolerance);
  assert.ok(layout.hero.width > 0 && layout.hero.bottom <= layout.shell.top);
  // Both actions are real targets and inside the page.
  for (const action of [layout.start, layout.fundamentals]) {
    assert.ok(action.height >= 36 && action.width > 0);
    assert.ok(action.left >= 0 && action.right <= width);
  }
  assert.ok(layout.hint.width > 0 && layout.hint.height > 0);
  assert.notEqual(layout.hintText, "");
  if (width >= SIDE_BY_SIDE) {
    // Source 3/5, result 2/5, one top edge, each wide enough to read.
    assert.ok(layout.hero.height >= 120 && layout.hero.height <= 240, `hero ${layout.hero.height}px`);
    assert.equal(layout.codeTabShown, false);
    assert.ok(layout.source.width > 0 && layout.result.width > 0);
    assert.ok(layout.source.left >= layout.shell.left && layout.source.right <= layout.result.left + tolerance);
    assert.ok(layout.result.right <= layout.shell.right + tolerance);
    assert.equal(layout.source.top, layout.result.top);
    assert.ok(layout.source.width >= 560, `source ${layout.source.width}px`);
    assert.ok(layout.result.width >= 320, `result ${layout.result.width}px`);
    const share = layout.source.width / (layout.source.width + layout.result.width);
    assert.ok(share >= 0.58 && share <= 0.62, `source share ${share}`);
    assert.ok(Math.abs(layout.source.width + layout.result.width - layout.shellContentWidth) <= tolerance);
  } else {
    // Tabs: one pane at a time, each the full panel width when shown.
    assert.equal(layout.codeTabShown, true);
    const shown = [layout.source, layout.result].filter((box) => box.width > 0);
    assert.equal(shown.length, 1);
    assert.ok(shown[0].left >= layout.shell.left - tolerance && shown[0].right <= layout.shell.right + tolerance);
    assert.ok(Math.abs(shown[0].width - layout.shellContentWidth) <= tolerance);
  }
}

function demoGeometry() {
  return evaluate(`(() => {
    const shell = document.querySelector("[data-home-demo]");
    const stage = shell.parentElement.parentElement;
    const hero = document.querySelector("[data-home-hero]");
    const title = hero.querySelector("h1");
    const lead = title.nextElementSibling.querySelector("p");
    const primaryAction = document.querySelector("[data-home-start]");
    const hint = [...document.querySelectorAll("[data-home-demo-hint]")].find((node) => node.getClientRects().length > 0) ?? null;
    const codeTab = document.querySelector("#home-demo-code-tab");
    const rect = (node) => { const box = node ? node.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }; return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height }; };
    const rgb = (color) => {
      const canvas = document.createElement("canvas"); canvas.width = 1; canvas.height = 1;
      const context = canvas.getContext("2d"); context.fillStyle = color; context.fillRect(0, 0, 1, 1);
      return "rgb(" + [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(", ") + ")";
    };
    const behind = (node) => {
      for (let current = node; current; current = current.parentElement) {
        const color = getComputedStyle(current).backgroundColor;
        if (color && color !== "rgba(0, 0, 0, 0)" && color !== "transparent") return rgb(color);
      }
      return rgb("white");
    };
    return {
      stage: rect(stage), stageContentWidth: stage.clientWidth - parseFloat(getComputedStyle(stage).paddingLeft) - parseFloat(getComputedStyle(stage).paddingRight),
      shell: rect(shell), shellContentWidth: shell.clientWidth, hero: rect(hero),
      source: rect(document.querySelector("#home-demo-source")), result: rect(document.querySelector("#home-demo-result")),
      start: rect(primaryAction), fundamentals: rect(document.querySelector("[data-home-fundamentals]")),
      hint: rect(hint), hintText: hint ? hint.textContent.trim() : "",
      codeTabShown: codeTab ? codeTab.getClientRects().length > 0 : false,
      titleFontSize: Number.parseFloat(getComputedStyle(title).fontSize),
      leadColor: rgb(getComputedStyle(lead).color), leadBackground: behind(lead),
      primaryActionColor: rgb(getComputedStyle(primaryAction).color), primaryActionBackground: rgb(getComputedStyle(primaryAction).backgroundColor),
      viewport: document.documentElement.clientWidth, documentWidth: document.documentElement.scrollWidth,
    };
  })()`);
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("desktop Home hero shows title, both actions, source and result at once", async () => {
  rmSync(HERO_EVIDENCE, { recursive: true, force: true });
  mkdirSync(HERO_EVIDENCE, { recursive: true });
  await navigate("en", 1440);
  const initial = await demoGeometry();
  await harness.screenshot(resolve(HERO_EVIDENCE, "hero-1440.png"));
  assertResponsiveGeometry(initial, 1440);
  assert.ok(initial.titleFontSize >= 48);
  // The title, both actions, the source and the result all sit inside the first viewport.
  const visible = await evaluate(`(() => {
    const rect = (node) => node.getBoundingClientRect();
    return ["h1", "[data-home-start]", "[data-home-fundamentals]", "#home-demo-source", "#home-demo-result"]
      .map((selector) => rect(document.querySelector(selector)))
      .every((box) => box.top >= 0 && box.bottom <= innerHeight && box.width > 0);
  })()`);
  assert.equal(visible, true);
  await evaluate(`document.documentElement.classList.add("dark")`);
  const dark = await demoGeometry();
  assert.ok(
    contrastRatio(dark.primaryActionColor, dark.primaryActionBackground) >= 4.5,
    JSON.stringify({ color: dark.primaryActionColor, background: dark.primaryActionBackground }),
  );
  assert.ok(
    contrastRatio(dark.leadColor, dark.leadBackground) >= 4.5,
    JSON.stringify({ color: dark.leadColor, background: dark.leadBackground }),
  );
});

test("Home demo keeps localized responsive content visible and intrinsically bounded", async () => {
  rmSync(EVIDENCE_FRAMES, { recursive: true, force: true });
  mkdirSync(EVIDENCE_FRAMES, { recursive: true });
  const hints = new Set();
  for (const locale of ["en", "ko"]) {
    for (const width of WIDTHS) {
      await navigate(locale, width);
      const layout = await demoGeometry();
      assertResponsiveGeometry(layout, width);
      hints.add(layout.hintText);
      await harness.screenshot(resolve(EVIDENCE_FRAMES, `${locale}-${width}.png`));
      if (width < SIDE_BY_SIDE) {
        // The source opens first; the waveform tab swaps it for a plot that fits.
        assert.ok(layout.source.width > 0);
        await evaluate(`document.querySelector("#home-demo-waveform-tab").click()`);
        await waitFor(`document.querySelector("#home-demo-result svg")?.getClientRects().length > 0`);
        const swapped = await demoGeometry();
        assert.equal(swapped.source.width, 0);
        assert.ok(Math.abs(swapped.result.width - swapped.shellContentWidth) <= 1);
        assert.equal(swapped.documentWidth, swapped.viewport);
        const plotFits = await evaluate(`(() => { const plot = document.querySelector("#home-demo-result svg"); return plot.getBoundingClientRect().width <= plot.parentElement.getBoundingClientRect().width + 1; })()`);
        assert.equal(plotFits, true);
        await harness.screenshot(resolve(EVIDENCE_FRAMES, `${locale}-${width}-waveform.png`));
      }
    }
  }
  assert.equal(hints.size, 2);
});

test("responsive geometry contract rejects a forced non-shrinkable child", async () => {
  await navigate("ko", 320);
  assertResponsiveGeometry(await demoGeometry(), 320);
  await evaluate(`document.querySelector("#home-demo-source").style.minWidth = "630px"`);
  const forced = await demoGeometry();
  assert.throws(() => assertResponsiveGeometry(forced, 320));
});
