"use client";

import { useId, useState } from "react";
import { bitsOf, hexOf, signedValue, unsignedValue, type Bit } from "@/lib/learn/circuits";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";
import { LAB_LABEL, LAB_NOTE, LAB_SHELL, TOGGLE, TOGGLE_OFF, TOGGLE_ON } from "./lab-styles";

/**
 * Flip the bits of one bus and read the same pattern three ways. The place
 * values sit above the bits so the reader can add them up by hand first.
 */
export default function BitLab({ width = 4, initial = 0, signed = false, locale }: { width?: number; initial?: number; signed?: boolean; locale: Locale }) {
  const copy = LEARN_COPY[locale];
  const [bits, setBits] = useState<Bit[]>(() => bitsOf(initial, width));
  const labelId = useId();
  const flip = (index: number) => setBits((current) => current.map((bit, position) => (position === index ? (bit ? 0 : 1) : bit)));

  return (
    <section data-learn-bits={width} aria-labelledby={labelId} className={LAB_SHELL}>
      <p id={labelId} className={LAB_LABEL}>{copy.conceptExperiment} · {width}-bit</p>
      <p className={LAB_NOTE}>{copy.conceptExperimentNote}</p>
      <div className="mt-4 overflow-x-auto">
        <div className="inline-grid gap-1" style={{ gridTemplateColumns: `auto repeat(${width}, minmax(2.75rem, auto))` }}>
          <span className="self-center pr-2 text-xs text-slate-500 dark:text-slate-400">{copy.bitIndex}</span>
          {bits.map((_, index) => (
            <span key={index} className="text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">{width - 1 - index}</span>
          ))}
          <span className="self-center pr-2 text-xs text-slate-500 dark:text-slate-400">{copy.placeValues}</span>
          {bits.map((bit, index) => (
            <span key={index} className={`text-center font-mono text-[11px] ${bit ? "text-accent" : "text-slate-500 dark:text-slate-400"}`}>
              {signed && index === 0 ? `-${2 ** (width - 1)}` : 2 ** (width - 1 - index)}
            </span>
          ))}
          <span className="sr-only">{copy.inputs}</span>
          {bits.map((bit, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={bit === 1}
              aria-label={copy.toggleBit(`${copy.bitIndex} ${width - 1 - index}`)}
              onClick={() => flip(index)}
              className={`${TOGGLE} ${bit ? TOGGLE_ON : TOGGLE_OFF} min-w-0 px-0 text-base`}
            >
              {bit}
            </button>
          ))}
        </div>
      </div>
      <dl className="mt-4 grid gap-2 font-mono text-sm sm:grid-cols-3" aria-live="polite">
        <div className="rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
          <dt className="text-[11px] text-slate-500 dark:text-slate-400">{copy.unsigned}</dt>
          <dd data-unsigned className="text-base font-semibold">{unsignedValue(bits)}</dd>
        </div>
        {signed && (
          <div className="rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <dt className="text-[11px] text-slate-500 dark:text-slate-400">{copy.signed}</dt>
            <dd data-signed className="text-base font-semibold">{signedValue(bits)}</dd>
          </div>
        )}
        <div className="rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
          <dt className="text-[11px] text-slate-500 dark:text-slate-400">{copy.hex}</dt>
          <dd data-hex className="text-base font-semibold">0x{hexOf(bits)}</dd>
        </div>
      </dl>
    </section>
  );
}
