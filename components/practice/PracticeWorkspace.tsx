"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { z } from "zod";
import { executeLab } from "@/lib/lab/client";
import { modeForFile } from "@/lib/lab/presets";
import type { Language } from "@/lib/i18n";
import { STARTER_FILE } from "@/lib/practice-shared";
import {
  clearPracticeDraft,
  readPracticeDraft,
  recordPracticeAttempt,
  savePracticeDraft,
} from "@/lib/practice-storage";
import type { TerminalLine } from "@/components/lab/Terminal";
import type { PracticeWorkspaceStrings } from "./copy";
import { HeightResizeHandle } from "./HeightResizeHandle";
import { PracticeResults } from "./PracticeResults";
import type { GradeOutcome, PracticeTab } from "./PracticeResults";

const CodeEditor = dynamic(() => import("@/components/editor/CodeEditor"), { ssr: false });
const GradeResponseSchema = z.strictObject({
  passed: z.boolean(),
  stdout: z.string(),
  stderr: z.string(),
  compileStderr: z.string(),
});

type BusyState = "idle" | "running" | "submitting";
type RunOutcome = "idle" | "succeeded" | "failed";
type WorkspaceStyle = CSSProperties & Readonly<{
  "--practice-workspace-height": string;
}>;
const WORKSPACE_MIN_HEIGHT = 480;
const WORKSPACE_MAX_HEIGHT = 1000;
const RESULTS_MIN_HEIGHT = 160;
const RESULTS_MAX_HEIGHT = 600;

