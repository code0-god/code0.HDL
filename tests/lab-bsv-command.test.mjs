import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { allExamples } from "./lab-helpers.mjs";
import { parseBsvCommand } from "../lib/lab/bsv-command.ts";
import { PRESETS } from "../lib/lab/presets.ts";
import { listPracticeProblems } from "../lib/practice.ts";
import { loadObservationPlan } from "../lib/practice-observation-server.ts";

const files = [{ name: "Main.bsv", content: "package Main; module mkTop(Empty); endmodule endpackage" }];
const compile = "bsc -verilog -g mkTop Main.bsv";
const command = `${compile} && bsc -verilog -e mkTop -vsim iverilog -o sim.out && vvp sim.out`;

test("the actual BSV Home command preserves the wrapper waveform plusarg", () => {
  const home = parse(readFileSync(new URL("../content/home/demo.yaml", import.meta.url), "utf8"))
    .languages.find(({ id }) => id === "bsv");
  assert(home);
  const source = home.files.map((name) => ({
    name, content: readFileSync(new URL(`../content/home/bsv/${name}`, import.meta.url), "utf8"),
  }));
  const plan = parseBsvCommand(home.command, source);
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.simulation.runtimeArgs, ["+bscvcd"]);
  assert.deepEqual(parseBsvCommand(home.command.replace("+bscvcd", "+unknown"), source),
    { ok: false, failure: "unsupported-command" });
});

test("all canonical BSV commands parse or explicitly identify native C linking", () => {
  const corpus = allExamples().filter(({ language }) => language === "bsv");
  assert.equal(corpus.length, 66);
  let accepted = 0;
  let bdpi = 0;
  for (const { topic, example } of corpus) {
    const plan = parseBsvCommand(example.command, example.files);
    if (example.files.some(({ name }) => name.endsWith(".c"))) {
      assert.deepEqual(plan, { ok: false, failure: "unsupported-bdpi" }, `${topic}/${example.id}`);
      bdpi++;
    } else {
      assert.equal(plan.ok, true, `${topic}/${example.id}`);
      assert.deepEqual(plan.files, example.files);
      accepted++;
    }
  }
  assert.equal(accepted, 63);
  assert.equal(bdpi, 3);
});

test("the BSV preset and every public Practice command use the browser grammar", () => {
  const preset = PRESETS.find(({ id }) => id === "bsv");
  assert(preset);
  assert.equal(parseBsvCommand(preset.command, preset.files).ok, true);
  const problems = listPracticeProblems("en", "bsv");
  assert.equal(problems.length, 52);
  for (const problem of problems) {
    assert.equal(parseBsvCommand(problem.metadata.runCommand, [problem.starter]).ok, true, problem.id);
  }
});

test("explicit compilation stages and schedule output retain command order", () => {
  const plan = parseBsvCommand(
    `${compile} && bsc -verilog -show-schedule -g mkTop Main.bsv && cat mkTop.sched`,
    files,
  );
  assert.deepEqual(plan, {
    ok: true, files, simulation: null, steps: [
      { kind: "compile", top: "mkTop", entry: "Main.bsv", showSchedule: false },
      { kind: "compile", top: "mkTop", entry: "Main.bsv", showSchedule: true },
      { kind: "schedule", name: "mkTop.sched" },
    ],
  });
});

test("a complete BSV run links only the requested compiled top", () => {
  const plan = parseBsvCommand(command, files);
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.simulation, { top: "mkTop", output: "sim.out" });
  assert.deepEqual(parseBsvCommand(
    command.replace("-e mkTop", "-e mkMissing"), files,
  ), { ok: false, failure: "invalid-input" });
});

test("Practice links a supplied observation top after compiling only the learner DUT", () => {
  const problem = listPracticeProblems("en", "bsv").find((item) => item.id === "first-steps/intro-counter");
  const observer = loadObservationPlan("bsv", problem.id);
  const plan = parseBsvCommand(observer.command, [problem.starter, ...observer.files]);
  assert.equal(plan.ok, true);
  assert.equal(plan.simulation.top, "mkTestbench");
  assert.equal(plan.steps[0].top, observer.top);
});

for (const input of [
  `echo hi && ${command}`,
  `${compile}; touch pwned`,
  `${compile} && cat Main.bsv`,
  `${compile} && cat mkTop.sched`,
  `${compile} && bsc -verilog -e mkTop -vsim verilator -o sim.out && vvp sim.out`,
  `${command} && echo extra`,
  `${command} | cat`,
  compile.replace("Main.bsv", "../Main.bsv"),
  compile.replace("mkTop", "$(touch)"),
  compile.replace("-verilog", "-sim"),
]) {
  test(`unsupported BSV shell syntax is not executed: ${input}`, () => {
    assert.deepEqual(parseBsvCommand(input, files), { ok: false, failure: "unsupported-command" });
  });
}

test("missing, duplicate, colliding or oversized BSV inputs fail at the boundary", () => {
  for (const input of [[], [files[0], files[0]], [{ name: "../Main.bsv", content: "" }],
    [{ name: "Main.bsv", content: "x".repeat(256 * 1024) }]]) {
    assert.deepEqual(parseBsvCommand(command, input), { ok: false, failure: "invalid-input" });
  }
  assert.deepEqual(parseBsvCommand(command.replace("Main.bsv", "Missing.bsv"), files),
    { ok: false, failure: "invalid-input" });
  assert.deepEqual(parseBsvCommand(command, [...files, { name: "sim.out", content: "" }]),
    { ok: false, failure: "invalid-input" });
});
