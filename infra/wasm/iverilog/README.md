# Icarus Verilog browser toolchain

This is a source build, not a copy of another site's opaque WASM binaries.
The three programs come from upstream Icarus commit
`84b4ebee0cfcda28a242d89a07020cd70b1d3e7f` (11.0 release).
The browser package version is `11.0-84b4ebe-1`.

## Rebuild

Prerequisites: Docker with Linux/amd64 support, Bash, and network access to
Docker Hub, the pinned Ubuntu snapshot, and GitHub's source archive.
On ARM64 the builder runs under Docker's amd64 emulation.

```sh
export WASM_BUILD_ROOT="$(mktemp -d)"
bash infra/wasm/iverilog/build.sh
node infra/wasm/iverilog/smoke.mjs
```

Use a fresh `WASM_BUILD_ROOT` for each complete build; the script refuses to
overlay an existing source directory. `WASM_OUTPUT_DIR` can select a separate
output directory for a reproducibility comparison. Default output:
`public/wasm/iverilog/11.0-84b4ebe-1/`.

To rebuild using the two source archives distributed beside the binaries:

```sh
mkdir recipe work output
tar -xzf build-recipe.tar.gz -C recipe
cp upstream-source.tar.gz work/source.tar.gz
WASM_BUILD_ROOT="$PWD/work" WASM_OUTPUT_DIR="$PWD/output" bash recipe/build.sh
SMOKE_ASSET_URL="file://$PWD/output/" node recipe/smoke.mjs
```

This avoids a new source download; the supplied archive's checksum is still
verified. The SDK image and signed Ubuntu snapshot remain network prerequisites.

The builder uses four compile jobs, four CPUs, and a 6 GiB container limit.
It creates image `code0-iverilog-wasm-builder:4.0.10-84b4ebe-1` and an
automatically removed build container. No running service is changed.
SDK cache and compiler source remain under `WASM_BUILD_ROOT`; remove that
task-owned directory when finished. The image can also be removed after use.

### Pinned inputs

* Icarus source archive:
  `https://codeload.github.com/steveicarus/iverilog/tar.gz/84b4ebee0cfcda28a242d89a07020cd70b1d3e7f`
* Archive SHA-256:
  `1e1ef976e3e4faa505477eec9fb06185848a5eca29cee3fe1f2d1e6a5d900c79`.
* Emscripten SDK: `emscripten/emsdk:4.0.10`, immutable manifest
  `sha256:90b757eb11fa9a0e3ce4d2d9f76d932a56018e4accc37b5a28b2783751e60eb7`.
* Autoconf 2.69 from `https://ftp.gnu.org/gnu/autoconf/autoconf-2.69.tar.xz`,
  SHA-256 `64ebcec9f8ac5b2487125a86a7760d2591ac9e1d3dbd59489633f9de62a57684`.
  Icarus 11's host-compiler macro is incompatible with Autoconf 2.71.
* Ubuntu Jammy snapshot: `20251001T000000Z`; explicit autoconf, Bison, Flex,
  autotools-dev, and gperf versions in `Dockerfile`. The pinned autotools-dev
  supplies `config.sub` and `config.guess` with WebAssembly target recognition.
* Locale `C`, timezone `UTC`, archive timestamp `1767225600`.

`build-in-container.sh` is the complete configure/build recipe.
Make overlays retain upstream object inventories and parser rules.
`SHA256SUMS` verifies the delivered assets and redistributable source inputs.
`toolchain-version.txt` records the compiler and parser-tool versions.
`upstream-source.tar.gz` plus `build-recipe.tar.gz` provide source and all port
changes alongside the executable downloads.

## Port changes

`port.patch` bypasses the compiler's dynamic target loader on Emscripten and
binds `target_design`/`target_query` to the statically linked `tgt-vvp`.
It replaces both compiler and runtime VPI loading with a four-entry static
registry. The original registration tables and implementations are linked,
including real function return-type registration during elaboration.
Unknown VPI modules fail explicitly; external VPI plugins are not supported.

`vpi.mk` gives the four upstream `vlog_startup_routines` tables distinct names.
`static-vpi.h` exposes their lookup. No HDL parser, optimizer, simulation
scheduler, diagnostics, or system-task implementation is replaced.

