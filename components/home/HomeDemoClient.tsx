"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { LAB_LOAD_EVENT, type LabLoad } from "@/components/lab/LabPanel";
import { EXECUTION_COPY, LAB_COPY, executionMessage } from "@/components/lab/copy";
import { ExecutionBackendSelect } from "@/components/lab/ExecutionBackendSelect";
import WaveformView from "@/components/lab/WaveformView";
import { UI, type Language, type Locale } from "@/lib/i18n";
import { HDL_CHANGE_EVENT, rememberHdl, type HdlChangeDetail } from "@/lib/hdl-preference";
import { executeLab } from "@/lib/lab/client";
import type { LabBackend, LabExecutionPhase } from "@/lib/lab/execution";
import { modeForFile } from "@/lib/lab/presets";
import { createRunIdentity } from "@/lib/lab/run-identity";
import type { LabFile } from "@/lib/lab/runtimes";
import { MONO, SYNTAX } from "@/lib/syntax";
import { HomeResultTabs, type HomeDemoView } from "./HomeResultTabs";

const loadEditor = () => import("@/components/editor/CodeEditor");
const CodeEditor = dynamic(loadEditor, { ssr: false });

export type HomeDemoData = Readonly<{
  id: Language;
  label: string;
  editable: string;
  command: string;
  files: readonly LabFile[];
  signals: readonly string[];
  code: string;
  html: string | null;
  stdout: string;
  vcd: string | null;
}>;

type DemoResult = Readonly<{ stdout: string; vcd: string | null }>;
type DemoStatus = "preview" | "running" | "passed" | "failed" | "stopped";

type DemoState = Readonly<{
  edit: string | null;
  status: DemoStatus;
  phase: LabExecutionPhase | null;
  result: DemoResult | null;
}>;

const FRESH: DemoState = { edit: null, status: "preview", phase: null, result: null };

/**
 * From 1024px the panel is wide enough for the source (3/5) and the result
 * (2/5) to sit side by side at readable widths; below it they become tabs.
 * Matches the `lg:` classes in the markup.
 */
const SIDE_BY_SIDE = "(min-width: 1024px)";
const PANES = "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]";

/**
 * The same counter in three languages behind three equal tabs.
 *
 * `initial` is a choice the reader made earlier, carried in a cookie; with no
 * such choice no tab is open. The panel then describes the behaviour the three
 * programs share and waits for the reader to pick a language, rather than
 * opening on one of them as if it were the default.
 */
