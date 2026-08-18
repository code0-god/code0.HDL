"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  PRACTICE_SPLIT_DEFAULT_PERCENT,
  PRACTICE_SPLIT_MAX_PERCENT,
  PRACTICE_SPLIT_MIN_PERCENT,
  readPracticeSplitPercent,
  savePracticeSplitPercent,
} from "@/lib/practice-storage";
import { resizeSplitPercent } from "./resize-model";

const SPLIT = {
  initial: PRACTICE_SPLIT_DEFAULT_PERCENT,
  min: PRACTICE_SPLIT_MIN_PERCENT,
  max: PRACTICE_SPLIT_MAX_PERCENT,
  keyboardStep: 2,
} as const;

type DragState = Readonly<{
  pointerId: number;
  startX: number;
  startPercent: number;
}>;

export function PracticeSplitPane({
  problem,
  workspace,
  label,
}: {
  problem: ReactNode;
  workspace: ReactNode;
  label: string;
}) {
  const [problemPercent, setProblemPercent] = useState<number>(SPLIT.initial);
  const containerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);

  useLayoutEffect(() => {
    setProblemPercent(readPracticeSplitPercent());
  }, []);

  function updateProblemPercent(next: number) {
    setProblemPercent(next);
    savePracticeSplitPercent(next);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startPercent: problemPercent,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    updateProblemPercent(resizeSplitPercent(
      current.startPercent,
      event.clientX - current.startX,
      containerRef.current?.clientWidth ?? 0,
      SPLIT.min,
      SPLIT.max,
    ));
  }

  function stopDragging(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    event.currentTarget.blur();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
        next = Math.max(SPLIT.min, problemPercent - SPLIT.keyboardStep);
        break;
      case "ArrowRight":
        next = Math.min(SPLIT.max, problemPercent + SPLIT.keyboardStep);
        break;
      case "Home":
        next = SPLIT.min;
        break;
      case "End":
        next = SPLIT.max;
        break;
      default:
        return;
    }
    event.preventDefault();
    updateProblemPercent(next);
  }

  return (
    <div
      ref={containerRef}
      className="min-w-0 xl:grid xl:items-stretch"
      style={{
        gridTemplateColumns:
          `minmax(0, ${problemPercent}fr) 1rem minmax(0, ${100 - problemPercent}fr)`,
      }}
    >
      <div className="min-w-0 xl:flex xl:h-full xl:flex-col">{problem}</div>
      <div
        role="separator"
        aria-label={label}
        aria-controls="practice-problem-article practice-workspace"
        aria-orientation="vertical"
        aria-valuemin={SPLIT.min}
        aria-valuemax={SPLIT.max}
        aria-valuenow={Math.round(problemPercent)}
        aria-valuetext={`${Math.round(problemPercent)}%`}
        tabIndex={0}
        data-width-resize="practice"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onKeyDown={handleKeyDown}
        className="group relative hidden min-h-full touch-none select-none cursor-col-resize items-stretch justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent xl:flex"
      >
        <span
          aria-hidden
          className="w-0.5 bg-slate-300 transition-colors group-hover:bg-accent group-focus-visible:bg-accent dark:bg-slate-700"
        />
        <span
          aria-hidden
          data-width-resize-grip
          className="absolute top-16 h-8 w-1 rounded-full bg-slate-400 transition-colors group-hover:bg-accent group-focus-visible:bg-accent dark:bg-slate-500"
        />
      </div>
      <div className="mt-8 min-w-0 xl:mt-0 xl:h-full">{workspace}</div>
    </div>
  );
}
