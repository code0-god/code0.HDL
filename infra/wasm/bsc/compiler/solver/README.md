# Real untimed STP for BSC WASI

This builds the actual STP solver from BSC commit
`63665af1d123270f508d1af0d775a7d243d7eb4f`. It is not the upstream STP stub.
`BSC_STP_UNTIMED_ONLY` exposes the unchanged real `vc_query` body and deliberately
omits finite-timeout interfaces. Without that macro, the native timer path and
Haskell bindings retain their original tokens.

## Inputs

Use the existing pinned cross environment described in
`reports/bsv-browser-prototype-2026-10-25/toolchain.md`. The scripts source its
`prefix-910/env`, use its scratch HOME/TMPDIR, and never install globally.

The root argument must contain:

```text
toolchain/prefix-910/env
toolchain/home/
toolchain/tmp/
solver-source/B-Lang-org-bsc-63665af/
solver-source/SRI-CSL-yices2-f705557/
solver-source/bsc-pinned.tar.gz
solver-source/yices-pinned.tar.gz
```

Pins:

| Archive | SHA-256 |
| --- | --- |
| BSC source | `29109f5ec63a440400933ccac4489f97e82086d5ead7d80fff184d43f9b0ff76` |
| Yices headers | `42e6efe44a2f0ae3e2ac381b5428416df80884c43d52168692efcf3ebd379355` |
| zlib 1.3.1 tar.gz | `9a93b2b7dfdac77ceba5a558a580e74667dd6fede4585b91eefb60f03b72df23` |
| libc++abi 21.1.8 source | `709c9a63bde1e36a80d8675becc38073b85f0fa1b4111e34542b885c9e1239da` |
| libunwind 21.1.8 source | `03e8adc6c3bdde657dcaedc94886ea70d1f7d551d622fcd8a36a8300e5c36cbc` |
| libc++ 21.1.8 source | `6422a58a5c29b7f4fda224cfdc07842be8a208a61301bbba7a219116e3351809` |

The download commands contain versioned official endpoints. Runtime source
hashes are enforced by `runtime.py`. The zlib hash is enforced before extraction.

## Replay

Run from the repository root. `stage` requires a fresh
`$ROOT/port/B-Lang-org-bsc-63665af`; it copies the pinned tree and applies
`untimed-library.patch`. In the recorded implementation the six source changes
were applied with the session's `apply_patch` tool; the portable replay uses
`patch`. It never modifies the original tree.

```bash
ROOT=/tmp/code0-bsv-prototype-0N0aX3
S=infra/wasm/bsc/compiler/solver
export SOLVER_RAW="$PWD/reports/bsv-browser-prototype-2026-10-25/solver/replay"
bash "$S/build.sh" "$ROOT" stage
bash "$S/build.sh" "$ROOT" dependencies
bash "$S/build.sh" "$ROOT" runtime-dependencies
bash "$S/build.sh" "$ROOT" runtime
bash "$S/build.sh" "$ROOT" build
bash "$S/build.sh" "$ROOT" install
bash "$S/verify.sh" "$ROOT"
```

The existing completed tree must not be staged over. For an intentional rebuild
of generated STP outputs, use `build.sh "$ROOT" clean`, then `build`, `install`
and `verify.sh`, with a new `SOLVER_RAW` directory. The evidence recorder refuses
to overwrite command records.

`command.py` records `.command.json` (argv, cwd, environment), binary-preserved
`.stdout`/`.stderr`, and `.exit`. Recursive C/C++/archive invocations also pass
through that recorder and replay their streams to make. Root make logs retain
the host generator commands and diagnostics. Expected negative compilation and
link commands have exit 1; `audit.py` checks the specific missing timed API.

## Closure and runtime

AST kinds are generated serially before the actual archives. The original
eleven STP component archives, `c_interface.o`, and `main/Globals.o` are flattened
with LLVM archive MRI and indexed. Neither standalone `main.o` nor SAT CLI
`Main.or` belongs to the installed closure. Final smoke linking uses
`--whole-archive`, never permissive unresolved-symbol flags.

The SDK's stock libc++abi does not provide the required exception symbols.
Disabling exceptions is invalid: original Minisat allocation bodies really
throw. `runtime.py` builds the original LLVM 21.1.8 libc++abi exception sources
and `libunwind/src/Unwind-wasm.c`, without source edits, using standard WASM
exceptions (`-fwasm-exceptions -mllvm -wasm-use-legacy-eh=false`). A real typed
throw/catch smoke must print `CXX_EXCEPTION=37`. Keep the custom ABI/unwinder
ahead of the SDK ABI at final linkage. The SDK still provides real libc++,
libc, compiler builtins, and signal/process-clock emulation.

The real zlib 1.3.1 headers are used. The completed whole archive has no `gz*`
undefined references, so no zlib binary is necessary for this library closure.

The separate `yices-inactive/lib/libyices.a` is the unmodified upstream Yices
stub, only for inactive BSC linkage. It reports version `"stub"`; it is not an
active solver. Leave BSC availability checks and defaults unchanged and require
`-sat-stp` downstream. Actual BSC compilation and its negative `-sat-yices`
control are parent-owned, not established by this C library build.

## Installed integration inputs

Under `$ROOT/solver-install`:

```text
stp/lib/libstp.a
stp/include/stp_c_interface.h
stp/include/c_interface.h
stp/HaskellIfc/{STP,STPFFI}.hs
runtime/lib/{libc++abi,libunwind}.a
yices-inactive/lib/libyices.a
yices-inactive/include/*.h
yices-inactive/HaskellIfc/{Yices,YicesFFI}.hs
```

Source `linkage.sh` after the cross environment. It supplies exact STP/Yices
make-variable values, including the same untimed macro for Haskell CPP and C
consumers, whole-archive inclusion, custom exception runtime, and SDK emulation.
Use `OSTYPE=WASI MACHTYPE=arm64` in the copied BSC tree. Do not set `STP_STUB=0`:
upstream treats any nonempty value as selecting its stub.

The staged Haskell bindings were actually preprocessed with cross GHC; the
timed import/export disappears. This task does not claim a complete Haskell
compiler build. Finite virtual-CPU timeout semantics are unavailable in this
subset; a parent-owned whole-job browser deadline is a distinct cancellation
mechanism.

## Verification artifacts

`verify.sh` requires exact stdout:

```text
SAT=0
UNSAT=1
SAT_AFTER_POP=0
```

It preserves the original solver-plan smoke byte-for-byte, compiles it as C,
links the real closure with the C++ driver, and actually runs it with Wasmtime.
`audit.py` verifies all archive members have WASM object magic, real
`TopLevelSTP` and `vc_query` symbols exist, no STP stub/CLI/timer symbol remains,
the exact patch replays, original solver files remain unchanged, native tokens
are preserved, timed C/Haskell interfaces disappear under the macro, and
explicit finite-timeout consumers fail both compilation and linking.

Completed results, failure history, hashes, and actual installed paths are in
`reports/bsv-browser-prototype-2026-10-25/solver.md`.
