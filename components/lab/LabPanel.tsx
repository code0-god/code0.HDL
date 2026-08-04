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
  label: string;
  runtime: string;
  command: string;
  files: LabFile[];
}

export const LAB_LOAD_EVENT = "code0hdl:load";

/**
 * The panel lives in the root layout, so navigating between docs re-renders the
 * page beneath it while this component — and every edit in it — stays mounted.
 */
export default function LabPanel() {
  const [open, setOpen] = useState(false);
  const [load, setLoad] = useState<LabLoad | null>(null);
  const [files, setFiles] = useState<LabFile[]>([]);
  const [active, setActive] = useState(0);
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [vcd, setVcd] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Set by any keystroke in the editor; cleared whenever a load is applied. */
  const [dirty, setDirty] = useState(false);
  /** A load that arrived while the panel held unsaved edits, awaiting a choice. */
  const [pending, setPending] = useState<LabLoad | null>(null);

  // `dirty` is read inside an event listener that must not be re-bound on every
  // keystroke, so the listener reads it through a ref instead of a dependency.
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const apply = useCallback((next: LabLoad) => {
    setLoad(next);
    setFiles(next.files);
    setActive(0);
    setLines([]);
    setVcd(null);
    setDirty(false);
    setPending(null);
    setOpen(true);
  }, []);

  useEffect(() => {
    function onLoad(e: Event) {
      const next = (e as CustomEvent<LabLoad>).detail;
      // Replacing edited files without asking is the one thing this panel must
      // never do, so a load lands in `pending` and the user decides.
      if (dirtyRef.current) {
        setPending(next);
        setOpen(true);
        return;
      }
      apply(next);
    }
    window.addEventListener(LAB_LOAD_EVENT, onLoad);
    return () => window.removeEventListener(LAB_LOAD_EVENT, onLoad);
  }, [apply]);

  const activeFile = files[active] ?? files[0];

  function updateActive(content: string) {
    setDirty(true);
    setFiles((prev) => prev.map((f, i) => (i === active ? { ...f, content } : f)));
  }

  const run = useCallback(
    async (command: string) => {
      setBusy(true);
      setLines((prev) => [...prev, { kind: "command", text: command }]);

      // Everything goes through the lab shell: it is the only runtime carrying
      // the JVM setup Chisel needs and the VCD marker wrapper the viewer reads.
      const payload = {
        language: "lab",
        files: [{ name: "main.sh", content: command }, ...files],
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

        // Exit status decides severity: a successful run's stderr is warnings
        // or program output, not a failure.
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
    },
    [files]
  );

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

  const hasContent = files.length > 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#2b3138] bg-[#1b1f24] text-[#d5dae1] shadow-[0_-8px_24px_rgba(0,0,0,0.35)]">
      {/* Collapsed bar. Always present, so the panel is reachable from any doc. */}
      <div className="flex items-center gap-3 h-11 px-4">
        <span className="font-mono text-sm text-[#00ADB5]">lab</span>
        <span className="text-xs text-[#7d8792] truncate">
          {load ? load.label : "Run an example from any doc to load it here"}
        </span>
        {dirty && <span className="text-[11px] text-[#d7a65b]">edited</span>}
        {hasContent && (
          <button
            onClick={() => run(load?.command ?? "")}
            disabled={busy || !load}
            className="ml-auto text-xs px-3 py-1.5 rounded bg-[#00ADB5] text-[#14181d] font-medium hover:bg-[#00c3cc] disabled:opacity-40"
          >
            {busy ? "running…" : "▶ Run"}
          </button>
        )}
        <button
          onClick={() => setOpen((v) => !v)}
          className={`text-xs px-2 py-1 text-[#7d8792] hover:text-[#d5dae1] ${hasContent ? "" : "ml-auto"}`}
          aria-expanded={open}
        >
          {open ? "▾ collapse" : "▴ expand"}
        </button>
      </div>

      {/* An incoming example must not silently overwrite work in progress. */}
      {pending && (
        <div className="flex items-center gap-3 px-4 py-2 text-xs bg-[#2a2318] border-t border-[#4a3a1c]">
          <span className="text-[#d7a65b]">
            “{pending.label}” wants to replace your edits.
          </span>
          <button
            onClick={() => apply(pending)}
            className="px-2 py-1 rounded bg-[#00ADB5] text-[#14181d] font-medium"
          >
            Replace
          </button>
          <button
            onClick={() => setPending(null)}
            className="px-2 py-1 rounded border border-[#4a3a1c] text-[#d5dae1]"
          >
            Keep mine
          </button>
        </div>
      )}

      {open && hasContent && (
        <div className="flex flex-col lg:flex-row h-[60vh] border-t border-[#2b3138]">
          <div className="flex flex-col min-h-0 flex-1 lg:w-1/2 lg:border-r border-[#2b3138]">
            <div className="flex items-center border-b border-[#2b3138] overflow-x-auto shrink-0">
              {files.map((f, i) => (
                <button
                  key={f.name}
                  onClick={() => setActive(i)}
                  className={`h-8 px-3 text-xs font-mono whitespace-nowrap border-r border-[#2b3138] ${
                    i === active ? "bg-[#1b1f24] text-[#00ADB5]" : "text-[#7d8792] hover:text-[#d5dae1]"
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <CodeEditor
                key={`${load?.label}:${activeFile?.name}`}
                value={activeFile?.content ?? ""}
                onChange={updateActive}
                mode={modeForFile(activeFile?.name ?? "")}
                dark
                minHeight="100%"
                className="h-full"
              />
            </div>
          </div>

          <div className="flex flex-col min-h-0 flex-1 lg:w-1/2 border-t lg:border-t-0 border-[#2b3138]">
            <section className="flex flex-col min-h-0 flex-[3]">
              <div className="h-8 flex items-center px-3 text-[11px] font-mono text-[#7d8792] border-b border-[#2b3138] shrink-0">
                terminal
              </div>
              <div className="flex-1 min-h-0">
                <Terminal
                  lines={lines}
                  busy={busy}
                  suggestion={load?.command ?? ""}
                  onSubmit={run}
                  onClear={() => setLines([])}
                />
              </div>
            </section>

            {vcd && (
              <section className="flex flex-col min-h-0 flex-[4] border-t border-[#2b3138]">
                <div className="h-8 flex items-center px-3 text-[11px] font-mono text-[#7d8792] border-b border-[#2b3138] shrink-0">
                  waveform
                  <button onClick={downloadVcd} className="ml-auto hover:text-[#d5dae1]">
                    download .vcd
                  </button>
                </div>
                <div className="flex-1 min-h-0 bg-[#14181d]">
                  <WaveformView vcd={vcd} />
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
