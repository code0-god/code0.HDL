"use client";

import { useMemo, useState } from "react";
import { parseVcd } from "@/lib/lab/vcd";
import { WaveformPlot } from "./WaveformPlot";
import { clockCycle, isInternalSignal, selectSignals } from "./waveform-model";

export type WaveformLabels = Readonly<{
  readonly signalCount: string;
  readonly internal: string;
  readonly internalTitle: string;
  readonly hex: string;
  readonly dec: string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  readonly unreadable: string;
  readonly noVisibleSignals: string;
}>;

const DEFAULT_LABELS: WaveformLabels = {
  signalCount: "{count} signals",
  internal: "internal {count}",
  internalTitle: "bsc/firtool이 생성한 내부 신호",
  hex: "hex",
  dec: "dec",
  zoomIn: "zoom in",
  zoomOut: "zoom out",
  unreadable: "waveform could not be read",
  noVisibleSignals: "표시할 신호가 없습니다 — internal 을 켜보세요",
};

type WaveformViewProps = Readonly<{
  vcd: string;
  only?: readonly string[];
  labels?: Partial<WaveformLabels>;
}>;

function withCount(label: string, count: number): string {
  return label.replace("{count}", String(count));
}

export default function WaveformView({ vcd, only, labels }: WaveformViewProps) {
  const [zoom, setZoom] = useState(1);
  const [hex, setHex] = useState(true);
  const [showInternal, setShowInternal] = useState(false);
  const copy = { ...DEFAULT_LABELS, ...labels };
  const data = useMemo(() => {
    try {
      return parseVcd(atob(vcd));
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return null;
    }
  }, [vcd]);

  if (!data) {
    return <div className="flex h-full items-center justify-center text-xs text-[#7d8792]">{copy.unreadable}</div>;
  }

  const internalCount = only === undefined ? data.signals.filter(isInternalSignal).length : 0;
  const signals = selectSignals(data.signals, only, showInternal);
  const cycle = clockCycle(signals);
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5]";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-[#2b3138] px-3 py-1.5 text-[11px] text-[#7d8792]">
        <span>
          {withCount(copy.signalCount, signals.length)}
          {!cycle
            ? ` · ${data.startTime}–${data.endTime} ${data.timescale}`
            : ""}
        </span>
        {internalCount > 0 && (
          <button
            type="button"
            onClick={() => setShowInternal((visible) => !visible)}
            aria-pressed={showInternal}
            className={`rounded border px-1.5 py-0.5 ${focus} ${showInternal ? "border-[#00ADB5] text-[#00ADB5]" : "border-[#2b3138] hover:text-[#d5dae1]"}`}
            title={copy.internalTitle}
          >
            {withCount(copy.internal, internalCount)}
          </button>
        )}
        <button
          type="button"
          onClick={() => setHex((enabled) => !enabled)}
          aria-pressed={hex}
          aria-label={`${copy.hex} / ${copy.dec}`}
          className={`rounded border border-[#2b3138] px-1.5 py-0.5 hover:text-[#d5dae1] ${focus}`}
        >
          {hex ? copy.hex : copy.dec}
        </button>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((value) => Math.max(0.25, value / 1.5))}
            className={`rounded px-2 py-0.5 hover:bg-[#22272e] hover:text-[#d5dae1] ${focus}`}
            aria-label={copy.zoomOut}
          >
            −
          </button>
          <span className="w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((value) => Math.min(8, value * 1.5))}
            className={`rounded px-2 py-0.5 hover:bg-[#22272e] hover:text-[#d5dae1] ${focus}`}
            aria-label={copy.zoomIn}
          >
            +
          </button>
        </div>
      </div>
      <WaveformPlot
        data={data}
        signals={signals}
        zoom={zoom}
        hex={hex}
        noVisibleSignals={copy.noVisibleSignals}
      />
    </div>
  );
}
