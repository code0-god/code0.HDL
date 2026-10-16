"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { LAB_LOAD_EVENT, type LabLoad } from "@/components/lab/LabPanel";
import { LAB_COPY } from "@/components/lab/copy";
import WaveformView from "@/components/lab/WaveformView";
import { UI, type Language, type Locale } from "@/lib/i18n";
import { HDL_CHANGE_EVENT, rememberHdl, type HdlChangeDetail } from "@/lib/hdl-preference";
import { executeLab } from "@/lib/lab/client";
import { modeForFile } from "@/lib/lab/presets";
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
type DemoStatus = "preview" | "running" | "passed" | "failed";

type DemoState = Readonly<{
  edit: string | null;
  status: DemoStatus;
  result: DemoResult | null;
}>;

const FRESH: DemoState = { edit: null, status: "preview", result: null };

export default function HomeDemoClient({
  locale,
  demos,
  initial,
}: Readonly<{
  locale: Locale;
  demos: readonly HomeDemoData[];
  initial: Language;
}>) {
  const t = UI[locale];
  const [active, setActive] = useState<Language>(initial);
  // Each language keeps its own edit and last run, so switching tabs to compare
  // never throws away what the reader typed in another.
  const [states, setStates] = useState<Partial<Record<Language, DemoState>>>({});
  const [editorReady, setEditorReady] = useState(false);
  const [view, setView] = useState<HomeDemoView>("waveform");
  const demo = demos.find((candidate) => candidate.id === active) ?? demos[0];
  const { edit, status, result } = states[demo.id] ?? FRESH;
  const update = (patch: Partial<DemoState>) =>
    setStates((current) => ({ ...current, [demo.id]: { ...(current[demo.id] ?? FRESH), ...patch } }));
  const setEdit = (next: string) => update({ edit: next });

  useEffect(() => {
    const onHdl = (event: Event) => setActive((event as CustomEvent<HdlChangeDetail>).detail.language);
    window.addEventListener(HDL_CHANGE_EVENT, onHdl);
    return () => window.removeEventListener(HDL_CHANGE_EVENT, onHdl);
  }, []);

  function choose(language: Language) {
    setActive(language);
    setView("waveform");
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

  const code = edit ?? demo.code;
  const dirty = edit !== null && edit !== demo.code;
  const shown = result ?? { stdout: demo.stdout, vcd: demo.vcd };

  function filesWithEdit(): LabFile[] {
    return demo.files.map((file) =>
      file.name === demo.editable ? { ...file, content: code } : file
    );
  }

  async function run() {
    const id = demo.id;
    const files = filesWithEdit();
    setStates((current) => ({ ...current, [id]: { ...(current[id] ?? FRESH), status: "running" } }));
    setView("output");
    const outcome = await executeLab(demo.command, files, id);
    const stdout = [outcome.compileStderr, outcome.stdout, outcome.stderr]
      .filter((part) => part.trim())
      .join("\n")
      .trimEnd();

    setStates((current) => ({
      ...current,
      [id]: { ...(current[id] ?? FRESH), result: { stdout, vcd: outcome.vcd }, status: outcome.failed ? "failed" : "passed" },
    }));
    if (!outcome.failed && outcome.vcd) setView("waveform");
  }

  function reset() {
    update(FRESH);
    setView("waveform");
  }

  function openInLab() {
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
    running: t.demoStatusRunning,
    passed: t.demoStatusPassed,
    failed: t.demoStatusFailed,
  };
  const statusColor: Record<DemoStatus, string> = {
    preview: "text-[#8b95a1]",
    running: "text-[#f2b866]",
    passed: "text-[#00ADB5]",
    failed: "text-[#ff6b6b]",
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#2b3138] bg-[#1b1f24] shadow-[0_24px_60px_-28px_rgba(2,6,12,0.75)]">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-[#2b3138] px-2.5 py-2">
        <div role="tablist" aria-label={t.homeDemoLanguages} className="flex items-center gap-0.5 rounded-md bg-[#14181d] p-0.5">
          {demos.map((candidate) => {
            const selected = candidate.id === demo.id;
            return (
              <button
                key={candidate.id}
                type="button"
                role="tab"
                id={`home-demo-language-${candidate.id}`}
                data-home-demo-language={candidate.id}
                aria-selected={selected}
                aria-controls="home-demo-source"
                tabIndex={selected ? 0 : -1}
                onClick={() => choose(candidate.id)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                  event.preventDefault();
                  const step = event.key === "ArrowRight" ? 1 : demos.length - 1;
                  const next = demos[(demos.indexOf(candidate) + step) % demos.length];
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
        <div className="ml-auto flex items-center gap-1">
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
            onClick={run}
            disabled={status === "running"}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#00ADB5] px-2.5 py-1 font-mono text-xs font-medium text-[#14181d] transition-colors hover:bg-[#28c8d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60"
          >
            {status === "running" ? (
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 animate-spin rounded-full border-2 border-[#14181d] border-t-transparent motion-reduce:animate-none"
              />
            ) : (
              <svg viewBox="0 0 12 12" aria-hidden="true" className="h-2.5 w-2.5 fill-current">
                <path d="M3 1.8v8.4a.6.6 0 0 0 .92.5l6.5-4.2a.6.6 0 0 0 0-1L3.92 1.3A.6.6 0 0 0 3 1.8Z" />
              </svg>
            )}
            {t.demoRun}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
        <div
          id="home-demo-source"
          role="tabpanel"
          aria-labelledby={`home-demo-language-${demo.id}`}
          className="border-b border-[#2b3138] lg:border-b-0 lg:border-r"
        >
          <div className="flex items-center justify-between border-b border-[#2b3138]/70 px-3 py-1.5">
            <span className="truncate font-mono text-[11px] text-[#8b95a1]">{demo.editable}</span>
            <span className="shrink-0 pl-3 font-mono text-[11px] text-[#8b95a1]">
              {t.demoEditHint}
            </span>
          </div>
          {editorReady ? (
            <div className="demo-editor no-scrollbar h-72 overflow-auto lg:h-[19rem]">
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
              className="code-gutter no-scrollbar block h-72 w-full overflow-auto py-3 text-left [&_pre]:bg-transparent lg:h-[19rem]"
              style={{ fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
              {...(demo.html
                ? { dangerouslySetInnerHTML: { __html: demo.html } }
                : { children: <pre style={{ color: SYNTAX.fg }}>{code}</pre> })}
            />
          )}
        </div>

        <div>
          <HomeResultTabs
            active={view}
            labels={{ group: t.demoResults, waveform: t.demoWaveform, output: t.demoOutput }}
            onSelect={setView}
          />
          <div
            id="home-demo-result"
            role="tabpanel"
            aria-labelledby={`home-demo-${view}-tab`}
            className="no-scrollbar h-72 overflow-auto lg:h-[19rem]"
          >
            {view === "waveform" ? (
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
      </div>

      <div className="flex items-center justify-end border-t border-[#2b3138] px-2.5 py-1.5">
        <button
          type="button"
          onClick={openInLab}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] text-[#8b95a1] transition-colors hover:bg-[#22272e] hover:text-[#d5dae1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5]"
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
    </div>
  );
}
