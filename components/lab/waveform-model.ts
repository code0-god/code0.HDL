import type { VcdSignal } from "@/lib/lab/vcd";

export const ROW_HEIGHT = 28;
export const PADDING = 20;
export const TAIL_WIDTH = 40;
export const LABEL_MIN_WIDTH = 116;
export const LABEL_MAX_WIDTH = 320;
export const CHARACTER_WIDTH = 6.62;

const BSC_HARNESS = /^(do_vcd|do_fst|do_fsdb|do_cycles|cycle|filename)$/;

export function isInternalSignal(signal: VcdSignal): boolean {
  return signal.name.startsWith("\\") || signal.name.includes("$") || BSC_HARNESS.test(signal.name);
}

export function selectSignals(
  signals: readonly VcdSignal[],
  only: readonly string[] | undefined,
  showInternal: boolean,
): readonly VcdSignal[] {
  if (only) {
    return only
      .map((wanted) => signals.find((signal) => signalPath(signal) === wanted))
      .filter((signal): signal is VcdSignal => signal !== undefined);
  }
  return showInternal ? signals : signals.filter((signal) => !isInternalSignal(signal));
}

function signalPath(signal: VcdSignal): string {
  return `${signal.scope ? `${signal.scope}.` : ""}${signal.name.replace(/^\\/, "")}`;
}

export function clockCycle(signals: readonly VcdSignal[]): { readonly period: number; readonly origin: number } | null {
  const clock = signals
    .filter((signal) => signal.width === 1 && signal.changes.length > 4)
    .sort((left, right) => right.changes.length - left.changes.length)[0];
  if (!clock) return null;

  const gaps: number[] = [];
  for (let index = 1; index < clock.changes.length; index++) {
    gaps.push(clock.changes[index][0] - clock.changes[index - 1][0]);
  }
  if (gaps.length < 4) return null;

  const tally = new Map<number, number>();
  for (const gap of gaps) tally.set(gap, (tally.get(gap) ?? 0) + 1);
  const common = [...tally].sort((left, right) => right[1] - left[1])[0];
  if (!common) return null;
  const [half, seen] = common;
  if (half <= 0 || seen < gaps.length * 0.6) return null;

  const settled = clock.changes.findIndex(
    (change, index) => change[1] === "1" && gaps[index] === half,
  );
  return settled < 0 ? null : { period: half * 2, origin: clock.changes[settled][0] };
}

export function clipSignal(signal: VcdSignal, from: number): VcdSignal {
  if (signal.changes.length === 0 || signal.changes[0][0] >= from) return signal;
  const after = signal.changes.filter(([time]) => time > from);
  const carried = signal.changes.filter(([time]) => time <= from).at(-1);
  return { ...signal, changes: carried ? [[from, carried[1]], ...after] : after };
}

export function timeStep(startTime: number, endTime: number): number {
  const raw = (endTime - startTime) / 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const normalized = raw / magnitude;
  return (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
}

export function labelParts(scope: string, name: string, labelWidth: number): Readonly<{ prefix: string; name: string }> {
  const clean = name.replace(/^\\/, "");
  const room = Math.floor((labelWidth - PADDING * 2) / CHARACTER_WIDTH);
  if (!scope) return { prefix: "", name: clean };
  if (`${scope}.${clean}`.length <= room) return { prefix: `${scope}.`, name: clean };
  const left = room - clean.length - 2;
  return left < 2
    ? { prefix: "", name: clean }
    : { prefix: `…${scope.slice(scope.length - left)}.`, name: clean };
}

export function formatValue(raw: string, hex: boolean): string {
  if (!/^[01]+$/.test(raw)) return raw;
  if (!hex) return String(Number.parseInt(raw, 2));
  const width = Math.ceil(raw.length / 4);
  return `0x${Number.parseInt(raw, 2).toString(16).toUpperCase().padStart(width, "0")}`;
}
