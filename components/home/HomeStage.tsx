"use client";

import { useState, type ReactNode } from "react";

/**
 * The hero's two planes, stacked like two cards on a table.
 *
 * Side by side they ran wider than everything below them. Overlapped they keep
 * to the page's measure and neither has to shrink: the panel is as wide as it
 * ever was, the copy as wide as it ever was, and the panel simply slides under
 * the copy's right edge.
 *
 * The pointer decides which card is on top, and it decides alone. Focus cannot:
 * clicking the code leaves CodeMirror holding it for as long as the page is
 * open, and a panel that came forward on a click and never went back is a panel
 * the copy can never be read behind again. A pointer says the same thing by
 * arriving and unsays it by leaving, which is what a card being lifted and put
 * down looks like. Focus brings the panel forward only for a reader who tabbed
 * to it, since they have no pointer to say it with.
 *
 * Whichever card is behind is blurred, and that is not decoration: the copy
 * overlaps live code, and blur is what keeps two layers of text from reading as
 * one. Exempting the panel while it holds the caret was tried and reverted —
 * sharp code under the sentences made both unreadable, and the sentences are
 * what a reader who has moved the pointer back to them is reading.
 *
 * Blur and opacity only. A scale on the plane behind read well and cost too
 * much: 0.995 of a 19.5px line is 19.4px, so coming forward walked every line
 * of code a fraction upward, and the panel is the one thing on this page whose
 * job is to hold still while it is read.
 */
export default function HomeStage({ copy, demo }: { copy: ReactNode; demo: ReactNode }) {
  const [pointerOnDemo, setPointerOnDemo] = useState(false);
  const [focusInDemo, setFocusInDemo] = useState(false);
  const [focusFromPointer, setFocusFromPointer] = useState(false);

  const demoInFront = pointerOnDemo || (focusInDemo && !focusFromPointer);

  const motion = "lg:transition-[filter,opacity] lg:duration-200 lg:ease-out motion-reduce:transition-none";
  const behind = `lg:blur-[2px] lg:opacity-50 ${motion}`;
  const front = `lg:blur-0 lg:opacity-100 ${motion}`;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:pt-20">
      <div className="relative flex flex-col gap-10 lg:block">
        {/* The panel flows and sets the height of the stage; the copy is laid
            over it. Copy first in the source, so the page still reads title,
            sentence, buttons, demo when the two are stacked on a phone. */}
        <div
          className={`relative lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[25rem] lg:flex-col lg:justify-center ${
            demoInFront ? `lg:z-10 ${behind}` : `lg:z-20 ${front}`
          }`}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-y-8 -left-8 right-[-5rem] hidden bg-gradient-to-r from-white via-white to-transparent lg:block dark:from-slate-950 dark:via-slate-950"
          />
          <div className="relative">{copy}</div>
        </div>

        <div
          onPointerEnter={() => setPointerOnDemo(true)}
          onPointerLeave={() => setPointerOnDemo(false)}
          // Both, because not every environment that produces a click produces a
          // pointerdown, and a missed one leaves the panel pinned in front.
          onPointerDown={() => setFocusFromPointer(true)}
          onMouseDown={() => setFocusFromPointer(true)}
          onFocusCapture={() => setFocusInDemo(true)}
          onBlurCapture={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node)) return;
            setFocusInDemo(false);
            setFocusFromPointer(false);
          }}
          className={`relative lg:ml-auto lg:w-[54rem] ${
            demoInFront ? `lg:z-20 ${front}` : `lg:z-10 ${behind}`
          }`}
        >
          {demo}
        </div>
      </div>
    </div>
  );
}
