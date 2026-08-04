# code0.HDL

HDL syntax notes you can run. Verilog, Bluespec SystemVerilog and Chisel, four
topics each, and every example executes in a sandbox on the same page you read
it on — output and waveform included.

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

|          | basic-syntax | module | testbench | waveform |
|----------|--------------|--------|-----------|----------|
| Verilog  | ✓ | ✓ | ✓ | ✓ |
| BSV      | ✓ | ✓ | ✓ | ✓ |
| Chisel   | ✓ | ✓ | ✓ | ✓ |

Each doc carries its runnable example as fenced code blocks that name a file,
plus a `command` in its frontmatter. CI executes all twelve against a live
backend on every push — a doc whose example stops working fails the build
rather than sitting there broken.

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

Add the `.mdx` under `docs/<language>/<topic>/`, give it `runtime` and `command`
frontmatter, and name a file on each fenced block that belongs to the example.
`tests/lab-doc-examples.test.mjs` picks it up automatically — but it has to pass
there, because a doc without a passing example is not part of a release.

## Tests

```sh
node --test tests/lab-*.test.mjs   # needs the app and Piston up
```

## License

MIT. See [LICENSE](LICENSE).
