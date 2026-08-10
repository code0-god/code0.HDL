# code0.HDL

Learn Bluespec SystemVerilog through connected documentation, runnable examples,
and 13 focused Practice problems. BSV is the primary learning path; existing
Verilog and Chisel reference chapters remain available. Examples execute in a
sandbox on the page you read them on, with output and waveform where supported.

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

## What the docs cover

**BSV** follows selected sections of the [BSV Language Reference
Guide](https://github.com/B-Lang-org/bsc): introduction,
lexical elements, packages, types, modules and interfaces, and user-defined
types.

**Verilog** and **Chisel** each cover basic syntax, modules, testbenches and
waveforms — enough to read a design and see it run.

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

```sh
node --test --test-concurrency=1 tests/lab-*.test.mjs   # needs the app and Piston up
```

Serially, because two of the suites shell out to `next build` and race over
`.next` when run at the same time.

## License

MIT. See [LICENSE](LICENSE).

`vendor/bsv-grammar/` carries the Bluespec TextMate grammar from
[mchanphilly/vscode-bsv](https://github.com/mchanphilly/vscode-bsv), also MIT,
with its own licence file beside it. Shiki ships no Bluespec grammar and Verilog
was standing in for one.
