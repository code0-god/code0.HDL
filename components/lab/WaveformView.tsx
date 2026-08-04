"use client";

import { useMemo, useState } from "react";
import { parseVcd, type VcdSignal } from "@/lib/lab/vcd";

interface Props {
  /** Base64 VCD as it came back from the runner. */
  vcd: string;
}

const ROW_H = 34;
const LABEL_W = 200;
const PAD = 20;
/** Room on the right so the last time label is not clipped by the edge. */
const TAIL = 40;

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
 * Grid spacing derived from the clock rather than from the total duration.
 *
 * A step of endTime/10 is arbitrary: with a 5-unit clock over 60 units it lands
 * on 6, so every gridline sits between clock edges and the whole picture reads
 * as misaligned even though the data is exact. Locking the grid to the clock
 * period makes edges fall on lines.
 */
function gridStep(signals: VcdSignal[], startTime: number, endTime: number) {
  const clock = signals
    .filter((s) => s.width === 1 && s.changes.length > 4)
    .sort((a, b) => b.changes.length - a.changes.length)[0];

  if (clock) {
    const gaps: number[] = [];
    for (let i = 1; i < clock.changes.length; i++) {
      gaps.push(clock.changes[i][0] - clock.changes[i - 1][0]);
    }
    // Ignore the first gap: the initial value is dumped at t=0 regardless of
    // when the clock actually starts toggling.
    const steady = gaps.slice(1);
    if (steady.length > 0 && steady.every((g) => g === steady[0]) && steady[0] > 0) {
      const period = steady[0];
      const mult = Math.max(1, Math.round((endTime - startTime) / period / 10));
      // Anchor on a real clock edge. treadle starts toggling at t=1, so a grid
      // pinned to 0 sits one unit off every edge in the trace.
      return { step: period * mult, origin: clock.changes[1][0] };
    }
  }

  const raw = (endTime - startTime) / 10;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const norm = raw / mag;
  return { step: (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag, origin: startTime };
}

/**
 * Fits `scope.name` into the label column. The name is what identifies the
 * signal, so it is kept whole and the scope is trimmed from the left — a
 * deeply nested path otherwise runs straight over the traces.
 */
function labelParts(scope: string, name: string) {
  const clean = name.replace(/^\\/, "");
  const room = Math.floor((LABEL_W - PAD * 2) / 6.8);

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
}: {
  signal: VcdSignal;
  startTime: number;
  endTime: number;
  scale: number;
  y: number;
  hex: boolean;
}) {
  const top = y + 6;
  const bottom = y + ROW_H - 6;
  const mid = (top + bottom) / 2;
  const x = (t: number) => LABEL_W + PAD + (t - startTime) * scale;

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

export default function WaveformView({ vcd }: Props) {
  const [zoom, setZoom] = useState(1);
  const [hex, setHex] = useState(true);
  const [showInternal, setShowInternal] = useState(false);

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
  const span = Math.max(endTime - startTime, 1);
  const internalCount = data.signals.filter(isInternal).length;
  const signals = showInternal ? data.signals : data.signals.filter((s) => !isInternal(s));

  const baseScale = 600 / span;
  const scale = baseScale * zoom;
  const width = LABEL_W + PAD * 2 + span * scale + TAIL;
  const height = signals.length * ROW_H + 26;

  const { step: tickStep, origin } = gridStep(signals, startTime, endTime);
  const ticks: number[] = [];
  for (let t = origin; t >= startTime; t -= tickStep) ticks.unshift(t);
  for (let t = origin + tickStep; t <= endTime; t += tickStep) ticks.push(t);

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex items-center gap-3 px-3 py-1.5 border-b border-[#2b3138] text-[11px] text-[#7d8792] shrink-0">
        <span>
          {signals.length} signals · {startTime}–{endTime} {timescale}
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

      <div className="flex-1 min-h-0 overflow-auto">
        {signals.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[#7d8792]">
            표시할 신호가 없습니다 — internal 을 켜보세요
          </div>
        ) : (
          <svg width={width} height={height} className="block">
            <defs>
              <clipPath id="labelClip">
                <rect x={0} y={0} width={LABEL_W - 4} height={height} />
              </clipPath>
            </defs>
            {/* Row bands first, then the grid, then the traces — otherwise the
                bands paint over the time gridlines. */}
            {signals.map((_, i) =>
              i % 2 === 1 ? (
                <rect
                  key={`band-${i}`}
                  x={0}
                  y={22 + i * ROW_H}
                  width={width}
                  height={ROW_H}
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
                y1={22 + (i + 1) * ROW_H}
                x2={width}
                y2={22 + (i + 1) * ROW_H}
                stroke="#242b33"
                strokeWidth="1"
              />
            ))}

            {/* The label divider sits exactly on t=0, so the column edge and
                the start of the time axis are one line rather than two a few
                pixels apart. */}
            <line
              x1={LABEL_W + PAD}
              y1={0}
              x2={LABEL_W + PAD}
              y2={height}
              stroke="#2b3138"
              strokeWidth="1"
            />

            {ticks.map((t) => (
              <g key={t}>
                {/* t=0 sits next to the label divider; drawing both puts two
                    vertical rules a few pixels apart. */}
                {t !== 0 && <line
                  x1={LABEL_W + PAD + (t - startTime) * scale}
                  y1={18}
                  x2={LABEL_W + PAD + (t - startTime) * scale}
                  y2={height}
                  stroke="#232a31"
                  strokeWidth="1"
                />}
                <text
                  x={LABEL_W + PAD + (t - startTime) * scale + 3}
                  y={12}
                  fontSize="9"
                  fill="#5a636e"
                  fontFamily="ui-monospace, monospace"
                >
                  {t}
                </text>
              </g>
            ))}

            {signals.map((s, i) => {
              const y = 22 + i * ROW_H;
              return (
                <g key={s.id + s.scope + s.name}>
                  <title>
                    {s.scope}.{s.name}
                  </title>
                  <text
                    x={PAD}
                    y={y + ROW_H / 2 + 3.5}
                    fontSize="11"
                    fill="#d5dae1"
                    fontFamily="ui-monospace, monospace"
                    clipPath="url(#labelClip)"
                  >
                    <tspan fill="#4d5661">{labelParts(s.scope, s.name).prefix}</tspan>
                    {labelParts(s.scope, s.name).name}
                    {s.width > 1 && <tspan fill="#5a636e">[{s.width - 1}:0]</tspan>}
                  </text>
                  <SignalRow
                    signal={s}
                    startTime={startTime}
                    endTime={endTime}
                    scale={scale}
                    y={y}
                    hex={hex}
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
