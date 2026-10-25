# code0.HDL

Learn digital hardware in BSV, Verilog, or Chisel: three equal courses, each
one textbook that runs from hardware fundamentals taught on the site through a
first module to the language's advanced rules, with runnable examples and
graded Practice problems. Examples execute in a sandbox on the page you read
them on, with output and waveform where supported.

The editor and terminal live in a panel that stays with you as you move between
chapters, so an example you edited on one page is still edited on the next.

Verilog Run defaults to a dedicated browser Worker using the bundled Icarus
WebAssembly toolchain. Its execution selector can explicitly choose the server
instead; browser errors never upload source as an automatic fallback. Stop
terminates a browser run. BSV, Chisel, and all Practice Submit grading remain
server-backed.

Browser execution accepts the examples' `iverilog -g2012 -o FILE SOURCES... &&
vvp FILE` command shape, not arbitrary shell commands. Unsupported commands can
be run by selecting Server. The pinned compiler source, patches, build recipe,
limits and licences are documented in `infra/wasm/iverilog/README.md`.

## Run it yourself

```sh
git clone <private-repository-url> code0.HDL
cd code0.HDL
./bootstrap.sh
```

That brings up the execution backend, installs and builds the site, and leaves
both answering on <http://localhost:3000>. It is idempotent, so re-running after
a partial failure picks up where it left off.

You need to install, and it checks for all of them before it starts anything:

| | |
|---|---|
| **docker** | with the **Compose v2 plugin** — `docker compose version` has to work. The old `docker-compose` v1 script does not, and neither does docker without the plugin. |
| **node**, **npm** | |
| **curl**, **python3** | |
| a **JDK 17 or newer** | first run only, and only if the Chisel jars are not staged yet |

It installs the rest itself. **sbt** in particular is downloaded into
`infra/piston/.cache/sbt` at a pinned version rather than taken from your PATH:
the staging build is sbt 1 source, sbt 2 is what a current install gets you, and
the two disagree about the classpath API. Whatever sbt you have is left alone.

A missing tool is reported before the first container starts, with the command
that installs it on your system, and every miss is listed at once. If something
fails later, the message names the step and which of the two services is up.

The first run downloads several GB of language packages and takes a while; after
that the assembled packages are cached under `infra/piston/data`.

Verified on Linux and on macOS (Apple silicon, where the x86_64 toolchain
binaries run under Docker's emulation).

`bootstrap.sh` is the development entry point. Production supports an explicit
single-host setup with two role-specific, loopback-only Piston containers. Three
hosts, with separate site, public executor, and grading executor boundaries,
remain the recommended upgrade. The systemd units, migration steps, topology
opt-in, and push-to-deploy workflow are documented in
[infra/deploy/README.md](infra/deploy/README.md).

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

Verilog and BSV examples are checked through the real browser Worker suite;
server-backed examples run against Piston. Declared compiler failures are checked
as diagnostics rather than counted as successful simulations.

English and Korean prose are written independently for each locale, switchable
from the globe in the header. The runnable example sources live on disk once and
both locales reference the same files, so the two languages cannot drift into
running different code.

## How execution works

Verilog and BSV Run execute only in same-page browser Workers. Verilog uses
Icarus WebAssembly; BSV uses BSC with real STP, then the same Icarus engine.
Run becomes Stop while a browser job is active. No server selector or upload
fallback is available. Native C/BDPI linking in BSV reports an unsupported
command locally.

Chisel Run and Practice Submit use self-hosted
[Piston](https://github.com/engineer-man/piston) containers, not a third-party
execution service. Public compilation and hidden grading use separate endpoints.
`POST /api/lab/execute` rejects Verilog/BSV runtimes and their declared lab
toolchains with `browser_execution_required`; private grading is unchanged.
For server Run, the language allowlist, filename
checks, size caps, per-IP rate limit, origin allowlist and the immediate
reject-when-saturated all live in that one route, so a client that goes around
it goes around every one of them.

Piston returns no files, so a waveform comes back base64-encoded on stdout
between `---BEGIN VCD---` markers and is parsed and drawn in the browser.

Server Run executes through the `lab` package, a shell carrying every toolchain.
It narrows `PATH` to its own commands, which is UX scoping and **not** a
security boundary — `g++`, `cargo` and `java` all run arbitrary code. The
boundary is the sandbox: no network, read-only outside the job directory, a
per-job uid, and CPU, memory, process and output ceilings.

Those per-job controls do not give single-host production separate kernels,
Docker daemons, or storage hosts for its executor roles. A failure or compromise
can affect the whole machine; the three-host topology is the stronger boundary.

Browser Icarus assets and their source recipe are in `infra/wasm/iverilog/`.
BSV assets are pinned under `public/wasm/bsc/2026.07.1-stp-1/`, including all
component notices. Rebuild its Worker from the shipped assets with
`bun infra/wasm/bsc/product/build-worker.mjs`; the asset regression verifies that
the emitted Worker matches the recorded runtime source hashes.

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

The suites are split by what they need, so a failure says which boundary broke:

| Command | Checks | Needs |
|---|---|---|
| `npm run check` | typecheck, Practice content and storage contracts, textbook graph, doc inventory, comment overlays, deploy-script shape, frontend blockers | nothing running |
| `npm run test:practice` | Practice content, persistence model, index model, and rendered Practice pages | Chrome (rendered suites) |
| `npm run test:learn` | circuit models, the textbook's metadata, prose, migration map and progress-storage contracts | nothing running |
| `npm run test:ui` | rendered header, chapter, home-demo and harness suites in a real Chrome over CDP | Chrome |
| `npm test` | `lab-*`: execute and grade API contracts against a mock Piston, plus live execution of every example and grader | the app and Piston (`./bootstrap.sh`) |
| `npm run smoke -- --origin <url> [--sha <commit>] [--grade]` | real executions and gradings through a running site's own API, with evidence JSON | a candidate or production origin |

`npm test` runs serially because two of its suites shell out to `next build`
and race over `.next` when run at the same time. The rendered suites find Chrome
through `tests/helpers/rendered-chrome.mjs`: a `chromePath` option, then the
`CODE0_CHROME` environment variable, then the platform's usual install
locations (PATH on Linux). A missing browser fails the suite naming the cause;
nothing is skipped. `tests/lab-execute-api.test.mjs` uses a mock Piston and is
an API contract check, not evidence that production executes anything; that is
what the smoke is for.

## License

MIT. See [LICENSE](LICENSE).

`vendor/bsv-grammar/` carries the Bluespec TextMate grammar from
[mchanphilly/vscode-bsv](https://github.com/mchanphilly/vscode-bsv), also MIT,
with its own licence file beside it. Shiki ships no Bluespec grammar and Verilog
was standing in for one.
