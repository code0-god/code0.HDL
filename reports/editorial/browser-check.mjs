import assert from "node:assert/strict";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { discoverEditorialInventory } from "../../scripts/editorial-check.mjs";

const base = process.env.LAB_BASE_URL ?? "http://127.0.0.1:3410";
const directory = resolve(process.env.EDITORIAL_EVIDENCE_DIR ?? "/tmp/code0-editorial-evidence");
const inventory = discoverEditorialInventory(process.cwd());
const routes = inventory.filter((entry) => entry.kind === "mdx").map(({ path, locale }) => {
  const language = locale.toLowerCase();
  if (path.startsWith("content/site/")) {
    return { path: `/${language}/${path.split("/").at(-1).split(".")[0]}`, locale: language };
  }
  const parts = path.split("/");
  return { path: `/${parts[0]}/${language}/${parts.slice(1, -1).join("/")}`, locale: language };
});
for (const locale of ["en", "ko"]) {
  routes.push({ path: "/", locale }, { path: `/learn/${locale}`, locale }, { path: `/practice/${locale}`, locale });
  routes.push({ path: `/learn/${locale}/search`, locale }, { path: `/learn/${locale}/search?q=register`, locale });
  for (const course of ["fundamentals", "bsv", "verilog", "chisel"]) routes.push({ path: `/learn/${locale}/${course}`, locale });
  for (const language of ["bsv", "verilog", "chisel"]) routes.push({ path: `/practice/${locale}/${language}`, locale });
  routes.push({ path: `/${locale}/editorial-no-such-page`, locale, status: 404, checkLocale: false });
}
mkdirSync(directory, { recursive: true });
const reportPath = join(directory, "browser-results.json");
const previous = process.argv.includes("--retry-failed") ? JSON.parse(readFileSync(reportPath, "utf8")) : null;
if (previous) {
  assert.equal(previous.base, base);
  assert.equal(previous.routes, routes.length);
  assert.equal(previous.captureContract, 2);
  assert.ok(statSync(".next/BUILD_ID").mtimeMs <= statSync(reportPath).mtimeMs, "build changed since previous captures");
}
const retryKeys = new Set((previous?.failures ?? []).map((entry) => `${entry.width}|${entry.theme}|${entry.locale}|${entry.path}`));
const view = new Bun.WebView({ backend: "chrome", width: 375, height: 900 });
const results = previous?.results ?? [];
const focused = previous?.focused ?? [];
const failures = [];
mkdirSync(join(directory, "focused"), { recursive: true });
try {
  await view.navigate(base);
  await view.cdp("Network.enable");
  for (const width of [375, 1440]) {
    const height = width === 375 ? 900 : 1000;
    await view.cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width === 375 });
    await view.cdp("Emulation.setTouchEmulationEnabled", { enabled: width === 375 });
    for (const theme of ["light", "dark"]) {
      await view.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
      for (const route of routes) {
        if (previous && !retryKeys.has(`${width}|${theme}|${route.locale}|${route.path}`)) continue;
        const key = `${width}-${theme}-${route.locale}-${route.path.replace(/[^a-z0-9-]/gi, "_")}`;
        try {
          const response = await fetch(`${base}${route.path}`, {
            method: "HEAD",
            headers: { Cookie: `locale=${route.locale}` },
            signal: AbortSignal.timeout(30000),
          });
          assert.equal(response.status, route.status ?? 200, `${key}: HTTP status`);
          await view.cdp("Network.setCookie", { name: "locale", value: route.locale, url: base });
          const courseIndex = /^\/learn\/(?:en|ko)\/(?:fundamentals|bsv|verilog|chisel)$/.test(route.path);
          if (courseIndex) {
            await view.evaluate(`["code0hdl:learn-visited:v1", "code0hdl:learn-visited:v2"].forEach(key => localStorage.removeItem(key))`);
          }
          await view.navigate(`${base}${route.path}`);
          await view.evaluate(`(async () => {
            localStorage.setItem("theme", ${JSON.stringify(theme)});
            document.documentElement.classList.toggle("dark", ${theme === "dark"});
            if (document.querySelector("[data-practice-workspace]")) {
              await new Promise((resolve, reject) => {
                const observer = new MutationObserver(check);
                const timer = setTimeout(() => { observer.disconnect(); reject(new Error("CodeMirror did not mount")); }, 30000);
                function check() {
                  const editor = document.querySelector("[data-practice-workspace] .cm-content");
                  if (!editor?.querySelector(".cm-line") || !editor.getBoundingClientRect().width) return;
                  clearTimeout(timer);
                  observer.disconnect();
                  resolve();
                }
                observer.observe(document.body, { childList: true, subtree: true, attributes: true });
                check();
              });
            }
            await document.fonts.ready;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          })()`);
          const metrics = await view.evaluate(`(() => {
            const root = document.documentElement;
            const clips = [];
            const protectedScroll = el => {
              for (let parent = el; parent; parent = parent.parentElement) {
                if (["auto", "scroll"].includes(getComputedStyle(parent).overflowX)) return true;
              }
              return false;
            };
            for (const el of document.querySelectorAll("h1,h2,h3,h4,p,button,label,a,li,span,code,dt,dd,td,th,figcaption")) {
              const style = getComputedStyle(el), box = el.getBoundingClientRect();
              if (!box.width || !box.height || style.visibility === "hidden" || el.closest("[aria-hidden=true],.sr-only")) continue;
              if (el.scrollWidth > el.clientWidth + 2 && ["hidden", "clip"].includes(style.overflowX) && style.textOverflow !== "ellipsis" && !protectedScroll(el)) {
                clips.push({ tag: el.tagName, text: el.textContent.slice(0, 100), width: el.clientWidth, scrollWidth: el.scrollWidth });
              }
            }
            return {
              title: document.title,
              lang: root.lang,
              width: root.clientWidth,
              scrollWidth: root.scrollWidth,
              height: root.scrollHeight,
              h1: document.querySelector("h1")?.textContent ?? "",
              clips,
              editorReady: document.querySelector("[data-practice-workspace]") ? Boolean(document.querySelector(".cm-content .cm-line")) : null,
              courseEntry: document.querySelector("[data-learn-start]") ? "start" : document.querySelector("[data-learn-continue]") ? "continue" : null,
              localResourceErrors: performance.getEntriesByType("resource").filter(e => e.name.startsWith(location.origin) && e.responseStatus >= 400).map(e => ({ url:e.name, status:e.responseStatus }))
            };
          })()`);
          if (route.checkLocale !== false) assert.equal(metrics.lang, route.locale, `${key}: locale`);
          assert.ok(metrics.h1, `${key}: missing h1`);
          assert.ok(metrics.scrollWidth <= metrics.width + 1, `${key}: page overflow ${JSON.stringify(metrics)}`);
          assert.deepEqual(metrics.clips, [], `${key}: clipped text`);
          assert.notEqual(metrics.editorReady, false, `${key}: editor not rendered`);
          if (courseIndex) assert.equal(metrics.courseEntry, "start", `${key}: clean course start`);
          assert.deepEqual(metrics.localResourceErrors, [], `${key}: failed local resources`);
          const screenshots = [];
          for (const position of ["top", "end"]) {
            if (position === "end") {
              await view.evaluate(`(async () => { document.documentElement.style.scrollBehavior = "auto"; window.scrollTo(0, document.documentElement.scrollHeight); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); })()`);
            }
            const image = await view.cdp("Page.captureScreenshot", { format: "png", fromSurface: true });
            const bytes = Buffer.from(image.data, "base64");
            assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
            assert.equal(bytes.readUInt32BE(16), width);
            assert.equal(bytes.readUInt32BE(20), height);
            const path = join(directory, `${key}-${position}.png`);
            writeFileSync(path, bytes);
            screenshots.push(path);
          }
          const focusedCaptures = [];
          if (/^\/learn\/(?:en|ko)\/bsv\/typeclasses-and-provisos$/.test(route.path)) {
            for (const target of ["example-width-proviso", "example-typeclasses-and-provisos-width-proviso"]) {
              const figure = await view.evaluate(`(async () => {
                const figure = document.getElementById(${JSON.stringify(target)});
                if (!figure) throw new Error("Missing focused figure");
                window.scrollTo({ top: figure.getBoundingClientRect().top + scrollY - 116, behavior: "instant" });
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                const box = figure.getBoundingClientRect();
                return { id: figure.id, top: box.top, width: box.width, height: box.height, text: figure.innerText };
              })()`);
              assert.ok(figure.top >= 0 && figure.top < height, `${key}: focused figure is off screen`);
              const image = await view.cdp("Page.captureScreenshot", { format: "png", fromSurface: true });
              const path = join(directory, "focused", `${key}-${target}.png`);
              writeFileSync(path, Buffer.from(image.data, "base64"));
              focusedCaptures.push({ ...route, width, theme, figure, screenshot: path });
            }
          }
          results.push({ ...route, width, theme, metrics, screenshots });
          focused.push(...focusedCaptures);
        } catch (error) {
          failures.push({ ...route, width, theme, error: String(error), details: error.actual });
          console.error(`FAIL ${key}: ${error}`);
        }
      }
      console.log(`MATRIX ${width} ${theme}: ${results.length} passed, ${failures.length} failed`);
    }
  }
} finally {
  view.close();
}
assert.equal(results.length + failures.length, routes.length * 4);
assert.equal(new Set(results.map((entry) => `${entry.width}|${entry.theme}|${entry.locale}|${entry.path}`)).size, results.length);
assert.equal(focused.length, 16);
const report = {
  base,
  captureContract: 2,
  buildId: readFileSync(".next/BUILD_ID", "utf8").trim(),
  routes: routes.length,
  states: routes.length * 4,
  capturedStates: results.length,
  repairedEvidenceStates: previous ? retryKeys.size : 0,
  failures,
  results,
  focused,
};
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ routes: report.routes, states: report.states, capturedStates: report.capturedStates, screenshots: results.length * 2, focusedScreenshots: focused.length, failures: failures.length, directory }));
process.exitCode = failures.length === 0 ? 0 : 1;
