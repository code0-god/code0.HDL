"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Terminal, { type TerminalLine } from "./Terminal";
import WaveformView from "./WaveformView";
import { modeForFile } from "@/lib/lab/presets";
import type { LabFile } from "@/lib/lab/runtimes";

const CodeEditor = dynamic(() => import("@/components/editor/CodeEditor"), { ssr: false });

const VCD_RE = /---BEGIN VCD---\n([\s\S]*?)\n---END VCD---/;

/** Splits the base64 waveform back out of stdout; Piston returns no files. */
function splitWaveform(stdout: string): { text: string; vcd: string | null } {
  const match = VCD_RE.exec(stdout);
  if (!match) return { text: stdout, vcd: null };
  return { text: stdout.replace(VCD_RE, "").trimEnd(), vcd: match[1] };
}

export interface LabLoad {
  /** Stable per doc — decides whether an arriving example is the one on screen. */
  id: string;
  label: string;
  runtime: string;
  command: string;
  files: LabFile[];
}

export const LAB_LOAD_EVENT = "code0hdl:load";

/**
 * The terminal lives in the root layout, so moving between docs re-renders the
 * page beneath it while this — and every edit in it — stays mounted.
 */
export default function LabPanel() {
  const [open, setOpen] = useState(false);
  const [load, setLoad] = useState<LabLoad | null>(null);
  const [files, setFiles] = useState<LabFile[]>([]);
  const [active, setActive] = useState(0);
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [vcd, setVcd] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Set by any keystroke in the editor; cleared when a fresh example lands. */
  const [dirty, setDirty] = useState(false);
  /** A different example that arrived while edits were unsaved, awaiting a choice. */
  const [pending, setPending] = useState<LabLoad | null>(null);
  /** Held open through the shrink so the window can leave the way it arrived. */
  const [closing, setClosing] = useState(false);

  // The load listener must not be rebound on every keystroke, so it reads the
  // live values through refs rather than through its dependency list.
  const state = useRef({ dirty, load, files });
  state.current = { dirty, load, files };

  const run = useCallback(async (command: string, withFiles: LabFile[]) => {
    setBusy(true);
    setLines((prev) => [...prev, { kind: "command", text: command }]);

    // Everything goes through the lab shell: the only runtime carrying both the
    // JVM setup Chisel needs and the VCD marker wrapper the viewer reads.
    const payload = {
      language: "lab",
      files: [{ name: "main.sh", content: command }, ...withFiles],
    };

    try {
      const res = await fetch("/api/lab/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();

      if (!res.ok || body.error) {
        setLines((prev) => [
          ...prev,
          { kind: "stderr", text: body.message ?? body.error ?? `request failed (${res.status})` },
        ]);
        return;
      }

      // Exit status decides severity: a successful run's stderr is warnings or
      // program output, not a failure.
      const failed = body.run?.code !== 0 || body.run?.signal;
      const errKind = failed ? "stderr" : "warn";

      const compileErr = body.compile?.stderr?.trim();
      if (compileErr) setLines((prev) => [...prev, { kind: errKind, text: compileErr }]);

      const { text, vcd: waveform } = splitWaveform(body.run?.stdout ?? "");
      const stderr = body.run?.stderr ?? "";

      setVcd(waveform);
      if (text.trim()) setLines((prev) => [...prev, { kind: "stdout", text: text.trimEnd() }]);
      if (stderr.trim()) setLines((prev) => [...prev, { kind: errKind, text: stderr.trimEnd() }]);

      const limit = body.run?.message ?? body.compile?.message;
      if (limit) setLines((prev) => [...prev, { kind: "note", text: limit }]);
    } catch (e) {
      setLines((prev) => [...prev, { kind: "stderr", text: String(e) }]);
    } finally {
      setBusy(false);
    }
  }, []);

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
      void run(next.command, next.files);
    },
    [run]
  );

  useEffect(() => {
    function onLoad(e: Event) {
      const next = (e as CustomEvent<LabLoad>).detail;
      const { dirty: isDirty, load: current, files: edited } = state.current;

      // Same example, edited: Run means run what the reader wrote. Asking here
      // would put a dialog in front of the one gesture this page is built on.
      if (isDirty && current?.id === next.id) {
        setClosing(false);
        setOpen(true);
        void run(next.command, edited);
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
  }, [applyAndRun, run]);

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

  const loaded = files.length > 0;


  // Collapsed, this is a small thing parked in the corner of the page; opened,
  // it grows from that same corner into a window over the doc rather than
  // docking to an edge. Both states are the one floating object.

  // Parked: a terminal small enough to ignore, still unmistakably a terminal —
  // window chrome, a prompt, a caret waiting on it.
  if (!open && !closing) {
    return (
      <button
        onClick={() => loaded && (setClosing(false), setOpen(true))}
        disabled={!loaded}
        aria-expanded={false}
        aria-label={loaded ? `Open the lab terminal: ${load?.label}` : "The lab terminal is empty"}
        className="group fixed bottom-5 right-5 z-50 w-[min(19rem,calc(100vw-2.5rem))] overflow-hidden rounded-lg border border-[#2b3138] bg-[#1b1f24] text-left shadow-[0_16px_40px_-14px_rgba(0,0,0,0.7)] transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 hover:border-[#3f4956] hover:shadow-[0_20px_48px_-14px_rgba(0,0,0,0.8)] disabled:cursor-default disabled:hover:translate-y-0"
      >
        <span className="flex h-7 items-center gap-1.5 border-b border-[#2b3138] bg-[#171a1f] px-2.5">
          <span className="h-2 w-2 rounded-full bg-[#3f4956]" />
          <span className="h-2 w-2 rounded-full bg-[#3f4956]" />
          <span className="h-2 w-2 rounded-full bg-[#3f4956]" />
          <span className="ml-1.5 truncate font-mono text-[11px] text-[#6a7684]">
            {load ? load.label : "lab"}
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
              running
            </span>
          ) : (
            <span className="min-w-0 flex-1 truncate text-[#8b95a1]">
              {load?.command ?? "run an example"}
            </span>
          )}
          {!busy && (
            <span className="lab-caret h-3.5 w-[7px] shrink-0 bg-[#00ADB5]/80" aria-hidden />
          )}
        </span>

        {dirty && (
          <span className="flex items-center gap-1.5 border-t border-[#2b3138] px-2.5 py-1 font-mono text-[10px] text-[#d7a65b]">
            edited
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
        onClick={() => setClosing(true)}
        aria-hidden
      />

      {/* Centring lives on the wrapper: the growth keyframe owns the window's
          own transform and would cancel a translate placed there. */}
      <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="lab terminal"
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
          <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-[#2b3138] bg-[#171a1f] px-3">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3f4956]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#3f4956]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#3f4956]" />
            <span className="ml-2 min-w-0 truncate font-mono text-[11px] text-[#8b95a1]">
              {load?.label}
            </span>

            {busy && (
              <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[#00ADB5]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00ADB5]" />
                running
              </span>
            )}
            {!busy && dirty && (
              <span className="shrink-0 font-mono text-[11px] text-[#d7a65b]">edited</span>
            )}

            <div className="ml-auto flex shrink-0 items-center gap-1">
              <button
                onClick={() => load && run(load.command, files)}
                disabled={busy}
                className="rounded-md px-2.5 py-1 font-mono text-[11px] text-[#d5dae1] transition-colors hover:bg-[#262c33] disabled:opacity-40"
              >
                run again
              </button>
              <button
                onClick={() => setClosing(true)}
                aria-label="Park the terminal"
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
              <span className="text-[#d7a65b]">
                Loading “{pending.label}” replaces the edits you made here.
              </span>
              <div className="ml-auto flex gap-2">
                <button
                  onClick={() => setPending(null)}
                  className="rounded-md border border-[#4a3a1c] px-2.5 py-1 font-medium text-[#d5dae1] transition-colors hover:bg-[#2f2718]"
                >
                  Keep mine
                </button>
                <button
                  onClick={() => applyAndRun(pending)}
                  className="rounded-md bg-[#00ADB5] px-2.5 py-1 font-medium text-[#14181d] transition-colors hover:bg-[#28c8d0]"
                >
                  Replace and run
                </button>
              </div>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <div className="flex min-h-0 flex-1 flex-col lg:w-1/2 lg:border-r lg:border-[#2b3138]">
              <div className="flex shrink-0 items-center overflow-x-auto border-b border-[#2b3138]">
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
                  terminal
                </div>
                <div className="min-h-0 flex-1">
                  <Terminal
                    lines={lines}
                    busy={busy}
                    suggestion={load?.command ?? ""}
                    onSubmit={(cmd) => run(cmd, files)}
                    onClear={() => setLines([])}
                  />
                </div>
              </section>

              {vcd && (
                <section className="flex min-h-0 flex-[4] flex-col border-t border-[#2b3138]">
                  <div className="flex h-8 shrink-0 items-center border-b border-[#2b3138] px-3 font-mono text-[11px] text-[#8b95a1]">
                    waveform
                    <button
                      onClick={downloadVcd}
                      className="ml-auto transition-colors hover:text-[#d5dae1]"
                    >
                      download .vcd
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 bg-[#14181d]">
                    <WaveformView vcd={vcd} />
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
