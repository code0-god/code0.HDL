import type { LabFile, LabToolchain } from "@/lib/lab/runtimes";
import { executionFailure, usesBrowserExecution } from "./execution.ts";
import type { LabExecutionOptions, LabExecutionResult } from "./execution.ts";
export type { LabExecutionResult } from "./execution.ts";

/**
 * The browser's half of the execution API, in one place.
 *
 * Home, the persistent lab, and Practice agree on output and failure semantics,
 * whether a public run uses the browser or the server.
 */

const VCD_RE = /---BEGIN VCD---\n([\s\S]*?)\n---END VCD---/;

/**
 * Splits the base64 waveform back out of stdout. Piston returns no files, so a
 * VCD leaves the sandbox between markers the lab runtime writes.
 */
export function splitWaveform(stdout: string): { text: string; vcd: string | null } {
  const match = VCD_RE.exec(stdout);
  if (!match) return { text: stdout, vcd: null };
  return { text: stdout.replace(VCD_RE, "").trimEnd(), vcd: match[1] };
}

const failure = (stderr: string): LabExecutionResult => ({
  stdout: "",
  stderr,
  compileStderr: "",
  vcd: null,
  failed: true,
});

/**
 * Public HDLs run only in local browser runtimes. Other toolchains retain the
 * lab-shell API. A local failure never uploads source as a fallback.
 */
export async function executeLab(
  command: string,
  files: LabFile[],
  toolchain?: LabToolchain,
  options: LabExecutionOptions = {}
): Promise<LabExecutionResult> {
  if (options.signal?.aborted) return executionFailure("cancelled");
  if (usesBrowserExecution(toolchain)) {
    try {
      if (toolchain === "chisel") {
        const { executeChisel } = await import("./chisel-browser.ts");
        return await executeChisel(command, files, options);
      }
      if (toolchain === "bsv") {
        const { executeBsv } = await import("./bsv-browser.ts");
        return await executeBsv(command, files, options);
      }
      const { executeVerilog } = await import("./verilog-browser.ts");
      return await executeVerilog(command, files, options);
    } catch {
      return executionFailure(options.signal?.aborted ? "cancelled" : "engine-unavailable");
    }
  }

  let body: {
    error?: string;
    message?: string;
    compile?: { stderr?: string; message?: string };
    run?: { code?: number; signal?: string; stdout?: string; stderr?: string; message?: string };
  };
  let ok: boolean;
  let status: number;

  try {
    const res = await fetch("/api/lab/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: "lab",
        ...(toolchain === undefined ? {} : { toolchain }),
        files: [{ name: "main.sh", content: command }, ...files],
      }),
      signal: options.signal,
    });
    ok = res.ok;
    status = res.status;
    body = await res.json();
  } catch (e) {
    if (options.signal?.aborted) return executionFailure("cancelled");
    return failure(String(e));
  }

  if (!ok || body.error) {
    return failure(body.message ?? body.error ?? `request failed (${status})`);
  }

  const { text, vcd } = splitWaveform(body.run?.stdout ?? "");
  return {
    stdout: text,
    stderr: body.run?.stderr ?? "",
    compileStderr: body.compile?.stderr?.trim() ?? "",
    vcd,
    failed: body.run?.code !== 0 || Boolean(body.run?.signal),
    message: body.run?.message ?? body.compile?.message,
  };
}
