import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "yaml";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GUIDES = new Map([
  ["AUTHORING.md", ["KO", "site"]],
  ["DESIGN.md", ["EN", "site"]],
  ["EXAMPLES.md", ["KO", "site"]],
  ["PRODUCT.md", ["EN", "site"]],
  ["README.md", ["EN", "site"]],
  ["STYLE-ko.md", ["KO", "site"]],
]);

const KO_STYLE = [
  ["ko-style", /내놓|박아 넣|감당하|돌아온다|층이 다르|근거가 여기|여기서 두 가지|호출 지점마다|살펴보자|알아보자|정리하면|예상대로다|값어치가 있다|짚어 둔다/g, "STYLE-ko 문맥 검토"],
  ["ko-style-ending", /(?:해요|이에요|예요|한다|된다|이다)(?=[.!?]?(?:\s|$))/g, "합니다체 혼용 가능성"],
];
const TERMINOLOGY = [
  ["조합회로", "조합 회로"],
  ["순차회로", "순차 회로"],
  ["클럭", "클록"],
  ["비트폭", "비트 폭"],
  ["테스트 벤치", "테스트벤치"],
  ["캐리", "자리올림"],
  ["사인 확장", "부호 확장"],
  ["제로 확장", "0 확장"],
  ["히든 테스트", "비공개 테스트"],
  ["스타터 코드", "시작 코드"],
];
const PARTICLES = "은|는|이|가|을|를|과|와|으로|로|에서|에게|도|만|의";

