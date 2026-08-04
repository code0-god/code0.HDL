/**
 * Minimal VCD reader — enough for what iverilog writes for these exercises.
 *
 * Deliberately not a general parser: real VCD has features (multi-character
 * identifiers with escapes, real-number values, $dumpoff regions) that nothing
 * in this lab produces. Anything unrecognised is skipped rather than guessed at.
 */

export interface VcdSignal {
  /** The short identifier VCD uses in the value-change section. */
  id: string;
  name: string;
  width: number;
  /** Dotted scope path, e.g. "tb.dut". */
  scope: string;
  /** Value changes as [time, value] in file order. */
  changes: [number, string][];
}

export interface VcdData {
  timescale: string;
  /** First time any signal changes — bsc's wrapper does not start at 0. */
  startTime: number;
  endTime: number;
  signals: VcdSignal[];
}

const IGNORED_SECTIONS = ["$date", "$version", "$comment"];

export function parseVcd(text: string): VcdData | null {
  const signals = new Map<string, VcdSignal>();
  const scope: string[] = [];
  let timescale = "";
  let time = 0;
  let endTime = 0;
  let inDefinitions = true;

  const lines = text.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (inDefinitions) {
      if (IGNORED_SECTIONS.some((s) => line.startsWith(s))) {
        while (i < lines.length && !lines[i].includes("$end")) i++;
        continue;
      }
      if (line.startsWith("$timescale")) {
        const inline = line.replace("$timescale", "").replace("$end", "").trim();
        timescale = inline || lines[++i]?.trim() || "";
        continue;
      }
      if (line.startsWith("$scope")) {
        scope.push(line.split(/\s+/)[2] ?? "");
        continue;
      }
      if (line.startsWith("$upscope")) {
        scope.pop();
        continue;
      }
      if (line.startsWith("$var")) {
        // $var <type> <width> <id> <name> [range] $end
        const parts = line.split(/\s+/);
        const width = Number(parts[2]) || 1;
        const id = parts[3];
        const name = parts[4];
        // The same signal appears once per scope it is visible in; keep the
        // first, which is the outermost.
        if (id && name && !signals.has(id)) {
          signals.set(id, { id, name, width, scope: scope.join("."), changes: [] });
        }
        continue;
      }
      if (line.startsWith("$enddefinitions")) {
        inDefinitions = false;
        continue;
      }
      continue;
    }

    if (line.startsWith("#")) {
      const t = Number(line.slice(1));
      if (Number.isFinite(t)) {
        time = t;
        endTime = Math.max(endTime, t);
      }
      continue;
    }

    // Scalar: "0!" / "1!" / "x!" — value then identifier, no space.
    if (/^[01xzXZ]/.test(line) && line.length >= 2) {
      const value = line[0].toLowerCase();
      const id = line.slice(1).trim();
      signals.get(id)?.changes.push([time, value]);
      continue;
    }

    // Vector: "b1010 <id>" or "r1.5 <id>"; reals are recorded verbatim.
    if (/^[br]/i.test(line)) {
      const [raw, id] = line.split(/\s+/);
      if (id) signals.get(id)?.changes.push([time, raw.slice(1)]);
      continue;
    }
  }

  const list = [...signals.values()].filter((s) => s.changes.length > 0);
  if (list.length === 0) return null;

  const startTime = Math.min(...list.map((s) => s.changes[0][0]));

  return {
    timescale: timescale || "1s",
    startTime,
    endTime: endTime || 1,
    signals: list,
  };
}

/** Value of a signal at a given time — its last change at or before `t`. */
export function valueAt(signal: VcdSignal, t: number): string {
  let value = "x";
  for (const [time, v] of signal.changes) {
    if (time > t) break;
    value = v;
  }
  return value;
}
