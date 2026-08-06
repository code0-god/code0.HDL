"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import WaveformView from "@/components/lab/WaveformView";
import { LAB_LOAD_EVENT, type LabLoad } from "@/components/lab/LabPanel";
import { executeLab } from "@/lib/lab/client";
import { modeForFile } from "@/lib/lab/presets";
import { SYNTAX, MONO } from "@/lib/syntax";
import { UI, type Locale } from "@/lib/i18n";
import type { LabFile } from "@/lib/lab/runtimes";

const loadEditor = () => import("@/components/editor/CodeEditor");
const CodeEditor = dynamic(loadEditor, { ssr: false });

export interface DemoTab {
  id: string;
  label: string;
  editable: string;
  command: string;
  files: LabFile[];
  signals: string[];
  code: string;
  html: string | null;
  stdout: string;
  vcd: string | null;
}

type Status = "ready" | "running" | "passed" | "failed";

/**
 * The preview the home page opens with: one circuit, three languages, and the
 * output and waveform it produces.
 *
 * Deliberately not the lab panel. That one carries multiple files, a dirty-state
 * guard across navigations, and a VCD download, because a reader working through
 * a chapter needs all of it. A first-time visitor needs to see a run and change
 * a line, and everything past that is one button away — `Open in the lab` hands
 * the same code to the panel through the event it already listens on.
 */
