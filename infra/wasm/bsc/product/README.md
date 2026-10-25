# Public BSC assets

From repository root:

```sh
bun infra/wasm/bsc/product/package-assets.mjs
```

Packages existing read-only `infra/wasm/bsc/dist/assets/` into
`public/wasm/bsc/2026.07.1-stp-1/`. No dependencies, downloads, compiler
rebuilds or toolchain changes. It also bundles the product Worker.

When changing only runtime TypeScript, rebuild from the already shipped assets:

```sh
bun infra/wasm/bsc/product/build-worker.mjs
node --test tests/lab-bsv-assets.test.mjs
```

This does not require the archived compiler build tree. The existing
`infra/wasm/bsc/node_modules` dependencies are installed from its pinned
`package.json` and `bun.lock`. The Worker includes the public BSV parser and
existing Icarus engine; it has no grading code or server execution fallback.

Before writing, checks BSC commit
`63665af1d123270f508d1af0d775a7d243d7eb4f`, release `2026.07.1`,
54,619,930 compiler bytes and SHA-256
`8264753692095395005feb4e6fd2563f1cedaef7016bd78f718508ffe913b33b`.
Decodes and hashes all 234 libraries against the source manifest, rejecting
missing, duplicate, unexpected, or mismatched entries.

Copies `bsc.wasm`, unchanged `libraries.json`, `COPYING`, and every file
in `LICENSES/`, including nested notices. Notices are preserved verbatim;
their presence does not imply every named dependency is active.

Generated compact `manifest.json` records source provenance and each payload's
relative path, byte size, and SHA-256, plus runtime source hashes for `worker.js`.
It excludes itself to avoid a recursive
hash. Sorted paths and no timestamps or host paths make output bytes
deterministic for identical inputs. Reruns overwrite these same generated
paths; they do not clean unrelated files.

Success exits 0 and prints `BSV_PUBLIC_ASSETS_PASS` with compiler hash,
234 matching libraries, license count, payload file count, and bytes.
`verification.md` records the packaging run and independent hash audit.
