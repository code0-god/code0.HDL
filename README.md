# code0.HDL

Learn digital hardware in three equal tracks: BSV, Verilog and Chisel. Each track combines a bilingual textbook, runnable examples and Practice problems. Editors, output and waveforms stay on the page; drafts and solved state stay in this browser.

All Run and Submit compilation/simulation happens on the learner's device. Verilog and BSV use WebAssembly Workers; Chisel uses a fresh CheerpJ iframe. Submit uploads only observations. The server compares private expected values and executes no learner code. There is no server selector or upload fallback.

## Run it yourself

Use Node 22.18+ in the Node 22 line and JDK 17 for asset preparation:

```sh
npm ci
npm run prepare:chisel
npm run dev
```

On Homebrew macOS, set `JAVA_HOME=/opt/homebrew/opt/openjdk@17`. The preparation command verifies pinned upstream JARs and publishes immutable browser assets under `.cache/chisel-runtime`. CheerpJ itself remains on its Community CDN. No Docker daemon or native HDL compiler is required to serve the site.

`./bootstrap.sh` prepares assets, builds and starts the site in the foreground on loopback; Ctrl-C stops it. Production uses the root Dockerfile on Cloudtype. See [infra/deploy/README.md](infra/deploy/README.md) for settings, uncompressed JAR ranges and the local pre-push gate.

## What the site covers

Current inventory on 2026-10-21: eight Fundamentals chapters; 24 BSV, 13
Verilog, and 17 Chisel chapters; and 52 BSV, 13 Verilog, and 30 Chisel Practice
problems.

One textbook per course, each a single table of contents of chapters:

- **Fundamentals** (`/learn/<locale>/fundamentals`): eight language-neutral
  chapters on bits, logic, combinational circuits, width and sign, registers,
  clock and reset, waveforms, and verification, with browser experiments and
  checks.
- **BSV, Verilog, Chisel** (`/learn/<locale>/<language>`): course overviews and
  every chapter in order, from a first module to the language's advanced rules
  (BSV scheduling and the reference guide's semantics; Verilog testbenches,
  event scheduling and waveforms; Chisel generators, memories and
  parameterisation). Each language course links the fundamentals sections it
  builds on; no language is the default or a prerequisite for another.
- **Practice** (`/practice/<locale>/<language>`): the graded problem bank. Each
  problem names the chapter that teaches it and returns there.
- **Search** (`/learn/<locale>/search`): the same chapters, indexed by chapter,
  section, syntax and concept, opening the exact section.

Reading in order and looking something up use the same prose: a chapter is
`/learn/<locale>/<course>/<chapter>`, and every `##` section has a stable id
shared by both locales, so `#section-id` links survive edits and reordering.

`learn/<course>/course.yaml` is the only source of chapter order and part
headings; chapter numbers, previous/next, the overview and progress all derive
from it. A chapter is `learn/<course>/<chapter>/` with `chapter.yaml` (title,
summary, objectives, concepts it teaches and needs, examples, problems,
checkpoint, related sections, provenance) and `en.mdx`/`ko.mdx`.
`validateTextbook()` in `lib/learn.ts` checks order, concepts, section ids,
example files, and that every example and problem has a chapter.

The old lesson and reference addresses (`/learn/<locale>/<language>/<lesson>`,
`/docs/<locale>/<language>/<topic>`) resolve through
`learn/<course>/legacy.yaml`; `learn/<course>/migration.yaml` records where
every section of the old lessons and reference chapters went.

Examples are checked through real browser Workers and the CheerpJ iframe. Declared compiler failures are checked
as diagnostics rather than counted as successful simulations.

English and Korean prose are written independently for each locale, switchable
from the globe in the header. The runnable example sources live on disk once and
both locales reference the same files, so the two languages cannot drift into
running different code.

## How execution works

Verilog uses Icarus WebAssembly. BSV compiles with BSC and its real STP solver, then simulates through the same Icarus engine. Native C/BDPI linking remains unsupported in the browser. Chisel uses Java 17, Chisel 6.7.0 and chiseltest 6.0.0 through CDN-hosted CheerpJ 4.3. Each job has its own Worker or iframe, bounded output and a Stop action.

