const TOP_SUFFIX_MARKER = "(* synthesize *)\nmodule mkTop";

type PracticeSource = Readonly<{ readonly source: string }>;
type SourceParts = Readonly<{ readonly prefix: string; readonly suffix: string }>;
type BoundaryLine = Readonly<{ readonly index: number; readonly source: string }>;

function splitTopSuffix(source: string): SourceParts | null {
  const markerIndex = source.indexOf(TOP_SUFFIX_MARKER);
  if (
    markerIndex < 0 ||
    source.indexOf(TOP_SUFFIX_MARKER, markerIndex + TOP_SUFFIX_MARKER.length) >= 0
  ) {
    return null;
  }
  if ((source.match(/\(\*\s*synthesize\s*\*\)\s*module\s+mkTop\b/g) ?? []).length !== 1) {
    return null;
  }
  return { prefix: source.slice(0, markerIndex), suffix: source.slice(markerIndex) };
}

function boundaryLines(prefix: string): readonly BoundaryLine[] {
  return prefix
    .split("\n")
    .map((source, index) => ({ index, source }))
    .filter(({ source }) => /^\s*(?:import|export)\b.*;\s*$/.test(source));
}

function sameBoundaryLines(
  left: readonly BoundaryLine[],
  right: readonly BoundaryLine[]
): boolean {
  return (
    left.length === right.length &&
    left.every(
      (line, index) =>
        line.index === right[index]?.index && line.source === right[index]?.source
    )
  );
}

export function sanitizePracticeSource(
  submitted: string,
  starter: string
): PracticeSource | null {
  const starterParts = splitTopSuffix(starter);
  const submittedParts = splitTopSuffix(submitted);
  if (!starterParts || !submittedParts || submittedParts.suffix !== starterParts.suffix) {
    return null;
  }

  const starterBoundaryLines = boundaryLines(starterParts.prefix);
  const submittedBoundaryLines = boundaryLines(submittedParts.prefix);
  if (!sameBoundaryLines(starterBoundaryLines, submittedBoundaryLines)) return null;

  const boundaryIndexes = new Set(submittedBoundaryLines.map(({ index }) => index));
  const editablePrefix = submittedParts.prefix
    .split("\n")
    .filter((_, index) => !boundaryIndexes.has(index))
    .join("\n");
  if (!editablePrefix.startsWith("package Main;")) return null;

  const editable = editablePrefix.slice("package Main;".length);
  if (/[$`"]/.test(editable)) return null;
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(editable)) return null;
  if (/\b(?:package|endpackage|import|export)\b/.test(editable)) return null;
  if (/\b(?:BVI|BDPI|foreign|mkTop)\b/i.test(editable)) return null;

  return { source: `${submittedParts.prefix}${starterParts.suffix}` };
}

/**
 * Verilog starters end with a server-owned public testbench. Everything above
 * this marker is the learner's design and becomes the graded artifact; the
 * testbench below it only serves the public Run and must stay byte-identical.
 */
export const VERILOG_TESTBENCH_MARKER = "// ---- public testbench: read-only below this line ----";

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function sanitizeVerilogPracticeSource(
  submitted: string,
  starter: string
): Readonly<{ readonly source: string; readonly design: string }> | null {
  const split = (source: string) => {
    const index = source.indexOf(VERILOG_TESTBENCH_MARKER);
    if (index < 0 || source.indexOf(VERILOG_TESTBENCH_MARKER, index + 1) >= 0) return null;
    return { design: source.slice(0, index), testbench: source.slice(index) };
  };
  const starterParts = split(starter);
  const submittedParts = split(submitted);
  if (!starterParts || !submittedParts || submittedParts.testbench !== starterParts.testbench) return null;

  const design = submittedParts.design;
  if (/[$`"\\]/.test(design) || CONTROL_CHARACTERS.test(design)) return null;
  if (/\bpractice_tb\b/.test(design)) return null;
  return { source: `${design}${starterParts.testbench}`, design };
}

/**
 * Chisel source only ever runs on the public executor, and its Verilog is
 * checked after firtool, so the source check is limited to what would break
 * the server-owned elaboration entry point.
 */
export function sanitizeChiselPracticeSource(submitted: string): Readonly<{ readonly source: string }> | null {
  if (CONTROL_CHARACTERS.test(submitted)) return null;
  if (/\bPracticeEmit\b/.test(submitted)) return null;
  return { source: submitted };
}

export function stripSynthesisExcludedVerilog(source: string): string | null {
  let excluded = false;
  let result = "";

  for (const line of source.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    const marker = line.trim();
    if (marker === "// synopsys translate_off") {
      if (excluded) return null;
      excluded = true;
      continue;
    }
    if (marker === "// synopsys translate_on") {
      if (!excluded) return null;
      excluded = false;
      continue;
    }
    if (!excluded) result += line;
  }

  return excluded ? null : result;
}
