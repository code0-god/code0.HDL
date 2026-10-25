import { BROWSER_EXECUTION_LIMITS, executionFailure } from "./execution.ts";
import type { LabExecutionFailure, LabExecutionPhase, LabExecutionResult } from "./execution.ts";
import type { LabFile } from "./runtimes.ts";
import { utf8ByteLength } from "./runtimes.ts";
import type { VerilogCommand } from "./verilog-command.ts";

interface ModuleStream {
  position: number;
}

interface ModuleFilesystem {
  mkdir(path: string): void;
  chdir(path: string): void;
  writeFile(path: string, content: string | Uint8Array): void;
  readFile(path: string): Uint8Array;
  readdir(path: string): string[];
  stat(path: string): { size: number };
  open(path: unknown, flags: unknown, mode?: number): ModuleStream;
  close(stream: ModuleStream): void;
  write(
    stream: ModuleStream, buffer: unknown, offset: number, length: number,
    position?: number, canOwn?: boolean
  ): number;
}

interface IcarusModule {
  readonly FS: ModuleFilesystem;
  callMain(args: string[]): number | undefined;
}

class EngineFailure extends Error {
  constructor(readonly failure: LabExecutionFailure) {
    super(failure);
    this.name = "EngineFailure";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isModule(value: unknown): value is IcarusModule {
  if (!isRecord(value) || typeof value.callMain !== "function") return false;
  const filesystem = value.FS;
  return isRecord(filesystem) &&
    ["mkdir", "chdir", "writeFile", "readFile", "readdir", "stat", "open", "close", "write"]
      .every((key) => typeof filesystem[key] === "function");
}

function limitFilesystem(fs: ModuleFilesystem): void {
  const write = fs.write.bind(fs);
  const open = fs.open.bind(fs);
  const close = fs.close.bind(fs);
  const paths = new Set<unknown>();
  const streams = new Set<unknown>();
  let written = 0;
  fs.write = (stream, buffer, offset, length, position, canOwn) => {
    if (written + length > BROWSER_EXECUTION_LIMITS.maxFileWriteBytes ||
      (position ?? stream.position) + length > BROWSER_EXECUTION_LIMITS.maxFileWriteBytes) {
      throw new EngineFailure("output-limit");
    }
    const count = write(stream, buffer, offset, length, position, canOwn);
    written += count;
    return count;
  };
  fs.open = (path, flags, mode) => {
    if (streams.size >= BROWSER_EXECUTION_LIMITS.maxOpenFiles ||
      (!paths.has(path) && paths.size >= BROWSER_EXECUTION_LIMITS.maxFileEntries)) {
      throw new EngineFailure("output-limit");
    }
    const stream = open(path, flags, mode);
    paths.add(path);
    streams.add(stream);
    return stream;
  };
  fs.close = (stream) => {
    close(stream);
    streams.delete(stream);
  };
}

function bytes(module: IcarusModule, path: string): Uint8Array {
  const content = module.FS.readFile(path);
  if (!(content instanceof Uint8Array)) throw new EngineFailure("engine-error");
  return content;
}

function base64(content: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < content.length; offset += 8192) {
    binary += String.fromCharCode(...content.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export async function executeVerilogJob(
  plan: Extract<VerilogCommand, { ok: true }>,
  assets: URL,
  onPhase: (phase: LabExecutionPhase) => void,
  generation: "2005" | "2012" = "2012"
): Promise<LabExecutionResult> {
  const stdout: string[] = [];
  const stderr: string[] = [];
  let outputBytes = 0;
  const collect = (target: string[], line: string) => {
    const text = `${line}\n`;
    const size = utf8ByteLength(text);
    if (outputBytes + size > BROWSER_EXECUTION_LIMITS.maxOutputBytes) {
      throw new EngineFailure("output-limit");
    }
    outputBytes += size;
    target.push(text);
  };
  const result = (failed: boolean, vcd: string | null = null): LabExecutionResult => ({
    stdout: stdout.join(""), stderr: stderr.join(""), compileStderr: "", vcd, failed,
  });

  async function stage(name: "ivlpp" | "ivl" | "vvp", files: readonly LabFile[]) {
    let imported: unknown;
    try {
      imported = await import(
        /* webpackIgnore: true */ new URL(`${name}.mjs`, assets).href
      );
    } catch {
      throw new EngineFailure("engine-unavailable");
    }
    if (!isRecord(imported) || typeof imported.default !== "function") {
      throw new EngineFailure("engine-unavailable");
    }
    let exitCode: number | undefined;
    const created: unknown = await imported.default({
      noInitialRun: true,
      locateFile: (path: string) => new URL(path, assets).href,
      print: (line: string) => collect(stdout, line),
      printErr: (line: string) => collect(stderr, line),
      onExit: (code: number) => { exitCode = code; },
    });
    if (!isModule(created)) throw new EngineFailure("engine-unavailable");
    limitFilesystem(created.FS);
    created.FS.mkdir("/work");
    created.FS.mkdir("/engine");
    created.FS.chdir("/work");
    for (const file of files) created.FS.writeFile(`/work/${file.name}`, file.content);
    return {
      module: created,
      run(args: string[]): number {
        const returned = created.callMain(args);
        const code = exitCode ?? returned;
        if (typeof code !== "number" || !Number.isInteger(code)) {
          throw new EngineFailure("engine-error");
        }
        return code;
      },
    };
  }

  try {
    onPhase("loading");
    const preprocessor = await stage("ivlpp", plan.files);
    preprocessor.module.FS.writeFile("/engine/pp.flags", "D:__ICARUS__=1\n");
    onPhase("compiling");
    const ppCode = preprocessor.run([
      "-L", "-F", "/engine/pp.flags", "-o", "/engine/preprocessed.v", ...plan.sources,
    ]);
    if (ppCode !== 0) return result(true);

    const compiler = await stage("ivl", plan.files);
    compiler.module.FS.writeFile(
      "/engine/preprocessed.v",
      bytes(preprocessor.module, "/engine/preprocessed.v")
    );
    compiler.module.FS.writeFile("/engine/ivl.conf", [
      `generation:${generation}`,
      "generation:icarus-misc",
      "generation:xtypes",
      "functor:cprop",
      "functor:nodangle",
      "flag:DLL=vvp.tgt",
      "module:system",
      "module:v2005_math",
      "module:v2009",
      "module:va_math",
      `out:/work/${plan.output}`,
      "",
    ].join("\n"));
    const compileCode = compiler.run(["-C", "/engine/ivl.conf", "/engine/preprocessed.v"]);
    if (compileCode !== 0) return result(true);

    const runtime = await stage("vvp", plan.files);
    runtime.module.FS.writeFile(
      `/work/${plan.output}`,
      bytes(compiler.module, `/work/${plan.output}`)
    );
    onPhase("simulating");
    const runCode = runtime.run(["-n", `/work/${plan.output}`, ...(plan.runtimeArgs ?? [])]);
    if (!runtime.module.FS.readdir("/work").includes("dump.vcd")) return result(runCode !== 0);
    if (runtime.module.FS.stat("/work/dump.vcd").size > BROWSER_EXECUTION_LIMITS.maxVcdBytes) {
      throw new EngineFailure("output-limit");
    }
    return result(runCode !== 0, base64(bytes(runtime.module, "/work/dump.vcd")));
  } catch (error) {
    return {
      ...executionFailure(error instanceof EngineFailure ? error.failure : "engine-error"),
      stdout: stdout.join(""),
      stderr: stderr.join(""),
    };
  }
}