export function PracticeWorkspace({
  problemId,
  storageId,
  language,
  starter,
  runCommand,
  supportsWaveform,
  strings,
}: {
  problemId: string;
  storageId: string;
  language: Language;
  starter: string;
  runCommand: string;
  supportsWaveform: boolean;
  strings: PracticeWorkspaceStrings;
}) {
  const starterFile = STARTER_FILE[language];
  const [source, setSource] = useState(starter);
  const [busy, setBusy] = useState<BusyState>("idle");
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [vcd, setVcd] = useState<string | null>(null);
  const [grade, setGrade] = useState<GradeOutcome | null>(null);
  const [gradeError, setGradeError] = useState("");
  const [runOutcome, setRunOutcome] = useState<RunOutcome>("idle");
  const [resultsOpen, setResultsOpen] = useState(false);
  const [workspaceHeight, setWorkspaceHeight] = useState(() => Math.min(
    WORKSPACE_MAX_HEIGHT,
    Math.max(WORKSPACE_MIN_HEIGHT, starter.split("\n").length * 20 + 160),
  ));
  const [resultsHeight, setResultsHeight] = useState(280);
  const [activeTab, setActiveTab] = useState<PracticeTab>("tests");
  const externalSource = useRef<string | null>(null);
  const dirty = source !== starter;
  const locked = busy !== "idle";
  const resultsMaxHeight = Math.min(
    RESULTS_MAX_HEIGHT,
    Math.max(RESULTS_MIN_HEIGHT, workspaceHeight - 320),
  );
  const visibleResultsHeight = Math.min(resultsHeight, resultsMaxHeight);

  useEffect(() => {
    const restored = readPracticeDraft(storageId) ?? starter;
    externalSource.current = restored;
    setSource(restored);
  }, [storageId, starter]);

  function updateSource(next: string) {
    setSource(next);
    if (externalSource.current === next) externalSource.current = null;
    else {
      externalSource.current = null;
      savePracticeDraft(storageId, next);
    }
    setGrade(null);
    setGradeError("");
    setRunOutcome("idle");
  }

  async function run() {
    if (locked) return;
    setBusy("running");
    setResultsOpen(true);
    setActiveTab("output");
    const outcome = await executeLab(
      runCommand,
      [{ name: starterFile, content: source }],
      language
    );
    const errorKind = outcome.failed ? "stderr" : "warn";
    const nextLines: TerminalLine[] = [{ kind: "command", text: runCommand }];
    if (outcome.compileStderr) nextLines.push({ kind: errorKind, text: outcome.compileStderr });
    if (outcome.stdout.trim()) nextLines.push({ kind: "stdout", text: outcome.stdout.trimEnd() });
    if (outcome.stderr.trim()) nextLines.push({ kind: errorKind, text: outcome.stderr.trimEnd() });
    if (outcome.message) nextLines.push({ kind: "note", text: outcome.message });
    if (nextLines.length === 1) nextLines.push({ kind: "note", text: strings.runCompleted });
    setLines((current) => [...current, ...nextLines]);
    setVcd(outcome.vcd);
    setRunOutcome(outcome.failed ? "failed" : "succeeded");
    setBusy("idle");
    if (!outcome.failed && supportsWaveform && outcome.vcd) setActiveTab("waveform");
  }

  async function submit() {
    if (locked) return;
    setBusy("submitting");
    setResultsOpen(true);
    setActiveTab("tests");
    setGrade(null);
    setGradeError("");
    setRunOutcome("idle");
    if (source === starter) {
      recordPracticeAttempt(storageId, false);
      setGrade({ passed: false, stdout: "", stderr: "", compileStderr: "" });
      setBusy("idle");
      return;
    }
    try {
      const response = await fetch("/api/practice/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId, language, source }),
      });
      const payload: unknown = await response.json();
      const parsed = GradeResponseSchema.safeParse(payload);
      if (!response.ok) {
        if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
          setGradeError(payload.message);
        } else {
          setGradeError(strings.submitError);
        }
        return;
      }
      if (!parsed.success) {
        setGradeError(strings.submitError);
        return;
      }
      recordPracticeAttempt(storageId, parsed.data.passed);
      setGrade(parsed.data);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      setGradeError(strings.requestError);
    } finally {
      setBusy("idle");
    }
  }

  function reset() {
    if (locked || (dirty && !window.confirm(strings.resetConfirmation))) return;
    externalSource.current = starter;
    clearPracticeDraft(storageId);
    setSource(starter);
    setLines([]);
    setVcd(null);
    setGrade(null);
    setGradeError("");
    setRunOutcome("idle");
    setActiveTab("tests");
  }

  const status = busy === "running" ? strings.running
    : busy === "submitting" ? strings.submitting
      : gradeError ? gradeError
        : runOutcome === "failed" ? strings.runFailed
          : runOutcome === "succeeded" ? strings.runSucceeded
            : grade ? (grade.passed ? strings.passed : strings.failed)
            : strings.ready;
  const statusColor = busy !== "idle" ? "text-[#f2b866]"
    : gradeError || runOutcome === "failed" || (grade && !grade.passed) ? "text-[#ff6b6b]"
      : runOutcome === "succeeded" || grade?.passed ? "text-[#00ADB5]" : "text-[#8b95a1]";
  const workspaceStyle: WorkspaceStyle = {
    "--practice-workspace-height": `${workspaceHeight}px`,
  };
  return (
    <div className="min-w-0 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col">
    <section
      id="practice-workspace"
      data-practice-workspace="true"
      aria-label={strings.workspaceLabel}
      aria-busy={locked}
      className="relative flex h-[var(--practice-workspace-height)] min-w-0 flex-col overflow-clip rounded-lg border border-[#333c47] bg-[#1b1f24] text-[#d5dae1] xl:h-auto xl:min-h-[480px] xl:flex-1"
      style={workspaceStyle}
    >
      <div
        data-practice-toolbar="true"
        className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-[#2b3138] bg-[#1b1f24] px-2.5 py-2 sm:top-14"
      >
        <span aria-live="polite" className={`font-mono text-[11px] ${statusColor}`}>{status}</span>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          <button type="button" onClick={() => void run()} disabled={locked} className="rounded-md bg-[#00ADB5] px-2.5 py-1 font-mono text-xs font-medium text-[#14181d] transition-colors hover:bg-[#28c8d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60">
            {busy === "running" ? strings.running
              : busy === "idle" ? (runOutcome !== "idle" ? strings.runAgain : strings.run)
                : strings.run}
          </button>
          <button type="button" onClick={() => void submit()} disabled={locked} className="rounded-md border border-[#00ADB5]/60 px-2.5 py-1 font-mono text-xs text-[#d5dae1] transition-colors hover:bg-[#22272e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60">
            {busy === "submitting" ? strings.submitting : strings.submit}
          </button>
          <button type="button" onClick={reset} disabled={locked} className="rounded-md px-2 py-1 font-mono text-xs text-[#8b95a1] transition-colors hover:bg-[#22272e] hover:text-[#d5dae1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60">
            {strings.reset}
          </button>
        </div>
      </div>
      <div className="flex items-center border-b border-[#2b3138] px-3 py-1.5 font-mono text-[11px] text-[#8b95a1]">
        <span>{starterFile}</span>
        {dirty && <span className="ml-auto">{strings.edited}</span>}
      </div>
      <div
        aria-label={strings.editorLabel}
        className="no-scrollbar min-h-0 min-w-0 flex-1 overflow-hidden"
      >
        <CodeEditor value={source} onChange={updateSource} readOnly={busy === "submitting"} mode={modeForFile(starterFile)} dark minHeight="100%" className="h-full" />
      </div>
      <PracticeResults
        open={resultsOpen}
        onToggle={() => setResultsOpen((current) => !current)}
        active={activeTab}
        onSelect={setActiveTab}
        lines={lines}
        busy={locked}
        grade={grade}
        gradeError={gradeError}
        vcd={vcd}
        supportsWaveform={supportsWaveform}
        height={visibleResultsHeight}
        minHeight={RESULTS_MIN_HEIGHT}
        maxHeight={resultsMaxHeight}
        onHeightChange={setResultsHeight}
        strings={strings}
      />
    </section>
    <div className="xl:hidden">
      <HeightResizeHandle
        value={workspaceHeight}
        min={WORKSPACE_MIN_HEIGHT}
        max={WORKSPACE_MAX_HEIGHT}
        direction="down"
        label={strings.workspaceResizeLabel}
        controls="practice-workspace"
        name="workspace"
        onChange={setWorkspaceHeight}
      />
    </div>
    </div>
  );
}
