import assert from "node:assert/strict";
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { observationChecks, verilogObserver, parseObservations, splitTop, uncomment } from "./transform.mjs";

const CHISEL_COMMAND = `CP=$(printf '%s:' $CHISEL_JARS/*.jar) && mkdir -p classes && java -cp "$CP" scala.tools.nsc.Main -classpath "$CP" -Xplugin:$(ls $CHISEL_JARS/chisel-plugin*.jar) -language:reflectiveCalls -d classes *.scala && java -cp "$CP:classes" Main`;

export async function generateChisel({ grader, top, work, command }) {
  const root = resolve(import.meta.dirname, "../..");
  const jars = process.env.CHISEL_JAR_CACHE ?? join(root, ".cache/chisel-jars");
  const classpath = readdirSync(jars).filter((name) => name.endsWith(".jar")).sort().map((name) => join(jars, name)).join(":");
  const plugin = readdirSync(jars).find((name) => name.startsWith("chisel-plugin") && name.endsWith(".jar"));
  assert.ok(plugin, "Chisel plugin missing");
  const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin/java") : "java";
  const compile = async (files) => command(java, ["-Xmx1g", "-cp", classpath, "scala.tools.nsc.Main",
    "-classpath", `${classpath}:${join(work, "classes")}`, `-Xplugin:${join(jars, plugin)}`,
    "-language:reflectiveCalls", "-d", "classes", ...files], work);
  mkdirSync(join(work, "classes"));
  const reference = readFileSync(join(grader, "Reference.scala"), "utf8").replace(/\bobject\s+Main\b/, "object PracticePreview");
  writeFileSync(join(work, "Learner.scala"), reference);
  writeFileSync(join(work, "PracticeEmit.scala"), `object PracticeEmit extends App {
    java.nio.file.Files.write(java.nio.file.Paths.get("Dut.fir"),
      _root_.circt.stage.ChiselStage.emitCHIRRTL(new ${top}).getBytes("UTF-8"))
  }\n`);
  await compile(["Learner.scala", "PracticeEmit.scala"]);
  await command(java, ["-Xmx1g", "-cp", `${classpath}:classes`, "PracticeEmit"], work);
  const firrtl = readFileSync(join(work, "Dut.fir"), "utf8").replace(/^(\s*)(printf|fprintf|assert|assume|cover)\(.*$/gm, "$1skip");
  writeFileSync(join(work, "Dut.fir"), firrtl);
  await command("firtool", ["--format=fir", "--verilog", "--disable-all-randomization",
    "--default-layer-specialization=disable", "--disable-annotation-unknown",
    "--lowering-options=disallowLocalVariables,disallowPackedArrays,locationInfoStyle=none,disallowDeclAssignments",
    "--strip-debug-info", "Dut.fir", "-o", "Dut.v"], work);

  const original = readFileSync(join(grader, "TrustedTestbench.v"), "utf8");
  const transformed = observationChecks(original, "chisel");
  const regNames = new Set([...uncomment(original).matchAll(/\breg\s*(?:\[[^\]]+\])?\s*([^;]+);/g)]
    .flatMap((match) => splitTop(match[1], ",").map((name) => name.match(/^\w+/)?.[0])));
  const ports = [...original.matchAll(/\.(\w+)\((\w+)\)/g)].map((match) => ({ port: match[1], name: match[2] }));
  const inputs = ports.filter((port) => port.name !== "clock" && regNames.has(port.name));
  assert.ok(inputs.some((p) => p.name === "reset"));
  const snapshot = inputs.map(() => "%h").join(",");
  let instrumented = verilogObserver(transformed, "", true);
  for (const check of transformed.checks) {
    const marker = `$display("M1 ${check.id}`;
    const index = instrumented.indexOf(marker);
    assert.ok(index >= 0);
    const end = instrumented.indexOf(";", index) + 1;
    instrumented = instrumented.slice(0, end) +
      `\n$display("S1 ${check.id} ${snapshot}", ${inputs.map((p) => p.name).join(", ")});` + instrumented.slice(end);
  }
  instrumented = instrumented.replace(/\bendmodule\b/, `always @(posedge clock)
    $display("C1 ${snapshot}", ${inputs.map((p) => p.name).join(", ")});
endmodule`);
  writeFileSync(join(work, "Capture.v"), instrumented);
  await command("iverilog", ["-g2012", "-s", "practice_tb", "-o", "sim.out", "Dut.v", "Capture.v"], work);
  const capture = (await command("vvp", ["sim.out"], work)).stdout;
  const verilogRecords = parseObservations(capture);
  const masks = capture.split(/\r?\n/).filter((line) => line.startsWith("M1 ")).map((line) => line.split(" ")[2].split(","));
  const events = capture.split(/\r?\n/).filter((line) => /^[CS]1 /.test(line))
    .map((line) => line.replace(/^C1 /, "c ").replace(/^S1 /, "").replace(/[xz]/g, "0"));
  const path = (name) => {
    const port = ports.find((p) => p.name === name)?.port;
    assert.ok(port, `Unknown observation port ${name}`);
    return port === "reset" ? "dut.reset" :
      `dut.${port.split("_").map((part) => /^\d+$/.test(part) ? `(${part})` : part).join(".").replace(/\.\(/g, "(")}`;
  };
  const actual = (expression) => expression.replace(/\b[A-Za-z_]\w*\b/g, (name) => `read(${path(name)})`);
  const cases = transformed.checks.map((check) => {
    const widths = verilogRecords.find((record) => record.id === check.id)?.values.map((value) => value.length);
    assert.ok(widths, `No sample for check ${check.id}`);
    return `case ${check.id} => println("O1 ${check.id} " + ${check.fields.map((field, i) =>
      `bits(${actual(field.expression)}, ${widths[i]})`).join(' + "," + ')})`;
  }).join("\n        ");
  // Keep each JVM string constant under 64 KiB without hiding the schedule in
  // an expected-output table. Only input words, clock edges and check IDs occur.
  const chunks = [];
  for (let i = 0; i < events.length; i += 400) chunks.push(JSON.stringify(events.slice(i, i + 400).join("\n")));
  const source = `// Generated observation schedule. Contains no expected outputs.
import chisel3._
import chiseltest._
import chiseltest.RawTester.test
object Main extends App {
  test(new ${top}) { dut =>
    def poke(data: Data, value: BigInt): Unit = data match {
      case b: Bool => b.poke((value != 0).B)
      case s: SInt =>
        val signed = if (value.testBit(s.getWidth - 1)) value - (BigInt(1) << s.getWidth) else value
        s.poke(signed.S)
      case u: UInt => u.poke(value.U)
      case _ => throw new IllegalArgumentException("Unsupported input")
    }
    def read(data: Data): BigInt = data match {
      case b: Bool => b.peek().litValue
      case s: SInt => s.peek().litValue & ((BigInt(1) << s.getWidth) - 1)
      case u: UInt => u.peek().litValue
      case e: EnumType => e.peek().litValue
      case _ => throw new IllegalArgumentException("Unsupported output")
    }
    def bits(value: BigInt, width: Int): String = {
      val binary = (value & ((BigInt(1) << width) - 1)).toString(2)
      "0" * (width - binary.length) + binary
    }
    val inputs: Seq[Data] = Seq(${inputs.map((p) => path(p.name)).join(", ")})
    val schedule = Seq(${chunks.join(",\n      ")}).mkString("\\n")
    schedule.split("\\n").foreach { line =>
      val fields = line.split(" ")
      val values = fields(1).split(",")
      inputs.zip(values).foreach { case (input, value) => poke(input, BigInt(value, 16)) }
      if (fields(0) == "c") dut.clock.step()
      else fields(0).toInt match {
        ${cases}
        case _ => throw new IllegalArgumentException("Unknown observation")
      }
    }
    println("O1 END")
  }
}
`;
  writeFileSync(join(work, "Observation.scala"), source);
  await compile(["Observation.scala"]);
  const native = await command(java, ["-Xmx1g", "-cp", `${classpath}:classes`, "Main"], work);
  const observations = parseObservations(native.stdout);
  assert.equal(observations.length, verilogRecords.length);
  for (let i = 0; i < observations.length; i++) {
    assert.equal(observations[i].id, verilogRecords[i].id);
    observations[i].values.forEach((value, field) => {
      if (masks[i][field] === "1")
        assert.equal(value, verilogRecords[i].values[field], `Chisel vs original checker: ${top}, row ${i}, field ${field}`);
    });
  }
  return { files: [{ name: "Observation.scala", content: source }], runCommand: CHISEL_COMMAND,
    observations, masks, checks: transformed.checks };
}
