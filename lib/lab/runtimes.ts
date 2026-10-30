/** Browser HDL capabilities and bounded in-memory input files. */
export type LabToolchain = "verilog" | "bsv" | "chisel";

export function toolchainForRuntime(runtime: string): LabToolchain | undefined {
  const name = runtime.trim().toLowerCase();
  if (name === "iverilog") return "verilog";
  return name === "verilog" || name === "bsv" || name === "chisel" ? name : undefined;
}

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
    // Browser runtimes write these into a scratch directory.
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