The native `iverilog` shell/process driver is not included. JavaScript replaces
only orchestration of `ivlpp`, `ivl`, and `vvp`. VHDL, external compiler targets,
readline, compressed waveform formats, native plugins, and shared `libvvp`
mode are excluded. VCD remains supported.

## Exact adapter contract

Each of `ivlpp.mjs`, `ivl.mjs`, and `vvp.mjs` has one default async Emscripten
factory. Its corresponding `.wasm` is located beside the module via
`import.meta.url`; standard `locateFile` or `wasmBinary` factory overrides work.
The modules support browser module Workers, browsers, and Node ESM.
Main does not execute automatically (`INVOKE_RUN=0`).

```js
const { default: createIvl } = await import("/wasm/iverilog/11.0-84b4ebe-1/ivl.mjs");
let exitCode;
const ivl = await createIvl({
  noInitialRun: true,
  print: (line) => console.log(line),
  printErr: (line) => console.error(line),
  onExit: (code) => { exitCode = code; },
});
ivl.FS.mkdir("/work");
ivl.FS.chdir("/work");
// FS.writeFile/readFile/mkdir/chdir/readdir/stat/unlink are synchronous MEMFS.
```

Create **fresh module instances for every invocation**, not just every user job.
Upstream programs have one-shot global state; `vvp` explicitly rejects reuse.
Each module has independent memory and filesystem. Copy files as `Uint8Array`
between stages. All supplied project files must be written into the ivlpp
filesystem before preprocessing; runtime data files such as `$readmemh` inputs
must also be copied into vvp's filesystem.

1. Write `/work/pp.flags` containing `D:__ICARUS__=1\n`, matching the native
   driver's built-in definition. Run
   `ivlpp.callMain(["-L", "-F", "/work/pp.flags", "-o", "/work/preprocessed.v", "/work/main.v"])`.
   For multiple source files, append paths in compilation order. For include
   directories or definitions, write a flags file with `I:/work/path` and
   `D:NAME=value` lines, then pass `-F /work/pp.flags`.
2. Copy `/work/preprocessed.v` into a fresh ivl instance. Write `/work/ivl.conf`
   using the exact exported `compilerConfig` in `smoke.mjs`. It sets
   `generation:2012`, the standard transforms, static VPI module names, and
   `out:/work/program.vvp`. Optional `root:top` lines select top modules.
   Run `ivl.callMain(["-C", "/work/ivl.conf", "/work/preprocessed.v"])`.
3. Copy `/work/program.vvp` to a fresh vvp instance and run
   `vvp.callMain(["-n", "/work/program.vvp"])`. Append simulation plusargs after
   the program path. `-n` makes `$stop` noninteractive.
4. Capture `onExit(code)`; `callMain` also returns the exit status for ordinary
   completion. Treat nonzero as failure and preserve `printErr` diagnostics.
   Unexpected thrown aborts are failures, not successful exits.
5. Read generated VCD/data files from the vvp filesystem after it exits.
   Terminate the owning Worker to cancel a runaway job or reclaim all memories.

Memory is single-threaded: no shared memory, pthreads, Asyncify, or server
execution. Each module starts with 32 MiB linear memory, has a 4 MiB stack,
and can grow to **256 MiB per module**. This is not a combined Worker/browser
RSS cap; MEMFS, JS, compiled WASM code, and multiple instances cost more.
Calls and filesystem methods are synchronous after factory initialization.

## Smoke evidence

`smoke.mjs` exports `runSmoke(assetsURL)` for browser Worker use and runs directly
under Node. It invokes all three real programs, exercises macro preprocessing,
`$clog2`, `$sqrt`, timed signals, VCD output, and the exact marker
`ICARUS_WASM_SMOKE_OK`. A fresh malformed compilation must return nonzero and
retain its `syntax error` diagnostic. No compiler/runtime mocks are involved.
Recorded results and build/reproducibility receipts are in `provenance.json`.

## Licensing

Icarus and these port changes are distributed under GPL-2.0-or-later.
The upstream source archive retains each file's copyright and license.
`COPYING` is upstream's GPL text. The Mersenne Twister implementation retains
its LGPL-2.0-or-later notice, with the successor LGPL 2.1 text included.
Emscripten glue and linked runtime portions have their own MIT / LLVM exception /
musl notices under `licenses/`. The shipped source archives permit rebuilding
and replacing the binaries; no private source, patches, or native plugins are
needed. See repository `THIRD_PARTY_NOTICES.md`.
