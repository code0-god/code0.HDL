"use client";

import { useId, useState } from "react";
import { COMBINATIONAL, truthTable, type Bit, type CircuitName, type Combinational } from "@/lib/learn/circuits";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";
import { LAB_LABEL, LAB_NOTE, LAB_SHELL, TABLE, TD, TH, TOGGLE, TOGGLE_OFF, TOGGLE_ON } from "./lab-styles";

/**
 * Toggle the inputs of a small combinational circuit and read its outputs,
 * with the truth table row for the current inputs marked. The circuit is the
 * browser model in lib/learn/circuits.ts, and the shell says so.
 */
export default function LogicLab({ circuit, showTable = true, locale }: { circuit: CircuitName; showTable?: boolean; locale: Locale }) {
  const copy = LEARN_COPY[locale];
  const model: Combinational = COMBINATIONAL[circuit];
  const [inputs, setInputs] = useState<Record<string, Bit>>(() => Object.fromEntries(model.inputs.map((input) => [input, 0 as Bit])));
  const outputs = model.eval(inputs);
  const rows = truthTable(circuit);
  const currentRow = model.inputs.reduce<number>((index, input) => index * 2 + inputs[input], 0);
  const labelId = useId();

  return (
    <section data-learn-lab={circuit} aria-labelledby={labelId} className={LAB_SHELL}>
      <p id={labelId} className={LAB_LABEL}>{copy.conceptExperiment} · {circuit}</p>
      <p className={LAB_NOTE}>{copy.conceptExperimentNote}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">{copy.inputs}</p>
          <div className="flex flex-wrap gap-2">
            {model.inputs.map((input) => (
              <button
                key={input}
                type="button"
                aria-pressed={inputs[input] === 1}
                aria-label={copy.toggleBit(input)}
                onClick={() => setInputs((current) => ({ ...current, [input]: current[input] ? 0 : 1 }))}
                className={`${TOGGLE} ${inputs[input] ? TOGGLE_ON : TOGGLE_OFF}`}
              >
                <span>{input}</span>
                <span data-bit className="text-base">{inputs[input]}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">{copy.outputs}</p>
          <dl className="flex flex-wrap gap-2" aria-live="polite">
            {model.outputs.map((output) => (
              <div key={output} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-800 dark:bg-slate-900">
                <dt>{output}</dt>
                <dd data-output={output} className={`text-base font-semibold ${outputs[output] ? "text-accent" : ""}`}>{outputs[output]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {showTable && (
        <div className="mt-4 overflow-x-auto">
          <table className={TABLE}>
            <caption className="sr-only">{copy.truthTable}</caption>
            <thead>
              <tr>
                {model.inputs.map((input) => <th key={input} scope="col" className={TH}>{input}</th>)}
                {model.outputs.map((output) => <th key={output} scope="col" className={`${TH} border-l`}>{output}</th>)}
                <th scope="col" className={`${TH} sr-only`}>{copy.currentRow}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const current = index === currentRow;
                return (
                  <tr key={index} aria-current={current ? "true" : undefined} className={current ? "bg-white font-semibold dark:bg-slate-800" : ""}>
                    {row.inputs.map((bit, position) => <td key={position} className={TD}>{bit}</td>)}
                    {row.outputs.map((bit, position) => <td key={position} className={`${TD} border-l ${bit ? "text-accent" : ""}`}>{bit}</td>)}
                    <td className={`${TD} text-[11px] text-accent`}>{current ? `◂ ${copy.currentRow}` : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
