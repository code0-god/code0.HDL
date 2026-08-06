"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { parseVcd, type VcdSignal } from "@/lib/lab/vcd";

interface Props {
  /** Base64 VCD as it came back from the runner. */
  vcd: string;
  /**
   * Full `scope.name` paths to show, in this order. Three toolchains dumping
   * the same circuit disagree about what else belongs in the file — bsc adds
   * its harness, iverilog repeats the instance under the testbench, chiseltest
   * wires the register out to a port — and a demo comparing them has to compare
   * the same three traces. Omit it and every non-internal signal is shown, as
   * the lab panel wants.
   */
  only?: string[];
}

const ROW_H = 28;
const PAD = 20;
/** Room on the right so the last time label is not clipped by the edge. */
const TAIL = 40;

/**
 * The label column used to be 200px whatever was in it, so `main.top.count[1:0]`
 * was trimmed from the left while a trace of `clk` alone left half the column
 * empty. It is measured from the widest label now, between these bounds — a
 * deeply nested scope still has to stop somewhere before it eats the traces.
 */
const LABEL_MIN = 116;
const LABEL_MAX = 320;
/** ui-monospace at 11px. Measured, not guessed: 0.6em is the advance width. */
const CHAR_W = 6.62;

/**
 * Signals the toolchain adds, not the design.
 *
 * Two kinds. Escaped or `$`-bearing names like `\count$EN` are the generated
 * circuit's internals. The rest is bsc's simulation harness — the top wrapper
 * `-e` produces carries its own dump controls, a cycle counter, and a
 * 2048-bit `filename` string, none of which describe the hardware and one of
 * which is expensive to draw.
 */
const BSC_HARNESS = /^(do_vcd|do_fst|do_fsdb|do_cycles|cycle|filename)$/;

function isInternal(signal: VcdSignal): boolean {
  return (
    signal.name.startsWith("\\") ||
    signal.name.includes("$") ||
    BSC_HARNESS.test(signal.name)
  );
}

/**
 * The clock, and one full cycle of it, read off the trace.
 *
 * The axis used to be raw simulation time in steps of a tenth of the run, which
 * answered a question nobody asked: 0, 10, 20 in units the three toolchains do
 * not even agree on — bsc says 1s where chiseltest says 1ns for the same eight
 * cycles. What a reader counts is cycles, so that is what the grid and the
 * labels are, and the three become comparable.
 *
 * Null when no periodic 1-bit signal is there to call a clock; the caller falls
 * back to time.
 */
function clockCycle(signals: VcdSignal[]): { period: number; origin: number } | null {
  const clock = signals
    .filter((s) => s.width === 1 && s.changes.length > 4)
    .sort((a, b) => b.changes.length - a.changes.length)[0];
  if (!clock) return null;

  const gaps: number[] = [];
  for (let i = 1; i < clock.changes.length; i++) {
    gaps.push(clock.changes[i][0] - clock.changes[i - 1][0]);
  }
  if (gaps.length < 4) return null;

  // The most common gap, not the first few. Every toolchain here starts
  // irregularly — the value at t=0 is dumped whenever the file opens, and bsc
  // then takes 1 and 4 before settling into 5 — so requiring every gap to match
  // rejected a perfectly regular clock on the strength of its first two edges.
  const tally = new Map<number, number>();
  for (const gap of gaps) tally.set(gap, (tally.get(gap) ?? 0) + 1);
  const [half, seen] = [...tally].sort((a, b) => b[1] - a[1])[0];
  if (half <= 0 || seen < gaps.length * 0.6) return null;

  // Anchor on a rising edge, not on whichever edge comes first.
  //
  // Registers update on the posedge, so that is where a value boundary falls.
  // Anchoring on any steady edge put the grid on the negedge for two of the
  // three languages, and every count box then straddled a line by half a cycle
  // — the picture said the value changed between cycles.
  const settled = clock.changes.findIndex((change, i) => change[1] === "1" && gaps[i] === half);
  if (settled < 0) return null;

  // A change is an edge; a cycle is two of them.
  return { period: half * 2, origin: clock.changes[settled][0] };
}

/**
 * The trace as it stands from `from` onward, with whatever value was in effect
 * at that moment carried in as its first.
 *
 * Cycle zero is the first rising edge, and everything a simulator dumps before
 * it — a clock that has not started, a reset still held, a register showing its
 * power-on value — happened in no cycle at all. Drawing it put activity to the
 * left of the axis, which said the circuit did something before it began.
 */
