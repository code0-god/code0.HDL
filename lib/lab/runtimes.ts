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

/** Input caps. Piston enforces its own output/CPU/process limits container-side. */
export const LIMITS = {
  maxFiles: 12,
  maxFilenameLength: 100,
  maxTotalBytes: 256 * 1024,
  maxStdinBytes: 16 * 1024,
} as const;

export interface LabFile {
  name: string;
  content: string;
}

/** Returns an error string, or null when the payload is acceptable. */
export function validateFiles(files: unknown): string | null {
  if (!Array.isArray(files) || files.length === 0) {
    return "files must be a non-empty array";
  }
  if (files.length > LIMITS.maxFiles) {
    return `too many files (max ${LIMITS.maxFiles})`;
  }

  let total = 0;
  for (const f of files) {
    if (typeof f !== "object" || f === null) return "each file must be an object";
    const { name, content } = f as Record<string, unknown>;
    if (typeof name !== "string" || name.length === 0) {
      return "each file needs a non-empty name";
    }
    if (name.length > LIMITS.maxFilenameLength) {
      return `filename too long (max ${LIMITS.maxFilenameLength})`;
    }
    // Piston writes these into a scratch dir; keep them from escaping it.
    if (name.includes("/") || name.includes("\\") || name.includes("..")) {
      return `illegal filename: ${name}`;
    }
    if (typeof content !== "string") return "each file needs string content";
    total += content.length;
  }

  if (total > LIMITS.maxTotalBytes) {
    return `payload too large (max ${LIMITS.maxTotalBytes} bytes)`;
  }
  return null;
}
