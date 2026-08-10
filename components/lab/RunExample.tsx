"use client";

import { LAB_LOAD_EVENT, type LabLoad } from "./LabPanel";

/**
 * One gesture: the terminal comes up carrying this example and runs it. The
 * panel decides what that means when it already holds the reader's own edits —
 * this only announces the example.
 */
export default function RunExample({ load, label }: { load: LabLoad; label: string }) {
  return (
    <button
      onClick={() =>
        window.dispatchEvent(new CustomEvent<LabLoad>(LAB_LOAD_EVENT, { detail: load }))
      }
      className="group inline-flex items-center gap-1.5 rounded-md bg-[#00ADB5] px-2.5 py-1 text-xs font-medium text-[#14181d] transition-colors hover:bg-[#28c8d0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5]"
    >
      <svg viewBox="0 0 12 12" aria-hidden className="h-2.5 w-2.5 fill-current">
        <path d="M3 1.8v8.4a.6.6 0 0 0 .92.5l6.5-4.2a.6.6 0 0 0 0-1L3.92 1.3A.6.6 0 0 0 3 1.8Z" />
      </svg>
      {label}
    </button>
  );
}
