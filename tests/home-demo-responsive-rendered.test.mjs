import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const EVIDENCE_FRAMES = resolve(ROOT, ".omo/evidence/task-8-frames");
const SWAP_EVIDENCE = resolve(ROOT, ".omo/evidence/home-card-swap");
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

async function navigate(locale, width) {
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
    assert.ok(Math.abs(layout.copyPlane.width - layout.demoPlane.width) <= tolerance);
    assert.ok(Math.abs(layout.copyPlane.height - layout.demoPlane.height) <= tolerance);
    assert.ok(Math.abs(layout.copyPlane.left - layout.demoPlane.left - 40) <= tolerance);
    assert.ok(Math.abs(layout.copyPlane.top - layout.demoPlane.top - 40) <= tolerance);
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

test("desktop Home hero uses equal offset cards with reciprocal sharp plane order", async () => {
  rmSync(SWAP_EVIDENCE, { recursive: true, force: true });
  mkdirSync(SWAP_EVIDENCE, { recursive: true });
  await navigate("en", 1280);
  const initial = await demoGeometry();
  await harness.screenshot(resolve(SWAP_EVIDENCE, "copy-front.png"));
  assert.ok(initial.demoPlane.width > 800);
  assert.ok(Math.abs(initial.copyPlane.width - initial.demoPlane.width) <= 1);
  assert.ok(Math.abs(initial.copyPlane.height - initial.demoPlane.height) <= 1);
  assert.deepEqual(
    [initial.copyPlane.left - initial.demoPlane.left, initial.copyPlane.top - initial.demoPlane.top],
    [40, 40],
  );
  assert.equal(initial.copyChromeVisible, true);
  assert.notEqual(initial.copyGridBackground, "none");
  assert.ok(initial.titleFontSize >= 48);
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
  assert.deepEqual([initial.copyZ, initial.demoZ, initial.copyOpacity, initial.demoOpacity, initial.copyFilter, initial.demoFilter], ["20", "10", "1", "1", "none", "none"]);

  const exposedX = initial.demoPlane.left + 100;
  const exposedY = initial.demoPlane.top + 10;
  const exposedCard = await evaluate(`document.elementFromPoint(${exposedX}, ${exposedY})?.closest("[data-home-card]")?.dataset.homeCard`);
  assert.equal(exposedCard, "demo");
  await evaluate(`(() => {
    window.__homeCardTransition = Promise.all(
      [...document.querySelectorAll("[data-home-card]")].map(
        (card) => new Promise((resolve) => card.addEventListener("transitionend", resolve, { once: true })),
      ),
    );
    return true;
  })()`);
  await harness.mouse({ type: "mouseMoved", x: exposedX, y: exposedY });
  await harness.mouse({ type: "mousePressed", x: exposedX, y: exposedY, button: "left", clickCount: 1 });
  await harness.mouse({ type: "mouseReleased", x: exposedX, y: exposedY, button: "left", clickCount: 1 });
  await waitFor(`getComputedStyle(document.querySelector('[data-home-card="demo"]')).zIndex === "20"`);
  await evaluate(`window.__homeCardTransition`);
  const active = await demoGeometry();
  await harness.screenshot(resolve(SWAP_EVIDENCE, "demo-front.png"));
  assert.deepEqual([active.copyZ, active.demoZ], ["10", "20"]);
  assert.deepEqual([active.copyOpacity, active.demoOpacity, active.copyFilter, active.demoFilter], ["1", "1", "none", "none"]);
  assert.ok(Math.abs(active.copyPlane.width - active.demoPlane.width) <= 1);
  assert.ok(Math.abs(active.copyPlane.height - active.demoPlane.height) <= 1);
  assert.deepEqual(
    [active.demoPlane.left - active.copyPlane.left, active.demoPlane.top - active.copyPlane.top],
    [40, 40],
  );

  await harness.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  const reducedX = active.copyPlane.left + 100;
  const reducedY = active.copyPlane.top + 10;
  const reducedTarget = await evaluate(`document.elementFromPoint(${reducedX}, ${reducedY})?.closest("[data-home-card]")?.dataset.homeCard`);
  assert.equal(reducedTarget, "copy");
  await harness.mouse({ type: "mouseMoved", x: reducedX, y: reducedY });
  await harness.mouse({ type: "mousePressed", x: reducedX, y: reducedY, button: "left", clickCount: 1 });
  await harness.mouse({ type: "mouseReleased", x: reducedX, y: reducedY, button: "left", clickCount: 1 });
  await waitFor(`getComputedStyle(document.querySelector('[data-home-card="copy"]')).zIndex === "20"`);
  const reduced = await demoGeometry();
  assert.deepEqual(
    [reduced.copyPlane.left - reduced.demoPlane.left, reduced.copyPlane.top - reduced.demoPlane.top],
    [40, 40],
  );
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-home-card="copy"]')).transitionProperty`), "none");
  await harness.send("Emulation.setEmulatedMedia", { features: [] });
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
