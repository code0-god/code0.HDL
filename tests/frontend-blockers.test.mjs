import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";

const read = (path) => readFileSync(resolve(path), "utf-8");

test("late lab run cannot overwrite a newer example", async () => {
  // Given run A is held while run B starts and finishes
  const { createRunIdentity } = await import("../lib/lab/run-identity.ts");
  const identity = createRunIdentity();
  let releaseA = () => {};
  const heldA = new Promise((resolveHeld) => {
    releaseA = () => resolveHeld("A result");
  });
  const committed = [];
  const run = async (result) => {
    const started = identity.begin();
    const value = await result;
    if (identity.isCurrent(started)) committed.push(value);
  };

  // When B commits before held A resolves
  const runA = run(heldA);
  await run(Promise.resolve("B result"));
  releaseA();
  await runA;
  await run(Promise.resolve("B rerun result"));

  // Then only B owns completion state, including its same-example rerun
  assert.deepEqual(committed, ["B result", "B rerun result"]);
  const lab = read("components/lab/LabPanel.tsx");
  assert.match(lab, /useRef\(createRunIdentity\(\)\)/);
  assert.match(lab, /await executeLab[\s\S]*if \(!runIdentity\.current\.isCurrent\(identity\)\) return/);
});

test("lab dialog owns focus from open through animated close", () => {
  // Given the persistent lab modal source
  const lab = read("components/lab/LabPanel.tsx");

  // When its focus lifecycle is inspected
  // Then opener capture, deliberate entry, trapping, Escape, and return are explicit
  assert.match(lab, /const openerRef = useRef<HTMLElement \| null>\(null\)/);
  assert.match(lab, /ref=\{dialogRef\}/);
  assert.match(lab, /ref=\{closeButtonRef\}/);
  assert.match(lab, /onKeyDown=\{handleDialogKeyDown\}/);
  assert.match(lab, /event\.key === "Escape"/);
  assert.match(lab, /event\.key !== "Tab"/);
  assert.match(lab, /opener\.focus\(\)/);
  assert.match(lab, /removeEventListener\(LAB_LOAD_EVENT, onLoad\)/);
});

test("lab routes complete localized copy into every interactive surface", async () => {
  // Given the Lab copy contract and its persistent panel consumer
  const { LAB_COPY } = await import("../components/lab/copy.ts");
  const lab = read("components/lab/LabPanel.tsx");
  const copyKeys = [
    "dialogLabel",
    "downloadVcd",
    "edited",
    "emptySuggestion",
    "keepMine",
    "labLabel",
    "launcherEmpty",
    "launcherOpen",
    "parkTerminal",
    "pendingEditWarning",
    "replaceAndRun",
    "runAgain",
    "running",
    "terminal",
    "terminalLabels",
    "waveform",
    "waveformLabels",
  ];
  const terminalLabelKeys = [
    "clear",
    "historyHint",
    "inputLabel",
    "instructions",
    "placeholder",
    "running",
  ];
  const waveformLabelKeys = [
    "dec",
    "hex",
    "internal",
    "internalTitle",
    "noVisibleSignals",
    "signalCount",
    "unreadable",
    "zoomIn",
    "zoomOut",
  ];

  // When locale routing and copy consumption are inspected
  // Then EN and KO expose one complete contract and Lab passes all terminal labels
  for (const locale of ["en", "ko"]) {
    assert.deepEqual(Object.keys(LAB_COPY[locale]).sort(), copyKeys);
    assert.deepEqual(Object.keys(LAB_COPY[locale].terminalLabels).sort(), terminalLabelKeys);
    assert.deepEqual(Object.keys(LAB_COPY[locale].waveformLabels).sort(), waveformLabelKeys);
  }
  for (const key of copyKeys.filter((key) => !["terminalLabels", "waveformLabels"].includes(key))) {
    assert.match(lab, new RegExp(`copy\\.${key}`));
  }
  for (const key of copyKeys.filter(
    (key) => !["launcherOpen", "pendingEditWarning", "terminalLabels", "waveformLabels"].includes(key)
  )) {
    assert.notEqual(LAB_COPY.en[key], LAB_COPY.ko[key]);
  }
  for (const key of terminalLabelKeys) {
    assert.notEqual(LAB_COPY.en.terminalLabels[key], LAB_COPY.ko.terminalLabels[key]);
  }
  for (const key of waveformLabelKeys) {
    assert.notEqual(LAB_COPY.en.waveformLabels[key], LAB_COPY.ko.waveformLabels[key]);
  }
  assert.notEqual(LAB_COPY.en.launcherOpen("Counter"), LAB_COPY.ko.launcherOpen("Counter"));
  assert.notEqual(LAB_COPY.en.pendingEditWarning("Counter"), LAB_COPY.ko.pendingEditWarning("Counter"));
  assert.match(lab, /const pathLocale = localeFromPath\(pathname\)/);
  assert.match(lab, /const locale = pathLocale \?\? stored \?\? DEFAULT_LOCALE/);
  assert.match(lab, /setStored\(asLocale\(/);
  assert.match(lab, /labels=\{copy\.terminalLabels\}/);
  assert.match(lab, /<WaveformView vcd=\{vcd\} labels=\{copy\.waveformLabels\} \/>/);
});

test("root locale changes synchronize the persistent lab without overriding path locale", () => {
  // Given the locale contract, writer, and persistent Lab consumer
  const i18n = read("lib/i18n.ts");
  const header = read("components/chrome/SiteHeader.tsx");
  const lab = read("components/lab/LabPanel.tsx");

  // When locale synchronization structure is inspected
  // Then one typed event follows the cookie write and Lab updates with cleanup
  assert.match(i18n, /export const LOCALE_CHANGE_EVENT = "code0hdl:locale"/);
  assert.match(i18n, /export type LocaleChangeDetail = Readonly<\{\s*locale: Locale;\s*\}>/);
  assert.match(
    header,
    /document\.cookie = [^;]+;[\s\S]*new CustomEvent<LocaleChangeDetail>\(LOCALE_CHANGE_EVENT, \{ detail: \{ locale: code \} \}\)/
  );
  assert.match(lab, /setStored\(event\.detail\.locale\)/);
  assert.match(lab, /addEventListener\(LOCALE_CHANGE_EVENT, onLocaleChange\)/);
  assert.match(lab, /removeEventListener\(LOCALE_CHANGE_EVENT, onLocaleChange\)/);
  assert.match(lab, /const locale = pathLocale \?\? stored \?\? DEFAULT_LOCALE/);
});

test("docs thread a required localized label into the run launcher", () => {
  // Given the Docs MDX boundary, server example, and client launcher
  const page = read("app/docs/[locale]/[language]/[topic]/page.tsx");
  const example = read("components/docs/Example.tsx");
  const runExample = read("components/lab/RunExample.tsx");

  // When the Run control copy path is inspected
  // Then locale copy is required through both component seams with no literal fallback
  assert.match(page, /import \{[^}]*\bUI\b[^}]*\} from '@\/lib\/i18n'/s);
  assert.match(page, /label=\{UI\[known\]\.demoRun\}/);
  assert.match(example, /label: string;/);
  assert.match(example, /<RunExample load=\{load\} label=\{label\} \/>/);
  assert.match(
    runExample,
    /function RunExample\(\{ load, label \}: \{ load: LabLoad; label: string \}\)/
  );
  assert.match(runExample, /\{label\}/);
  assert.doesNotMatch(runExample, />\s*Run\s*</);
});

