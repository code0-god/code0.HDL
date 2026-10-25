import { ConsoleStdout, Directory, File, OpenFile, PreopenDirectory, WASI } from "@bjorn3/browser_wasi_shim";
import { z } from "zod";
import { BROWSER_EXECUTION_LIMITS } from "@/lib/lab/execution";
import { executeVerilogJob } from "@/lib/lab/verilog-engine";
import { validateFiles } from "@/lib/lab/runtimes";

const filename = z.string().regex(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/)
  .refine((name) => !name.includes(".."));
const requestSchema = z.object({
  entry: filename,
  top: z.string().regex(/^[A-Za-z_][A-Za-z0-9_$]*$/),
  files: z.unknown(),
  showSchedule: z.boolean().default(false),
});
const librarySchema = z.array(z.object({
  path: z.string().regex(/^(Libraries|Verilog)\/[A-Za-z0-9_./$-]+$/)
    .refine((path) => !path.split("/").includes("..")),
  content: z.string(),
}));
const encoder = new TextEncoder();
const decoder = new TextDecoder();

self.onmessage = async (event: MessageEvent<unknown>) => {
  try {
    const request = requestSchema.parse(event.data);
    const inputs = validateFiles(request.files);
    if (!inputs.ok || !inputs.files.some((file) => file.name === request.entry)) {
      throw new Error("Invalid BSV source files");
    }
    const phase = (name: string) => self.postMessage({ type: "phase", phase: name });
    phase("loading");
    const response = await fetch(new URL("./assets/libraries.json", self.location.href));
    if (!response.ok) throw new Error(`Library HTTP ${response.status}`);
    const libraries = librarySchema.parse(await response.json());
    const libraryRoot = new Directory([]);
    for (const library of libraries) {
      const parts = library.path.split("/");
      const name = parts.pop();
      if (!name) throw new Error("Invalid library name");
      let directory = libraryRoot;
      for (const part of parts) {
        let next = directory.contents.get(part);
        if (!next) {
          next = new Directory([]);
          directory.contents.set(part, next);
        }
        if (!(next instanceof Directory)) throw new Error("Library path collision");
        directory = next;
      }
      const bytes = Uint8Array.from(atob(library.content), (character) => character.charCodeAt(0));
      directory.contents.set(name, new File(bytes, { readonly: true }));
    }
    const root = new Map<string, File | Directory>(inputs.files.map(
      (file): [string, File] => [file.name, new File(encoder.encode(file.content))],
    ));
    const stdout: string[] = [];
    const stderr: string[] = [];
    let outputBytes = 0;
    const capture = (target: string[]) => new ConsoleStdout((bytes: Uint8Array) => {
      outputBytes += bytes.byteLength;
      if (outputBytes > BROWSER_EXECUTION_LIMITS.maxOutputBytes) {
        throw new Error("BSC output limit exceeded");
      }
      target.push(decoder.decode(bytes));
    });
    const wasi = new WASI([
      "bsc", "-sat-stp", "-i", "/bsc/lib", "-verilog", "-u",
      ...(request.showSchedule ? ["-show-schedule"] : []),
      "-g", request.top, request.entry,
    ], ["BLUESPECDIR=/bsc/lib", "BSC_WASI_CWD=/work", "PWD=/work", "HOME=/work"], [
      new OpenFile(new File([])),
      capture(stdout), capture(stderr),
      new PreopenDirectory("/bsc/lib", libraryRoot.contents),
      new PreopenDirectory("/work", root),
      new PreopenDirectory(".", root),
    ]);
    const module = await WebAssembly.compileStreaming(fetch(
      new URL("./assets/bsc.wasm", self.location.href),
    ));
    const instance = await WebAssembly.instantiate(module, {
      wasi_snapshot_preview1: wasi.wasiImport,
    });
    const { memory, _start: start } = instance.exports;
    if (!(memory instanceof WebAssembly.Memory) || typeof start !== "function") {
      throw new Error("Invalid BSC WASM exports");
    }
    phase("bsv-compiling");
    const exit = wasi.start({ exports: { memory, _start: () => start() } });
    const generated = [...root.entries()].flatMap(([name, inode]) =>
      inode instanceof File && name.endsWith(".v")
        ? [{ name, content: decoder.decode(inode.data) }] : []);
    const schedule = root.get(`${request.top}.sched`);
    const compile = {
      exit, stdout: stdout.join(""), stderr: stderr.join(""),
      schedule: schedule instanceof File ? decoder.decode(schedule.data) : "",
      generated, files: [...root.keys()], linearMemoryBytes: memory.buffer.byteLength,
    };
    self.postMessage({ type: "compiled", compile });
    if (exit !== 0) {
      self.postMessage({ type: "result", result: { compile, failed: true, vcd: null } });
      return;
    }
    if (!generated.some((file) => file.name === `${request.top}.v`)) {
      throw new Error("BSC exited successfully without the requested Verilog module");
    }

    const primitiveDirectory = libraryRoot.contents.get("Verilog");
    if (!(primitiveDirectory instanceof Directory)) throw new Error("Missing Verilog primitives");
    const nativeMain = primitiveDirectory.contents.get("main.v");
    if (!(nativeMain instanceof File)) throw new Error("Missing matching BSC clock/reset wrapper");
    // Use the release's exact clock/reset wrapper, with the same TOP macro as
    // bsc -e, without spawning a host compiler or changing simulation timing.
    const main = {
      name: "main.v",
      content: `\`define TOP ${request.top}\n${decoder.decode(nativeMain.data)}`,
    };
    const sources = [...generated, main];
    const selected = new Set(sources.map((file) => file.name));
    // Include only instantiated public primitives; unused primitive tops would
    // otherwise become independent Icarus roots. This prototype uses Reg tops.
    for (let index = 0; index < sources.length; index++) {
      const source = sources[index];
      if (!source) throw new Error("Invalid generated source inventory");
      for (const [name, inode] of primitiveDirectory.contents) {
        if (!(inode instanceof File) || !name.endsWith(".v") || selected.has(name)) continue;
        const moduleName = name.slice(0, -2);
        if (!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(moduleName)) continue;
        if (new RegExp(`\\b${moduleName.replace(/\$/g, "\\$")}\\s*(?:#\\s*\\(|[A-Za-z_$])`).test(source.content)) {
          sources.push({ name, content: decoder.decode(inode.data) });
          selected.add(name);
        }
      }
    }
    const headers = [...primitiveDirectory.contents].flatMap(([name, inode]) =>
      inode instanceof File && /\.(?:vh|h)$/.test(name)
        ? [{ name, content: decoder.decode(inode.data) }] : []);
    phase("verilog-compiling");
    const simulation = await executeVerilogJob({
      ok: true, files: [...sources, ...headers],
      sources: sources.map((file) => file.name), output: "sim.out",
    }, new URL("./iverilog/", self.location.href), phase, "2005");
    self.postMessage({
      type: "result",
      result: { compile, ...simulation, primitiveFiles: [...selected] },
    });
  } catch (error) {
    self.postMessage({
      type: "error",
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
