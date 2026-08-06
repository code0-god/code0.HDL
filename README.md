# code0.HDL

HDL syntax notes you can run. Verilog and Chisel each cover four topics;
Bluespec SystemVerilog follows its reference guide chapter by chapter. Every
example executes in a sandbox on the same page you read it on — output and
waveform included.

The editor and terminal live in a panel that stays with you as you move between
docs, so an example you edited on one page is still edited on the next.

## Run it yourself

```sh
git clone https://github.com/code0-god/code0.HDL.git
cd code0.HDL
./bootstrap.sh
```

That brings up the execution backend, installs and builds the site, and leaves
both answering on <http://localhost:3000>. It is idempotent, so re-running after
a partial failure picks up where it left off.

Needs **docker** (privileged containers), **node**, **npm**, **curl** and
**sbt**. The first run downloads several GB of language packages and takes a
while; after that the assembled packages are cached under `infra/piston/data`.

Verified on Linux and on macOS (Apple silicon, where the x86_64 toolchain
binaries run under Docker's emulation).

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
written independently for each locale; they share the same runnable example
sources.
It lives on disk once and every translation points at that copy, so the two
languages cannot drift into running different code.

## How execution works

Code runs on a self-hosted [Piston](https://github.com/engineer-man/piston)
container, not a third-party service.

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
differently on purpose. The example is the one thing they share.

## Tests

```sh
node --test tests/lab-*.test.mjs   # needs the app and Piston up
```

## License

MIT. See [LICENSE](LICENSE).

`vendor/bsv-grammar/` carries the Bluespec TextMate grammar from
[mchanphilly/vscode-bsv](https://github.com/mchanphilly/vscode-bsv), also MIT,
with its own licence file beside it. Shiki ships no Bluespec grammar and Verilog
was standing in for one.
