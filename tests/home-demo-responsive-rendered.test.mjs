import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const EVIDENCE_FRAMES = resolve(ROOT, ".omo/evidence/task-8-frames");
const SWAP_EVIDENCE = resolve(ROOT, ".omo/evidence/home-stage");
const harness = createRenderedNext("home-demo-responsive");
const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);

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
  assert.ok(layout.shell.left >= 0 && layout.shell.right <= width);
  assert.ok(layout.grid.left >= layout.shell.left && layout.grid.right <= layout.shell.right);
  if (width >= 768) assert.ok(Math.abs(layout.grid.width - layout.shellContentWidth) <= tolerance);
  assert.ok(layout.editor.left >= layout.grid.left - tolerance);
  assert.ok(layout.editor.right <= layout.grid.right + tolerance);
  assert.ok(layout.result.left >= layout.grid.left - tolerance);
  assert.ok(layout.result.right <= layout.grid.right + tolerance);
  if (width >= 768 && width < 1024) {
    assert.ok(Math.abs(layout.editor.width - layout.grid.width) <= tolerance);
    assert.ok(Math.abs(layout.result.width - layout.grid.width) <= tolerance);
  }
  if (width >= 1024) assert.ok(Math.abs(layout.editor.width + layout.result.width - layout.grid.width) <= tolerance);
  assert.ok(layout.hint.width > 0 && layout.hint.height > 0);
  assert.ok(layout.hint.left >= layout.grid.left && layout.hint.right <= layout.grid.right);
  assert.notEqual(layout.hintText, "");
  assert.equal(layout.hintVisible, true);
  assert.ok(layout.editor.height > 0 && layout.result.height > 0);
  if (width < 1024) {
    assert.ok(layout.copyPlane.bottom <= layout.demoPlane.top);
    assert.ok(layout.result.top >= layout.editor.bottom - tolerance);
  } else {
    // Side by side, neither card covering the other, sharing one top edge.
    assert.ok(layout.copyPlane.right <= layout.demoPlane.left);
    assert.ok(Math.abs(layout.copyPlane.top - layout.demoPlane.top) <= tolerance);
    assert.ok(Math.abs(layout.copyPlane.height - layout.demoPlane.height) <= tolerance);
    assert.equal(layout.editor.top, layout.result.top);
  }
}

