"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Terminal, { type TerminalLine } from "./Terminal";
import WaveformView from "./WaveformView";
import { EXECUTION_COPY, LAB_COPY, executionMessage } from "./copy";
import { ExecutionBackendSelect } from "./ExecutionBackendSelect";
import {
  DEFAULT_LOCALE,
  LOCALE_CHANGE_EVENT,
  LOCALE_COOKIE,
  asLocale,
  type Locale,
  type LocaleChangeDetail,
} from "@/lib/i18n";
import { modeForFile } from "@/lib/lab/presets";
import { executeLab } from "@/lib/lab/client";
import type { LabBackend, LabExecutionPhase } from "@/lib/lab/execution";
import { createRunIdentity } from "@/lib/lab/run-identity";
import { toolchainForRuntime } from "@/lib/lab/runtimes";
import type { LabFile } from "@/lib/lab/runtimes";
import { localeFromPath } from "@/lib/locale-path";

const CodeEditor = dynamic(() => import("@/components/editor/CodeEditor"), { ssr: false });

export interface LabLoad {
  /** Stable per doc — decides whether an arriving example is the one on screen. */
  id: string;
  label: string;
  runtime: string;
  command: string;
  files: LabFile[];
}

export const LAB_LOAD_EVENT = "code0hdl:load";
const FOCUSABLE_SELECTOR =
  'button:not([disabled]):not([tabindex="-1"]), a[href]:not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), [contenteditable="true"]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

/**
 * The terminal lives in the root layout, so moving between docs re-renders the
 * page beneath it while this — and every edit in it — stays mounted.
 */
