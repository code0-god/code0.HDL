import { useRef } from "react";
import Terminal from "@/components/lab/Terminal";
import WaveformView from "@/components/lab/WaveformView";
import type { TerminalLine } from "@/components/lab/Terminal";
import type { PracticeWorkspaceStrings } from "./copy";
import { HeightResizeHandle } from "./HeightResizeHandle";

const TAB_IDS = ["tests", "output", "waveform"] as const;
export type PracticeTab = (typeof TAB_IDS)[number];
export type GradeOutcome = Readonly<{
  passed: boolean;
  stdout: string;
  stderr: string;
  compileStderr: string;
}>;

export function PracticeResults({
  active,
  onSelect,
  lines,
  busy,
  grade,
  gradeError,
  vcd,
  supportsWaveform,
  height,
  minHeight,
  maxHeight,
  onHeightChange,
  strings,
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
  active: PracticeTab;
  onSelect: (tab: PracticeTab) => void;
  lines: TerminalLine[];
  busy: boolean;
  grade: GradeOutcome | null;
  gradeError: string;
  vcd: string | null;
  supportsWaveform: boolean;
  height: number;
  minHeight: number;
  maxHeight: number;
  onHeightChange: (height: number) => void;
  strings: PracticeWorkspaceStrings;
}) {
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const labels: Record<PracticeTab, string> = {
    tests: strings.tests,
    output: strings.output,
    waveform: strings.waveform,
  };
  const availableTabs = supportsWaveform ? TAB_IDS : TAB_IDS.slice(0, 2);

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    const current = availableTabs.indexOf(active);
    let next = current;
    switch (event.key) {
      case "ArrowLeft":
        next = (current - 1 + availableTabs.length) % availableTabs.length;
        break;
      case "ArrowRight":
        next = (current + 1) % availableTabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = availableTabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const nextTab = availableTabs[next];
    if (!nextTab) return;
    onSelect(nextTab);
    tabsRef.current[next]?.focus();
  }

  const diagnostics = grade
    ? [grade.compileStderr, grade.stderr, grade.stdout].filter((text) => text.trim()).join("\n")
    : "";

  return (
    <section
      className={`flex min-h-0 flex-col border-t border-[#2b3138] ${open ? "absolute inset-x-0 bottom-0 z-20 overflow-hidden bg-[#1b1f24] shadow-[0_-18px_40px_-24px_rgba(0,0,0,0.9)]" : ""}`}
      style={open ? { height: `${height}px` } : undefined}
    >
      {open && (
        <HeightResizeHandle
          value={height}
          min={minHeight}
          max={maxHeight}
          direction="up"
          label={strings.resultsResizeLabel}
          controls="practice-result-panel"
          name="results"
          onChange={onHeightChange}
        />
      )}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex shrink-0 items-center justify-between px-3 py-2 text-left font-mono text-[11px] text-[#8b95a1] transition-colors hover:bg-[#22272e] hover:text-[#d5dae1] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#00ADB5]"
      >
        <span>{strings.results}</span>
        <span aria-hidden>{open ? "−" : "+"}</span>
      </button>
      {open && <>
      <div role="tablist" aria-label={strings.tests} className="no-scrollbar flex shrink-0 overflow-x-auto border-b border-[#2b3138] px-2 py-1.5">
        {availableTabs.map((tab, index) => (
          <button
            key={tab}
            ref={(node) => { tabsRef.current[index] = node; }}
            id={`practice-tab-${tab}`}
            role="tab"
            aria-selected={active === tab}
            aria-controls="practice-result-panel"
            tabIndex={active === tab ? 0 : -1}
            onClick={() => onSelect(tab)}
            onKeyDown={handleKeyDown}
            className={`shrink-0 rounded px-2 py-1 font-mono text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] ${
              active === tab ? "bg-[#262c34] text-[#d5dae1]" : "text-[#8b95a1] hover:bg-[#22272e] hover:text-[#d5dae1]"
            }`}
          >
            {labels[tab]}
          </button>
        ))}
      </div>
      <div
        id="practice-result-panel"
        role="tabpanel"
        aria-labelledby={`practice-tab-${active}`}
        className="no-scrollbar min-h-0 flex-1 touch-pan-y overscroll-contain overflow-auto bg-[#14181d]"
      >
        {active === "tests" && (
          <div className="p-3 font-mono text-[12px] leading-[1.6] text-[#b9c0c8]">
            {gradeError ? <p className="text-[#f8918e]">{gradeError}</p> : grade ? (
              <>
                <p className={grade.passed ? "text-[#00ADB5]" : "text-[#ff6b6b]"}>
                  {grade.passed ? strings.passed : strings.failed}
                </p>
                <pre className="mt-2 whitespace-pre-wrap break-words">{diagnostics || strings.noDiagnostics}</pre>
              </>
            ) : <p className="text-[#8b95a1]">{strings.testsEmpty}</p>}
          </div>
        )}
        {active === "output" && (
          lines.length > 0 || busy ? (
            <Terminal lines={lines} busy={busy} interactive={false} labels={{ running: strings.terminalRunning }} />
          ) : <p className="p-3 font-mono text-[12px] text-[#8b95a1]">{strings.outputEmpty}</p>
        )}
        {active === "waveform" && (
          supportsWaveform ? (
            vcd ? <WaveformView vcd={vcd} labels={strings.waveformLabels} /> : <p className="p-3 font-mono text-[12px] text-[#8b95a1]">{strings.waveformEmpty}</p>
          ) : <p className="p-3 font-mono text-[12px] text-[#8b95a1]">{strings.waveformUnsupported}</p>
        )}
      </div>
      </>}
    </section>
  );
}
