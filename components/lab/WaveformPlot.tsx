import { useEffect, useId, useRef, useState } from "react";
import type { VcdData, VcdSignal } from "@/lib/lab/vcd";
import { WaveformSignalRow } from "./WaveformSignalRow";
import {
  CHARACTER_WIDTH,
  LABEL_MAX_WIDTH,
  LABEL_MIN_WIDTH,
  PADDING,
  ROW_HEIGHT,
  TAIL_WIDTH,
  clipSignal,
  clockCycle,
  labelParts,
  timeStep,
} from "./waveform-model";

type WaveformPlotProps = Readonly<{
  data: VcdData;
  signals: readonly VcdSignal[];
  zoom: number;
  hex: boolean;
  noVisibleSignals: string;
}>;

export function WaveformPlot({
  data,
  signals,
  zoom,
  hex,
  noVisibleSignals,
}: WaveformPlotProps) {
  const labelClipId = useId();
  const shellRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState<number | null>(null);

  useEffect(() => {
    const element = shellRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { startTime, endTime } = data;
  const cycle = clockCycle(signals);
  const tickStep = cycle ? cycle.period : timeStep(startTime, endTime);
  const origin = cycle ? cycle.origin : startTime;
  const viewStart = cycle ? origin : startTime;
  const drawn = cycle ? signals.map((signal) => clipSignal(signal, viewStart)) : signals;
  const span = Math.max(endTime - viewStart, 1);
  const labelCharacters = signals.reduce((widest, signal) => {
    const scope = signal.scope ? signal.scope.length + 1 : 0;
    const bits = signal.width > 1 ? `[${signal.width - 1}:0]`.length : 0;
    return Math.max(widest, scope + signal.name.replace(/^\\/, "").length + bits);
  }, 0);
  const labelWidth = Math.min(
    LABEL_MAX_WIDTH,
    Math.max(LABEL_MIN_WIDTH, Math.ceil(labelCharacters * CHARACTER_WIDTH) + PADDING * 2),
  );
  const traceRoom = Math.max(1, (available ?? 640) - labelWidth - PADDING * 2 - TAIL_WIDTH - 1);
  const scale = (traceRoom / span) * zoom;
  const width = labelWidth + PADDING * 2 + span * scale + TAIL_WIDTH;
  const height = signals.length * ROW_HEIGHT + 26;
  const ticks: number[] = [];
  if (!cycle) {
    for (let time = origin; time >= startTime; time -= tickStep) ticks.unshift(time);
  }
  for (let time = cycle ? origin : origin + tickStep; time <= endTime; time += tickStep) {
    ticks.push(time);
  }
  const labelEvery = Math.max(1, Math.ceil((ticks.length * 26) / Math.max(traceRoom, 1)));

  return (
    <div ref={shellRef} className="no-scrollbar min-h-0 flex-1 overflow-auto">
      {signals.length === 0 ? (
        <div className="flex h-full items-center justify-center text-xs text-[#7d8792]">
          {noVisibleSignals}
        </div>
      ) : (
        <svg width={width} height={height} className="block">
          <defs>
            <clipPath id={labelClipId}>
              <rect x={0} y={0} width={labelWidth - 4} height={height} />
            </clipPath>
          </defs>
          {signals.map((_, index) => index % 2 === 1 ? (
            <rect
              key={`band-${index}`}
              x={0}
              y={22 + index * ROW_HEIGHT}
              width={width}
              height={ROW_HEIGHT}
              fill="#1c2229"
            />
          ) : null)}
          {signals.map((_, index) => (
            <line
              key={`sep-${index}`}
              x1={0}
              y1={22 + (index + 1) * ROW_HEIGHT}
              x2={width}
              y2={22 + (index + 1) * ROW_HEIGHT}
              stroke="#242b33"
              strokeWidth="1"
            />
          ))}
          <line
            x1={labelWidth + PADDING}
            y1={0}
            x2={labelWidth + PADDING}
            y2={height}
            stroke="#2b3138"
            strokeWidth="1"
          />
          {ticks.map((time, index) => (
            <g key={time}>
              <line
                x1={labelWidth + PADDING + (time - viewStart) * scale}
                y1={18}
                x2={labelWidth + PADDING + (time - viewStart) * scale}
                y2={height}
                stroke="#ffd93d"
                strokeOpacity="0.5"
                strokeWidth="1"
                shapeRendering="crispEdges"
              />
              {index % labelEvery === 0 && (
                <text
                  x={labelWidth + PADDING + (time - viewStart) * scale + 3}
                  y={12}
                  fontSize="9"
                  fill="#ffd93d"
                  fillOpacity="0.9"
                  fontFamily="ui-monospace, monospace"
                >
                  {cycle ? String(index) : String(time)}
                </text>
              )}
            </g>
          ))}
          {drawn.map((signal, index) => {
            const y = 22 + index * ROW_HEIGHT;
            const parts = labelParts(signal.scope, signal.name, labelWidth);
            return (
              <g key={signal.id + signal.scope + signal.name}>
                <title>{`${signal.scope}.${signal.name}`}</title>
                <text
                  x={PADDING}
                  y={y + ROW_HEIGHT / 2 + 3.5}
                  fontSize="11"
                  fill="#d5dae1"
                  fontFamily="ui-monospace, monospace"
                  clipPath={`url(#${labelClipId})`}
                >
                  <tspan fill="#8b95a1">{parts.prefix}</tspan>
                  {parts.name}
                  {signal.width > 1 && <tspan fill="#8b95a1">[{signal.width - 1}:0]</tspan>}
                </text>
                <WaveformSignalRow
                  signal={signal}
                  startTime={viewStart}
                  endTime={endTime}
                  scale={scale}
                  y={y}
                  hex={hex}
                  labelWidth={labelWidth}
                  rowHeight={ROW_HEIGHT}
                />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
