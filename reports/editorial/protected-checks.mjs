import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { parse } from "yaml";
import { parseActivities } from "../../scripts/editorial-check.mjs";

const run = promisify(execFile);
const env = { ...process.env, GIT_MASTER: "1", GIT_PAGER: "cat" };
const inventory = JSON.parse(readFileSync(new URL("./inventory.json", import.meta.url), "utf8"));
const baseline = inventory.baseCommit;
const { stdout } = await run("git", ["diff", "--name-only", baseline, "--"], { env });
const changed = stdout.trim().split("\n").filter(Boolean);
const localized = new Set(["title", "summary", "description", "objectives", "outcomes", "prerequisites"]);
function machineFields(value) {
  if (Array.isArray(value)) return value.map(machineFields);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([key]) => !localized.has(key)).map(([key, entry]) => [key, machineFields(entry)]));
  }
  return value;
}
function checkContract(activity) {
  if (activity.kind === "PredictTable") return activity;
  return {
    kind: activity.kind,
    id: activity.id,
    options: activity.options?.length,
    answers: activity.options
      ? activity.answers.map((answer) => activity.options.indexOf(answer))
      : activity.answers,
  };
}
let mdx = 0;
let metadata = 0;
let comments = 0;
for (const path of changed) {
  if (!/^(learn|practice|content|examples)\//.test(path)) continue;
  const before = (await run("git", ["show", `${baseline}:${path}`], { env, maxBuffer: 2_000_000 })).stdout;
  const after = readFileSync(path, "utf8");
  if (path.endsWith(".mdx")) {
    const sectionIds = (source) => [...source.matchAll(/^#{2,3}.*\{#([^}]+)\}\s*$/gm)].map((match) => match[1]);
    const fences = (source) => source.match(/^```[\s\S]*?^```/gm) ?? [];
    assert.deepEqual(sectionIds(after), sectionIds(before), `${path}: section IDs`);
    assert.deepEqual(fences(after), fences(before), `${path}: fenced code`);
    assert.deepEqual(
      parseActivities(after, path).activities.map(checkContract),
      parseActivities(before, path).activities.map(checkContract),
      `${path}: answer and prediction contracts`,
    );
    const fixedTags = (source) => (source.match(/<(?:LogicLab|BitLab|StepLab|Ref)\b[^>]*>/g) ?? []);
    assert.deepEqual(fixedTags(after), fixedTags(before), `${path}: lab and link contracts`);
    const examples = (source) => [...source.matchAll(/<Example\b([^>]*)>/g)].map(([, attributes]) => ({
      id: /\bid="([^"]*)"/.exec(attributes)?.[1],
      file: /\bfile="([^"]*)"/.exec(attributes)?.[1],
    }));
    assert.deepEqual(examples(after), examples(before), `${path}: example IDs and files`);
    mdx++;
  } else if (/\.yaml$/.test(path) && !path.includes("/comments.")) {
    if (path === "learn/concepts.yaml") {
      const oldLabels = parse(before);
      const newLabels = parse(after);
      assert.deepEqual(Object.keys(newLabels), Object.keys(oldLabels), `${path}: concept IDs`);
      for (const key of Object.keys(oldLabels)) {
        assert.deepEqual(Object.keys(newLabels[key]), Object.keys(oldLabels[key]), `${path}: locales for ${key}`);
      }
      metadata++;
      continue;
    }
    const oldValue = machineFields(parse(before));
    const newValue = machineFields(parse(after));
    if (path === "examples/bsv/typeclasses-and-provisos/width-proviso/example.yaml") {
      assert.equal(oldValue.runtime, "language");
      assert.equal(newValue.runtime, "bsv");
      oldValue.runtime = "bsv";
    }
    assert.deepEqual(newValue, oldValue, `${path}: machine metadata`);
    metadata++;
  } else if (/\.(?:bsv|v|scala)$/.test(path)) {
    const executable = (source) => source.split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
    assert.equal(executable(after), executable(before), `${path}: executable source`);
    comments++;
  }
}
assert.equal(changed.some((path) => /^(?:practice\/.*\/grader\/|lib\/(?:practice-storage|learn-storage|practice-grading)\.ts$)/.test(path)), false);
console.log(JSON.stringify({ result: "PASS", baseline, changedMdx: mdx, changedMetadata: metadata, commentOnlySources: comments, storageAndGraders: "unchanged" }));