export default function HomeDemoClient({
  locale,
  languages,
}: {
  locale: Locale;
  languages: DemoTab[];
}) {
  const t = UI[locale];
  const [active, setActive] = useState(0);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [editorReady, setEditorReady] = useState(false);
  const [view, setView] = useState<"waveform" | "output">("waveform");
  const [status, setStatus] = useState<Status>("ready");
  const [results, setResults] = useState<Record<string, { stdout: string; vcd: string | null }>>(
    {}
  );

  /**
   * Shiki renders the first paint; CodeMirror takes over once its chunk has
   * arrived, and from then on nothing about the code changes when it is
   * clicked.
   *
   * The two disagree about colour — one reads TextMate grammars, the other
   * stream modes, and no shared palette makes them classify the same token the
   * same way — so swapping them on click meant the highlighting changed under
   * the reader's cursor. Swapping at idle instead means the change happens once
   * and before anyone has touched anything, and the click does nothing at all.
   *
   * Idle rather than on mount, so the code is on screen before the chunk is
   * asked for.
   */
  useEffect(() => {
    let live = true;
    const warm = () => void loadEditor().then(() => live && setEditorReady(true));
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
      .requestIdleCallback;
    if (idle) {
      idle(warm);
      return () => {
        live = false;
      };
    }
    const timer = window.setTimeout(warm, 1200);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);

  const tab = languages[active];
  const code = edits[tab.id] ?? tab.code;
  const dirty = edits[tab.id] !== undefined && edits[tab.id] !== tab.code;
  const result = results[tab.id] ?? { stdout: tab.stdout, vcd: tab.vcd };

  function select(index: number) {
    setActive(index);
    setStatus("ready");
    setView("waveform");
  }

  function filesWithEdit(): LabFile[] {
    return tab.files.map((f) => (f.name === tab.editable ? { ...f, content: code } : f));
  }

  async function run() {
    setStatus("running");
    setView("output");
    const outcome = await executeLab(tab.command, filesWithEdit());

    const text = [outcome.compileStderr, outcome.stdout, outcome.stderr]
      .filter((part) => part.trim())
      .join("\n")
      .trimEnd();

    setResults((prev) => ({ ...prev, [tab.id]: { stdout: text, vcd: outcome.vcd } }));
    setStatus(outcome.failed ? "failed" : "passed");
    // A failed run has a diagnostic to read and usually no waveform; a passing
    // one has the picture. Landing on the half that has something in it.
    if (!outcome.failed && outcome.vcd) setView("waveform");
  }

  function reset() {
    setEdits((prev) => {
      const next = { ...prev };
      delete next[tab.id];
      return next;
    });
    setResults((prev) => {
      const next = { ...prev };
      delete next[tab.id];
      return next;
    });
    setStatus("ready");
    setView("waveform");
  }

  function openInLab() {
    const load: LabLoad = {
      id: `home/${tab.id}`,
      label: tab.label,
      runtime: "lab",
      command: tab.command,
      files: filesWithEdit(),
    };
    window.dispatchEvent(new CustomEvent<LabLoad>(LAB_LOAD_EVENT, { detail: load }));
  }

  const statusLabel: Record<Status, string> = {
    ready: t.demoStatusReady,
    running: t.demoStatusRunning,
    passed: t.demoStatusPassed,
    failed: t.demoStatusFailed,
  };
  const statusColor: Record<Status, string> = {
    ready: "text-[#8b95a1]",
    running: "text-[#f2b866]",
    passed: "text-[#00ADB5]",
    failed: "text-[#ff6b6b]",
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#2b3138] bg-[#1b1f24] shadow-[0_24px_60px_-28px_rgba(2,6,12,0.75)]">
      {/* Tabs and controls. One row on every width; the labels are short enough
          that wrapping them would cost more than it saves. */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-b border-[#2b3138] px-2.5 py-2">
        <div role="tablist" aria-label="HDL" className="flex items-center gap-0.5">
          {languages.map((language, index) => (
            <button
              key={language.id}
              role="tab"
              aria-selected={index === active}
              onClick={() => select(index)}
              className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] ${
                index === active
                  ? "bg-[#262c34] text-[#d5dae1]"
                  : "text-[#8b95a1] hover:bg-[#22272e] hover:text-[#a8b2bd]"
              }`}
            >
              {language.label}
            </button>
          ))}
        </div>

        <span
          aria-live="polite"
          className={`ml-2 font-mono text-[11px] tabular-nums ${statusColor[status]}`}
        >
          {statusLabel[status]}
        </span>

        <div className="ml-auto flex items-center gap-1">
          {(dirty || results[tab.id]) && (
            <button
              onClick={reset}
              className="rounded-md px-2 py-1 font-mono text-xs text-[#8b95a1] transition-colors hover:bg-[#22272e] hover:text-[#a8b2bd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5]"
            >
              {t.demoReset}
            </button>
          )}
          <button
            onClick={run}
            disabled={status === "running"}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#00ADB5] px-2.5 py-1 font-mono text-xs font-medium text-[#14181d] transition-colors hover:bg-[#28c8d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60"
          >
            {status === "running" ? (
              <span className="inline-block h-2.5 w-2.5 animate-spin rounded-full border-2 border-[#14181d] border-t-transparent motion-reduce:animate-none" />
            ) : (
              <svg viewBox="0 0 12 12" aria-hidden className="h-2.5 w-2.5 fill-current">
                <path d="M3 1.8v8.4a.6.6 0 0 0 .92.5l6.5-4.2a.6.6 0 0 0 0-1L3.92 1.3A.6.6 0 0 0 3 1.8Z" />
              </svg>
            )}
            {t.demoRun}
          </button>
        </div>
      </div>

      {/* The result pane is the wider half: a waveform needs the room and a
          twenty-line file does not. */}
      <div className="grid lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
        {/* Code. Static and highlighted until the reader clicks into it, at
            which point CodeMirror loads over the top with the same text. */}
        <div className="border-b border-[#2b3138] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-[#2b3138]/70 px-3 py-1.5">
            <span className="truncate font-mono text-[11px] text-[#8b95a1]">
              {tab.editable}
            </span>
            <span className="shrink-0 pl-3 font-mono text-[11px] text-[#8b95a1]">
              {t.demoEditHint}
            </span>
          </div>

          {editorReady ? (
            <div className="demo-editor h-64 overflow-auto lg:h-[19rem] no-scrollbar">
              <CodeEditor
                value={code}
                dark
                mode={modeForFile(tab.editable)}
                minHeight="16rem"
                onChange={(next: string) => setEdits((prev) => ({ ...prev, [tab.id]: next }))}
              />
            </div>
          ) : (
            <div
              className="code-gutter no-scrollbar block h-64 w-full overflow-auto py-3 text-left [&_pre]:bg-transparent lg:h-[19rem]"
              /* 13px at 1.5 and 12px of padding: CodeEditor's own theme. */
              style={{ fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
              {...(tab.html
                ? { dangerouslySetInnerHTML: { __html: tab.html } }
                : { children: <pre style={{ color: SYNTAX.fg }}>{code}</pre> })}
            />
          )}
        </div>

        {/* Result. The waveform leads, because it is the thing a page of prose
            cannot show. */}
        <div>
          <div className="flex items-center gap-0.5 border-b border-[#2b3138]/70 px-2 py-1.5">
            {(["waveform", "output"] as const).map((pane) => (
              <button
                key={pane}
                onClick={() => setView(pane)}
                aria-pressed={view === pane}
                className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] ${
                  view === pane ? "text-[#d5dae1]" : "text-[#8b95a1] hover:text-[#a8b2bd]"
                }`}
              >
                {pane === "waveform" ? t.demoWaveform : t.demoOutput}
              </button>
            ))}
          </div>

          <div className="h-64 overflow-auto lg:h-[19rem] no-scrollbar">
            {view === "waveform" ? (
              result.vcd ? (
                <WaveformView vcd={result.vcd} only={tab.signals} />
              ) : (
                <p className="px-3 py-2.5 font-mono text-[12px] text-[#8b95a1]">
                  {t.demoNoWaveform}
                </p>
              )
            ) : (
              <pre
                className="whitespace-pre-wrap px-3 py-2.5"
                style={{
                  fontFamily: MONO,
                  fontSize: "12.5px",
                  lineHeight: 1.6,
                  color: status === "failed" ? SYNTAX.invalid : SYNTAX.fg,
                }}
              >
                {result.stdout}
              </pre>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end border-t border-[#2b3138] px-2.5 py-1.5">
        <button
          onClick={openInLab}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] text-[#8b95a1] transition-colors hover:bg-[#22272e] hover:text-[#a8b2bd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5]"
        >
          {t.demoOpenLab}
          <svg
            viewBox="0 0 12 12"
            aria-hidden
            className="h-2.5 w-2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4.5 2h5.5v5.5M10 2 3 9" />
          </svg>
        </button>
      </div>
    </div>
  );
}