Practice observers contain inputs and check order, never expected values. The generated public plans are in `practice/**/observation/plan.json`; expected values, comparison masks and `Reference.*` stay in the server-only grader directory. `POST /api/practice/grade` validates a versioned trace and returns the first mismatch or success. Source is not uploaded. The retired execution API no longer exists.

Generate observations and reference traces offline with `bash scripts/regenerate-practice-trusted-verilog.sh`; add `--check` to verify reproducibility. Native compilers are authoring tools, not production services. Browser traces are educational feedback, not authenticated proof of execution.

Browser Icarus source, patches and build recipes are in `infra/wasm/iverilog/`. BSC assets and component notices are under `public/wasm/bsc/2026.07.1-stp-1/`. Rebuild its Worker with `bun infra/wasm/bsc/product/build-worker.mjs`; its manifest records the runtime source hashes.

## Adding a chapter

A chapter is a directory under its course, listed once in `course.yaml`:

```
learn/<course>/<chapter-id>/
  chapter.yaml    metadata: objectives, concepts, examples, problems, checkpoint
  en.mdx          prose; every ## heading ends in {#section-id}
  ko.mdx          the same section ids and check ids, written for Korean readers
```

Runnable code never lives in the prose. It is an example under `examples/`, one
directory per example, named in `chapter.yaml` as `<language>/<set>#<id>` and
placed with `<Example id="<id>" file="…" />`:

```
examples/<language>/<set>/<example-id>/
  example.yaml    runtime, command, files in order, expected output
  the source files themselves
```

The first chapter in course order that lists an example is its home and shows
every file; later chapters may show it again. [EXAMPLES.md](EXAMPLES.md) has the
schema and what an intentional compile-error example has to declare;
[AUTHORING.md](AUTHORING.md) has the chapter structure.

When following the BSV reference guide, write the explanation rather than
copying it. bsc is BSD-3-Clause, which asks for the notice to travel with
redistributed text; describing a rule in your own words and citing the section
in `provenance` avoids the question and makes a better chapter.

`ko.mdx` follows [STYLE-ko.md](STYLE-ko.md). The Korean pages are not
translations of the English ones — a Korean chapter states the rule and then
explains it, where English prose builds toward it, so the two are shaped
differently on purpose. Section ids, check ids and the example sources are the
parts the two share.

## Tests

Run suites serially. Chrome must be installed; `CODE0_CHROME` can select its executable. Missing runtimes fail rather than skip.

| Command | Checks | Needs |
| --- | --- | --- |
| `npm run check` | Strict types, Practice/Learn contracts, editorial structure and deployment shape | Chrome for rendered Practice tests |
| `npm run test:practice` | Content, storage and rendered Practice behavior | Chrome |
| `npm run test:learn` | Textbook graph and learning models | Nothing running |
| `npm run test:ui` | Real rendered UI and browser runtime contracts | Chrome |
| `npm test` | Serial app/API/assets and actual browser execution/Submit checks | Built site at `LAB_BASE_URL` and Chrome |
| `npm run smoke -- --origin <url> --grade` | Three browser Runs, six browser Submit cases and grade API boundaries | Running site and Chrome |
| `node scripts/practice-observation/browser-corpus.mjs --origin=<url>` | All 190 starter/reference browser verdicts against the migration baseline | Local site with `TRUSTED_PROXY_HOPS=1` and Chrome |

Only one CheerpJ workload runs at a time. The full production-image gate and cleanup commands are in [infra/deploy/README.md](infra/deploy/README.md). GitHub Actions availability is not required for local gating.

## License

MIT. See [LICENSE](LICENSE).

`vendor/bsv-grammar/` carries the Bluespec TextMate grammar from
[mchanphilly/vscode-bsv](https://github.com/mchanphilly/vscode-bsv), also MIT,
with its own licence file beside it. Shiki ships no Bluespec grammar and Verilog
was standing in for one.
