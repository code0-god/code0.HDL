# code0.HDL

Learn digital hardware in BSV, Verilog, or Chisel: three equal courses, each
with hardware fundamentals taught on the site, a lesson path from a first
module to a design written from a requirement, reference chapters with runnable
examples, and graded Practice problems. Examples execute in a sandbox on the
page you read them on, with output and waveform where supported.

The editor and terminal live in a panel that stays with you as you move between
docs, so an example you edited on one page is still edited on the next.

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

Three layers, the same for each language:

- **Fundamentals** (`/learn/<locale>/fundamentals`): eight language-neutral units
  on bits, logic, combinational circuits, width and sign, registers, clock and
  reset, waveforms, and verification, with browser experiments and checks.
- **Learning paths** (`/learn/<locale>/<language>`): the recommended lesson order
  for one language, reusing the chapter examples and the Practice problems.
  Lesson metadata (`learn/<track>/<lesson>/lesson.yaml`) names the concepts a
  lesson teaches and needs; `tests/learn-content.test.mjs` checks that every
  required concept is taught earlier and that every example and problem exists.
- **Chapters** (`/docs/<locale>/<language>/<topic>`): the full reference. **BSV**
  follows selected sections of the [BSV Language Reference
  Guide](https://github.com/B-Lang-org/bsc). **Verilog** covers basic syntax,
  modules, testbenches and waveforms. **Chisel** follows the official
  Explanations through enumerations, memories and parameterisation.

No language is the default or a prerequisite for another.

Topics are read off disk, so a chapter appears in the nav and in CI the moment
its directory exists. Nothing lists them.

Every doc carries a runnable example, and CI executes each one against a live
backend on every push — a doc whose example stops working fails the build rather
than sitting there broken.

Pages are served per locale at `/docs/<locale>/<language>/<topic>`, English and
Korean, switchable from the globe in the header. English and Korean prose are
written independently for each locale. The runnable example sources live on disk
once and both locales reference the same files, so the two languages cannot
drift into running different code.

## How execution works

Code runs on self-hosted [Piston](https://github.com/engineer-man/piston)
containers, not a third-party service. Public examples and hidden grading use
separate role-specific endpoints.

`POST /api/lab/execute` is the only path to it. The language allowlist, filename
checks, size caps, per-IP rate limit, origin allowlist and the immediate
reject-when-saturated all live in that one route, so a client that goes around
it goes around every one of them.

Piston returns no files, so a waveform comes back base64-encoded on stdout
between `---BEGIN VCD---` markers and is parsed and drawn in the browser.

Everything executes through the `lab` package, a shell carrying every toolchain.
It narrows `PATH` to its own commands, which is UX scoping and **not** a
security boundary — `g++`, `cargo` and `java` all run arbitrary code. The
boundary is the sandbox: no network, read-only outside the job directory, a
per-job uid, and CPU, memory, process and output ceilings.

Those per-job controls do not give single-host production separate kernels,
Docker daemons, or storage hosts for its executor roles. A failure or compromise
can affect the whole machine; the three-host topology is the stronger boundary.

## Adding a doc

A doc is a directory. A chapter with one example keeps it flat:

```
docs/<language>/<topic>/
  example.yaml    runtime, command, and the files in order
  example/        the source files themselves
  en.mdx          prose, with <Example file="…" /> where a file should appear
  ko.mdx          optional; without it the page serves English and says so
```

A chapter whose sections each deserve their own example uses `examples/`, one
directory per example. The directory name is the example's id, and each has its
own namespace, so two of them may contain a file of the same name:

```
docs/<language>/<topic>/
  examples/
    <example-id>/
      example.yaml
      the source files themselves
  en.mdx          <Example id="<example-id>" file="…" />
  ko.mdx
```

Carrying both shapes is an error. [EXAMPLES.md](EXAMPLES.md) has the schema, the
rule for splitting a chapter, and what an intentional compile-error example has
to declare.

Nothing lists the topics, so the directory is all it takes. The suites pick it
up on their own — and it has to pass there, because a doc whose example does not
run is not part of a release.

When following the BSV reference guide, write the explanation rather than
copying it. bsc is BSD-3-Clause, which asks for the notice to travel with
redistributed text; describing a rule in your own words and citing the section
avoids the question and makes a better doc.

`ko.mdx` follows [STYLE-ko.md](STYLE-ko.md). The Korean pages are not
translations of the English ones — a Korean reference states the rule and then
explains it, where English prose builds toward it, so the two are shaped
differently on purpose. The example sources are the part the two share.

## Tests

The suites are split by what they need, so a failure says which boundary broke:

| Command | Checks | Needs |
|---|---|---|
| `npm run check` | typecheck, Practice content and storage contracts, lesson graph, doc inventory, comment overlays, deploy-script shape, frontend blockers | nothing running |
| `npm run test:practice` | Practice content, persistence model, index model, and rendered Practice pages | Chrome (rendered suites) |
| `npm run test:learn` | circuit models and the lesson paths' metadata and prose contracts | nothing running |
| `npm run test:ui` | rendered header, docs, home-demo and harness suites in a real Chrome over CDP | Chrome |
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
