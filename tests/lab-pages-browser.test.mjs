import assert from "node:assert/strict";
import { test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";
import { BASE, legacyFor } from "./lab-helpers.mjs";
import { UI } from "../lib/i18n.ts";

test("static home restores preferences and textbook deep links resolve in Chrome", { timeout: 120_000 }, async t => {
  const browser = createRenderedNext("static-pages", { origin: BASE });
  await browser.start();
  t.after(() => browser.close());
  await browser.navigate("/", { ready: 'document.querySelector("[data-home-hero] h1")' });
  assert.equal(await browser.evaluate('document.querySelector("[data-home-hero] h1").textContent'), UI.en.homeTitle);
  await browser.send("Network.setCookie", { name: "hdl", value: "verilog", url: BASE });
  await browser.navigate("/", { locale: "ko", ready: `document.documentElement.lang === "ko" &&
    document.querySelector("[data-home-demo] .cm-content") && document.querySelector("[data-home-locale=ko]")` });
  assert.equal(await browser.evaluate('document.querySelector("[data-home-hero] h1").innerText'), UI.ko.homeTitle);
  assert.match(await browser.evaluate('document.querySelector("[data-home-demo] .cm-content").textContent'), /module /);

  await browser.navigate("/learn/en/verilog/registers-and-nonblocking", { ready: 'document.querySelector("[data-chapter-header] h1")' });
  assert.ok(await browser.evaluate('document.querySelector("[data-chapter-header] h1").innerText.trim()'));
  await browser.navigate("/learn/en/search?q=nonblocking", { ready: 'document.querySelector("[data-search-result]")' });
  assert.equal(await browser.evaluate('document.querySelector("[data-search-result]").pathname'), "/learn/en/verilog/registers-and-nonblocking");

  const [lesson, target] = Object.entries(legacyFor("verilog").lessons)[0];
  await browser.navigate(`/learn/en/verilog/${lesson}?via=legacy#example`);
  await browser.waitFor(`location.pathname === "/learn/en/verilog/${target}" && document.querySelector("[data-chapter-header]")`);
  assert.equal(await browser.evaluate("location.search + location.hash"), "?via=legacy#example");
});
