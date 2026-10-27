import type { LabFile, LabToolchain } from "./runtimes.ts";

export type LabBackend = "browser" | "server";
export type LabExecutionPhase = "loading" | "compiling" | "simulating";
export type LabExecutionProgress = LabExecutionPhase |
  "queued" | "chisel-loading" | "chisel-compiling" | "retrying" | "finishing";
export type LabExecutionFailure =
  | "cancelled"
  | "timeout"
  | "unsupported-command"
  | "unsupported-bdpi"
  | "invalid-input"
  | "engine-unavailable"
  | "engine-error"
  | "output-limit";

export interface LabExecutionOptions {
  readonly signal?: AbortSignal;
  readonly onPhase?: (phase: LabExecutionProgress) => void;
}

export interface LabExecutionResult {
  readonly stdout: string;
  readonly stderr: string;
  readonly compileStderr: string;
  /** Base64 VCD, matching the existing waveform viewer contract. */
  readonly vcd: string | null;
  readonly failed: boolean;
  readonly message?: string;
  readonly failure?: LabExecutionFailure;
}

export const BROWSER_EXECUTION_LIMITS = {
  timeoutMs: 120_000,
  maxOutputBytes: 1024 * 1024,
  maxVcdBytes: 4 * 1024 * 1024,
  maxFileWriteBytes: 16 * 1024 * 1024,
  maxOpenFiles: 64,
  maxFileEntries: 128,
} as const;

export interface VerilogWorkerRequest {
  readonly type: "run";
  readonly command: string;
  readonly files: readonly LabFile[];
}

export type VerilogWorkerResponse =
  | Readonly<{ type: "phase"; phase: LabExecutionPhase }>
  | Readonly<{ type: "result"; result: LabExecutionResult }>;

export function usesBrowserExecution(toolchain: LabToolchain | undefined): boolean {
  return toolchain === "verilog" || toolchain === "bsv" || toolchain === "chisel";
}

export function executionFailure(failure: LabExecutionFailure): LabExecutionResult {
  return { stdout: "", stderr: "", compileStderr: "", vcd: null, failed: true, failure };
}

export function isLabExecutionPhase(value: unknown): value is LabExecutionPhase {
  return value === "loading" || value === "compiling" || value === "simulating";
}

function isFailure(value: unknown): value is LabExecutionFailure {
  return value === "cancelled" || value === "timeout" || value === "unsupported-command" ||
    value === "unsupported-bdpi" ||
    value === "invalid-input" || value === "engine-unavailable" || value === "engine-error" ||
    value === "output-limit";
}

export function isLabExecutionResult(value: unknown): value is LabExecutionResult {
  return typeof value === "object" && value !== null &&
    "stdout" in value && typeof value.stdout === "string" &&
    "stderr" in value && typeof value.stderr === "string" &&
    "compileStderr" in value && typeof value.compileStderr === "string" &&
    "vcd" in value && (value.vcd === null || typeof value.vcd === "string") &&
    "failed" in value && typeof value.failed === "boolean" &&
    (!("message" in value) || typeof value.message === "string") &&
    (!("failure" in value) || isFailure(value.failure));
}
