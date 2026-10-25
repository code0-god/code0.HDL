// Run in Node, or import runSmoke() inside a module Worker.
const defaultAssets = new URL("../../../public/wasm/iverilog/14.0-c7530db-1/", import.meta.url);

export const compilerConfig = [
  "generation:2012",
  "generation:icarus-misc",
  "generation:xtypes",
  "functor:cprop",
  "functor:nodangle",
  "flag:DLL=vvp.tgt",
  "module:system",
  "module:v2005_math",
  "module:v2009",
  "module:va_math",
  "out:/work/program.vvp",
  "",
].join("\n");

function check(condition, message) {
  if (!condition) throw new Error(message);
}

async function moduleFor(name, assets) {
  const { default: factory } = await import(new URL(`${name}.mjs`, assets).href);
  const stdout = [];
  const stderr = [];
  let exitCode;
  const module = await factory({
    noInitialRun: true,
    print: (line) => stdout.push(line),
    printErr: (line) => stderr.push(line),
    onExit: (code) => { exitCode = code; },
  });
  check(stdout.length === 0 && stderr.length === 0, `${name}: automatic main execution`);
  module.FS.mkdir("/work");
  module.FS.chdir("/work");
  return {
    module, stdout, stderr,
    run(argv) {
      const result = module.callMain(argv);
      return exitCode ?? result;
    },
  };
}

async function compile(source, assets) {
  const pp = await moduleFor("ivlpp", assets);
  pp.module.FS.writeFile("/work/main.v", source);
  pp.module.FS.writeFile("/work/pp.flags", "D:__ICARUS__=1\n");
  const preprocessExit = pp.run(["-L", "-F", "/work/pp.flags", "-o", "/work/preprocessed.v", "/work/main.v"]);
  check(preprocessExit === 0, `ivlpp exit ${preprocessExit}: ${pp.stderr.join("\n")}`);
  const compiler = await moduleFor("ivl", assets);
  compiler.module.FS.writeFile("/work/preprocessed.v", pp.module.FS.readFile("/work/preprocessed.v"));
  compiler.module.FS.writeFile("/work/ivl.conf", compilerConfig);
  const exit = compiler.run(["-C", "/work/ivl.conf", "/work/preprocessed.v"]);
  return { compiler, exit, preprocessExit };
}

export async function runSmoke(assets = defaultAssets) {
  // Given: preprocessing, math, timed signal changes, and waveform output.
  const source = [
    "`timescale 1ns/1ps",
    "`define VALUE 37",
    "module smoke;",
    "reg clk = 0;",
    "initial begin",
    '  $dumpfile("smoke.vcd"); $dumpvars(0, smoke);',
    "  #1 clk = 1; #1 clk = 0;",
    '  if (`VALUE != 37 || $clog2(9) != 4 || $sqrt(81.0) != 9.0) $fatal(1, "bad arithmetic");',
    '  $display("ICARUS_WASM_SMOKE_OK");',
    "  $finish;",
    "end",
    "endmodule",
  ].join("\n");
  // When: run the actual three-stage WASM toolchain.
  const valid = await compile(source, assets);
  check(valid.exit === 0, `ivl exit ${valid.exit}: ${valid.compiler.stderr.join("\n")}`);
  const runtime = await moduleFor("vvp", assets);
  runtime.module.FS.writeFile("/work/program.vvp", valid.compiler.module.FS.readFile("/work/program.vvp"));
  const runtimeExit = runtime.run(["-n", "/work/program.vvp"]);
  const vcd = runtime.module.FS.readFile("/work/smoke.vcd", { encoding: "utf8" });
  // Then: exact marker, successful status, and timed waveform records.
  check(runtimeExit === 0, `vvp exit ${runtimeExit}: ${runtime.stderr.join("\n")}`);
  check(runtime.stdout.filter((line) => line === "ICARUS_WASM_SMOKE_OK").length === 1, "Missing exact smoke marker");
  check(/\$enddefinitions \$end/.test(vcd) && /#1000/.test(vcd) && /#2000/.test(vcd), "Missing VCD definitions or transitions");

  // Given malformed source; when compiled; then preserve a nonzero syntax error.
  const malformed = await compile("module broken; initial begin = ; end endmodule\n", assets);
  check(Number.isInteger(malformed.exit) && malformed.exit !== 0, "Malformed source unexpectedly compiled");
  check(/syntax error/.test(malformed.compiler.stderr.join("\n")), "Missing syntax-error diagnostic");
  return {
    valid: { preprocessExit: valid.preprocessExit, compileExit: valid.exit, runtimeExit, stdout: runtime.stdout, stderr: runtime.stderr },
    malformed: { compileExit: malformed.exit, stderr: malformed.compiler.stderr },
    vcd: { bytes: vcd.length, definitions: true, timestamps: [1000, 2000] },
  };
}

if (typeof process !== "undefined" && process.argv[1]?.endsWith("/smoke.mjs")) {
  const assets = process.env.SMOKE_ASSET_URL
    ? new URL(process.env.SMOKE_ASSET_URL)
    : defaultAssets;
  console.log(JSON.stringify(await runSmoke(assets), null, 2));
  // Emscripten's Node exit shim sets process.exitCode for the intentionally
  // rejected source. The assertions above, not that expected rejection, decide
  // the smoke command's status.
  process.exitCode = 0;
}