test("home demo blocks Reset during Run and gives source full-line geometry", () => {
  // Given the interactive home demo source
  const home = read("components/home/HomeDemoClient.tsx");

  // When conflicting controls and responsive pane sizing are inspected
  // Then Reset cannot race a pending response and mobile/tablet use complete-line height
  assert.match(home, /onClick=\{reset\}[\s\S]*disabled=\{status === "running"\}/);
  assert.match(home, /demo-editor no-scrollbar h-72/);
  assert.match(home, /minHeight="18rem"/);
  assert.doesNotMatch(home, /h-64/);
  assert.match(home, /import \{ LAB_COPY \} from "@\/components\/lab\/copy"/);
  assert.match(
    home,
    /<WaveformView vcd=\{shown\.vcd\} only=\{demo\.signals\} labels=\{LAB_COPY\[locale\]\.waveformLabels\} \/>/
  );
});

test("waveform plots use stable per-instance clip path IDs", () => {
  // Given the shared SVG waveform renderer
  const plot = read("components/lab/WaveformPlot.tsx");

  // When its label clipping contract is inspected
  // Then React owns one stable ID per mounted plot and both references share it
  assert.match(plot, /const labelClipId = useId\(\)/);
  assert.match(plot, /<clipPath id=\{labelClipId\}>/);
  assert.match(plot, /clipPath=\{`url\(#\$\{labelClipId\}\)`\}/);
  assert.doesNotMatch(plot, /id="labelClip"|url\(#labelClip\)/);
});

test("practice live status distinguishes every execution and grading outcome", () => {
  // Given Practice workspace and localized status contracts
  const workspace = read("components/practice/PracticeWorkspace.tsx");
  const copy = read("components/practice/copy.ts");

  // When status selection is inspected
  // Then successful Run, run failure, an unconfirmed submission, pass, and wrong answer stay distinct
  assert.match(workspace, /type RunOutcome = "idle" \| "succeeded" \| "failed"/);
  assert.match(workspace, /gradeError \? strings\.unverified/);
  assert.match(workspace, /strings\.gradeErrors\[failure\.data\.error\]/);
  assert.match(copy, /unverified: string/);
  assert.match(copy, /gradeErrors: Readonly<Record<string, string>>/);
  assert.match(workspace, /strings\.runSucceeded/);
  assert.match(workspace, /strings\.runFailed/);
  assert.match(workspace, /grade\.passed \? strings\.passed : strings\.failed/);
  assert.match(copy, /runSucceeded: string/);
  assert.match(copy, /runAgain: string/);
  assert.match(copy, /runAgain: "Run again"/);
  assert.match(copy, /runAgain: "다시 실행"/);
  assert.match(workspace, /runOutcome !== "idle" \? strings\.runAgain : strings\.run/);
  assert.match(workspace, /aria-live="polite"/);
});

test("every execution surface hides native scrollbars without disabling scroll", () => {
  const editor = read("components/editor/CodeEditor.tsx");
  const terminal = read("components/lab/Terminal.tsx");
  const lab = read("components/lab/LabPanel.tsx");
  const waveform = read("components/lab/WaveformPlot.tsx");
  const practiceResults = read("components/practice/PracticeResults.tsx");

  assert.match(editor, /className=\{`no-scrollbar overflow-auto/);
  assert.match(terminal, /className="no-scrollbar h-full overflow-y-auto/);
  assert.match(lab, /no-scrollbar[^"]*overflow-x-auto|overflow-x-auto[^"]*no-scrollbar/);
  assert.match(lab, /document\.body\.style\.overflow = "hidden"/);
  assert.match(lab, /document\.body\.style\.overflow = previousOverflow/);
  assert.match(lab, /document\.documentElement\.style\.overflow = "hidden"/);
  assert.match(lab, /document\.documentElement\.style\.overflow = previousRootOverflow/);
  assert.match(lab, /content\?\.style\.setProperty\("overflow", "hidden"\)/);
  assert.match(lab, /content\?\.style\.setProperty\("overflow", previousContentOverflow\)/);
  assert.match(waveform, /className="no-scrollbar min-h-0 flex-1 overflow-auto"/);
  assert.match(practiceResults, /no-scrollbar[^"]*overflow-x-auto|overflow-x-auto[^"]*no-scrollbar/);
  assert.match(practiceResults, /no-scrollbar[^"]*overflow-auto|overflow-auto[^"]*no-scrollbar/);
});

test("Korean prose balances lines without emergency mid-word splitting", () => {
  // Given localized Home, docs, Practice index, detail, list, and rail sources
  const paths = [
    "app/page.tsx",
    "app/docs/[locale]/[language]/[topic]/layout.tsx",
    "app/practice/[locale]/[language]/page.tsx",
    "app/practice/[locale]/[language]/[chapter]/[slug]/page.tsx",
    "components/practice/PracticeProblemList.tsx",
    "components/practice/ProblemRail.tsx",
  ];
  const sources = paths.map(read);

  // When localized wrapping contracts are inspected
  // Then broad prose uses pretty keep-all wrapping and avoids semantic anywhere breaks
  for (const source of sources) {
    assert.match(source, /text-pretty/);
    assert.doesNotMatch(source, /\[overflow-wrap:anywhere\]/);
  }
  assert.match(read("docs/bsv/types/ko.mdx"), /whitespace-nowrap/);
  assert.match(read("practice/bsv/types/bit-width/ko.mdx"), /whitespace-nowrap/);
  assert.match(read("lib/i18n-ui.ts"), /\\u00a0/i);
});

test("Korean semantic units wrap only at their boundaries", () => {
  // Given the reviewed Docs, Practice index, and Practice detail copy
  const types = read("docs/bsv/types/ko.mdx");
  const indexCopy = read("components/practice/copy.ts");
  const detail = read("practice/bsv/types/bit-width/ko.mdx");

  // When targeted CJK wrap contracts are inspected
  // Then each semantic unit is protected without making its paragraph nowrap
  for (const unit of [
    "BSV — 타입",
    "타입 체계",
    "하드웨어 구조로 변환하는 단계",
    "이 장은",
  ]) {
    assert.match(types, new RegExp(`<span className="whitespace-nowrap">${unit}</span>`));
  }
  assert.match(indexCopy, /실행한\\u00a0다음/);
  assert.doesNotMatch(types, /<p[^>]*whitespace-nowrap/);
  assert.doesNotMatch(detail, /<p[^>]*whitespace-nowrap/);
});

test("shared detail titles and reviewed Korean docs keep their visual contracts", () => {
  // Given shared Docs and Practice wrappers plus the reviewed Korean chapter
  const docsLayout = read("app/docs/[locale]/[language]/[topic]/layout.tsx");
  const practiceDetail = read("app/practice/[locale]/[language]/[chapter]/[slug]/page.tsx");
  const types = read("docs/bsv/types/ko.mdx");

  // When typography and semantic wrap structures are inspected
  // Then shared H1s use the 24px token and only targeted Korean units are atomic
  assert.match(docsLayout, /prose-h1:text-3xl/);
  assert.match(practiceDetail, /prose-h1:text-3xl/);
  assert.match(
    types,
    /<span className="whitespace-nowrap"><em>BSV Language Reference Guide<\/em><\/span>/
  );
  assert.match(types, /<span className="whitespace-nowrap">타입 오류가 있으면<\/span>/);
});
