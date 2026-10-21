"use client";

import { useEffect, useRef, useState } from "react";

export interface TerminalLine {
  kind: "command" | "stdout" | "stderr" | "warn" | "note";
  text: string;
}

interface Props {
  lines: TerminalLine[];
  busy: boolean;
  /** Prefilled on mount and after a preset change, so Enter alone runs it. */
  suggestion?: string;
  onSubmit?: (command: string) => void;
  onClear?: () => void;
  labels?: Partial<TerminalLabels>;
  interactive?: boolean;
}

export interface TerminalLabels {
  instructions: string;
  historyHint: string;
  running: string;
  placeholder: string;
  inputLabel: string;
  clear: string;
}

const DEFAULT_LABELS: TerminalLabels = {
  instructions: "Enter a command to build and run. A working command is prefilled.",
  historyHint: "Enter to run · ↑ ↓ command history",
  running: "running…",
  placeholder: "enter a command…",
  inputLabel: "terminal command",
  clear: "clear",
};

export default function Terminal({
  lines,
  busy,
  suggestion = "",
  onSubmit,
  onClear,
  labels,
  interactive = true,
}: Props) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const [input, setInput] = useState(suggestion);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (interactive) setInput(suggestion);
  }, [interactive, suggestion]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, busy]);

  // Focus returns to the prompt when a run finishes, so arrow-key history works
  // without clicking back into the field.
  useEffect(() => {
    if (interactive && !busy) inputRef.current?.focus();
  }, [busy, interactive]);

  function submit() {
    const command = input.trim();
    if (!command || busy) return;
    setHistory((h) => [command, ...h]);
    setHistoryIndex(-1);
    // Clear, like any prompt. Leaving the command in place made arrow-key
    // history look broken: the first entry recalled is the command still
    // sitting there, so nothing appears to happen.
    setInput("");
    onSubmit?.(command);
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(historyIndex + 1, history.length - 1);
      if (next >= 0) {
        setHistoryIndex(next);
        setInput(history[next]);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = historyIndex - 1;
      setHistoryIndex(next);
      setInput(next >= 0 ? history[next] : "");
    }
  }

  return (
    // The prompt lives at the end of the scrolled content rather than pinned to
    // the bottom edge, so it sits directly under the last output the way a real
    // terminal does.
    <div
      ref={scrollRef}
      className="no-scrollbar h-full overflow-y-auto bg-[#14181d] px-3 py-2 font-mono text-[12px] leading-[1.6]"
      onClick={interactive ? () => inputRef.current?.focus() : undefined}
    >
      {interactive && lines.length === 0 && (
        <div className="text-[#5a636e] mb-2">
          <div>{text.instructions}</div>
          <div>{text.historyHint}</div>
        </div>
      )}

      {lines.map((line, i) => {
        if (line.kind === "command") {
          return (
            <div key={i} className="flex gap-2 mt-2 first:mt-0">
              <span className="text-[#00ADB5] select-none shrink-0">$</span>
              <span className="text-[#d5dae1] break-all">{line.text}</span>
            </div>
          );
        }
        if (line.kind === "note") {
          return (
            <div
              key={i}
              className="mt-1 inline-block rounded border border-[#8a6d3b] bg-[#2b2416] px-2 py-0.5 text-[11px] text-[#e0c07a]"
            >
              {line.text}
            </div>
          );
        }
        // stderr is only red when the command actually failed. Compilers write
        // warnings there routinely, and Chisel's printf output lands there too.
        const style =
          line.kind === "stderr"
            ? "text-[#f8918e] border-l-2 border-[#7a3b39] pl-2"
            : line.kind === "warn"
              ? "text-[#c8b17a] border-l-2 border-[#5c4f30] pl-2"
              : "text-[#b9c0c8]";
        return (
          <pre key={i} className={`whitespace-pre-wrap break-all ${style}`}>
            {line.text}
          </pre>
        );
      })}

      {busy && (
        <div className="mt-2 flex items-center gap-2 text-[#5a636e]">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-[#00ADB5] border-t-transparent animate-spin motion-reduce:animate-none" />
          {text.running}
        </div>
      )}

      {/* Boxed so it reads as the input, not as another command already run. */}
      {interactive && <div
        className={`mt-2 flex items-center gap-2 rounded border px-2 py-1 ${
          busy ? "opacity-40 border-[#2b3138]" : "border-[#00ADB5]/40 bg-[#181d24]"
        }`}
      >
        <span className="text-[#5a636e] select-none shrink-0">&gt;</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          readOnly={busy}
          spellCheck={false}
          autoComplete="off"
          placeholder={text.placeholder}
          className="flex-1 min-w-0 bg-transparent text-[#d5dae1] outline-none placeholder:text-[#3f4750]"
          aria-label={text.inputLabel}
        />
        {lines.length > 0 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClear?.();
            }}
            className="shrink-0 text-[11px] text-[#3f4750] hover:text-[#d5dae1]"
          >
              {text.clear}
          </button>
        )}
      </div>}

    </div>
  );
}
