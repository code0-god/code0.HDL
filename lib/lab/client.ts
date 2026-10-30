import type { LabFile, LabToolchain } from "./runtimes.ts";
import { executionFailure } from "./execution.ts";
import type { LabExecutionOptions, LabExecutionResult } from "./execution.ts";
export type { LabExecutionResult } from "./execution.ts";

/** Every public Run and Practice observation executes locally, without upload. */
export async function executeLab(
  command: string,
  files: LabFile[],
  toolchain?: LabToolchain,
  options: LabExecutionOptions = {},
): Promise<LabExecutionResult> {
  if (options.signal?.aborted) return executionFailure("cancelled");
  try {
    switch (toolchain) {
      case "chisel": {
        const { executeChisel } = await import("./chisel-browser.ts");
        return await executeChisel(command, files, options);
      }
      case "bsv": {
        const { executeBsv } = await import("./bsv-browser.ts");
        return await executeBsv(command, files, options);
      }
      case "verilog": {
        const { executeVerilog } = await import("./verilog-browser.ts");
        return await executeVerilog(command, files, options);
      }
      default:
        return executionFailure("unsupported-command");
    }
  } catch {
    return executionFailure(options.signal?.aborted ? "cancelled" : "engine-unavailable");
  }
}
