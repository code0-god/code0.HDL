"use client";

import { useId, useState } from "react";
import { SEQUENTIAL, type Bit, type Bits, type CycleRow, type Sequential, type SequentialName, type State } from "@/lib/learn/circuits";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";
import { BUTTON, BUTTON_SECONDARY, LAB_LABEL, LAB_NOTE, LAB_SHELL, TABLE, TD, TH, TOGGLE, TOGGLE_OFF, TOGGLE_ON } from "./lab-styles";

/**
 * Set the inputs, apply one clock edge at a time, and watch the state table
 * grow: what the inputs were when the edge sampled them, the state before, the
 * state after. The one-cycle rule is visible as the gap between the last two
 * columns rather than stated.
 */
export default function StepLab({ model, maxCycles = 16, locale }: { model: SequentialName; maxCycles?: number; locale: Locale }) {
  const copy = LEARN_COPY[locale];
  const spec: Sequential = SEQUENTIAL[model];
  const [inputs, setInputs] = useState<Record<string, Bit>>(() => Object.fromEntries(spec.inputs.map((input) => [input, 0 as Bit])));
  const [rows, setRows] = useState<CycleRow[]>([]);
  const labelId = useId();
  const state: State = rows.at(-1)?.after ?? spec.initial;
  const live = spec.outputs_(state, inputs);
  const combinational = spec.outputs.filter((output) => !spec.state.includes(output));

  const edge = () => {
    const sampled: Bits = { ...inputs };
    setRows((current) => {
      if (current.length >= maxCycles) return current;
      const before = current.at(-1)?.after ?? spec.initial;
      return [...current, { cycle: current.length, inputs: sampled, before, outputs: spec.outputs_(before, sampled), after: spec.step(before, sampled) }];
    });
  };

  return (
    <section data-learn-step={model} aria-labelledby={labelId} className={LAB_SHELL}>
      <p id={labelId} className={LAB_LABEL}>{copy.conceptExperiment} · {model}</p>
      <p className={LAB_NOTE}>{copy.conceptExperimentNote}</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">{copy.inputs}</p>
          <div className="flex flex-wrap gap-2">
            {spec.inputs.map((input) => (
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
          <dl className="flex flex-wrap gap-2">
            {spec.outputs.map((output) => (
              <div key={output} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-800 dark:bg-slate-900">
                <dt>{output}</dt>
                <dd data-output={output} className="text-base font-semibold">{live[output]}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" data-learn-edge className={BUTTON} onClick={edge} disabled={rows.length >= maxCycles}>↑ {copy.clockEdge}</button>
          <button type="button" className={BUTTON_SECONDARY} onClick={() => setRows([])} disabled={rows.length === 0}>{copy.resetModel}</button>
        </div>
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        {rows.length === 0 ? copy.noEdgesYet : copy.edgesSoFar(rows.length)}
      </p>
      {rows.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className={TABLE}>
            <caption className="sr-only">{copy.stateTable}</caption>
            <thead>
              <tr>
                <th scope="col" className={TH}>{copy.cycle}</th>
                {spec.inputs.map((input) => <th key={input} scope="col" className={TH}>{input}<span className="block text-[10px] font-normal">{copy.inputsAtEdge}</span></th>)}
                {spec.state.map((name) => <th key={name} scope="col" className={`${TH} border-l`}>{name}<span className="block text-[10px] font-normal">{copy.beforeEdge}</span></th>)}
                {combinational.map((name) => <th key={name} scope="col" className={TH}>{name}</th>)}
                {spec.state.map((name) => <th key={name} scope="col" className={`${TH} border-l`}>{name}<span className="block text-[10px] font-normal">{copy.afterEdge}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.cycle}>
                  <td className={TD}>{row.cycle}</td>
                  {spec.inputs.map((input) => <td key={input} className={TD}>{row.inputs[input]}</td>)}
                  {spec.state.map((name) => <td key={name} className={`${TD} border-l`}>{row.before[name]}</td>)}
                  {combinational.map((name) => <td key={name} className={TD}>{row.outputs[name]}</td>)}
                  {spec.state.map((name) => <td key={name} className={`${TD} border-l font-semibold ${row.after[name] !== row.before[name] ? "text-accent" : ""}`}>{row.after[name]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