export default function LabPanel() {
  const pathname = usePathname();
  const [stored, setStored] = useState<Locale | null>(null);
  const [open, setOpen] = useState(false);
  const [load, setLoad] = useState<LabLoad | null>(null);
  const [files, setFiles] = useState<LabFile[]>([]);
  const [active, setActive] = useState(0);
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [vcd, setVcd] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [backend, setBackend] = useState<LabBackend>("browser");
  const [runningBackend, setRunningBackend] = useState<LabBackend | null>(null);
  const [phase, setPhase] = useState<LabExecutionPhase | null>(null);

  /** Set by any keystroke in the editor; cleared when a fresh example lands. */
  const [dirty, setDirty] = useState(false);
  /** A different example that arrived while edits were unsaved, awaiting a choice. */
  const [pending, setPending] = useState<LabLoad | null>(null);
  /** Held open through the shrink so the window can leave the way it arrived. */
  const [closing, setClosing] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const runIdentity = useRef(createRunIdentity());
  const browserRun = useRef<AbortController | null>(null);
  const pathLocale = localeFromPath(pathname);
  const locale = pathLocale ?? stored ?? DEFAULT_LOCALE;
  const copy = LAB_COPY[locale];
  const executionCopy = EXECUTION_COPY[locale];
  const runningLabel = phase ? executionCopy.phase[phase] : copy.running;
  const canStop = busy && runningBackend === "browser";
  const executionSettings = useRef({ backend, locale });
  executionSettings.current = { backend, locale };

  useEffect(() => () => {
    runIdentity.current.begin();
    browserRun.current?.abort();
    browserRun.current = null;
  }, []);

  useEffect(() => {
    if (!open && !closing) return;
    const content = document.getElementById("content");
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    const previousContentOverflow = content?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    content?.style.setProperty("overflow", "hidden");
    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      content?.style.setProperty("overflow", previousContentOverflow);
    };
  }, [open, closing]);

  useEffect(() => {
    const value = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`))
      ?.slice(LOCALE_COOKIE.length + 1);
    setStored(asLocale(value));

    function onLocaleChange(event: CustomEvent<LocaleChangeDetail>) {
      setStored(event.detail.locale);
    }
    window.addEventListener(LOCALE_CHANGE_EVENT, onLocaleChange);
    return () => window.removeEventListener(LOCALE_CHANGE_EVENT, onLocaleChange);
  }, []);

  // The load listener must not be rebound on every keystroke, so it reads the
  // live values through refs rather than through its dependency list.
  const state = useRef({ dirty, load, files });
  state.current = { dirty, load, files };

  const rememberOpener = useCallback((candidate: EventTarget | null) => {
    if (candidate instanceof HTMLElement) openerRef.current = candidate;
  }, []);

  const run = useCallback(async (command: string, withFiles: LabFile[], runtime: string) => {
    const identity = runIdentity.current.begin();
    browserRun.current?.abort();
    const toolchain = toolchainForRuntime(runtime);
    const selectedBackend = toolchain === "verilog" ? executionSettings.current.backend : "server";
    const controller = selectedBackend === "browser" ? new AbortController() : null;
    browserRun.current = controller;
    setRunningBackend(selectedBackend);
    setPhase(controller ? "loading" : null);
    setBusy(true);
    setLines((prev) => [...prev, { kind: "command", text: command }]);

    // Shared with the home page's preview, so a failure reads the same in both.
    const result = await executeLab(command, withFiles, toolchain, {
      backend: selectedBackend,
      signal: controller?.signal,
      onPhase: (nextPhase) => {
        if (runIdentity.current.isCurrent(identity)) setPhase(nextPhase);
      },
    });
    if (!runIdentity.current.isCurrent(identity)) return;
    const errKind = result.failed ? "stderr" : "warn";

    if (result.compileStderr) {
      setLines((prev) => [...prev, { kind: errKind, text: result.compileStderr }]);
    }

    setVcd(result.vcd);
    if (result.stdout.trim()) {
      setLines((prev) => [...prev, { kind: "stdout", text: result.stdout.trimEnd() }]);
    }
    if (result.stderr.trim()) {
      setLines((prev) => [...prev, { kind: errKind, text: result.stderr.trimEnd() }]);
    }
    const message = executionMessage(result, executionSettings.current.locale);
    if (message) setLines((prev) => [...prev, { kind: "note", text: message }]);

    browserRun.current = null;
    setRunningBackend(null);
    setPhase(null);
    setBusy(false);
  }, []);

  function stopBrowserRun() {
    const controller = browserRun.current;
    if (!controller) return;
    runIdentity.current.begin();
    browserRun.current = null;
    controller.abort();
    setRunningBackend(null);
    setPhase(null);
    setBusy(false);
    setLines((prev) => [...prev, { kind: "note", text: executionCopy.failure.cancelled }]);
  }

  /** Loads an example over whatever is there and runs it in the same gesture. */
  const applyAndRun = useCallback(
    (next: LabLoad) => {
      setLoad(next);
      setFiles(next.files);
      setActive(0);
      setLines([]);
      setVcd(null);
      setDirty(false);
      setPending(null);
      setClosing(false);
      setOpen(true);
      void run(next.command, next.files, next.runtime);
    },
    [run]
  );

  useEffect(() => {
    function onLoad(e: Event) {
      const next = (e as CustomEvent<LabLoad>).detail;
      const { dirty: isDirty, load: current, files: edited } = state.current;
      rememberOpener(document.activeElement);

      // Same example, edited: Run means run what the reader wrote. Asking here
      // would put a dialog in front of the one gesture this page is built on.
      if (isDirty && current?.id === next.id) {
        setClosing(false);
        setOpen(true);
        void run(next.command, edited, next.runtime);
        return;
      }

      // A different example would take the edits with it, so it waits.
      if (isDirty) {
        setPending(next);
        setClosing(false);
        setOpen(true);
        return;
      }

      applyAndRun(next);
    }
    window.addEventListener(LAB_LOAD_EVENT, onLoad);
    return () => window.removeEventListener(LAB_LOAD_EVENT, onLoad);
  }, [applyAndRun, rememberOpener, run]);

  useEffect(() => {
    if (!open || closing) return;
    const frame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [closing, open]);

  useEffect(() => {
    if (open || closing) return;
    const opener = openerRef.current;
    if (!opener) return;
    const frame = window.requestAnimationFrame(() => {
      if (opener.isConnected) opener.focus();
      else launcherRef.current?.focus();
      openerRef.current = null;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [closing, open]);

  if (pathname.startsWith("/practice/")) return null;

  const activeFile = files[active] ?? files[0];

  function updateActive(content: string) {
    setDirty(true);
    setFiles((prev) => prev.map((f, i) => (i === active ? { ...f, content } : f)));
  }

  function downloadVcd() {
    if (!vcd) return;
    const blob = new Blob([atob(vcd)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dump.vcd";
    a.click();
    URL.revokeObjectURL(url);
  }

  function beginClose() {
    setClosing(true);
  }

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      beginClose();
      return;
    }
    if (event.key !== "Tab") return;

    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const activeElement = document.activeElement;
    if (event.shiftKey && (activeElement === first || !dialog.contains(activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (activeElement === last || !dialog.contains(activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  const loaded = files.length > 0;

  if (!load && !open && !closing) return null;

  // Collapsed, this is a small thing parked in the corner of the page; opened,
  // it grows from that same corner into a window over the doc rather than
  // docking to an edge. Both states are the one floating object.

  // Parked: a terminal small enough to ignore, still unmistakably a terminal —
  // window chrome, a prompt, a caret waiting on it.
  if (!open && !closing) {
    return (
      <button
        ref={launcherRef}
        onClick={(event) => {
          if (!loaded) return;
          rememberOpener(event.currentTarget);
          setClosing(false);
          setOpen(true);
        }}
        disabled={!loaded}
        aria-expanded={false}
        aria-label={loaded && load ? copy.launcherOpen(load.label) : copy.launcherEmpty}
        className="group fixed bottom-5 right-5 z-50 w-[min(19rem,calc(100vw-2.5rem))] overflow-hidden rounded-lg border border-[#2b3138] bg-[#1b1f24] text-left shadow-[0_16px_40px_-14px_rgba(0,0,0,0.7)] transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 hover:border-[#3f4956] hover:shadow-[0_20px_48px_-14px_rgba(0,0,0,0.8)] disabled:cursor-default disabled:hover:translate-y-0"
      >
        <span className="flex h-7 items-center gap-1.5 border-b border-[#2b3138] bg-[#171a1f] px-2.5">
          <span className="h-2 w-2 rounded-full bg-[#3f4956]" />
          <span className="h-2 w-2 rounded-full bg-[#3f4956]" />
          <span className="h-2 w-2 rounded-full bg-[#3f4956]" />
          <span className="ml-1.5 truncate font-mono text-[11px] text-[#6a7684]">
            {load ? load.label : copy.labLabel}
          </span>
          {loaded && (
            <span
              className="ml-auto shrink-0 text-[#5a636e] transition-colors group-hover:text-[#d5dae1]"
              aria-hidden
            >
              <svg viewBox="0 0 12 12" className="h-3 w-3 fill-none stroke-current stroke-[1.5]">
                <path d="M7.5 4.5 4 8M4.5 1.5h6v6" strokeLinecap="round" />
              </svg>
            </span>
          )}
        </span>

        <span className="flex items-center gap-2 px-2.5 py-2 font-mono text-xs">
          <span className="shrink-0 text-[#00ADB5]">$</span>
          {busy ? (
            <span className="flex items-center gap-1.5 text-[#00ADB5]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00ADB5]" />
              {runningLabel}
            </span>
          ) : (
            <span className="min-w-0 flex-1 truncate text-[#8b95a1]">
              {load?.command ?? copy.emptySuggestion}
            </span>
          )}
          {!busy && (
            <span className="lab-caret h-3.5 w-[7px] shrink-0 bg-[#00ADB5]/80" aria-hidden />
          )}
        </span>

        {dirty && (
          <span className="flex items-center gap-1.5 border-t border-[#2b3138] px-2.5 py-1 font-mono text-[10px] text-[#d7a65b]">
            {copy.edited}
          </span>
        )}
      </button>
    );
  }

  return (
    <>
      {/* Dims the doc so the window reads as sitting over the page. */}
      <div
        className={`lab-backdrop fixed inset-0 z-40 bg-[#0b0d10]/55 ${
          closing ? "lab-backdrop-closing" : ""
        }`}
        onClick={beginClose}
        aria-hidden
      />

      {/* Centring lives on the wrapper: the growth keyframe owns the window's
          own transform and would cancel a translate placed there. */}
      <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-6">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={copy.dialogLabel}
          tabIndex={-1}
          onKeyDown={handleDialogKeyDown}
          className={`lab-window pointer-events-auto flex h-[min(40rem,calc(100vh-4rem))] w-[min(76rem,calc(100vw-3rem))] flex-col overflow-hidden rounded-xl border border-[#333c47] bg-[#1b1f24] text-[#d5dae1] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)] ${
            closing ? "lab-window-closing" : ""
          }`}
          // The window outlives the click that dismissed it and unmounts on its
          // own animationend, so the shrink actually gets to play.
          onAnimationEnd={(e) => {
            if (e.animationName.includes("shrink")) {
              setClosing(false);
              setOpen(false);
            }
          }}
        >
          {/* Same chrome as the parked state, so the one that grew is the one
              that was sitting in the corner. */}
          <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-[#2b3138] bg-[#171a1f] px-3 py-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3f4956]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#3f4956]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#3f4956]" />
            <span className="ml-2 min-w-0 truncate font-mono text-[11px] text-[#8b95a1]">
              {load?.label}
            </span>

            {busy && (
              <span aria-live="polite" className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[#00ADB5]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00ADB5]" />
                {runningLabel}
              </span>
            )}
            {!busy && dirty && (
              <span className="shrink-0 font-mono text-[11px] text-[#d7a65b]">{copy.edited}</span>
            )}

            <div className="ml-auto flex shrink-0 items-center gap-1">
              {load && toolchainForRuntime(load.runtime) === "verilog" && (
                <ExecutionBackendSelect locale={locale} value={backend} onChange={setBackend} disabled={busy} />
              )}
              <button
                onClick={() => canStop ? stopBrowserRun() : load && run(load.command, files, load.runtime)}
                disabled={busy && !canStop}
                className="rounded-md px-2.5 py-1 font-mono text-[11px] text-[#d5dae1] transition-colors hover:bg-[#262c33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-40"
              >
                {canStop ? executionCopy.stop : copy.runAgain}
              </button>
              <button
                ref={closeButtonRef}
                onClick={beginClose}
                aria-label={copy.parkTerminal}
                className="rounded-md px-2 py-1 text-[#8b95a1] transition-colors hover:bg-[#262c33] hover:text-[#d5dae1]"
              >
                <svg viewBox="0 0 12 12" className="h-3 w-3 fill-none stroke-current stroke-[1.5]" aria-hidden>
                  <path d="M4.5 7.5 8 4M7.5 10.5h-6v-6" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* A different example would carry the reader's edits away with it. */}
          {pending && (
            <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[#4a3a1c] bg-[#251f14] px-4 py-2.5 text-xs">
              <span className={`text-[#d7a65b] ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}>
                {copy.pendingEditWarning(pending.label)}
              </span>
              <div className="ml-auto flex gap-2">
                <button
                  onClick={() => setPending(null)}
                  className="rounded-md border border-[#4a3a1c] px-2.5 py-1 font-medium text-[#d5dae1] transition-colors hover:bg-[#2f2718]"
                >
                  {copy.keepMine}
                </button>
                <button
                  onClick={() => applyAndRun(pending)}
                  className="rounded-md bg-[#00ADB5] px-2.5 py-1 font-medium text-[#14181d] transition-colors hover:bg-[#28c8d0]"
                >
                  {copy.replaceAndRun}
                </button>
              </div>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <div className="flex min-h-0 flex-1 flex-col lg:w-1/2 lg:border-r lg:border-[#2b3138]">
              <div className="no-scrollbar flex shrink-0 items-center overflow-x-auto border-b border-[#2b3138]">
                {files.map((f, i) => (
                  <button
                    key={f.name}
                    onClick={() => setActive(i)}
                    className={`h-8 whitespace-nowrap border-r border-[#2b3138] px-3 font-mono text-xs transition-colors ${
                      i === active
                        ? "bg-[#1b1f24] text-[#00ADB5]"
                        : "text-[#8b95a1] hover:text-[#d5dae1]"
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                <CodeEditor
                  key={`${load?.id}:${activeFile?.name}`}
                  value={activeFile?.content ?? ""}
                  onChange={updateActive}
                  mode={modeForFile(activeFile?.name ?? "")}
                  dark
                  minHeight="100%"
                  className="h-full"
                />
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col border-t border-[#2b3138] lg:w-1/2 lg:border-t-0">
              <section className="flex min-h-0 flex-[3] flex-col">
                <div className="flex h-8 shrink-0 items-center border-b border-[#2b3138] px-3 font-mono text-[11px] text-[#8b95a1]">
                  {copy.terminal}
                </div>
                <div className="min-h-0 flex-1">
                  <Terminal
                    lines={lines}
                    busy={busy}
                    suggestion={load?.command ?? ""}
                    onSubmit={(cmd) => run(cmd, files, load?.runtime ?? "lab")}
                    onClear={() => setLines([])}
                    labels={{ ...copy.terminalLabels, running: phase ? runningLabel : copy.terminalLabels.running }}
                  />
                </div>
              </section>

              {vcd && (
                <section className="flex min-h-0 flex-[4] flex-col border-t border-[#2b3138]">
                  <div className="flex h-8 shrink-0 items-center border-b border-[#2b3138] px-3 font-mono text-[11px] text-[#8b95a1]">
                    {copy.waveform}
                    <button
                      onClick={downloadVcd}
                      className="ml-auto transition-colors hover:text-[#d5dae1]"
                    >
                      {copy.downloadVcd}
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 bg-[#14181d]">
                    <WaveformView vcd={vcd} labels={copy.waveformLabels} />
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
