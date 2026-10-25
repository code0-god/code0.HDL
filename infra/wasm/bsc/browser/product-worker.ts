import { ConsoleStdout, Directory, File, OpenFile, PreopenDirectory, WASI } from "@bjorn3/browser_wasi_shim";
import { z } from "zod";
import { parseBsvCommand } from "../../../../lib/lab/bsv-command.ts";
import { BROWSER_EXECUTION_LIMITS, executionFailure } from "../../../../lib/lab/execution.ts";
import type { LabExecutionResult, VerilogWorkerResponse } from "../../../../lib/lab/execution.ts";
import { executeVerilogJob } from "../../../../lib/lab/verilog-engine.ts";

declare const self: {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  readonly location: { readonly href: string; readonly origin: string };
  postMessage(message: VerilogWorkerResponse): void;
};

const librarySchema = z.array(z.object({
  path: z.string().regex(/^(Libraries|Verilog)\/[A-Za-z0-9_./$-]+$/)
    .refine((path) => !path.split("/").includes("..")),
  content: z.string(),
}));
const encoder = new TextEncoder();
const decoder = new TextDecoder();

self.onmessage = async ({ data }) => {
  self.onmessage = null;
  const finish = (result: LabExecutionResult) => self.postMessage({ type: "result", result });
  if (typeof data !== "object" || data === null || !("type" in data) || data.type !== "run" ||
    !("command" in data) || typeof data.command !== "string" || !("files" in data)) {
    finish(executionFailure("invalid-input"));
    return;
  }
  const plan = parseBsvCommand(data.command, data.files);
  if (!plan.ok) {
    finish(executionFailure(plan.failure));
    return;
  }
  const stdout: string[] = [];
  const stderr: string[] = [];
  const outputLimit = new Error("BSC output limit exceeded");
  let outputBytes = 0;
  const phase = (value: "loading" | "compiling" | "simulating") =>
    self.postMessage({ type: "phase", phase: value });
  try {
    phase("loading");
    const [libraryResponse, compilerResponse] = await Promise.all([
      fetch(new URL("./libraries.json", self.location.href)),
      fetch(new URL("./bsc.wasm", self.location.href)),
    ]);
    if (!libraryResponse.ok || !compilerResponse.ok) {
      finish(executionFailure("engine-unavailable"));
      return;
    }
    const [libraries, module] = await Promise.all([
      libraryResponse.json().then((value: unknown) => librarySchema.parse(value)),
      WebAssembly.compileStreaming(compilerResponse),
    ]);
    const libraryRoot = new Directory([]);
    for (const library of libraries) {
      const parts = library.path.split("/");
      const name = parts.pop();
      if (!name) throw new Error("Invalid BSC library name");
      let directory = libraryRoot;
      for (const part of parts) {
        let next = directory.contents.get(part);
        if (!next) {
          next = new Directory([]);
          directory.contents.set(part, next);
        }
        if (!(next instanceof Directory)) throw new Error("BSC library path collision");
        directory = next;
      }
      directory.contents.set(name, new File(
        Uint8Array.from(atob(library.content), (character) => character.charCodeAt(0)),
        { readonly: true },
      ));
    }
    const root = new Map<string, File | Directory>(plan.files.map(
      (file): [string, File] => [file.name, new File(encoder.encode(file.content))],
    ));
    const capture = (target: string[]) => new ConsoleStdout((bytes: Uint8Array) => {
      outputBytes += bytes.byteLength;
      if (outputBytes > BROWSER_EXECUTION_LIMITS.maxOutputBytes) throw outputLimit;
      target.push(decoder.decode(bytes));
    });
    phase("compiling");
    for (const step of plan.steps) {
      if (step.kind === "schedule") {
        const schedule = root.get(step.name);
        if (!(schedule instanceof File)) throw new Error("BSC schedule was not generated");
        outputBytes += schedule.data.byteLength;
        if (outputBytes > BROWSER_EXECUTION_LIMITS.maxOutputBytes) throw outputLimit;
        stdout.push(decoder.decode(schedule.data));
        continue;
      }
      const wasi = new WASI([
        "bsc", "-sat-stp", "-i", "/bsc/lib", "-verilog", "-u",
        ...(step.showSchedule ? ["-show-schedule"] : []), "-g", step.top, step.entry,
      ], ["BLUESPECDIR=/bsc/lib", "BSC_WASI_CWD=/work", "PWD=/work", "HOME=/work"], [
        new OpenFile(new File([])), capture(stdout), capture(stderr),
        new PreopenDirectory("/bsc/lib", libraryRoot.contents),
        new PreopenDirectory("/work", root), new PreopenDirectory(".", root),
      ]);
      const instance = await WebAssembly.instantiate(module, {
        wasi_snapshot_preview1: wasi.wasiImport,
      });
      const { memory, _start: start } = instance.exports;
      if (!(memory instanceof WebAssembly.Memory) || typeof start !== "function") {
        throw new Error("Invalid BSC WASM exports");
      }
      const exit = wasi.start({ exports: { memory, _start: () => start() } });
      if (exit !== 0) {
        finish({
          stdout: stdout.join(""), stderr: "", compileStderr: stderr.join(""),
          vcd: null, failed: true,
        });
        return;
      }
    }
    const compileStderr = stderr.join("");
    if (!plan.simulation) {
      finish({ stdout: stdout.join(""), stderr: "", compileStderr, vcd: null, failed: false });
      return;
    }
    const generated = [...root.entries()].flatMap(([name, inode]) =>
      inode instanceof File && name.endsWith(".v")
        ? [{ name, content: decoder.decode(inode.data) }] : []);
    if (!generated.some(({ name }) => name === `${plan.simulation?.top}.v`)) {
      throw new Error("BSC did not generate the requested module");
    }
    const primitiveDirectory = libraryRoot.contents.get("Verilog");
    if (!(primitiveDirectory instanceof Directory)) throw new Error("Missing BSC primitives");
    const nativeMain = primitiveDirectory.contents.get("main.v");
    if (!(nativeMain instanceof File)) throw new Error("Missing BSC clock/reset wrapper");
    const sources = [...generated, {
      name: "main.v",
      content: `\`define TOP ${plan.simulation.top}\n${decoder.decode(nativeMain.data)}`,
    }];
    const selected = new Set(sources.map(({ name }) => name));
    for (let index = 0; index < sources.length; index++) {
      const source = sources[index];
      if (!source) throw new Error("Invalid Verilog source inventory");
      for (const [name, inode] of primitiveDirectory.contents) {
        if (!(inode instanceof File) || !name.endsWith(".v") || selected.has(name)) continue;
        const moduleName = name.slice(0, -2);
        if (!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(moduleName)) continue;
        if (new RegExp(`\\b${moduleName.replace(/\$/g, "\\$")}\\s*(?:#\\s*\\(|[A-Za-z_$])`)
          .test(source.content)) {
          sources.push({ name, content: decoder.decode(inode.data) });
          selected.add(name);
        }
      }
    }
    const headers = [...primitiveDirectory.contents].flatMap(([name, inode]) =>
      inode instanceof File && /\.(?:vh|h)$/.test(name)
        ? [{ name, content: decoder.decode(inode.data) }] : []);
    const simulation = await executeVerilogJob({
      ok: true, files: [...sources, ...headers],
      sources: sources.map(({ name }) => name), output: plan.simulation.output,
      runtimeArgs: plan.simulation.runtimeArgs,
    }, new URL("/wasm/iverilog/11.0-84b4ebe-1/", self.location.origin), phase, "2005");
    if (encoder.encode(stdout.join("") + simulation.stdout + compileStderr + simulation.stderr)
      .byteLength > BROWSER_EXECUTION_LIMITS.maxOutputBytes) {
      finish({ ...executionFailure("output-limit"), compileStderr });
      return;
    }
    finish({
      ...simulation, stdout: stdout.join("") + simulation.stdout,
      compileStderr: compileStderr + simulation.compileStderr,
    });
  } catch (error) {
    finish({
      ...executionFailure(error === outputLimit ? "output-limit" : "engine-error"),
      stdout: stdout.join(""), compileStderr: stderr.join(""),
    });
  }
};
