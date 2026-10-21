import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import {
  analyzeMdxPair,
  discoverEditorialInventory,
} from "../scripts/editorial-check.mjs";

const SCRIPT = resolve("scripts/editorial-check.mjs");

function fixture() {
  return mkdtempSync(join(tmpdir(), "code0-editorial-"));
}

function write(root, path, content = "fixture\n") {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function validPair(root, koExtra = "", koSection = "intro") {
  write(root, "learn/bsv/chapter/en.mdx", [
    "## 1. Intro {#intro}",
    "",
    '<Check id="choice" question="Pick" options={["A", "B"]} answer="A" explanation="Because" />',
  ].join("\n"));
  write(root, "learn/bsv/chapter/ko.mdx", [
    `## 1. 소개 {#${koSection}}`,
    "",
    '<Check id="choice" question="고르세요" options={["가", "나"]} answer="가" explanation="이유" />',
    koExtra,
  ].join("\n"));
}

test("inventory discovers every editorial target kind from disk", (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of [
    "learn/bsv/chapter/en.mdx",
    "learn/bsv/chapter/ko.mdx",
    "practice/bsv/topic/problem/en.mdx",
    "practice/bsv/topic/problem/ko.mdx",
    "content/site/about.en.mdx",
    "content/site/about.ko.mdx",
    "app/page.tsx",
    "components/copy.ts",
    "lib/tool.mjs",
    "learn/bsv/chapter/chapter.yaml",
    "practice/bsv/topic/problem/problem.yaml",
    "examples/bsv/topic/example/example.yaml",
    "examples/bsv/topic/comments.ko.yaml",
    "content/home/demo.yaml",
    "content/home/preview.json",
    "AUTHORING.md",
    "DESIGN.md",
    "EXAMPLES.md",
    "PRODUCT.md",
    "README.md",
    "STYLE-ko.md",
  ]) write(root, path);

  const inventory = discoverEditorialInventory(root);
  const byPath = new Map(inventory.map((entry) => [entry.path, entry]));

  assert.equal(byPath.get("learn/bsv/chapter/en.mdx").kind, "mdx");
  assert.equal(byPath.get("app/page.tsx").kind, "source");
  assert.equal(byPath.get("learn/bsv/chapter/chapter.yaml").kind, "metadata");
  assert.equal(byPath.get("examples/bsv/topic/comments.ko.yaml").kind, "comment-overlay");
  assert.equal(byPath.get("STYLE-ko.md").kind, "authoring-guide");
  assert.equal(byPath.has("content/home/preview.json"), false);
});

test("machine-checkable locale structure fails independently of semantics", () => {
  const enSource = [
    "## 1. Intro {#intro}",
    "",
    '<Check id="choice" question="Pick" options={["A", "B"]} answer="A" explanation="Because" />',
  ].join("\n");
  const koSource = [
    "## 1. 소개 {#different}",
    "",
    '<Check id="choice" question="고르세요" options={["가", "나"]} answer="다" explanation="이유" />',
  ].join("\n");

  const result = analyzeMdxPair({
    enPath: "learn/test/en.mdx",
    enSource,
    koPath: "learn/test/ko.mdx",
    koSource,
  });

  assert.deepEqual(
    new Set(result.structuralErrors.map(({ code }) => code)),
    new Set(["section-parity", "check-answer"]),
  );
  assert.equal(result.manualReview.length, 1);
  assert.equal(result.manualReview[0].code, "check-semantic-review");
});

test("advisory-only matches keep CLI successful", (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  validPair(root, "\n살펴보자. `Run` 버튼을 누르세요.");

  const run = spawnSync(process.execPath, [SCRIPT, "--root", root], { encoding: "utf-8" });
  const report = JSON.parse(run.stdout);

  assert.equal(run.status, 0);
  assert.equal(report.structuralErrors.length, 0);
  assert.ok(report.advisoryCandidates.some(({ code }) => code === "ko-style"));
  assert.ok(report.advisoryCandidates.some(({ code }) => code === "ui-button-label"));
});

test("deterministic structural errors fail CLI", (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  validPair(root, "", "other");

  const run = spawnSync(process.execPath, [SCRIPT, "--root", root], { encoding: "utf-8" });
  const report = JSON.parse(run.stdout);

  assert.equal(run.status, 1);
  assert.ok(report.structuralErrors.some(({ code }) => code === "section-parity"));
});

test("summary preserves structural verdict without dumping the inventory", (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  validPair(root);
  const run = spawnSync(process.execPath, [SCRIPT, "--root", root, "--summary"], { encoding: "utf-8" });
  const report = JSON.parse(run.stdout);
  assert.equal(run.status, 0);
  assert.equal(report.counts.mdx, 2);
  assert.deepEqual(report.structuralErrors, []);
  assert.equal(report.manualReviews, 1);
  assert.equal("inventory" in report, false);
});