function walk(root) {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function slash(path) {
  return path.split(sep).join("/");
}

function localeFor(path) {
  if (/(?:^|\/)ko\.mdx$|\.ko\.mdx$|comments\.ko\.yaml$/.test(path)) return "KO";
  if (/(?:^|\/)en\.mdx$|\.en\.mdx$/.test(path)) return "EN";
  return "KO/EN";
}

function categoryFor(path, kind) {
  const parts = path.split("/");
  if (kind === "source" || path === "content/home/demo.yaml" || path.startsWith("learn/") && parts.length === 2) return "UI";
  if (path.startsWith("content/site/")) return "site";
  if (path.startsWith("practice/")) return "practice";
  if (path.startsWith("learn/") || path.startsWith("examples/")) return parts[1];
  return "site";
}

function inventoryEntry(path, kind) {
  return { path, locale: localeFor(path), category: categoryFor(path, kind), kind };
}

export function discoverEditorialInventory(root = process.cwd()) {
  const files = [];
  for (const dir of ["learn", "practice", "content/site"]) {
    for (const path of walk(join(root, dir))) {
      if (extname(path) === ".mdx") files.push(inventoryEntry(slash(relative(root, path)), "mdx"));
    }
  }
  for (const dir of ["app", "components", "lib"]) {
    for (const path of walk(join(root, dir))) {
      if (/\.(?:ts|tsx|mjs)$/.test(path)) files.push(inventoryEntry(slash(relative(root, path)), "source"));
    }
  }
  for (const dir of ["learn", "practice", "examples"]) {
    for (const path of walk(join(root, dir))) {
      if (!/\.ya?ml$/.test(path)) continue;
      const relativePath = slash(relative(root, path));
      files.push(inventoryEntry(relativePath, /comments\.[a-z-]+\.ya?ml$/.test(relativePath) ? "comment-overlay" : "metadata"));
    }
  }
  if (existsSync(join(root, "content/home/demo.yaml"))) {
    files.push(inventoryEntry("content/home/demo.yaml", "metadata"));
  }
  for (const [path, [locale, category]] of GUIDES) {
    if (existsSync(join(root, path))) files.push({ path, locale, category, kind: "authoring-guide" });
  }
  return files.sort((left, right) => left.path.localeCompare(right.path));
}

function lineNumber(source, offset) {
  return source.slice(0, offset).split("\n").length;
}

function issue(code, path, message, extra = {}) {
  return { code, path, message, ...extra };
}

function sectionsOf(source) {
  return [...source.matchAll(/^(#{2,3}) (.+?)$/gm)].flatMap((match) => {
    const id = /\s+\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}\s*$/.exec(match[2]);
    return id ? [{ id: id[1], level: match[1].length, title: match[2].slice(0, id.index).trim() }] : [];
  });
}

function unanchoredHeadings(source) {
  return [...source.matchAll(/^## (.+?)$/gm)].filter((match) => !/\s+\{#[a-z0-9]+(?:-[a-z0-9]+)*\}\s*$/.test(match[1]));
}

function stringAttribute(attributes, name) {
  return new RegExp(`\\b${name}="([^"]*)"`).exec(attributes)?.[1];
}

function arrayAttribute(attributes, name) {
  const match = new RegExp(`\\b${name}=\\{\\[([\\s\\S]*?)\\]\\}`).exec(attributes);
  if (!match) return undefined;
  return JSON.parse(`[${match[1]}]`);
}

export function parseActivities(source, path = "<source>") {
  const errors = [];
  const activities = [];
  for (const match of source.matchAll(/<(Check|PredictTable)\b([\s\S]*?)\/>/g)) {
    const [, kind, attributes] = match;
    const id = stringAttribute(attributes, "id");
    if (!id) {
      errors.push(issue("activity-id", path, `${kind} has no id`, { line: lineNumber(source, match.index) }));
      continue;
    }
    if (kind === "PredictTable") {
      activities.push({
        kind,
        id,
        model: stringAttribute(attributes, "model"),
        cycles: stringAttribute(attributes, "cycles"),
        columns: arrayAttribute(attributes, "columns") ?? null,
      });
      continue;
    }
    let options;
    let answers;
    try {
      options = arrayAttribute(attributes, "options");
      answers = arrayAttribute(attributes, "answer") ?? [stringAttribute(attributes, "answer")].filter(Boolean);
    } catch (error) {
      errors.push(issue("check-attributes", path, `${id} has an invalid array attribute: ${String(error)}`, { line: lineNumber(source, match.index) }));
      continue;
    }
    const activity = {
      kind,
      id,
      question: stringAttribute(attributes, "question"),
      options,
      answers,
      explanation: stringAttribute(attributes, "explanation"),
    };
    for (const name of ["question", "explanation"]) {
      if (!activity[name]) errors.push(issue("check-shape", path, `${id} has no ${name}`, { line: lineNumber(source, match.index) }));
    }
    if (answers.length === 0) errors.push(issue("check-shape", path, `${id} has no answer`, { line: lineNumber(source, match.index) }));
    if (options) {
      for (const answer of answers) {
        if (!options.includes(answer)) {
          errors.push(issue("check-answer", path, `${id} answer is not one of its options`, { line: lineNumber(source, match.index), answer }));
        }
      }
    }
    activities.push(activity);
  }
  const ids = activities.map(({ id }) => id);
  if (new Set(ids).size !== ids.length) errors.push(issue("activity-id", path, "activity ids are not unique"));
  return { activities, errors };
}

export function analyzeMdxPair({ enPath, enSource, koPath, koSource }) {
  const structuralErrors = [];
  for (const [path, source] of [[enPath, enSource], [koPath, koSource]]) {
    for (const heading of unanchoredHeadings(source)) {
      structuralErrors.push(issue("section-id", path, `heading "${heading[1]}" has no {#id}`, { line: lineNumber(source, heading.index) }));
    }
    const ids = sectionsOf(source).map(({ id }) => id);
    if (new Set(ids).size !== ids.length) structuralErrors.push(issue("section-id", path, "section ids are not unique"));
  }
  const enSections = sectionsOf(enSource).map(({ id, level }) => `${level}:${id}`);
  const koSections = sectionsOf(koSource).map(({ id, level }) => `${level}:${id}`);
  if (enSections.join(" ") !== koSections.join(" ")) {
    structuralErrors.push(issue("section-parity", koPath, "KO and EN section ids or levels differ", { en: enSections, ko: koSections }));
  }
  const enParsed = parseActivities(enSource, enPath);
  const koParsed = parseActivities(koSource, koPath);
  structuralErrors.push(...enParsed.errors, ...koParsed.errors);
  const enActivities = enParsed.activities;
  const koActivities = koParsed.activities;
  const enIds = enActivities.map(({ kind, id }) => `${kind}:${id}`);
  const koIds = koActivities.map(({ kind, id }) => `${kind}:${id}`);
  if (enIds.join(" ") !== koIds.join(" ")) {
    structuralErrors.push(issue("activity-parity", koPath, "KO and EN activity kinds or ids differ", { en: enIds, ko: koIds }));
  }
  const manualReview = [];
  for (const enActivity of enActivities) {
    const koActivity = koActivities.find(({ kind, id }) => kind === enActivity.kind && id === enActivity.id);
    if (!koActivity) continue;
    if (enActivity.kind === "PredictTable") {
      for (const name of ["model", "cycles", "columns"]) {
        if (JSON.stringify(enActivity[name]) !== JSON.stringify(koActivity[name])) {
          structuralErrors.push(issue("activity-shape", koPath, `${enActivity.id} ${name} differs across locales`));
        }
      }
      continue;
    }
    const enShape = [Boolean(enActivity.options), enActivity.options?.length ?? 0, enActivity.answers.length];
    const koShape = [Boolean(koActivity.options), koActivity.options?.length ?? 0, koActivity.answers.length];
    if (JSON.stringify(enShape) !== JSON.stringify(koShape)) {
      structuralErrors.push(issue("check-shape", koPath, `${enActivity.id} option or accepted-answer shape differs across locales`, { en: enShape, ko: koShape }));
    }
    manualReview.push({
      code: "check-semantic-review",
      path: koPath,
      id: enActivity.id,
      message: "Question, answers, and explanation require contextual cross-locale review",
      en: { question: enActivity.question, answers: enActivity.answers, explanation: enActivity.explanation },
      ko: { question: koActivity.question, answers: koActivity.answers, explanation: koActivity.explanation },
    });
  }
  return { structuralErrors, manualReview };
}

function pairKey(path) {
  if (/(?:^|\/)(?:en|ko)\.mdx$/.test(path)) return path.replace(/(?:en|ko)\.mdx$/, "{locale}.mdx");
  if (/\.(?:en|ko)\.mdx$/.test(path)) return path.replace(/\.(?:en|ko)\.mdx$/, ".{locale}.mdx");
  return null;
}

function stripFences(source) {
  return source.replace(/^```[\s\S]*?^```\s*$/gm, (block) => block.replace(/[^\n]/g, " "));
}

function contextAt(source, offset) {
  const line = lineNumber(source, offset);
  return { line, context: source.split("\n")[line - 1]?.trim() ?? "" };
}

function candidatesFor(entry, source) {
  const candidates = [];
  const prose = stripFences(source);
  const addMatches = (code, regex, message) => {
    for (const match of prose.matchAll(regex)) {
      candidates.push(issue(code, entry.path, message, { match: match[0], ...contextAt(source, match.index) }));
    }
  };
  if (entry.locale === "KO") {
    for (const [code, regex, message] of KO_STYLE) addMatches(code, regex, message);
  }
  if (entry.kind === "mdx") {
    addMatches("copied-output", /^(?:Running it prints|Expected output|실행 결과는 다음과 같다)/gm, "실행 패널 출력과 중복되는 본문인지 검토");
  }
  addMatches("inline-code-particle", new RegExp("`[^`\\n]+`\\s+(?:" + PARTICLES + ")(?=\\s|[.,!?]|$)", "g"), "인라인 코드 뒤 조사를 붙여 쓰는지 검토");
  for (const [variant, preferred] of TERMINOLOGY) {
    addMatches("terminology", new RegExp(variant, "g"), `확정 용어 후보: ${preferred}`);
  }
  addMatches("obsolete-structure-name", /\breference chapters?\b|\blessons?\b|참조 장|레슨/g, "과거 lesson/reference 분리 명칭인지 문맥 검토");
  if (entry.locale === "KO") {
    addMatches("ui-button-label", /(?:`?(?:Run|Submit)`?).{0,24}(?:누르|클릭|버튼|선택)/gi, "한국어 UI 안내는 실행/제출 표시와 맞는지 검토");
  } else if (entry.locale === "EN") {
    addMatches("ui-button-label", /(?:`?(?:실행|제출)`?).{0,24}(?:press|click|button|select)/gi, "English UI guidance should use Run/Submit");
  }
  if (entry.kind === "mdx" || entry.kind === "authoring-guide") {
    const seenParagraphs = new Map();
    for (const match of prose.matchAll(/(?:^|\n\n)([^\n#<|][\s\S]*?)(?=\n\n|$)/g)) {
      const normalized = match[1].replace(/\s+/g, " ").trim().toLowerCase();
      if (normalized.length < 60) continue;
      const first = seenParagraphs.get(normalized);
      if (first !== undefined) {
        candidates.push(issue("repetition", entry.path, "같은 문단이 반복되는지 검토", { line: lineNumber(source, match.index), firstLine: first }));
      } else {
        seenParagraphs.set(normalized, lineNumber(source, match.index));
      }
    }
    const seenHeadings = new Map();
    for (const match of prose.matchAll(/^#{2,3}\s+(.+)$/gm)) {
      const normalized = match[1].replace(/^\d+(?:\.\d+)*\.?\s*/, "").replace(/\s+\{#[^}]+\}\s*$/, "").trim().toLowerCase();
      const first = seenHeadings.get(normalized);
      if (first !== undefined) {
        candidates.push(issue("duplicate-heading", entry.path, "같은 제목이 불필요하게 반복되는지 검토", { line: lineNumber(source, match.index), firstLine: first, heading: match[1] }));
      } else {
        seenHeadings.set(normalized, lineNumber(source, match.index));
      }
    }
  }
  return candidates;
}

function chapterIndex(root) {
  const chapters = new Map();
  for (const path of walk(join(root, "learn"))) {
    if (!path.endsWith(`${sep}chapter.yaml`)) continue;
    const relativePath = slash(relative(join(root, "learn"), dirname(path)));
    const metadata = parse(readFileSync(path, "utf-8"));
    const enPath = join(dirname(path), "en.mdx");
    const sections = existsSync(enPath) ? new Set(sectionsOf(readFileSync(enPath, "utf-8")).map(({ id }) => id)) : new Set();
    chapters.set(relativePath, { examples: new Set(metadata.examples ?? []), sections });
  }
  return chapters;
}

function referenceErrors(root, entries) {
  const chapters = chapterIndex(root);
  const errors = [];
  for (const entry of entries.filter(({ path }) => path.startsWith("learn/") && path.endsWith(".mdx"))) {
    const source = readFileSync(join(root, entry.path), "utf-8");
    for (const match of source.matchAll(/<Ref\b([^>]*)>/g)) {
      const docs = stringAttribute(match[1], "docs");
      const section = stringAttribute(match[1], "section");
      const example = stringAttribute(match[1], "example");
      const target = docs ? chapters.get(docs) : undefined;
      const extra = { line: lineNumber(source, match.index) };
      if (!docs || !target) errors.push(issue("reference", entry.path, `<Ref> names no chapter: ${docs ?? "(missing docs)"}`, extra));
      else if (section && !target.sections.has(section)) errors.push(issue("reference", entry.path, `<Ref> names no section: ${docs}#${section}`, extra));
      else if (example && ![...target.examples].some((key) => key.endsWith(`#${example}`))) {
        errors.push(issue("reference", entry.path, `<Ref> names no example: ${docs}#example-${example}`, extra));
      }
    }
  }
  return errors;
}

async function textbookErrors(root) {
  if (resolve(root) !== PROJECT_ROOT || !existsSync(join(root, "lib/learn.ts"))) return [];
  const previous = process.cwd();
  if (previous !== root) process.chdir(root);
  try {
    const module = await import(`${pathToFileURL(join(root, "lib/learn.ts")).href}?editorial-check`);
    return module.validateTextbook().map((message) => issue("textbook-validator", "learn", message));
  } catch (error) {
    return [issue("textbook-validator", "learn", `validator could not run: ${String(error)}`)];
  } finally {
    if (previous !== root) process.chdir(previous);
  }
}

export async function analyzeEditorial(root = process.cwd()) {
  const inventory = discoverEditorialInventory(root);
  const structuralErrors = [];
  const advisoryCandidates = [];
  const manualReview = [];
  const pairs = new Map();
  for (const entry of inventory) {
    const source = readFileSync(join(root, entry.path), "utf-8");
    advisoryCandidates.push(...candidatesFor(entry, source));
    if (entry.kind !== "mdx") continue;
    const key = pairKey(entry.path);
    if (!key) continue;
    const pair = pairs.get(key) ?? {};
    pair[entry.locale.toLowerCase()] = { path: entry.path, source };
    pairs.set(key, pair);
  }
  for (const [key, pair] of pairs) {
    if (!pair.en || !pair.ko) {
      structuralErrors.push(issue("locale-pair", pair.en?.path ?? pair.ko?.path ?? key, `${key} is missing ${pair.en ? "KO" : "EN"} prose`));
      continue;
    }
    if (!key.startsWith("learn/")) continue;
    const result = analyzeMdxPair({
      enPath: pair.en.path,
      enSource: pair.en.source,
      koPath: pair.ko.path,
      koSource: pair.ko.source,
    });
    structuralErrors.push(...result.structuralErrors);
    manualReview.push(...result.manualReview);
  }
  structuralErrors.push(...referenceErrors(root, inventory), ...await textbookErrors(root));
  const counts = {
    mdx: inventory.filter(({ kind }) => kind === "mdx").length,
    source: inventory.filter(({ kind }) => kind === "source").length,
    overlays: inventory.filter(({ kind }) => kind === "comment-overlay").length,
    metadata: inventory.filter(({ kind }) => kind === "metadata").length,
    guides: inventory.filter(({ kind }) => kind === "authoring-guide").length,
    total: inventory.length,
  };
  return {
    schemaVersion: 1,
    inventory: { counts, files: inventory },
    structuralErrors,
    advisoryCandidates,
    manualReview,
  };
}

export async function runCli(args = process.argv.slice(2), output = process.stdout) {
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? resolve(args[rootIndex + 1] ?? "") : PROJECT_ROOT;
  const report = await analyzeEditorial(root);
  const result = args.includes("--summary")
    ? { counts: report.inventory.counts, structuralErrors: report.structuralErrors, advisoryCandidates: report.advisoryCandidates.length, manualReviews: report.manualReview.length }
    : report;
  output.write(`${JSON.stringify(result, null, args.includes("--pretty") ? 2 : 0)}\n`);
  return report.structuralErrors.length === 0 ? 0 : 1;
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  process.exitCode = await runCli();
}
