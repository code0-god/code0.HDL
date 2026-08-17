/**
 * Shape checks on the doc tree. No server or Piston needed — that a doc runs is
 * lab-doc-examples' job; this is about the tree being well formed.
 *
 * Topics are discovered rather than listed. BSV follows the BSV Language
 * Reference Guide and will outgrow the other two, and a hard-coded roster would
 * stop covering the docs it exists to guard the moment a chapter lands.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  LANGUAGES,
  LOCALES,
  DEFAULT_LOCALE,
  allDocs,
  readDocExamples,
  topicsFor,
} from "./lab-helpers.mjs";
import { topicLabel } from "../lib/topic-labels.mjs";

const docs = allDocs();

function readExampleExpectSchema() {
  const source = readFileSync(join("lib", "docs.ts"), "utf-8");
  const declaration = source.match(
    /export const ExampleExpectSchema = (z\.object\(\{[\s\S]*?\n\}\));/
  );
  assert.ok(declaration, "lib/docs.ts does not export ExampleExpectSchema");
  return Function("z", `"use strict"; return (${declaration[1]});`)(z);
}

test("example expectation schema preserves stdout patterns", () => {
  assert.deepEqual(readExampleExpectSchema().parse({ stdout: "MARKER" }), {
    stdout: "MARKER",
  });
});

test("doc runner checks expected output on its declared stream", () => {
  const runner = readFileSync(join("tests", "lab-doc-examples.test.mjs"), "utf-8");

  assert.match(
    runner,
    /assert\.match\(stdout, new RegExp\(example\.expect\.stdout\), detail\)/
  );
  assert.match(
    runner,
    /assert\.match\(stderr, new RegExp\(example\.expect\.stderr\), detail\)/
  );
  assert.doesNotMatch(
    runner,
    /assert\.match\(output, new RegExp\(example\.expect\.(?:stdout|stderr)\), detail\)/
  );
});

const BSV_CHAPTERS = [
  ["introduction", "Introduction", "소개"],
  ["lexical-elements", "Lexical Elements", "어휘 요소"],
  ["packages", "Packages", "패키지"],
  ["types", "Types", "타입"],
  ["modules-and-interfaces", "Modules and Interfaces", "모듈과 인터페이스"],
  ["static-and-dynamic-semantics", "Static and Dynamic Semantics", "정적·동적 의미론"],
  ["user-defined-types", "User-Defined Types", "사용자 정의 타입"],
  ["typeclasses-and-provisos", "Typeclasses and Provisos", "타입클래스와 proviso"],
  [
    "variable-declarations-and-statements",
    "Variable Declarations and Statements",
    "변수 선언과 문장",
  ],
  ["expressions", "Expressions", "식"],
  ["pattern-matching", "Pattern Matching", "패턴 매칭"],
  ["finite-state-machines", "Finite State Machines", "유한 상태 기계"],
  ["important-primitives", "Important Primitives", "주요 primitive"],
  [
    "guiding-the-compiler-with-attributes",
    "Guiding the Compiler with Attributes",
    "어트리뷰트로 컴파일러 제어하기",
  ],
  [
    "embedding-rtl-in-bsv",
    "Embedding RTL in a BSV Design",
    "BSV design에 RTL 포함하기",
  ],
  [
    "embedding-c-in-bsv",
    "Embedding C in a BSV Design",
    "BSV design에 C 포함하기",
  ],
];

test("BSV chapters follow the reference guide through section 16", () => {
  assert.deepEqual(
    topicsFor("bsv"),
    BSV_CHAPTERS.map(([topic]) => topic)
  );
});

test("BSV navigation labels match chapter titles", () => {
  for (const [topic, en, ko] of BSV_CHAPTERS) {
    assert.equal(topicLabel(topic, "en"), en);
    assert.equal(topicLabel(topic, "ko"), ko);
  }
});

test("every language carries at least one doc", () => {
  for (const language of LANGUAGES) {
    const own = docs.filter((d) => d.language === language);
    assert.ok(own.length > 0, `${language} has no docs`);
  }
});

test("every doc has prose in the default locale", () => {
  for (const { language, topic } of docs) {
    const path = join("docs", language, topic, `${DEFAULT_LOCALE}.mdx`);
    assert.ok(existsSync(path), `missing ${path}`);
    assert.match(readFileSync(path, "utf-8"), /^---\ntitle:/, `${path} has no title`);
  }
});

test("translations carry a title too", () => {
  for (const { language, topic } of docs) {
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      assert.match(readFileSync(path, "utf-8"), /^---\ntitle:/, `${path} has no title`);
    }
  }
});

test("every doc declares at least one runnable example", () => {
  for (const { language, topic } of docs) {
    const examples = readDocExamples(language, topic);
    assert.ok(examples.length > 0, `${language}/${topic} declares no example`);
    for (const example of examples) {
      const where = `${language}/${topic}#${example.id}`;
      assert.ok(example.runtime, `${where} declares no runtime`);
      assert.ok(example.command, `${where} declares no command`);
      assert.ok(example.files.length > 0, `${where} declares no files`);
      for (const file of example.files) {
        assert.ok(file.content.trim().length > 0, `${where}:${file.name} is empty`);
      }
    }
  }
});

test("example ids are unique within a chapter", () => {
  for (const { language, topic } of docs) {
    const ids = readDocExamples(language, topic).map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, `${language}/${topic} repeats an example id`);
  }
});

// A chapter with several examples cannot leave the block ambiguous, and one
// with a single example does not need the noise.
test("Example blocks name an id exactly when the chapter has several", () => {
  for (const { language, topic } of docs) {
    const several = readDocExamples(language, topic).length > 1;
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      const prose = readFileSync(path, "utf-8");
      for (const block of prose.match(/<Example[^>]*\/>/g) ?? []) {
        assert.equal(
          /\bid="/.test(block),
          several,
          `${path}: ${block} ${several ? "must name an id" : "names an id it does not need"}`
        );
      }
    }
  }
});

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Two examples in one chapter may hold a file of the same name — that is the
// point of giving each its own directory. Matching on the filename alone would
// let one chapter's `<Example file="Top.bsv" />` satisfy the check for another
// example's Top.bsv, so both attributes have to be on the same tag.
test("prose renders every file the examples declare", () => {
  for (const { language, topic } of docs) {
    const examples = readDocExamples(language, topic);
    const several = examples.length > 1;
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      const prose = readFileSync(path, "utf-8");
      for (const example of examples) {
        for (const file of example.files) {
          const tag = several
            ? new RegExp(
                `<Example(?=[^>]*\\bid="${escapeRe(example.id)}")` +
                  `(?=[^>]*\\bfile="${escapeRe(file.name)}")[^>]*/>`
              )
            : new RegExp(`<Example(?=[^>]*\\bfile="${escapeRe(file.name)}")[^>]*/>`);
          assert.match(prose, tag, `${path} never shows ${example.id}:${file.name}`);
        }
      }
    }
  }
});

// CommonMark will not close a `**` run that sits between punctuation and a
// letter, so `**용어(term)**이다` renders the asterisks literally. Korean hits
// this constantly, because a 조사 follows the closer with no space.
test("emphasis closes where the renderer will honour it", () => {
  for (const { language, topic } of docs) {
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      assert.doesNotMatch(
        readFileSync(path, "utf-8"),
        /[)\]}"'][*_]{1,2}[^\s*_.,;:!?)\]}]/,
        `${path}: emphasis closed after punctuation renders literally. ` +
          `Move the closer before the bracket: **용어**(term)이다.`
      );
    }
  }
});

// Word-swapping after the fact never sticks; the point is to notice the shape
// before it ships. These are the phrases STYLE-ko banned outright, each one
// unambiguous enough that a legitimate use does not exist in this prose.
const TRANSLATIONESE = [
  ["내놓", "값을 반환한다 / 코드를 생성한다"],
  ["박아 넣", "고정값으로 지정한다"],
  ["감당하", "여러 타입에 사용할 수 있다"],
  ["돌아온다", "반환된다 / 출력된다"],
  ["층이 다르", "타입 수준과 값 수준이 다르다"],
  ["근거가 여기", "결론을 직접 서술한다"],
  ["여기서 두 가지", "구분 자체를 바로 서술한다"],
  ["호출 지점마다", "호출할 때마다 / 각 호출에서"],
  ["살펴보자", "규칙을 바로 서술한다"],
  ["정리하면", "결론을 바로 서술한다"],
];

function checkKoreanProse(path) {
  if (!existsSync(path)) return;
  const prose = readFileSync(path, "utf-8");
  for (const [phrase, instead] of TRANSLATIONESE) {
    assert.ok(!prose.includes(phrase), `${path}: "${phrase}" — STYLE-ko §3. Use: ${instead}`);
  }
}

// The chapters and the operational pages. STYLE-ko.md and EXAMPLES.md are
// exempt by design: they name every banned phrase in their own ✘ examples, and
// a rulebook that cannot quote its rules is worse than an unchecked one.
test("Korean prose avoids the phrasings STYLE-ko rules out", () => {
  for (const { language, topic } of docs) {
    checkKoreanProse(join("docs", language, topic, "ko.mdx"));
  }
  for (const page of readdirSync(join("content", "site"))) {
    if (page.endsWith(".ko.mdx")) checkKoreanProse(join("content", "site", page));
  }
});

// The panel runs the example and shows what it printed. A copy in the prose is
// a second version of that output, free to drift from the one CI executes.
test("prose does not paste an example's output", () => {
  for (const { language, topic } of docs) {
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      assert.doesNotMatch(
        readFileSync(path, "utf-8"),
        /^(Running it prints|Expected output|실행 결과는 다음과 같다)/m,
        `${path} pastes output the reader can run for themselves`
      );
    }
  }
});

test("examples are shared, not copied per locale", () => {
  for (const { language, topic } of docs) {
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      // A fenced block naming a file would be a second copy of code that lives
      // in example/, free to drift away from the one CI actually runs.
      assert.doesNotMatch(
        readFileSync(path, "utf-8"),
        /^```[a-zA-Z0-9+#-]*[ \t]+[^\s`]+[ \t]*$/m,
        `${path} carries its own copy of an example file`
      );
    }
  }
});
