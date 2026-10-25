import type { LabFile } from "./runtimes.ts";
import { LIMITS, utf8ByteLength, validateFiles } from "./runtimes.ts";

export type VerilogCommand =
  | Readonly<{
      ok: true;
      files: readonly LabFile[];
      sources: readonly string[];
      output: string;
      runtimeArgs?: readonly string[];
    }>
  | Readonly<{ ok: false; failure: "unsupported-command" | "invalid-input" }>;

function isCommandFilename(value: string): boolean {
  return /^[A-Za-z0-9_.][A-Za-z0-9_.-]*$/.test(value) &&
    value !== "." && !value.includes("..") && value.length <= LIMITS.maxFilenameLength;
}

/** The shipped examples' command grammar, not a browser implementation of Bash. */
export function parseVerilogCommand(command: string, files: unknown): VerilogCommand {
  const validated = validateFiles(files);
  if (!validated.ok) return { ok: false, failure: "invalid-input" };

  const names = new Set(validated.files.map((file) => file.name));
  const totalBytes = utf8ByteLength(command) +
    validated.files.reduce((total, file) => total + utf8ByteLength(file.content), 0);
  if (names.size !== validated.files.length || names.has(".") || totalBytes > LIMITS.maxTotalBytes) {
    return { ok: false, failure: "invalid-input" };
  }

  const args = command.trim().split(/\s+/);
  const separator = args.indexOf("&&");
  if (
    args[0] !== "iverilog" || args[1] !== "-g2012" || args[2] !== "-o" ||
    separator < 5 || separator !== args.length - 3 ||
    args[separator + 1] !== "vvp" || args[separator + 2] !== args[3] ||
    !isCommandFilename(args[3])
  ) {
    return { ok: false, failure: "unsupported-command" };
  }

  const sources = args.slice(4, separator);
  if (!sources.every(isCommandFilename)) return { ok: false, failure: "unsupported-command" };
  if (sources.some((name) => !names.has(name)) || names.has(args[3]) ||
    new Set(sources).size !== sources.length) {
    return { ok: false, failure: "invalid-input" };
  }
  return { ok: true, files: validated.files, sources, output: args[3] };
}
