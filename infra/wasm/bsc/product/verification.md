# Packaging evidence (2026-10-25)

This records the initial compiler/library/license-only packaging stage.
The product Worker was added afterward. Current inventory and source hashes
are in the public `manifest.json`, checked by `tests/lab-bsv-assets.test.mjs`.
Rebuild only the Worker with `bun infra/wasm/bsc/product/build-worker.mjs`;
the archived compiler build tree is not needed for that command.

Ran once from repository root:

```text
$ bun infra/wasm/bsc/product/package-assets.mjs
BSV_PUBLIC_ASSETS_PASS compiler=8264753692095395005feb4e6fd2563f1cedaef7016bd78f718508ffe913b33b libraries=234 licenses=56 files=59 bytes=65529401
exit: 0
stderr: empty
```

Independent Python `hashlib`/`base64` audit completed all assertions:

```text
BSV_PUBLIC_ASSETS_INDEPENDENT_PASS payloads=59 libraries=234 licenses=56 exact_inventory=true source_bytes_equal=true
VERIFY_EXIT 0 (all assertions completed)
SOURCE_UNCHANGED_PASS files=60
```

Audit enumerated the complete public tree, required exactly the manifest's
59 payloads plus `manifest.json`, checked each payload's bytes and SHA-256
against the manifest and source bytes, and checked all 234 decoded library
hashes against the source manifest. All 56 nested license files matched.
Source commit, release, compiler pin, source-manifest hash, and compact
deterministic manifest serialization matched. A separate pre/post SHA-256
snapshot comparison confirmed all 60 source input files unchanged.

Public output: **60 files, 65,539,423 bytes**, including 10,022-byte manifest.
Payloads: **59 files, 65,529,401 bytes**. LICENSES: **56 files, 226,640 bytes**.

| Path under `public/wasm/bsc/2026.07.1-stp-1/` | Bytes | SHA-256 |
| --- | ---: | --- |
| `bsc.wasm` | 54619930 | `8264753692095395005feb4e6fd2563f1cedaef7016bd78f718508ffe913b33b` |
| `libraries.json` | 10678940 | `e06c0c07f512d44034cc1e91a1597d980ef36702cef9597f2244680528245166` |
| `COPYING` | 3891 | `123d7b0a7f3265ac29275f9acae63dd149dc82b23ccd448bdd794dd317a606c5` |
| `manifest.json` | 10022 | `1446d628274e805b5e9cb382aa5dda4b262779307cd71efa2e1eea901c29cedb` |

Source `dist/assets/manifest.json` SHA-256:
`a839d1f965f3254ef249d97f6b5ce756e5c049c872ebc2486444b01047738eba`.
Every individual license path, size, and hash appears in public `manifest.json`.

Authored paths:

- `infra/wasm/bsc/product/package-assets.mjs`
- `infra/wasm/bsc/product/README.md`
- `infra/wasm/bsc/product/verification.md`

Generated paths are exactly public `manifest.json` plus its 59 `files[].path`
entries, relative to `public/wasm/bsc/2026.07.1-stp-1/`.

Recipe diagnostics: no diagnostics found. Recipe: 97 nonblank/noncomment
lines; one packaging responsibility, explicit input-boundary assertions,
no new dependencies or type escapes. Independent output audit exercised
the actual CLI result. No Worker authored or bundled; no site/build/UI
tests, download, rebuild, commit, push, or deploy performed.
