import type { ReactNode } from "react";

/**
 * The first viewport: the copy card and the demo side by side.
 *
 * Both are visible at once on desktop, so the title, the two actions, and the
 * running result never hide one another; below 1024px they stack in source
 * order. The copy card keeps its editor-like chrome so it reads as part of the
 * same workbench as the dark executor beside it.
 */
export default function HomeStage({ copy, demo }: { copy: ReactNode; demo: ReactNode }) {
  return (
    <div className="relative isolate mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:pt-16">
      {/* One soft wash of the accent behind the stage, strongest where the
          executor sits. Decorative only; it carries no state. */}
      <div
        aria-hidden
        data-home-glow
        className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[34rem] bg-[radial-gradient(45%_60%_at_62%_40%,rgba(8,115,122,0.10),transparent_70%)] dark:bg-[radial-gradient(45%_60%_at_62%_40%,rgba(0,173,181,0.14),transparent_70%)]"
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-stretch">
        <div
          data-home-card="copy"
          className="relative min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
        >
          <div
            data-home-copy-grid
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.12)_1px,transparent_1px)] [background-size:24px_24px] dark:opacity-50"
          />
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-accent" />
          <div data-home-copy-chrome className="relative flex h-full flex-col p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-300/80 pb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">code0</span>
                <span className="text-accent">.HDL</span>
              </span>
              <span className="rounded border border-slate-300 bg-white/70 px-2 py-1 tracking-[0.18em] dark:border-slate-700 dark:bg-slate-950/50">
                BSV · VERILOG · CHISEL
              </span>
            </div>
            <div className="flex flex-1 items-center py-8">
              <div className="min-w-0 border-l-2 border-accent pl-5 sm:pl-6">{copy}</div>
            </div>
          </div>
        </div>

        <div data-home-card="demo" className="min-w-0 lg:[&>*]:h-full">
          {demo}
        </div>
      </div>
    </div>
  );
}
