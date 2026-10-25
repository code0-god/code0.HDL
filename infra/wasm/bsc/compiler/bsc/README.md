# Real-STP BSC WASI recipe

This builds only `src/comp`'s `bsc` target from the already solver-patched
`/tmp/code0-bsv-prototype-0N0aX3/port/B-Lang-org-bsc-63665af` tree.
The pinned toolchain, registered dependencies, solver installation and matching
native release libraries are inputs, not rebuilt or modified.

Run from the repository root, choosing fresh evidence directory names:

```sh
REC=infra/wasm/bsc/compiler/solver/command.py
RAW=reports/bsv-browser-prototype-2026-10-25/compiler
SOLVER_RAW="$PWD/$RAW/build-replay" python3 "$REC" build \
  bash infra/wasm/bsc/compiler/bsc/build.sh
BSC_RAW="$PWD/$RAW/gates-replay" SOLVER_RAW="$PWD/$RAW/gate-launch-replay" \
  python3 "$REC" gates python3 infra/wasm/bsc/compiler/bsc/gates.py
```

`build.sh` sources the real solver's `linkage.sh`: the same
`BSC_STP_UNTIMED_ONLY` macro reaches Haskell CPP and C header consumers. It
explicitly selects `OSTYPE=WASI MACHTYPE=arm64`, the GHC WASM native backend,
real whole-archive STP, the functioning exception ABI/unwinder, and SDK target
C++ and WASI emulation archives. No undefined-symbol relaxation is added.
`ghc.sh` retains exact cross-GHC argv, environment, streams and exit; verbose
GHC output retains subprocess compile/assembler/link commands.

The GHC compile-time `HOME` is the existing toolchain home, to read its user
package database; temporary files and compiler objects go to `bsc-build`.
No dependency or toolchain install runs.

## Additional platform source

`cwd.c` is linked directly, with no edit to BSC's diagnostics, solver, or
interruption code. Its constructor calls real WASI libc `chdir` for an optional
`BSC_WASI_CWD` and exits with the actual error if that fails. BSC encodes a
relative filename as `pwd + "///" + filename`; WASI's initial `/` otherwise
produces four slashes, which BSC interprets as an absolute path. A named,
preopened cwd avoids this malformed internal encoding at its cause.

This file is the complete added platform source, not a hidden SDK modification.
The prior solver patch remains `../solver/untimed-library.patch`; no additional
upstream BSC/STP source edit is required by this recipe.

## Restricted WASI invocation

```sh
R=/tmp/code0-bsv-prototype-0N0aX3
LIB="$R/native/rel/bsc-2026.07.1-macos-26/lib"
JOB="$R/bsc-build/your-owned-fixture"
cd "$JOB"
"$R/toolchain/prefix-910/wasmtime/bin/wasmtime" run \
  --dir "$JOB::." --dir "$JOB::/work" --dir "$LIB::/bsc-lib" \
  --env BLUESPECDIR=/bsc-lib --env BSC_WASI_CWD=/work \
  "$R/bsc-build/bsc.wasm" -sat-stp -verilog -g mkTop Intro.bsv
```

Only the job and version-matched library tree are preopened. Neither host `/`
nor the repository is exposed. Relative source and `-u` dependency access use
the owned job; libraries use `/bsc-lib`. The native compiler is an oracle only.

`gates.py` derives positive sources from canonical examples and the actual BSV
preset import. Generated copies stay in owned scratch job directories. It
compares all five schedules and diagnostic streams byte-for-byte with the
matching native compiler; upstream BoolTest/AddTest schedules are separately
checked against their checked-in STP expectations. Native Icarus only simulates
the WASI compiler's emitted Verilog; it is not a browser proof.

Finite CPU-time query APIs remain absent under the verified solver subset;
whole-job browser deadlines belong to the parent. Yices stays the unmodified
inactive upstream stub and must produce S0081 when selected or used by default.
