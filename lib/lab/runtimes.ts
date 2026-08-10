/**
 * Single source of truth for what the lab is allowed to execute.
 *
 * Keys are what a caller may ask for; values are the Piston language id.
 * A language absent from this map is rejected before any request reaches
 * Piston — the lab is a whitelist, not a passthrough.
 */
export const LAB_LANGUAGES: Record<string, string> = {
  c: "c",
  "c++": "c++",
  cpp: "c++",
  "g++": "c++",
  rust: "rust",
  rs: "rust",
  verilog: "iverilog",
  iverilog: "iverilog",
  // Custom packages assembled by infra/piston/install-package.sh. Both compile
  // down to Verilog and simulate with the iverilog bundled into their package.
  bsv: "bsv",
  bluespec: "bsv",
  chisel: "chisel",
  chisel3: "chisel",
  // The multi-toolchain shell: one sandbox carrying every compiler above, so a
  // session can build and run across languages. PATH inside it is narrowed to
  // the bundled commands.
  lab: "lab",
  shell: "lab",
};

export function resolveLanguage(input: string): string | null {
  return LAB_LANGUAGES[input.trim().toLowerCase()] ?? null;
}

export type LabToolchain = "c" | "c++" | "rust" | "verilog" | "bsv" | "chisel";

const LAB_TOOLCHAINS: ReadonlySet<string> = new Set<LabToolchain>([
  "c",
  "c++",
  "rust",
  "verilog",
  "bsv",
  "chisel",
]);

export function isLabToolchain(value: unknown): value is LabToolchain {
  return typeof value === "string" && LAB_TOOLCHAINS.has(value);
}

export function toolchainForRuntime(runtime: string): LabToolchain | undefined {
  const normalized = runtime.trim().toLowerCase();
  if (isLabToolchain(normalized)) return normalized;
  if (normalized === "iverilog") return "verilog";
  return undefined;
}

export interface PistonMemoryLimits {
  readonly compile_memory_limit: number;
  readonly run_memory_limit: number;
}

const MIB = 1024 * 1024;
const BASE_MEMORY = 256 * MIB;
const TOOLCHAIN_MEMORY: Readonly<Record<LabToolchain, number>> = {
  c: 704 * MIB,
  "c++": 704 * MIB,
  rust: 704 * MIB,
  verilog: BASE_MEMORY,
  bsv: 512 * MIB,
  chisel: 704 * MIB,
};

/**
 * Dedicated Piston packages compile in Piston's compile stage. The `lab`
 * package is a shell wrapper, so its compiler runs during Piston's run stage.
 */
export function pistonMemoryLimits(language: string, toolchain?: LabToolchain): PistonMemoryLimits {
  if (language === "lab") {
    const runMemory = TOOLCHAIN_MEMORY[toolchain ?? "chisel"];
    return { compile_memory_limit: BASE_MEMORY, run_memory_limit: runMemory };
  }

  const dedicatedToolchain = toolchainForRuntime(language) ?? "chisel";
  return {
    compile_memory_limit: TOOLCHAIN_MEMORY[dedicatedToolchain],
    run_memory_limit: BASE_MEMORY,
  };
}

/** Input caps. Piston enforces its own output/CPU/process limits container-side. */
export const LIMITS = {
  maxFiles: 12,
  maxFilenameLength: 100,
  maxTotalBytes: 256 * 1024,
  maxStdinBytes: 16 * 1024,
} as const;

const utf8Encoder = new TextEncoder();

export function utf8ByteLength(value: string): number {
  return utf8Encoder.encode(value).byteLength;
}

export interface LabFile {
  name: string;
  content: string;
}

export type FileValidationResult =
  | Readonly<{ readonly ok: true; readonly files: readonly LabFile[] }>
  | Readonly<{ readonly ok: false; readonly error: string }>;

export function validateFiles(files: unknown): FileValidationResult {
  if (!Array.isArray(files) || files.length === 0) {
    return { ok: false, error: "files must be a non-empty array" };
  }
  if (files.length > LIMITS.maxFiles) {
    return { ok: false, error: `too many files (max ${LIMITS.maxFiles})` };
  }

  let total = 0;
  const parsedFiles: LabFile[] = [];
  for (const file of files) {
    if (typeof file !== "object" || file === null) {
      return { ok: false, error: "each file must be an object" };
    }
    const name = "name" in file ? file.name : undefined;
    const content = "content" in file ? file.content : undefined;
    if (typeof name !== "string" || name.length === 0) {
      return { ok: false, error: "each file needs a non-empty name" };
    }
    if (name.length > LIMITS.maxFilenameLength) {
      return { ok: false, error: `filename too long (max ${LIMITS.maxFilenameLength})` };
    }
    // Piston writes these into a scratch dir; keep them from escaping it.
    if (name.includes("/") || name.includes("\\") || name.includes("..")) {
      return { ok: false, error: `illegal filename: ${name}` };
    }
    if (typeof content !== "string") {
      return { ok: false, error: "each file needs string content" };
    }
    total += utf8ByteLength(content);
    parsedFiles.push({ name, content });
  }

  if (total > LIMITS.maxTotalBytes) {
    return { ok: false, error: `payload too large (max ${LIMITS.maxTotalBytes} bytes)` };
  }
  return { ok: true, files: parsedFiles };
}
