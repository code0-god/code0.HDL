"use client";

import { useId, useMemo, useState } from "react";
import { SEQUENTIAL, parseCycles, runCycles, type Sequential, type SequentialName } from "@/lib/learn/circuits";
import { recordLearnCheck } from "@/lib/learn-storage";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";
import { BUTTON, BUTTON_SECONDARY, INPUT, LAB_LABEL, LAB_NOTE, LAB_SHELL, STATUS_OK, STATUS_WARN, TABLE, TD, TH } from "./lab-styles";

/**
 * A state table with the inputs given and the state columns left for the reader
 * to fill, compared cell by cell against the model. The report names the first
 * mismatching cycle and column, which is the habit a waveform debugger needs.
 * Recorded like a check: correct only when every cell matches.
 */
export default function PredictTable({
  lessonKey,
  id,
  model,
  cycles,
  columns,
  locale,
}: {
  lessonKey: string;
  id: string;
  model: SequentialName;
  /** Inputs per cycle in model order: `"1 0; 0 1; 0 1"`. */
  cycles: string;
  /** Which `after`-edge state (or combinational output) columns to predict; default: every state. */
  columns?: readonly string[];
  locale: Locale;
}) {
  const copy = LEARN_COPY[locale];
  const spec: Sequential = SEQUENTIAL[model];
  const rows = useMemo(() => runCycles(model, parseCycles(model, cycles)), [model, cycles]);
  const predicted = columns ?? spec.state;
  const [cells, setCells] = useState<Record<string, string>>({});
  const [report, setReport] = useState<{ kind: "ok" | "mismatch" | "empty"; text: string } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const labelId = useId();

  const expectedOf = (cycle: number, column: string) => {
    const row = rows[cycle];
    return String(spec.state.includes(column) ? row.after[column] : row.outputs[column]);
  };

  const compare = () => {
    let empty = 0;
    let mismatch: { cycle: number; column: string; expected: string; actual: string } | null = null;
    for (const row of rows) {
      for (const column of predicted) {
        const actual = (cells[`${row.cycle}:${column}`] ?? "").trim();
        const expected = expectedOf(row.cycle, column);
        if (actual === "") empty++;
        if (!mismatch && actual !== expected) mismatch = { cycle: row.cycle, column, expected, actual: actual || "—" };
      }
    }
    const correct = mismatch === null;
    recordLearnCheck(lessonKey, id, correct);
    if (correct) setReport({ kind: "ok", text: copy.allMatch });
    else setReport({
      kind: "mismatch",
      text: `${copy.firstMismatch(mismatch!.cycle, mismatch!.column, mismatch!.expected, mismatch!.actual)}${empty ? ` ${copy.emptyCells(empty)}` : ""}`,
    });
  };

  return (
    <section data-learn-predict={id} aria-labelledby={labelId} className={LAB_SHELL}>
      <p id={labelId} className={LAB_LABEL}>{copy.predictTable} · {model}</p>
      <p className={LAB_NOTE}>{copy.predictHint}</p>
      <div className="mt-3 overflow-x-auto">
        <table className={TABLE}>
          <caption className="sr-only">{copy.stateTable}</caption>
          <thead>
            <tr>
              <th scope="col" className={TH}>{copy.cycle}</th>
              {spec.inputs.map((input) => <th key={input} scope="col" className={TH}>{input}<span className="block text-[10px] font-normal">{copy.inputsAtEdge}</span></th>)}
              {predicted.map((column) => (
                <th key={column} scope="col" className={`${TH} border-l`}>
                  {column}<span className="block text-[10px] font-normal">{spec.state.includes(column) ? copy.afterEdge : copy.outputs}</span>
                </th>
              ))}
              {revealed && predicted.map((column) => <th key={`e-${column}`} scope="col" className={`${TH} border-l text-accent`}>{copy.expected} {column}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.cycle}>
                <td className={TD}>{row.cycle}</td>
                {spec.inputs.map((input) => <td key={input} className={TD}>{row.inputs[input]}</td>)}
                {predicted.map((column) => {
                  const key = `${row.cycle}:${column}`;
                  return (
                    <td key={key} className={`${TD} border-l`}>
                      <input
                        aria-label={`${copy.cycle} ${row.cycle} ${column}`}
                        className={INPUT}
                        inputMode="numeric"
                        value={cells[key] ?? ""}
                        onChange={(event) => {
                          setCells({ ...cells, [key]: event.target.value });
                          setReport(null);
                        }}
                      />
                    </td>
                  );
                })}
                {revealed && predicted.map((column) => <td key={`e-${column}`} className={`${TD} border-l text-accent`}>{expectedOf(row.cycle, column)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className={BUTTON} onClick={compare}>{copy.compare}</button>
        {report?.kind === "mismatch" && !revealed && (
          <button type="button" className={BUTTON_SECONDARY} onClick={() => setRevealed(true)}>{copy.showExpected}</button>
        )}
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-sm">
        {report && <span className={`font-semibold ${report.kind === "ok" ? STATUS_OK : STATUS_WARN}`}>{report.kind === "ok" ? "✓ " : "✕ "}{report.text}</span>}
      </p>
    </section>
  );
}
