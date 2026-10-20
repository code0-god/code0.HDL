"use client";

import { useEffect, useId, useState } from "react";
import { readLearnChecks, recordLearnCheck } from "@/lib/learn-storage";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";
import { ANSWER_INPUT, BUTTON, BUTTON_SECONDARY, LAB_LABEL, LAB_SHELL, STATUS_OK, STATUS_WARN } from "./lab-styles";

/**
 * One question with an answer the page can judge: a choice among options or a
 * short value. The judgement is a string comparison after trimming and
 * lower-casing, which is exactly as much as a page can honestly decide; a
 * question that needs a reader's reasoning compared against a checklist is
 * prose, not this component.
 *
 * A correct answer is remembered in this browser under the lesson and check id.
 * Nothing here marks a lesson or a concept complete.
 */
export default function ConceptCheck({
  lessonKey,
  id,
  question,
  options,
  answer,
  explanation,
  placeholder,
  locale,
}: {
  lessonKey: string;
  id: string;
  question: string;
  options?: readonly string[];
  /** The correct option text, or every accepted spelling of a typed answer. */
  answer: string | readonly string[];
  explanation: string;
  placeholder?: string;
  locale: Locale;
}) {
  const copy = LEARN_COPY[locale];
  const accepted = (Array.isArray(answer) ? answer : [answer]).map((value) => normalise(String(value)));
  const [value, setValue] = useState("");
  const [result, setResult] = useState<"correct" | "incorrect" | null>(null);
  const [known, setKnown] = useState(false);
  const groupId = useId();

  useEffect(() => {
    setKnown(readLearnChecks()[lessonKey]?.[id]?.correct === true);
  }, [lessonKey, id]);

  const judge = () => {
    const correct = accepted.includes(normalise(value));
    setResult(correct ? "correct" : "incorrect");
    recordLearnCheck(lessonKey, id, correct);
    if (correct) setKnown(true);
  };

  return (
    <section data-learn-check={id} aria-labelledby={`${groupId}-q`} className={LAB_SHELL}>
      <p className={LAB_LABEL}>
        {copy.check}
        {known && <span className={`ml-2 normal-case tracking-normal ${STATUS_OK}`}>✓</span>}
      </p>
      <p id={`${groupId}-q`} className="mt-2 text-base leading-relaxed">{question}</p>
      {options ? (
        <fieldset className="mt-3" disabled={result === "correct"}>
          <legend className="sr-only">{copy.yourAnswer}</legend>
          <div className="grid gap-1.5">
            {options.map((option, index) => (
              <label
                key={option}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-slate-200 bg-white px-3 py-2 has-[:checked]:border-accent dark:border-slate-800 dark:bg-slate-900"
              >
                <input
                  type="radio"
                  name={groupId}
                  value={option}
                  checked={value === option}
                  onChange={() => {
                    setValue(option);
                    setResult(null);
                  }}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{String.fromCharCode(65 + index)}</span>
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label htmlFor={`${groupId}-in`} className="text-sm text-slate-600 dark:text-slate-400">{copy.yourAnswer}</label>
          <input
            id={`${groupId}-in`}
            className={ANSWER_INPUT}
            value={value}
            placeholder={placeholder ?? copy.answerPlaceholder}
            disabled={result === "correct"}
            onChange={(event) => {
              setValue(event.target.value);
              setResult(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && value.trim()) judge();
            }}
          />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {result === "incorrect" ? (
          <button type="button" className={BUTTON_SECONDARY} onClick={() => setResult(null)}>{copy.tryAgain}</button>
        ) : (
          <button type="button" className={BUTTON} disabled={!value.trim() || result === "correct"} onClick={judge}>{copy.checkAnswer}</button>
        )}
        <p role="status" aria-live="polite" className="min-w-0 text-sm">
          {result === "correct" && <span className={`font-semibold ${STATUS_OK}`}>✓ {copy.correct}</span>}
          {result === "incorrect" && <span className={`font-semibold ${STATUS_WARN}`}>✕ {copy.incorrect}</span>}
        </p>
      </div>
      {result === "correct" && (
        <p className="mt-3 border-t border-slate-200 pt-3 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <span className="font-semibold">{copy.explanation}.</span> {explanation}
        </p>
      )}
    </section>
  );
}

function normalise(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ").replace(/^0b/, "").replace(/^0x/, "");
}
