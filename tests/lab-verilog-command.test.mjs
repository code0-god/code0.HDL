import assert from "node:assert/strict";
import { test } from "node:test";
import { parseVerilogCommand } from "../lib/lab/verilog-command.ts";
import { LIMITS } from "../lib/lab/runtimes.ts";
import { readHomeDemo } from "../lib/home.ts";
import { listPracticeProblems } from "../lib/practice.ts";
import { allExamples } from "./lab-helpers.mjs";

const files = [{ name: "Main.v", content: "module main; endmodule" }];
const command = "iverilog -g2012 -o sim.vvp Main.v && vvp sim.vvp";

test("browser command parser preserves every shipped Verilog source order", () => {
  const examples = allExamples().filter(({ language }) => language === "verilog");
  assert.ok(examples.length > 0);
  for (const { topic, example } of examples) {
    const parsed = parseVerilogCommand(example.command, example.files);
    assert.equal(parsed.ok, true, `${topic}#${example.id}`);
    assert.deepEqual(parsed.sources, example.files.map(({ name }) => name));
    assert.equal(parsed.output, "sim.vvp");
    assert.deepEqual(parsed.files, example.files);
  }
});

test("Home and every public Verilog Practice command use the browser grammar", () => {
  const demo = readHomeDemo().find(({ id }) => id === "verilog");
  assert.ok(demo);
  assert.equal(parseVerilogCommand(demo.command, demo.files).ok, true);
  const problems = listPracticeProblems("en", "verilog");
  assert.ok(problems.length > 0);
  for (const problem of problems) {
    assert.equal(
      parseVerilogCommand(problem.metadata.runCommand, [problem.starter]).ok,
      true,
      problem.id
    );
  }
});

test("browser command parser accepts whitespace and a separate runtime data file", () => {
  const inputs = [...files, { name: "values.mem", content: "01\n02\n" }];
  const parsed = parseVerilogCommand("  iverilog\t-g2012 -o result.vvp Main.v &&\n vvp result.vvp  ", inputs);
  assert.deepEqual(parsed, { ok: true, files: inputs, sources: ["Main.v"], output: "result.vvp" });
});

test("browser command parser refuses shell syntax and unimplemented compiler options", () => {
  for (const candidate of [
    `${command}; echo extra`,
    `${command} && vvp sim.vvp`,
    command.replace("&&", "|"),
    command.replace("&&", ";"),
    command.replace("Main.v &&", '"Main.v" &&'),
    command.replace("Main.v &&", "$(echo Main.v) &&"),
    command.replace("-g2012", "-g2005"),
    command.replace("-o sim.vvp", "-s main -o sim.vvp"),
    command.replace("vvp sim.vvp", "vvp other.vvp"),
    command.replace("sim.vvp", "../sim.vvp"),
    command.replace("Main.v &&", "-Mplugin &&"),
    "",
  ]) {
    assert.deepEqual(parseVerilogCommand(candidate, files), {
      ok: false, failure: "unsupported-command",
    }, candidate);
  }
});

test("browser command parser rejects missing, duplicate and conflicting files", () => {
  for (const inputs of [
    [],
    [...files, files[0]],
    [{ name: "Other.v", content: "" }],
    [...files, { name: "sim.vvp", content: "old artifact" }],
    [{ name: "../Main.v", content: "" }],
    [{ name: ".", content: "" }],
    [{ name: "Main.v", content: null }],
  ]) {
    assert.deepEqual(parseVerilogCommand(command, inputs), { ok: false, failure: "invalid-input" });
  }
  assert.deepEqual(parseVerilogCommand(command.replace("Main.v &&", "Main.v Main.v &&"), files), {
    ok: false, failure: "invalid-input",
  });
});

test("browser input accounting includes UTF-8 source and the command", () => {
  const oversized = [{ name: "Main.v", content: "한".repeat(Math.ceil(LIMITS.maxTotalBytes / 3)) }];
  assert.deepEqual(parseVerilogCommand(command, oversized), { ok: false, failure: "invalid-input" });
  const exact = [{ name: "Main.v", content: " ".repeat(LIMITS.maxTotalBytes - command.length) }];
  assert.equal(parseVerilogCommand(command, exact).ok, true);
  assert.deepEqual(parseVerilogCommand(command + " ", exact), { ok: false, failure: "invalid-input" });
});