function clipFrom(signal: VcdSignal, from: number): VcdSignal {
  if (signal.changes.length === 0 || signal.changes[0][0] >= from) return signal;

  const after = signal.changes.filter(([t]) => t > from);
  const carried = signal.changes.filter(([t]) => t <= from).at(-1);
  return {
    ...signal,
    changes: carried ? [[from, carried[1]], ...after] : after,
  };
}

/** Fallback for a trace with no clock in it: a round step in raw time. */
function timeStep(startTime: number, endTime: number) {
  const raw = (endTime - startTime) / 10;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const norm = raw / mag;
  return (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
}

/**
 * Fits `scope.name` into the label column. The name is what identifies the
 * signal, so it is kept whole and the scope is trimmed from the left — a
 * deeply nested path otherwise runs straight over the traces.
 */
function labelParts(scope: string, name: string, labelW: number) {
  const clean = name.replace(/^\\/, "");
  const room = Math.floor((labelW - PAD * 2) / CHAR_W);

  if (!scope) return { prefix: "", name: clean };
  const full = `${scope}.${clean}`;
  if (full.length <= room) return { prefix: `${scope}.`, name: clean };

  const left = room - clean.length - 2;
  if (left < 2) return { prefix: "", name: clean };
  return { prefix: `…${scope.slice(scope.length - left)}.`, name: clean };
}

function formatValue(raw: string, hex: boolean): string {
  if (!/^[01]+$/.test(raw)) return raw; // x/z and reals pass through
  if (!hex) return String(parseInt(raw, 2));
  const width = Math.ceil(raw.length / 4);
  return "0x" + parseInt(raw, 2).toString(16).toUpperCase().padStart(width, "0");
}

function SignalRow({
  signal,
  startTime,
  endTime,
  scale,
  y,
  hex,
  labelW,
  rowH,
}: {
  signal: VcdSignal;
  startTime: number;
  endTime: number;
  scale: number;
  y: number;
  hex: boolean;
  labelW: number;
  rowH: number;
}) {
  const top = y + 6;
  const bottom = y + rowH - 6;
  const mid = (top + bottom) / 2;
  const x = (t: number) => labelW + PAD + (t - startTime) * scale;

  if (signal.width === 1) {
    const points: string[] = [];
    let prev: string | null = null;

    for (const [t, v] of signal.changes) {
      // x/z has no level to draw; hold the previous one so the line stays
      // continuous rather than jumping to an invented value.
      const known = v === "0" || v === "1";
      const level = v === "1" ? top : bottom;
      if (prev !== null) points.push(`${x(t)},${prev === "1" ? top : bottom}`);
      if (known) {
        points.push(`${x(t)},${level}`);
        prev = v;
      }
    }
    if (prev !== null) points.push(`${x(endTime)},${prev === "1" ? top : bottom}`);

    return (
      <>
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="#00ADB5"
          strokeWidth="1.5"
          shapeRendering="crispEdges"
        />
      </>
    );
  }

  const spans = signal.changes.map(([t, v], i) => ({
    from: t,
    to: signal.changes[i + 1]?.[0] ?? endTime,
    value: v,
  }));

  return (
    <g>
      {spans.map((s, i) => {
        const w = (s.to - s.from) * scale;
        if (w <= 0) return null;
        const unknown = !/^[01]+$/.test(s.value);
        const label = formatValue(s.value, hex);
        // ~5.4px per character at this size; truncate so a narrow span still
        // says something instead of rendering as an empty box.
        const room = Math.floor((w - 6) / 5.4);
        const shown =
          label.length <= room ? label : room >= 3 ? label.slice(0, room - 1) + "…" : "";
        return (
          <g key={i}>
            <title>
              {`${s.from}–${s.to}: ${label}`}
            </title>
            <rect
              x={x(s.from)}
              y={top}
              width={w}
              height={bottom - top}
              fill={unknown ? "#3a2a2a" : "#1f3a3d"}
              stroke={unknown ? "#a05a5a" : "#00ADB5"}
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            {shown && (
              <text
                x={x(s.from) + w / 2}
                y={mid + 3.5}
                textAnchor="middle"
                fontSize="9"
                fill={unknown ? "#e0a0a0" : "#9fe6ea"}
                fontFamily="ui-monospace, monospace"
              >
                {shown}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export default function WaveformView({ vcd, only }: Props) {
  const [zoom, setZoom] = useState(1);
  const [hex, setHex] = useState(true);
  const [showInternal, setShowInternal] = useState(false);

  /**
   * The drawing used to assume 600px of trace whatever it was given, so in a
   * narrow pane the tail ran off the right edge and the reader had to scroll to
   * learn the run even finished. It fits the pane it is in now, and zoom moves
   * out from there rather than from a number that was never about this screen.
   *
   * Null until measured so the first client render matches the server's.
   */
  const shellRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState<number | null>(null);

  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setAvailable(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const data = useMemo(() => {
    try {
      return parseVcd(atob(vcd));
    } catch {
      return null;
    }
  }, [vcd]);

  if (!data) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-[#7d8792]">
        waveform could not be read
      </div>
    );
  }

  const { startTime, endTime, timescale } = data;
  const path = (signal: VcdSignal) =>
    `${signal.scope ? `${signal.scope}.` : ""}${signal.name.replace(/^\\/, "")}`;

  const internalCount = only ? 0 : data.signals.filter(isInternal).length;
  const signals = only
    ? (only
        .map((wanted) => data.signals.find((signal) => path(signal) === wanted))
        .filter(Boolean) as VcdSignal[])
    : showInternal
      ? data.signals
      : data.signals.filter((s) => !isInternal(s));

  // Cycles when the trace has a clock, raw time when it does not. Read before
  // anything is measured, because with a clock the drawing starts at cycle zero
  // rather than at whatever the dump happens to open on.
  const cycle = clockCycle(signals);
  const tickStep = cycle ? cycle.period : timeStep(startTime, endTime);
  const origin = cycle ? cycle.origin : startTime;
  const viewStart = cycle ? origin : startTime;
  const drawn = cycle ? signals.map((signal) => clipFrom(signal, viewStart)) : signals;

  const span = Math.max(endTime - viewStart, 1);

  // Sized to the widest label actually on screen rather than to a constant.
  const labelChars = signals.reduce((widest, signal) => {
    const scope = signal.scope ? signal.scope.length + 1 : 0;
    const bits = signal.width > 1 ? `[${signal.width - 1}:0]`.length : 0;
    return Math.max(widest, scope + signal.name.replace(/^\\/, "").length + bits);
  }, 0);
  const labelW = Math.min(
    LABEL_MAX,
    Math.max(LABEL_MIN, Math.ceil(labelChars * CHAR_W) + PAD * 2)
  );

  // At zoom 1 the whole trace fits the pane; zooming in scrolls, as before.
  // One pixel of slack: at an exact fit a rounding error puts a horizontal
  // scrollbar under the svg, which shortens the pane, which changes the
  // measurement — the bar would flicker in and out on every frame.
  const traceRoom = Math.max(180, (available ?? 640) - labelW - PAD * 2 - TAIL - 1);
  const scale = (traceRoom / span) * zoom;
  const rowH = ROW_H;

  const width = labelW + PAD * 2 + span * scale + TAIL;
  const height = signals.length * rowH + 26;

  const ticks: number[] = [];
  // Forward from the anchor only. Whatever was dumped before the first rising
  // edge belongs to no cycle — a clock that has not ticked and a reset still
  // held — and numbering it -1 said it did.
  if (!cycle) for (let t = origin; t >= startTime; t -= tickStep) ticks.unshift(t);
  for (let t = cycle ? origin : origin + tickStep; t <= endTime; t += tickStep) ticks.push(t);

  const labelFor = (t: number, i: number) => (cycle ? String(i) : String(t));
  const labelEvery = Math.max(1, Math.ceil((ticks.length * 26) / Math.max(traceRoom, 1)));

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex items-center gap-3 px-3 py-1.5 border-b border-[#2b3138] text-[11px] text-[#7d8792] shrink-0">
        {/* No cycle total here. Where each toolchain places its first rising
            edge differs, so the same eight-value counter came out as seven
            cycles in one tab and nine in another — a number three tabs meant
            for comparison could not agree on. The axis numbers the cycles. */}
        <span>
          {signals.length} signals
          {cycle ? "" : ` · ${startTime}–${endTime} ${timescale}`}
        </span>

        {internalCount > 0 && (
          <button
            onClick={() => setShowInternal((v) => !v)}
            className={`px-1.5 py-0.5 rounded border ${
              showInternal
                ? "border-[#00ADB5] text-[#00ADB5]"
                : "border-[#2b3138] hover:text-[#d5dae1]"
            }`}
            title="bsc/firtool이 생성한 내부 신호"
          >
            internal {internalCount}
          </button>
        )}

        <button
          onClick={() => setHex((v) => !v)}
          className="px-1.5 py-0.5 rounded border border-[#2b3138] hover:text-[#d5dae1]"
        >
          {hex ? "hex" : "dec"}
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setZoom((z) => Math.max(0.25, z / 1.5))}
            className="px-2 py-0.5 rounded hover:bg-[#22272e] hover:text-[#d5dae1]"
            aria-label="zoom out"
          >
            −
          </button>
          <span className="w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(8, z * 1.5))}
            className="px-2 py-0.5 rounded hover:bg-[#22272e] hover:text-[#d5dae1]"
            aria-label="zoom in"
          >
            +
          </button>
        </div>
      </div>

      {/* The demo hides its scrollbar tracks; the lab panel keeps them, because
          there a long trace is expected to scroll and the bar says so. */}
      <div
        ref={shellRef}
        className={`flex-1 min-h-0 overflow-auto${only ? " no-scrollbar" : ""}`}
      >
        {signals.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[#7d8792]">
            표시할 신호가 없습니다 — internal 을 켜보세요
          </div>
        ) : (
          <svg width={width} height={height} className="block">
            <defs>
              <clipPath id="labelClip">
                <rect x={0} y={0} width={labelW - 4} height={height} />
              </clipPath>
            </defs>
            {/* Row bands first, then the grid, then the traces — otherwise the
                bands paint over the time gridlines. */}
            {signals.map((_, i) =>
              i % 2 === 1 ? (
                <rect
                  key={`band-${i}`}
                  x={0}
                  y={22 + i * rowH}
                  width={width}
                  height={rowH}
                  fill="#1c2229"
                />
              ) : null
            )}

            {/* A rule under each row; without it two adjacent traces at
                opposite levels read as one signal. */}
            {signals.map((_, i) => (
              <line
                key={`sep-${i}`}
                x1={0}
                y1={22 + (i + 1) * rowH}
                x2={width}
                y2={22 + (i + 1) * rowH}
                stroke="#242b33"
                strokeWidth="1"
              />
            ))}

            {/* The label divider sits exactly on t=0, so the column edge and
                the start of the time axis are one line rather than two a few
                pixels apart. */}
            <line
              x1={labelW + PAD}
              y1={0}
              x2={labelW + PAD}
              y2={height}
              stroke="#2b3138"
              strokeWidth="1"
            />

            {ticks.map((t, i) => (
              <g key={t}>
                {/* t=0 sits next to the label divider; drawing both puts two
                    vertical rules a few pixels apart. */}
                {/* One line per cycle boundary, including the first. Skipping
                    t=0 to avoid doubling the label divider left the run looking
                    like it began between cycles. */}
                <line
                  x1={labelW + PAD + (t - viewStart) * scale}
                  y1={18}
                  x2={labelW + PAD + (t - viewStart) * scale}
                  y2={height}
                  /* Yellow is the one hue in this palette the teal traces
                     never use, so a boundary crossing a trace stays one. */
                  stroke="#ffd93d"
                  strokeOpacity="0.5"
                  strokeWidth="1"
                  shapeRendering="crispEdges"
                />
                {i % labelEvery === 0 && (
                  <text
                    x={labelW + PAD + (t - viewStart) * scale + 3}
                    y={12}
                    fontSize="9"
                    fill="#ffd93d"
                    fillOpacity="0.9"
                    fontFamily="ui-monospace, monospace"
                  >
                    {labelFor(t, i)}
                  </text>
                )}
              </g>
            ))}

            {drawn.map((s, i) => {
              const y = 22 + i * rowH;
              return (
                <g key={s.id + s.scope + s.name}>
                  <title>
                    {s.scope}.{s.name}
                  </title>
                  <text
                    x={PAD}
                    y={y + rowH / 2 + 3.5}
                    fontSize="11"
                    fill="#d5dae1"
                    fontFamily="ui-monospace, monospace"
                    clipPath="url(#labelClip)"
                  >
                    <tspan fill="#8b95a1">{labelParts(s.scope, s.name, labelW).prefix}</tspan>
                    {labelParts(s.scope, s.name, labelW).name}
                    {s.width > 1 && <tspan fill="#8b95a1">[{s.width - 1}:0]</tspan>}
                  </text>
                  <SignalRow
                    signal={s}
                    startTime={viewStart}
                    endTime={endTime}
                    scale={scale}
                    y={y}
                    hex={hex}
                    labelW={labelW}
                    rowH={rowH}
                  />
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
