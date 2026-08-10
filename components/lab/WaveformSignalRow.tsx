import type { VcdSignal } from "@/lib/lab/vcd";
import { formatValue, PADDING } from "./waveform-model";

type SignalRowProps = Readonly<{
  signal: VcdSignal;
  startTime: number;
  endTime: number;
  scale: number;
  y: number;
  hex: boolean;
  labelWidth: number;
  rowHeight: number;
}>;

export function WaveformSignalRow({
  signal,
  startTime,
  endTime,
  scale,
  y,
  hex,
  labelWidth,
  rowHeight,
}: SignalRowProps) {
  const top = y + 6;
  const bottom = y + rowHeight - 6;
  const middle = (top + bottom) / 2;
  const x = (time: number) => labelWidth + PADDING + (time - startTime) * scale;

  if (signal.width === 1) {
    const points: string[] = [];
    let previous: string | null = null;
    for (const [time, value] of signal.changes) {
      const known = value === "0" || value === "1";
      const level = value === "1" ? top : bottom;
      if (previous !== null) points.push(`${x(time)},${previous === "1" ? top : bottom}`);
      if (known) {
        points.push(`${x(time)},${level}`);
        previous = value;
      }
    }
    if (previous !== null) points.push(`${x(endTime)},${previous === "1" ? top : bottom}`);
    return (
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke="#00ADB5"
        strokeWidth="1.5"
        shapeRendering="crispEdges"
      />
    );
  }

  const spans = signal.changes.map(([time, value], index) => ({
    from: time,
    to: signal.changes[index + 1]?.[0] ?? endTime,
    value,
  }));

  return (
    <g>
      {spans.map((span, index) => {
        const width = (span.to - span.from) * scale;
        if (width <= 0) return null;
        const unknown = !/^[01]+$/.test(span.value);
        const label = formatValue(span.value, hex);
        const room = Math.floor((width - 6) / 5.4);
        const shown = label.length <= room ? label : room >= 3 ? `${label.slice(0, room - 1)}…` : "";
        return (
          <g key={index}>
            <title>{`${span.from}–${span.to}: ${label}`}</title>
            <rect
              x={x(span.from)}
              y={top}
              width={width}
              height={bottom - top}
              fill={unknown ? "#3a2a2a" : "#1f3a3d"}
              stroke={unknown ? "#a05a5a" : "#00ADB5"}
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            {shown && (
              <text
                x={x(span.from) + width / 2}
                y={middle + 3.5}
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
