import type { LabFile, LabToolchain } from "@/lib/lab/runtimes";

/**
 * The browser's half of the execution API, in one place.
 *
 * Two surfaces call it — the lab panel that every chapter opens, and the home
 * page's preview — and they have to agree on what a failure is. Written twice
 * they would not: one would treat a non-zero exit as an error and the other
 * would treat stderr as one, and the same broken example would read differently
 * depending on where it was run.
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

export interface LabExecutionResult {
  /** stdout with the VCD block removed. */
  stdout: string;
  stderr: string;
  /** Anything the compile step wrote, which is where bsc reports a type error. */
  compileStderr: string;
  vcd: string | null;
  /**
   * The run did not complete successfully: a non-zero exit, a signal, or the
   * request never reaching the sandbox. A successful run's stderr is warnings,
   * not a failure, which is why exit status decides this and stderr does not.
   */
  failed: boolean;
  /** A limit the backend hit — rate, concurrency, output size — if it said so. */
  message?: string;
}

const failure = (stderr: string): LabExecutionResult => ({
  stdout: "",
  stderr,
  compileStderr: "",
  vcd: null,
  failed: true,
});

/**
 * Everything goes through the lab shell: the only runtime carrying both the JVM
 * setup Chisel needs and the VCD marker wrapper the viewer reads.
 *
 * Never throws. A caller renders what came back, and a network error is one
 * more thing to render rather than a case each surface handles its own way.
 */
export async function executeLab(
  command: string,
  files: LabFile[],
  toolchain?: LabToolchain
): Promise<LabExecutionResult> {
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
    });
    ok = res.ok;
    status = res.status;
    body = await res.json();
  } catch (e) {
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