function demoGeometry() {
  return evaluate(`(() => {
    const result = document.querySelector("#home-demo-result");
    const resultPane = result.parentElement; const grid = resultPane.parentElement;
    const editorPane = grid.firstElementChild; const shell = grid.parentElement;
    const hint = editorPane.firstElementChild.lastElementChild;
    const demoPlane = shell.parentElement; const stage = demoPlane.parentElement; const copyPlane = stage.firstElementChild;
    const copyChrome = copyPlane.querySelector("[data-home-copy-chrome]");
    const copyGrid = copyPlane.querySelector("[data-home-copy-grid]");
    const title = copyPlane.querySelector("h1");
    const lead = title?.nextElementSibling;
    const primaryAction = copyPlane.querySelector("a");
    const rect = (node) => { const box = node.getBoundingClientRect(); return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height }; };
    const rgb = (color) => {
      const canvas = document.createElement("canvas"); canvas.width = 1; canvas.height = 1;
      const context = canvas.getContext("2d"); context.fillStyle = color; context.fillRect(0, 0, 1, 1);
      return "rgb(" + [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(", ") + ")";
    };
    return {
      shell: rect(shell), shellContentWidth: shell.clientWidth, grid: rect(grid), editor: rect(editorPane), result: rect(resultPane), hint: rect(hint),
      demoPlane: rect(demoPlane), copyPlane: rect(copyPlane), demoZ: getComputedStyle(demoPlane).zIndex, copyZ: getComputedStyle(copyPlane).zIndex,
      demoOpacity: getComputedStyle(demoPlane).opacity, copyOpacity: getComputedStyle(copyPlane).opacity,
      demoFilter: getComputedStyle(demoPlane).filter, copyFilter: getComputedStyle(copyPlane).filter,
      copyChromeVisible: copyChrome ? copyChrome.getClientRects().length > 0 : false,
      copyGridBackground: copyGrid ? getComputedStyle(copyGrid).backgroundImage : "none",
      titleFontSize: title ? Number.parseFloat(getComputedStyle(title).fontSize) : 0,
      copyBackgroundColor: rgb(getComputedStyle(copyPlane).backgroundColor),
      leadColor: lead ? rgb(getComputedStyle(lead).color) : "",
      primaryActionColor: primaryAction ? rgb(getComputedStyle(primaryAction).color) : "",
      primaryActionBackground: primaryAction ? rgb(getComputedStyle(primaryAction).backgroundColor) : "",
      hintText: hint.textContent.trim(), hintVisible: hint.getClientRects().length > 0 && getComputedStyle(hint).visibility === "visible",
      viewport: document.documentElement.clientWidth, documentWidth: document.documentElement.scrollWidth,
    };
  })()`);
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("desktop Home hero shows title, both actions, and the demo at once", async () => {
  rmSync(SWAP_EVIDENCE, { recursive: true, force: true });
  mkdirSync(SWAP_EVIDENCE, { recursive: true });
  await navigate("en", 1280);
  const initial = await demoGeometry();
  await harness.screenshot(resolve(SWAP_EVIDENCE, "side-by-side.png"));
  assert.ok(initial.demoPlane.width > 600);
  assert.ok(initial.copyPlane.right <= initial.demoPlane.left);
  assert.equal(initial.copyChromeVisible, true);
  assert.notEqual(initial.copyGridBackground, "none");
  assert.ok(initial.titleFontSize >= 48);
  // The title, both actions, and the result pane all sit inside the first viewport.
  const visible = await evaluate(`(() => {
    const rect = (node) => node.getBoundingClientRect();
    const title = rect(document.querySelector("h1"));
    const start = rect(document.querySelector("[data-home-start]"));
    const fundamentals = rect(document.querySelector("[data-home-fundamentals]"));
    const result = rect(document.querySelector("#home-demo-result"));
    return [title, start, fundamentals, result].every((box) => box.top >= 0 && box.bottom <= innerHeight && box.width > 0);
  })()`);
  assert.equal(visible, true);
  await evaluate(`document.documentElement.classList.add("dark")`);
  const dark = await demoGeometry();
  assert.ok(
    contrastRatio(dark.primaryActionColor, dark.primaryActionBackground) >= 4.5,
    JSON.stringify({ color: dark.primaryActionColor, background: dark.primaryActionBackground }),
  );
  assert.ok(
    contrastRatio(dark.leadColor, dark.copyBackgroundColor) >= 4.5,
    JSON.stringify({ color: dark.leadColor, background: dark.copyBackgroundColor }),
  );
  assert.equal(initial.editor.top, initial.result.top);
});

test("Home demo keeps localized responsive content visible and intrinsically bounded", async () => {
  rmSync(EVIDENCE_FRAMES, { recursive: true, force: true });
  mkdirSync(EVIDENCE_FRAMES, { recursive: true });
  const hints = new Set();
  for (const locale of ["en", "ko"]) {
    for (const width of [375, 768, 1280]) {
      await navigate(locale, width);
      const layout = await demoGeometry();
      assertResponsiveGeometry(layout, width);
      hints.add(layout.hintText);
      await harness.screenshot(resolve(EVIDENCE_FRAMES, `${locale}-${width}.png`));
    }
  }
  assert.equal(hints.size, 2);
});

test("responsive geometry contract rejects a forced non-shrinkable child", async () => {
  await navigate("ko", 375);
  assertResponsiveGeometry(await demoGeometry(), 375);
  await evaluate(`document.querySelector("#home-demo-result").parentElement.parentElement.firstElementChild.style.minWidth = "630px"`);
  const forced = await demoGeometry();
  assert.throws(() => assertResponsiveGeometry(forced, 375));
});
