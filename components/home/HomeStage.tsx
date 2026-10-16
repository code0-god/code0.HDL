"use client";

import { useState, type ReactNode } from "react";

type FrontCard = "copy" | "demo";

/**
 * Two equal cards, offset like the supplied stacked-card reference.
 *
 * Both cards share one desktop grid cell, so the taller demo establishes one
 * common frame. One card occupies the rear top-left position and the selected
 * card occupies the front position forty pixels down and right. Selection
 * exchanges both cards' physical positions while preserving the stack shape.
 *
 * Pointer selection and keyboard focus both bring a card forward. CSS transforms
 * keep the exchange interruptible, while reduced-motion users get the same state
 * change without movement.
 *
 * Both planes stay fully opaque and sharp throughout the exchange.
 */
export default function HomeStage({ copy, demo }: { copy: ReactNode; demo: ReactNode }) {
  // The copy card opens in front: with the demo in front the stack hides the
  // page title and both actions, which costs more than the executor's hidden
  // body. The executor's tabs and Run stay visible above the copy card.
  const [frontCard, setFrontCard] = useState<FrontCard>("copy");
  const demoInFront = frontCard === "demo";

  return (
    <div className="relative isolate mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:pt-20">
      {/* One soft wash of the accent behind the stage, strongest where the
          executor sits. Decorative only; it carries no state. */}
      <div
        aria-hidden
        data-home-glow
        className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[34rem] bg-[radial-gradient(45%_60%_at_62%_40%,rgba(8,115,122,0.10),transparent_70%)] dark:bg-[radial-gradient(45%_60%_at_62%_40%,rgba(0,173,181,0.14),transparent_70%)]"
      />
      <div className="relative flex flex-col gap-10 lg:grid lg:gap-0 lg:pb-10 lg:pr-10">
        <div
          data-home-card="copy"
          onClick={() => setFrontCard("copy")}
          onFocusCapture={() => setFrontCard("copy")}
          className={`relative overflow-hidden rounded-xl border border-slate-300 bg-slate-50 shadow-[0_32px_80px_-34px_rgba(15,23,42,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:shadow-[0_32px_80px_-32px_rgba(0,0,0,0.8)] lg:col-start-1 lg:row-start-1 lg:h-full ${
            demoInFront
              ? `lg:z-10 lg:translate-x-0 lg:translate-y-0`
              : `lg:z-20 lg:translate-x-10 lg:translate-y-10`
          }`}
        >
          <div
            data-home-copy-grid
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.12)_1px,transparent_1px)] [background-size:24px_24px] dark:opacity-50"
          />
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-accent" />
          <div data-home-copy-chrome className="relative flex h-full min-h-[24rem] flex-col p-6 sm:p-8 lg:p-10">
            <div className="flex items-center justify-between border-b border-slate-300/80 pb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">code0</span>
                <span className="text-accent">.HDL</span>
                <span className="mx-2 text-slate-300 dark:text-slate-700">/</span>
                HDL
              </span>
              <span className="flex items-center gap-1.5" aria-hidden>
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                <span className="h-1.5 w-6 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span className="h-1.5 w-3 rounded-full bg-slate-400 dark:bg-slate-600" />
              </span>
            </div>

            <div className="flex flex-1 items-center py-8 sm:px-4 lg:px-8">
              <div className="max-w-3xl border-l-2 border-accent pl-6 sm:pl-8">{copy}</div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-300/80 pt-4 font-mono text-[11px] tracking-[0.18em] text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <span aria-hidden className="hidden items-center gap-2 sm:flex">
                <span>01</span>
                <span className="h-px w-10 bg-accent" />
                <span>03</span>
              </span>
              <span className="rounded border border-slate-300 bg-white/70 px-2 py-1 dark:border-slate-700 dark:bg-slate-950/50">
                BSV · VERILOG · CHISEL
              </span>
            </div>
          </div>
        </div>

        <div
          data-home-card="demo"
          onClick={() => setFrontCard("demo")}
          onFocusCapture={() => setFrontCard("demo")}
          className={`relative min-w-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:col-start-1 lg:row-start-1 lg:h-full lg:[&>*]:h-full ${
            demoInFront
              ? `lg:z-20 lg:translate-x-10 lg:translate-y-10`
              : `lg:z-10 lg:translate-x-0 lg:translate-y-0`
          }`}
        >
          {demo}
        </div>
      </div>
    </div>
  );
}
