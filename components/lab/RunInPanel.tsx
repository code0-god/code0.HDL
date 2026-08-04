"use client";

import { LAB_LOAD_EVENT, type LabLoad } from "./LabPanel";

/**
 * Hands a doc's runnable example to the resident panel. The panel owns what
 * happens next — including refusing to overwrite edits already in it — so this
 * only announces the example and never touches panel state directly.
 */
export default function RunInPanel({ load }: { load: LabLoad }) {
  return (
    <button
      onClick={() => window.dispatchEvent(new CustomEvent<LabLoad>(LAB_LOAD_EVENT, { detail: load }))}
      className="text-xs px-3 py-1.5 rounded bg-[#00ADB5] text-[#14181d] font-medium hover:bg-[#00c3cc]"
    >
      ▶ Run this example
    </button>
  );
}
