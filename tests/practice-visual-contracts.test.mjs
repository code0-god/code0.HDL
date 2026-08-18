import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";

const read = (path) => readFileSync(resolve(path), "utf-8");

test("practice index omits groups without problems", () => {
  const index = read("components/practice/PracticeProblemList.tsx");

  assert.match(index, /groups\.filter\(\(group\) => group\.problems\.length > 0\)\.map/);
});

test("practice detail rail omits groups without problems", () => {
  const rail = read("components/practice/ProblemRail.tsx");

  assert.match(rail, /groups\.filter\(\(group\) => group\.problems\.length > 0\)\.map/);
});

test("desktop practice rail scrolls within the viewport", () => {
  const detail = read("app/practice/[locale]/bsv/[chapter]/[slug]/page.tsx");
  const rail = read("components/practice/ProblemRail.tsx");

  assert.match(rail, /lg:max-h-\[calc\(100dvh-7\.5rem\)\]/);
  assert.match(rail, /lg:overflow-y-auto/);
  assert.match(rail, /\bno-scrollbar\b/);
  assert.match(rail, /\[overflow-anchor:none\]/);
  assert.match(detail, /\bflex\b[^"]*\bflex-col\b[^"]*\blg:grid\b/);
  assert.match(detail, /order-last mb-8 border-b border-slate-200 pb-8[\s\S]*lg:order-none/);
  assert.match(rail, /matchMedia\("\(min-width: 1024px\)"\)/);
  assert.match(rail, /useLayoutEffect\(\(\) => \{[\s\S]*matchMedia\("\(min-width: 1024px\)"\)/);
  assert.match(rail, /readPracticeRailScrollTop/);
  assert.match(rail, /let cachedPracticeProgress: PracticeProgress \| undefined/);
  assert.match(rail, /useState<PracticeProgress>\(\(\) => cachedPracticeProgress \?\? \{\}\)/);
  assert.match(rail, /cachedPracticeProgress = next/);
  assert.match(rail, /const rail = railRef\.current/);
  assert.match(rail, /const current = currentLinkRef\.current/);
  assert.match(rail, /rail\.scrollTop = readPracticeRailScrollTop\(\)/);
  assert.match(rail, /currentRect\.top < railRect\.top/);
  assert.match(rail, /currentRect\.bottom > railRect\.bottom/);
  assert.match(rail, /rail\.scrollTop \+=/);
  assert.match(rail, /onClick=\{\(\) => \{[\s\S]*savePracticeRailScrollTop\(rail\.scrollTop\)/);
  assert.doesNotMatch(rail, /onScroll=/);
  assert.doesNotMatch(rail, /let practiceRailScrollTop/);
  assert.doesNotMatch(rail, /rail\.clientHeight - currentRect\.height/);
  assert.doesNotMatch(rail, /scrollIntoView/);
});

test("practice sequence navigation stays inside synchronized problem pane", () => {
  const detail = read("app/practice/[locale]/bsv/[chapter]/[slug]/page.tsx");
  const split = read("components/practice/PracticeSplitPane.tsx");
  const workspace = read("components/practice/PracticeWorkspace.tsx");

  assert.match(
    detail,
    /problem=\{\([\s\S]*<PracticeSequenceNav labels=\{sequenceLabels\}[\s\S]*\)\}\s*workspace=/,
  );
  assert.match(split, /className="min-w-0 xl:grid xl:items-stretch"/);
  assert.match(split, /className="mt-8 min-w-0 xl:mt-0 xl:h-full"/);
  assert.match(workspace, /--practice-workspace-height/);
  assert.match(workspace, /xl:flex-1/);
  assert.match(workspace, /className="xl:hidden"/);
});

test("practice detail uses a full-width adjustable desktop split", () => {
  const detail = read("app/practice/[locale]/bsv/[chapter]/[slug]/page.tsx");
  const split = read("components/practice/PracticeSplitPane.tsx");

  assert.match(detail, /\bw-full\b[^"]*\bmax-w-none\b/);
  assert.match(detail, /<PracticeSplitPane/);
  assert.match(split, /role="separator"/);
  assert.match(split, /aria-orientation="vertical"/);
  assert.match(split, /case "ArrowLeft"/);
  assert.match(split, /case "ArrowRight"/);
  assert.match(split, /className="min-w-0 xl:grid xl:items-stretch"/);
  assert.match(split, /\bhidden\b[^"]*\bxl:flex\b/);
  assert.match(split, /data-width-resize-grip/);
  assert.match(split, /className="mt-8 min-w-0 xl:mt-0 xl:h-full"/);
  assert.match(split, /useLayoutEffect/);
  assert.match(split, /readPracticeSplitPercent/);
  assert.match(split, /savePracticeSplitPercent/);
});

test("full-width Practice detail expands global chrome to matching gutters", () => {
  const header = read("components/chrome/SiteHeader.tsx");
  const footer = read("components/chrome/SiteFooter.tsx");
  const detail = read("app/practice/[locale]/bsv/[chapter]/[slug]/page.tsx");
  const index = read("app/practice/[locale]/bsv/page.tsx");

  assert.match(header, /PRACTICE_DETAIL_PATH\.test\(pathname\)/);
  assert.match(header, /data-chrome-width=\{fullWidth \? "full" : "contained"\}/);
  assert.match(header, /fullWidth \? "max-w-none" : "max-w-6xl"/);
  assert.match(footer, /fullWidth\?: boolean/);
  assert.match(footer, /data-chrome-width=\{fullWidth \? "full" : "contained"\}/);
  assert.match(footer, /fullWidth \? "max-w-none" : "max-w-6xl"/);
  assert.match(detail, /<SiteFooter locale=\{known\} fullWidth \/>/);
  assert.doesNotMatch(index, /<SiteFooter[^>]*fullWidth/);
});

test("practice action bar stays pinned while the page scrolls", () => {
  const workspace = read("components/practice/PracticeWorkspace.tsx");

  assert.match(workspace, /data-practice-toolbar="true"/);
  assert.match(workspace, /sticky top-0 z-10/);
  assert.match(workspace, /\boverflow-clip\b/);
  assert.doesNotMatch(workspace, /\boverflow-hidden\b[^"]*\brounded-lg\b/);
});

test("pointer resizing does not force the keyboard focus treatment", () => {
  const split = read("components/practice/PracticeSplitPane.tsx");

  assert.doesNotMatch(split, /event\.currentTarget\.focus\(\)/);
  assert.match(split, /event\.currentTarget\.blur\(\)/);
  assert.match(split, /focus-visible:outline-2/);
  assert.match(split, /onKeyDown=\{handleKeyDown\}/);
});

test("solved markers reserve space only on the practice index", () => {
  // Given marker and caller source
  const marker = read("components/practice/SolvedMarker.tsx");
  const index = read("components/practice/PracticeProblemList.tsx");
  const rail = read("components/practice/ProblemRail.tsx");

  // When unsolved behavior is inspected
  // Then only the index opts into reserved marker space
  assert.match(marker, /reserve\?: boolean/);
  assert.match(marker, /if \(!solved && !reserve\) return null/);
  assert.match(index, /<SolvedMarker[^>]*reserve/);
  assert.doesNotMatch(rail, /<SolvedMarker[^>]*reserve/);
});

test("practice waveform controls expose localized pressed and focus contracts", () => {
  // Given shared waveform, Practice result, and copy source
  const waveform = read("components/lab/WaveformView.tsx");
  const results = read("components/practice/PracticeResults.tsx");
  const copy = read("components/practice/copy.ts");

  // When component contracts are inspected
  // Then labels remain optional globally and Practice supplies the complete set
  for (const field of [
    "signalCount",
    "internal",
    "internalTitle",
    "hex",
    "dec",
    "zoomIn",
    "zoomOut",
    "unreadable",
    "noVisibleSignals",
  ]) {
    assert.match(waveform, new RegExp(`readonly ${field}: string`));
  }
  assert.match(waveform, /labels\?: Partial<WaveformLabels>/);
  assert.equal((waveform.match(/aria-pressed=/g) ?? []).length, 2);
  assert.match(waveform, /aria-label=\{`\$\{copy\.hex\} \/ \$\{copy\.dec\}`\}/);
  assert.match(waveform, /const focus = "focus-visible:outline-2/);
  assert.ok((waveform.match(/\$\{focus\}/g) ?? []).length >= 4);
  assert.match(results, /labels=\{strings\.waveformLabels\}/);
  assert.equal((copy.match(/waveformLabels:/g) ?? []).length, 3);
});

test("Korean wrapping and editor gutter use validated design tokens", () => {
  // Given index, detail, rail, and editor source
  const index = read("components/practice/PracticeProblemList.tsx");
  const detail = read("app/practice/[locale]/bsv/[chapter]/[slug]/page.tsx");
  const rail = read("components/practice/ProblemRail.tsx");
  const editor = read("components/editor/CodeEditor.tsx");

  // When visual contracts are inspected
  // Then Korean balances keep-all lines without semantic mid-word splitting
  for (const source of [index, detail, rail]) {
    assert.match(source, /text-pretty[\s\S]*\[word-break:keep-all\]/);
    assert.doesNotMatch(source, /\[overflow-wrap:anywhere\]/);
  }
  assert.match(detail, /lg:grid-cols-\[13rem_minmax\(0,1fr\)\]/);
  assert.match(editor, /gutterFg: "#8b95a1"/);
});

test("Submit locks the editor reactively without blocking Run editing", () => {
  // Given workspace and shared editor source
  const workspace = read("components/practice/PracticeWorkspace.tsx");
  const editor = read("components/editor/CodeEditor.tsx");

  // When busy-state editing contracts are inspected
  // Then only Submit locks editing and CodeMirror reacts to readOnly changes
  assert.match(workspace, /<CodeEditor[\s\S]*readOnly=\{busy === "submitting"\}/);
  assert.doesNotMatch(workspace, /readOnly=\{locked\}/);
  assert.match(editor, /\}, \[mode, dark, readOnly\]\);/);
});

test("submitting unchanged starter reports a failed attempt locally", () => {
  const workspace = read("components/practice/PracticeWorkspace.tsx");

  assert.match(workspace, /if \(source === starter\)/);
  assert.match(workspace, /setGrade\(\{ passed: false, stdout: "", stderr: "", compileStderr: "" \}\)/);
  assert.match(workspace, /recordPracticeAttempt\(problemId, false\)/);
});

test("open Practice results remain scrollable over the editor", () => {
  const results = read("components/practice/PracticeResults.tsx");

  assert.match(results, /absolute inset-x-0 bottom-0/);
  assert.match(results, /touch-pan-y overscroll-contain overflow-auto/);
});

test("waveform sizing and terminal motion honor responsive preferences", () => {
  // Given waveform plot and terminal source
  const plot = read("components/lab/WaveformPlot.tsx");
  const terminal = read("components/lab/Terminal.tsx");

  // When responsive and motion contracts are inspected
  // Then 100% zoom has no trace-room floor and busy motion can stop
  assert.match(plot, /const traceRoom = Math\.max\(1,/);
  assert.doesNotMatch(plot, /Math\.max\(180,/);
  assert.match(terminal, /animate-spin motion-reduce:animate-none/);
});

test("home result tabs use the same roving keyboard contract as Practice", () => {
  // Given Home and Practice result tab implementations
  const home = read("components/home/HomeResultTabs.tsx");
  const practice = read("components/practice/PracticeResults.tsx");

  // When keyboard behavior is inspected
  // Then both expose one tab stop, all navigation keys, and focus selection
  for (const source of [home, practice]) {
    assert.match(source, /tabIndex=\{[^}]*\? 0 : -1\}/);
    for (const key of ["ArrowLeft", "ArrowRight", "Home", "End"]) {
      assert.match(source, new RegExp(`case "${key}"`));
    }
    assert.match(source, /\.focus\(\)/);
  }
});

test("docs layout narrows locale before rendering localized chrome", () => {
  // Given the docs layout route boundary
  const layout = read("app/docs/[locale]/[language]/[topic]/layout.tsx");

  // When locale handling is inspected
  // Then it parses once, rejects invalid values, and passes only the parsed locale
  assert.match(layout, /asLocale\(locale\)/);
  assert.match(layout, /if \(!known\) notFound\(\)/);
  assert.doesNotMatch(layout, /locale as Locale/);
  assert.match(layout, /<DocNav locale=\{known\}/);
  assert.match(layout, /<SiteFooter locale=\{known\}/);
});

test("practice detail renders one sequence navigation inside problem pane", () => {
  // Given the practice detail route and its sequence navigation component
  const detail = read("app/practice/[locale]/bsv/[chapter]/[slug]/page.tsx");
  const sequence = read("components/practice/PracticeSequenceNav.tsx");

  // When composition is inspected
  // Then one component owns the links and the route places it before workspace
  assert.equal((detail.match(/<PracticeSequenceNav/g) ?? []).length, 1);
  assert.match(
    detail,
    /problem=\{\([\s\S]*<PracticeSequenceNav[\s\S]*\)\}\s*workspace=/,
  );
  assert.match(sequence, /\{previous && \(/);
  assert.match(sequence, /\{next && \(/);
});
