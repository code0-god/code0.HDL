/**
 * Verifies the Next.js app actually serves every chapter of the textbook over
 * HTTP, including the old lesson and reference addresses.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
import { BASE, LANGUAGES, LOCALES, DEFAULT_LOCALE, allChapters, chaptersFor, coursesFor, legacyFor } from "./lab-helpers.mjs";

async function redirects(response, target) {
  assert.equal(response.status, 200, response.url);
  const html = await response.text();
  assert.ok(html.includes(`<meta http-equiv="refresh" content="0;url=${target}"`), response.url);
  assert.equal(new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]).pathname, target);
  assert.ok(html.includes(`<script>location.replace("${target}"`), response.url);
}

// The home page is a way in, not the index. It leads with a running example
// and gives each language a card naming its first few chapters; the complete
// list lives in the course page, the header menu, and the sitemap.
test("index page is served and leads into every course", async () => {
  const html = await (await fetch(BASE)).text();

  for (const language of LANGUAGES) {
    assert.ok(
      html.includes(`/learn/${DEFAULT_LOCALE}/${language}`),
      `home page does not link into ${language}`
    );
  }
});

test("AdSense uses one ads.txt account on localized pages", async () => {
  const publisher = readFileSync(resolve(ROOT, "public/ads.txt"), "utf8").split(",")[1].trim();
  const client = `ca-${publisher}`;
  const loader = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;

  for (const locale of LOCALES) {
    const paths = [
      "/",
      `/${locale}/about`,
      `/learn/${locale}`,
      ...coursesFor().flatMap((course) => [
        `/learn/${locale}/${course}`,
        `/learn/${locale}/${course}/${chaptersFor(course)[0].id}`,
      ]),
      ...LANGUAGES.map((language) => `/practice/${locale}/${language}`),
    ];
    for (const path of paths) {
      const response = await fetch(`${BASE}${path}`, { headers: { cookie: `locale=${locale}` } });
      assert.equal(response.status, 200, `${locale} ${path}`);
      const html = await response.text();
      const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)]
        .map(([, src]) => src)
        .filter((src) => {
          const url = new URL(src, BASE);
          return url.hostname === "pagead2.googlesyndication.com" && url.pathname === "/pagead/js/adsbygoogle.js";
        });
      assert.deepEqual(scripts, [loader], `${locale} ${path}`);
      assert.ok([...html.matchAll(/ca-pub-\d+/g)].every(([value]) => value === client), `${locale} ${path}`);
      for (const [, value] of html.matchAll(/\bdata-ad-client="([^"]+)"/g)) {
        assert.equal(value, client, `${locale} ${path}`);
      }
      for (const [tag] of html.matchAll(/<meta\b[^>]*>/g)) {
        if (/\bname="google-adsense-account"/.test(tag)) {
          assert.equal(/\bcontent="([^"]*)"/.exec(tag)?.[1], client, `${locale} ${path}`);
        }
      }
    }
  }
});

test("ads.txt is the exact plain-text seller declaration", async () => {
  const response = await fetch(`${BASE}/ads.txt`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/plain(?:;|$)/i);
  assert.equal(await response.text(), readFileSync(resolve(ROOT, "public/ads.txt"), "utf8"));
});

test("the parked lab is absent until an example has loaded", async () => {
  const [first] = chaptersFor("bsv");
  const pages = await Promise.all([
    fetch(BASE).then((response) => response.text()),
    fetch(`${BASE}/learn/en/bsv/${first.id}`).then((response) => response.text()),
  ]);

  for (const html of pages) assert.doesNotMatch(html, /The lab terminal is empty/);
});

test("the sitemap lists every chapter and no old address", async () => {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  for (const { course, id } of allChapters()) {
    assert.ok(
      xml.includes(`/learn/${DEFAULT_LOCALE}/${course}/${id}`),
      `sitemap is missing ${course}/${id}`
    );
  }
  assert.doesNotMatch(xml, /\/docs\//, "the sitemap still advertises the old addresses");
});

test("every chapter is served as rendered HTML", async () => {
  for (const { course, id } of allChapters()) {
    const url = `${BASE}/learn/${DEFAULT_LOCALE}/${course}/${id}`;
    const res = await fetch(url);
    assert.equal(res.status, 200, `${url} -> ${res.status}`);
    const html = await res.text();
    // MDX body compiled, not echoed raw
    assert.match(html, /<h1/, `${url}: no rendered heading`);
    assert.match(html, /id="/, `${url}: no section anchors`);
    // chapter.yaml must not leak into the page body
    assert(!html.includes("provenance:"), `${url}: chapter metadata leaked`);
    assert(!html.includes("runtime:"), `${url}: example metadata leaked`);
  }
});

test("a chapter links its neighbours, and the ends link only inward", async () => {
  const chapters = chaptersFor("bsv");
  const href = (id) => `/learn/en/bsv/${id}`;

  const firstHtml = await (await fetch(`${BASE}${href(chapters[0].id)}`)).text();
  assert.ok(firstHtml.includes(href(chapters[1].id)), "the first chapter does not link the next one");

  const middle = Math.floor(chapters.length / 2);
  const middleHtml = await (await fetch(`${BASE}${href(chapters[middle].id)}`)).text();
  assert.ok(middleHtml.includes(href(chapters[middle - 1].id)), "no link to the previous chapter");
  assert.ok(middleHtml.includes(href(chapters[middle + 1].id)), "no link to the next chapter");

  const last = chapters.at(-1);
  const lastHtml = await (await fetch(`${BASE}${href(last.id)}`)).text();
  assert.ok(lastHtml.includes(href(chapters.at(-2).id)), "the last chapter does not link the previous one");
});

test("old lesson addresses redirect to the chapter that absorbed them", async () => {
  for (const locale of LOCALES) for (const course of coursesFor()) {
    for (const [lesson, chapter] of Object.entries(legacyFor(course).lessons)) {
      const res = await fetch(`${BASE}/learn/${locale}/${course}/${lesson}`, { redirect: "manual" });
      await redirects(res, `/learn/${locale}/${course}/${chapter}`);
    }
  }
});

test("old reference addresses lead to the chapters that carry them", async () => {
  const chooser = await fetch(`${BASE}/docs/en`, { redirect: "manual" });
  await redirects(chooser, "/learn/en");

  const course = await fetch(`${BASE}/docs/en/bsv`, { redirect: "manual" });
  await redirects(course, "/learn/en/bsv");

  for (const language of LANGUAGES) {
    for (const [topic, targets] of Object.entries(legacyFor(language).docs)) {
      const url = `${BASE}/docs/en/${language}/${topic}`;
      const res = await fetch(url, { redirect: "manual" });
      if (targets.length === 1) {
        await redirects(res, `/learn/en/${language}/${targets[0]}`);
      } else {
        // The server never sees the fragment, so a split chapter gets a page
        // that lists its destinations and is kept out of the index.
        assert.equal(res.status, 200, `${url} -> ${res.status}`);
        const html = await res.text();
        assert.match(html, /name="robots"[^>]*noindex/, `${url} is indexable`);
        for (const target of targets) {
          assert.ok(html.includes(`/learn/en/${language}/${target}`), `${url} does not offer ${target}`);
        }
      }
    }
  }
});

test("the old fundamentals primer leads into its course", async () => {
  const res = await fetch(`${BASE}/en/fundamentals`, { redirect: "manual" });
  await redirects(res, "/learn/en/fundamentals");
});

test("GFM tables in chapters render as tables", async () => {
  const html = await (await fetch(`${BASE}/learn/en/verilog/${chaptersFor("verilog")[0].id}`)).text();
  assert.match(html, /<table/);
});

test("invalid locale, course and chapter return 404", async () => {
  // The route calls notFound() rather than rendering an error string, so the
  // status is the thing to check.
  const responses = await Promise.all([
    fetch(`${BASE}/learn/fr/verilog/${chaptersFor("verilog")[0].id}`),
    fetch(`${BASE}/learn/en/nope/module-and-ports`),
    fetch(`${BASE}/learn/en/verilog/nope`),
  ]);
  for (const response of responses) assert.equal(response.status, 404);
});
