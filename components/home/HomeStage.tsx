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
 * Attention decides which card is on top. The copy holds it until a pointer
 * reaches the panel or something inside it takes focus; then the panel comes
 * forward and the copy goes behind. Whichever is behind is blurred and dimmed —
 * blur as the depth cue that makes a flat page read as two planes, which is
 * what it is for.
 *
 * The copy carries its own plate, fading out to the right. Without it the
 * sentences would sit directly on the code they overlap and neither would be
 * readable.
 *
 * Focus and not only hover, so a reader who tabs into the editor gets the sharp
 * copy of it, and so editing does not end when the mouse drifts away.
 */
export default function HomeStage({ copy, demo }: { copy: ReactNode; demo: ReactNode }) {
  const [pointerOnDemo, setPointerOnDemo] = useState(false);
  const [focusInDemo, setFocusInDemo] = useState(false);
  const demoActive = pointerOnDemo || focusInDemo;

  const motion =
    "transition-[filter,opacity,transform] duration-200 ease-out motion-reduce:transition-none";
  const behind = `blur-[2px] opacity-50 lg:scale-[0.995] ${motion}`;
  const front = `blur-0 opacity-100 scale-100 ${motion}`;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:pt-20">
      <div className="relative flex flex-col gap-10 lg:block">
        {/* The panel flows and sets the height of the stage; the copy is laid
            over it. Copy first in the source, so the page still reads title,
            sentence, buttons, demo when the two are stacked on a phone. */}
        <div
          className={`relative lg:absolute lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-[25rem] lg:flex-col lg:justify-center ${
            demoActive ? `lg:z-10 ${behind}` : `lg:z-20 ${front}`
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
          onFocusCapture={() => setFocusInDemo(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocusInDemo(false);
          }}
          className={`relative lg:ml-auto lg:w-[54rem] ${
            demoActive ? `lg:z-20 ${front}` : `lg:z-10 ${behind}`
          }`}
        >
          {demo}
        </div>
      </div>
    </div>
  );
}
