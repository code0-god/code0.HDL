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
