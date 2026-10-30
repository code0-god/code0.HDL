import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parse } from "yaml";
import { observationChecks, parseObservations, verilogObserver } from "./transform.mjs";

const exec = promisify(execFile);
const root = resolve(import.meta.dirname, "../..");
const checkOnly = process.argv.includes("--check");
const selected = process.argv.find((arg) => arg.startsWith("--language="))?.split("=")[1];
const selectedId = process.argv.find((arg) => arg.startsWith("--id="))?.split("=")[1];
const writeGenerated = (path, content) => {
  if (checkOnly) assert.equal(readFileSync(path, "utf8"), content, `Generated artifact drift: ${path}`);
  else { mkdirSync(resolve(path, ".."), { recursive: true }); writeFileSync(path, content); }
};
export async function command(bin, args, cwd) {
  try {
    return await exec(bin, args, { cwd, timeout: 180_000, maxBuffer: 16 * 1024 * 1024,
      env: process.env });
  } catch (error) {
    throw new Error(`${bin} ${args.join(" ")}\n${error.stdout ?? ""}\n${error.stderr ?? ""}`, { cause: error });
  }
}

for (const language of selected ? [selected] : ["verilog", "bsv", "chisel"]) {
  const languagePath = join(root, "practice", language);
  for (const chapter of readdirSync(languagePath).sort()) {
    for (const slug of readdirSync(join(languagePath, chapter)).sort()) {
      const id = `${chapter}/${slug}`;
      if (selectedId && id !== selectedId) continue;
      const problem = join(languagePath, id);
      if (!existsSync(join(problem, "problem.yaml"))) continue;
      const metadata = parse(readFileSync(join(problem, "problem.yaml"), "utf8"));
      const grader = join(problem, "grader");
      const work = mkdtempSync(join(tmpdir(), "code0-observation-"));
      try {
        let files;
        let runCommand;
        let observations;
        let masks = [];
        let checks;
        if (language === "bsv") {
          const transformed = observationChecks(readFileSync(join(grader, "Testbench.bsv"), "utf8"), "bsv");
          checks = transformed.checks;
          writeFileSync(join(work, "Main.bsv"), readFileSync(join(grader, "Reference.bsv")));
          const adapter = metadata.graderAdapter ?
            { name: metadata.graderAdapter, content: readFileSync(join(grader, metadata.graderAdapter), "utf8") } : null;
          if (adapter) writeFileSync(join(work, adapter.name), adapter.content);
          const observerSource = transformed.source
            .replace(/^\s*Reg#\(Bit#\(4\)\) expected <- mkReg\(0\);\s*$/gm, "")
            .replace(/^\s*expected <=[^;]+;\s*$/gm, "");
          writeFileSync(join(work, "Testbench.bsv"), observerSource);
          const flags = ["-remove-dollar", "-no-show-timestamps", "-no-show-version", "-verilog", "-u"];
          await command("bsc", [...flags, "-g", metadata.graderTop, adapter?.name ?? "Main.bsv"], work);
          await command("bsc", [...flags, "-g", "mkTestbench", "Testbench.bsv"], work);
          const observer = readFileSync(join(work, "mkTestbench.v"), "utf8").trimEnd() + "\n";
          assert.ok(!/\bexpected\w*\b|\bPRACTICE_PASS\b/.test(observer), `${id}: private oracle survived BSC elimination`);
          await command("bsc", ["-verilog", "-e", "mkTestbench", "-vsim", "iverilog", "-o", "sim.out"], work);
          const execution = await command("vvp", ["sim.out"], work);
          observations = parseObservations(execution.stdout);
          files = [{ name: "mkTestbench.v", content: observer }, ...(adapter ? [adapter] : [])];
          runCommand = `bsc -verilog -u -g ${metadata.graderTop} ${adapter?.name ?? "Main.bsv"} && bsc -verilog -e mkTestbench -vsim iverilog -o sim.out && vvp sim.out`;
        } else if (language === "verilog") {
          const transformed = observationChecks(readFileSync(join(grader, "TrustedTestbench.v"), "utf8"), "verilog");
          checks = transformed.checks;
          const observer = verilogObserver(transformed, id);
          const reference = readFileSync(join(grader, "Reference.v"), "utf8").split("// ---- public testbench:")[0];
          writeFileSync(join(work, "Dut.v"), reference);
          writeFileSync(join(work, "Observation.v"), verilogObserver(transformed, id, true));
          await command("iverilog", ["-g2012", "-s", "practice_tb", "-o", "sim.out", "Dut.v", "Observation.v"], work);
          const execution = await command("vvp", ["sim.out"], work);
          observations = parseObservations(execution.stdout);
          masks = execution.stdout.split(/\r?\n/).filter((line) => line.startsWith("M1 ")).map((line) => line.split(" ")[2].split(","));
          writeFileSync(join(work, "Observation.v"), observer);
          await command("iverilog", ["-g2012", "-s", "practice_tb", "-o", "sim.out", "Dut.v", "Observation.v"], work);
          assert.deepEqual(parseObservations((await command("vvp", ["sim.out"], work)).stdout), observations,
            `${id}: removing the oracle changed stimulus or observation order`);
          files = [{ name: "Observation.v", content: observer }];
          runCommand = "iverilog -g2012 -o sim.out Dut.v Observation.v && vvp sim.out";
        } else {
          const { generateChisel } = await import("./chisel.mjs");
          ({ files, runCommand, observations, masks, checks } = await generateChisel({ grader, top: metadata.graderTop, work, command }));
        }
        assert.ok(observations.length, `${language}/${id}: empty trace`);
        const publicPlan = { version: 1, language, top: metadata.graderTop, command: runCommand, files };
        const revision = createHash("sha256").update(JSON.stringify(publicPlan)).digest("hex");
        const expected = { private: "CODE0_PRIVATE_EXPECTED_V1", version: 1, revision,
          records: observations.map((record, i) => {
            const bound = language === "bsv" ? checks[record.id]?.condition.match(/^cycle < (\d+)$/) : null;
            return { ...record, masks: masks[i] ?? record.values.map(() => "1"),
              ...(bound ? { minimum: Number(bound[1]) } : {}) };
          }),
          feedback: checks.map((c) => ({ id: c.id, message: c.feedback,
            signals: c.fields.map((field) => field.expression),
            revealExpected: /\bexpected\b/.test(c.feedback) })) };
        writeGenerated(join(problem, "observation", "plan.json"), JSON.stringify({ ...publicPlan, revision }, null, 2) + "\n");
        writeGenerated(join(grader, "expected.json"), JSON.stringify(expected, null, 2) + "\n");
        console.log("OBSERVATION_GENERATED", language, id, observations.length);
      } finally {
        rmSync(work, { recursive: true, force: true });
      }
    }
  }
}