export default function HomeDemoClient({
  locale,
  demos,
  initial,
}: Readonly<{
  locale: Locale;
  demos: readonly HomeDemoData[];
  initial: Language | null;
}>) {
  const t = UI[locale];
  const executionCopy = EXECUTION_COPY[locale];
  const [active, setActive] = useState<Language | null>(initial);
  const [backend, setBackend] = useState<LabBackend>("browser");
  // Each language keeps its own edit and last run, so switching tabs to compare
  // never throws away what the reader typed in another.
  const [states, setStates] = useState<Partial<Record<Language, DemoState>>>({});
  const [editorReady, setEditorReady] = useState(false);
  // As tabs the source is the first view; side by side it is always on screen
  // and "code" is not a view, so the effect below moves off it.
  const [view, setView] = useState<HomeDemoView>("code");
  const wide = useRef(false);
  const activeLanguage = useRef(initial);
  const browserRun = useRef<AbortController | null>(null);
  const runIdentity = useRef({
    bsv: createRunIdentity(),
    verilog: createRunIdentity(),
    chisel: createRunIdentity(),
  });
  const demo = active ? demos.find((candidate) => candidate.id === active) ?? null : null;
  const { edit, status, phase, result } = demo ? states[demo.id] ?? FRESH : FRESH;
  const canStop = demo?.id === "verilog" && status === "running" && backend === "browser";
  const update = (patch: Partial<DemoState>) => {
    if (!demo) return;
    setStates((current) => ({ ...current, [demo.id]: { ...(current[demo.id] ?? FRESH), ...patch } }));
  };
  const setEdit = (next: string) => update({ edit: next });
  const restingView = (): HomeDemoView => (wide.current ? "waveform" : "code");

  const stopBrowserRun = useCallback(() => {
    const controller = browserRun.current;
    if (!controller) return;
    runIdentity.current.verilog.begin();
    browserRun.current = null;
    controller.abort();
    setStates((current) => ({
      ...current,
      verilog: {
        ...(current.verilog ?? FRESH),
        status: "stopped",
        phase: null,
        result: { stdout: EXECUTION_COPY[locale].failure.cancelled, vcd: null },
      },
    }));
  }, [locale]);

  const selectLanguage = useCallback((language: Language) => {
    if (language !== "verilog") stopBrowserRun();
    activeLanguage.current = language;
    setActive(language);
    setView(wide.current ? "waveform" : "code");
  }, [stopBrowserRun]);

  useEffect(() => {
    const onHdl = (event: Event) => selectLanguage((event as CustomEvent<HdlChangeDetail>).detail.language);
    window.addEventListener(HDL_CHANGE_EVENT, onHdl);
    return () => window.removeEventListener(HDL_CHANGE_EVENT, onHdl);
  }, [selectLanguage]);

  useEffect(() => () => {
    Object.values(runIdentity.current).forEach((identity) => identity.begin());
    browserRun.current?.abort();
    browserRun.current = null;
  }, []);

  useEffect(() => {
    const media = window.matchMedia(SIDE_BY_SIDE);
    const settle = () => {
      wide.current = media.matches;
      if (media.matches) setView((current) => (current === "code" ? "waveform" : current));
    };
    settle();
    media.addEventListener("change", settle);
    return () => media.removeEventListener("change", settle);
  }, []);

  function choose(language: Language) {
    selectLanguage(language);
    rememberHdl(language);
  }

  useEffect(() => {
    let live = true;
    const warm = () => void loadEditor().then(() => live && setEditorReady(true));
    const timer = window.setTimeout(warm, 1200);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);

  const code = demo ? edit ?? demo.code : "";
  const dirty = demo !== null && edit !== null && edit !== demo.code;
  const shown = demo ? result ?? { stdout: demo.stdout, vcd: demo.vcd } : null;
  const resultView = view === "code" ? "waveform" : view;

  function filesWithEdit(): LabFile[] {
    if (!demo) return [];
    return demo.files.map((file) =>
      file.name === demo.editable ? { ...file, content: code } : file
    );
  }

  async function run() {
    if (!demo) return;
    const id = demo.id;
    const files = filesWithEdit();
    const command = demo.command;
    const identity = runIdentity.current[id].begin();
    const selectedBackend = id === "verilog" ? backend : "server";
    const controller = selectedBackend === "browser" ? new AbortController() : null;
    if (id === "verilog") {
      browserRun.current?.abort();
      browserRun.current = controller;
    }
    setStates((current) => ({
      ...current,
      [id]: { ...(current[id] ?? FRESH), status: "running", phase: controller ? "loading" : null },
    }));
    setView("output");
    const outcome = await executeLab(command, files, id, {
      backend: selectedBackend,
      signal: controller?.signal,
      onPhase: (nextPhase) => {
        if (!runIdentity.current[id].isCurrent(identity)) return;
        setStates((current) => ({
          ...current,
          [id]: { ...(current[id] ?? FRESH), phase: nextPhase },
        }));
      },
    });
    if (!runIdentity.current[id].isCurrent(identity)) return;
    if (id === "verilog") browserRun.current = null;
    const stdout = [outcome.compileStderr, outcome.stdout, outcome.stderr, executionMessage(outcome, locale) ?? ""]
      .filter((part) => part.trim())
      .join("\n")
      .trimEnd();

    setStates((current) => ({
      ...current,
      [id]: {
        ...(current[id] ?? FRESH),
        result: { stdout, vcd: outcome.vcd },
        status: outcome.failure === "cancelled" ? "stopped" : outcome.failed ? "failed" : "passed",
        phase: null,
      },
    }));
    if (activeLanguage.current === id && !outcome.failed && outcome.vcd) setView("waveform");
  }

  function reset() {
    if (!demo) return;
    runIdentity.current[demo.id].begin();
    if (demo.id === "verilog") {
      browserRun.current?.abort();
      browserRun.current = null;
    }
    update(FRESH);
    setView(restingView());
  }

  function openInLab() {
    if (!demo) return;
    const load: LabLoad = {
      id: `home/${demo.id}`,
      label: demo.label,
      runtime: demo.id,
      command: demo.command,
      files: filesWithEdit(),
    };
    window.dispatchEvent(new CustomEvent<LabLoad>(LAB_LOAD_EVENT, { detail: load }));
  }

  const statusLabel: Record<DemoStatus, string> = {
    preview: t.demoStatusPreview,
    running: phase ? executionCopy.phase[phase] : t.demoStatusRunning,
    passed: t.demoStatusPassed,
    failed: t.demoStatusFailed,
    stopped: executionCopy.stopped,
  };
  const statusColor: Record<DemoStatus, string> = {
    preview: "text-[#8b95a1]",
    running: "text-[#f2b866]",
    passed: "text-[#00ADB5]",
    failed: "text-[#ff6b6b]",
    stopped: "text-[#8b95a1]",
  };
  const hint = (
    <span data-home-demo-hint className="shrink-0 font-mono text-[11px] text-[#8b95a1]">
      {t.demoEditHint}
    </span>
  );

  return (
    <div
      data-home-demo
      className="flex flex-col overflow-hidden rounded-xl border border-[#2b3138] bg-[#1b1f24] shadow-[0_24px_60px_-28px_rgba(2,6,12,0.75)]"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-[#2b3138] px-2.5 py-2">
        <div role="tablist" aria-label={t.homeDemoLanguages} className="flex items-center gap-0.5 rounded-md bg-[#14181d] p-0.5">
          {demos.map((candidate, index) => {
            const selected = demo !== null && candidate.id === demo.id;
            // With nothing selected the first tab is the keyboard entry point.
            const focusable = selected || (demo === null && index === 0);
            return (
              <button
                key={candidate.id}
                type="button"
                role="tab"
                id={`home-demo-language-${candidate.id}`}
                data-home-demo-language={candidate.id}
                aria-selected={selected}
                aria-controls="home-demo-source"
                tabIndex={focusable ? 0 : -1}
                onClick={() => choose(candidate.id)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                  event.preventDefault();
                  const step = event.key === "ArrowRight" ? 1 : demos.length - 1;
                  const next = demos[(index + step) % demos.length];
                  choose(next.id);
                  document.getElementById(`home-demo-language-${next.id}`)?.focus();
                }}
                className={`rounded px-2 py-0.5 font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] ${
                  selected ? "bg-[#22272e] font-medium text-[#00ADB5]" : "text-[#8b95a1] hover:text-[#d5dae1]"
                }`}
              >
                {candidate.label}
              </button>
            );
          })}
        </div>
        <span
          aria-live="polite"
          className={`font-mono text-[11px] tabular-nums ${statusColor[status]}`}
        >
          {statusLabel[status]}
        </span>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          {demo?.id === "verilog" && (
            <ExecutionBackendSelect locale={locale} value={backend} onChange={setBackend} disabled={status === "running"} />
          )}
          {(dirty || result) && (
            <button
              type="button"
              onClick={reset}
              disabled={status === "running"}
              className="rounded-md px-2 py-1 font-mono text-xs text-[#8b95a1] transition-colors hover:bg-[#22272e] hover:text-[#d5dae1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60"
            >
              {t.demoReset}
            </button>
          )}
          <button
            type="button"
            onClick={canStop ? stopBrowserRun : run}
            disabled={demo === null || (status === "running" && !canStop)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#00ADB5] px-2.5 py-1 font-mono text-xs font-medium text-[#14181d] transition-colors hover:bg-[#28c8d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60"
          >
            {canStop ? (
              <svg viewBox="0 0 12 12" aria-hidden="true" className="h-2.5 w-2.5 fill-current">
                <path d="M2 2h8v8H2z" />
              </svg>
            ) : status === "running" ? (
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 animate-spin rounded-full border-2 border-[#14181d] border-t-transparent motion-reduce:animate-none"
              />
            ) : (
              <svg viewBox="0 0 12 12" aria-hidden="true" className="h-2.5 w-2.5 fill-current">
                <path d="M3 1.8v8.4a.6.6 0 0 0 .92.5l6.5-4.2a.6.6 0 0 0 0-1L3.92 1.3A.6.6 0 0 0 3 1.8Z" />
              </svg>
            )}
            {canStop ? executionCopy.stop : t.demoRun}
          </button>
        </div>
      </div>

      {demo && shown ? (
        <>
          {/* One header row over both panes. Side by side the left cell names
              the file and the right cell holds the result tabs; as tabs the
              left cell is gone and the file is the first tab. */}
          <div className={`grid border-b border-[#2b3138]/70 ${PANES}`}>
            <div className="hidden items-center justify-between px-3 py-1.5 lg:flex lg:border-r lg:border-[#2b3138]/70">
              <span className="truncate font-mono text-[11px] text-[#8b95a1]">{demo.editable}</span>
              {hint}
            </div>
            <div className="flex items-center justify-between gap-3 px-2 py-1.5">
              <HomeResultTabs
                active={view}
                labels={{ group: t.demoResults, code: demo.editable, waveform: t.demoWaveform, output: t.demoOutput }}
                onSelect={setView}
              />
              {view === "code" && <span className="lg:hidden">{hint}</span>}
            </div>
          </div>

          <div className={`grid ${PANES}`}>
            <div
              id="home-demo-source"
              role="tabpanel"
              aria-labelledby={`home-demo-language-${demo.id}`}
              className={`${view === "code" ? "block" : "hidden"} min-w-0 lg:block lg:border-r lg:border-[#2b3138]`}
            >
              {editorReady ? (
                <div className="demo-editor no-scrollbar h-72 overflow-auto">
                  <CodeEditor
                    key={demo.id}
                    value={code}
                    dark
                    mode={modeForFile(demo.editable)}
                    minHeight="18rem"
                    onChange={setEdit}
                  />
                </div>
              ) : (
                <div
                  className="code-gutter no-scrollbar block h-72 w-full overflow-auto py-3 text-left [&_pre]:bg-transparent"
                  style={{ fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
                  {...(demo.html
                    ? { dangerouslySetInnerHTML: { __html: demo.html } }
                    : { children: <pre style={{ color: SYNTAX.fg }}>{code}</pre> })}
                />
              )}
            </div>

            <div
              id="home-demo-result"
              role="tabpanel"
              aria-labelledby={`home-demo-${resultView}-tab`}
              className={`${view === "code" ? "hidden" : "block"} no-scrollbar h-72 min-w-0 overflow-auto lg:block`}
            >
              {resultView === "waveform" ? (
                shown.vcd ? (
                  <WaveformView vcd={shown.vcd} only={demo.signals} labels={LAB_COPY[locale].waveformLabels} />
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
                  {shown.stdout}
                </pre>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#2b3138] px-2.5 py-1.5">
            <p className="min-w-0 font-mono text-[11px] leading-snug text-[#6a7684]">{t.homeDemoCaveat}</p>
            <button
              type="button"
              onClick={openInLab}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] text-[#8b95a1] transition-colors hover:bg-[#22272e] hover:text-[#d5dae1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5]"
            >
              {t.demoOpenLab}
              <svg
                viewBox="0 0 12 12"
                aria-hidden="true"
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
        </>
      ) : (
        <div data-home-demo-neutral className={`grid font-mono text-[12.5px] leading-[1.6] text-[#d5dae1] lg:min-h-72 ${PANES}`}>
          <div className="flex flex-col justify-center gap-3 px-4 py-5 lg:border-r lg:border-[#2b3138]">
            <p>{t.homeDemoChoose}</p>
            <p className="text-[#8b95a1]">{t.homeDemoCaveat}</p>
          </div>
          <div id="home-demo-result" className="border-t border-[#2b3138] px-4 py-4 lg:border-t-0">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#8b95a1]">{t.demoStatusPreview}</p>
            <p className="mt-2">{t.homeDemoShared}</p>
            <table className="mt-3 border-collapse text-[12px] tabular-nums">
              <tbody>
                <tr className="text-[#8b95a1]">
                  <th scope="row" className="pr-3 text-left font-normal">cycle</th>
                  {[0, 1, 2, 3, 4, 5].map((cycle) => (
                    <td key={cycle} className="px-2 text-center">{cycle}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="pr-3 text-left font-normal text-[#8b95a1]">count</th>
                  {[0, 1, 2, 3, 0, 1].map((value, cycle) => (
                    <td key={cycle} className="px-2 text-center text-[#00ADB5]">{value}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
