# Third-party notices

Components this project redistributes, vendors into the repository, or installs
into the execution sandbox that serves readers. Ordinary build-time npm packages
that end up in no shipped artefact are not listed individually; `package.json`
and the lockfile are the complete record of those.

The site's own licence terms are in [`LICENSE`](LICENSE) and are explained,
alongside this list, on the site's Licenses page (`/en/licenses`, `/ko/licenses`).
Where this file and that page disagree, this file is the one to fix.

## Vendored into this repository

| Component | Path | Copyright | Licence |
|---|---|---|---|
| [vscode-bsv](https://github.com/mchanphilly/vscode-bsv) TextMate grammar | `vendor/bsv-grammar/bluespec.tmLanguage.json` | © 2023 Martin Chan | MIT — full text at `vendor/bsv-grammar/LICENSE` |
| [Icarus Verilog](https://github.com/steveicarus/iverilog), commit `84b4ebee0cfcda28a242d89a07020cd70b1d3e7f` | `public/wasm/iverilog/11.0-84b4ebe-1/` | Stephen Williams and upstream contributors; individual notices retained in source archive | GPL-2.0-or-later; `COPYING` beside the assets |
| [Emscripten](https://github.com/emscripten-core/emscripten) 4.0.10 glue and linked C/C++ runtime | Same browser Icarus asset directory | Emscripten, LLVM, musl and other runtime contributors | MIT / LLVM exceptions and component notices under `licenses/` |
| [BSC](https://github.com/B-Lang-org/bsc), commit `63665af1d123270f508d1af0d775a7d243d7eb4f`, real STP and linked GHC/WASI runtime | `public/wasm/bsc/2026.07.1-stp-1/` | Bluespec, Inc. and component contributors; individual notices retained | BSD-3-Clause at repository level; component-specific notices in `COPYING` and `LICENSES/` |
| [`browser_wasi_shim`](https://github.com/bjorn3/browser_wasi_shim) 0.4.2 | Browser BSC Worker | Upstream contributors; full copyright notices retained | Apache-2.0 / MIT; both texts under the BSC asset `LICENSES/` |

Only the grammar's `name` field is added at load time, in `lib/highlight.ts`.
Nothing else in that file is modified.

The browser Icarus build is reconstructed from pinned upstream source, not
opaque third-party WASM downloads. Its complete recipe, static target/VPI port
patches, module contract, and verification evidence are in
`infra/wasm/iverilog/`. The asset directory includes checksums,
`upstream-source.tar.gz`, and `build-recipe.tar.gz` so recipients can rebuild
and replace the executable modules. Upstream's Mersenne Twister component
retains its LGPL-2.0-or-later notice; its source notice and LGPL 2.1 successor
text are included under `licenses/`. Icarus is a separate execution program,
not code relicensed under this site's own license.

The BSC Worker is rebuilt from `infra/wasm/bsc/browser/product-worker.ts`.
Compiler, solver and toolchain port recipes remain under `infra/wasm/bsc/`;
the public manifest pins compiler provenance, all shipped asset hashes and the
Worker's runtime source hashes. The full matching compiler/library licence tree,
including linked runtime notices, ships beside the browser compiler.

## Chisel browser runtime

Public Chisel Run uses CheerpJ 4.3 / Java 17, loaded exclusively from
`https://cjrtnc.leaningtech.com/4.3/loader.js` under the Community CDN terms.
Credit: [CheerpJ by Leaning Technologies](https://cheerpj.com).
CheerpJ runtime files are not mirrored. The operator must continue to satisfy
the [Community License](https://cheerpj.com/docs/licensing.html).

The complete 81-JAR inventory, licenses, source-release pointers and resolved
parent POM chains are in `lib/chisel-runtime/licenses.json` and rendered at
`/en/licenses#chisel-runtime` and `/ko/licenses#chisel-runtime`.
`lib/chisel-runtime/embedded.json` preserves all embedded Apache NOTICE texts;
full upstream license texts are shipped under `public/licenses/chisel/`.
The source and served hashes are in `lib/chisel-runtime/upstream.json` and
`manifest.json`. JAR bytes are fetched and verified during provisioning, not
committed.

The only modified upstream JAR is Scala 2.13.16's library: its `Array.copy`
assignability guard distinguishes primitive from reference arrays through the
MIT-licensed `ArrayCompatibility` helper. The reproducible patch and launcher
sources are under `scripts/chisel-runtime/`. All other upstream JARs are
unmodified. JNA's Apache-2.0 option is elected. The unmodified MPL-2.0
`directories-26.jar` source is available at
`https://repo.maven.apache.org/maven2/dev/dirs/directories/26/directories-26-sources.jar`.
These components are not relicensed under the site's MIT terms.

The ten previously unresolved artifacts were checked on 2026-10-27:
plexus-classworlds, plexus-io, plexus-archiver, plexus-container-default,
java-diff-utils and jansi inherit Apache-2.0; slf4j-api inherits MIT;
jline and antlr4-runtime inherit BSD-3-Clause. zstd-jni declares BSD-2-Clause
in its own published POM (not an inherited declaration).

## Installed into the execution sandbox

These run inside the Piston container that executes reader-submitted code. They
are installed by `infra/piston/install-package.sh` and are not bundled into the
pages the site serves.

| Component | Used for | Licence |
|---|---|---|
| [Piston](https://github.com/engineer-man/piston) | The sandbox itself, self-hosted | MIT |
| [Icarus Verilog](https://github.com/steveicarus/iverilog) | Verilog simulation in every HDL package | GPL-2.0-or-later |
| [`bsc`](https://github.com/B-Lang-org/bsc) 2026.01 | Compiling BSV | BSD-3-Clause at repository level — see the note below |
| [Chisel](https://github.com/chipsalliance/chisel) 6.7.0 | Chisel elaboration | Apache-2.0 |
| [CIRCT `firtool`](https://github.com/llvm/circt) 1.154.0 | Lowering FIRRTL to Verilog | Apache-2.0 with LLVM exceptions |

**On `bsc`.** The repository-level licence does not settle the licence of every
file inside it; repositories carry vendored code, generated files and third-party
directories under other terms. Before reusing any specific file or directory from
`bsc`, check the licence that applies to that path.

## Shipped in the site bundle

| Component | Used for | Licence |
|---|---|---|
| [Next.js](https://github.com/vercel/next.js) | The application framework | MIT |
| [React](https://github.com/facebook/react) | UI runtime | MIT |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) · [@tailwindcss/typography](https://github.com/tailwindlabs/tailwindcss-typography) | Styling | MIT |
| [CodeMirror](https://github.com/codemirror) | The editor in the lab panel | MIT |
| [Shiki](https://github.com/shikijs/shiki) | Syntax highlighting on the page | MIT |
| [next-mdx-remote](https://github.com/hashicorp/next-mdx-remote) | Rendering MDX chapters | MPL-2.0 |
| [remark-gfm](https://github.com/remarkjs/remark-gfm) · [rehype-slug](https://github.com/rehypejs/rehype-slug) · [rehype-autolink-headings](https://github.com/rehypejs/rehype-autolink-headings) · [rehype-pretty-code](https://github.com/rehype-pretty/rehype-pretty-code) | Markdown pipeline | MIT |
| [yaml](https://github.com/eemeli/yaml) | Frontmatter and example metadata | ISC |
| [zod](https://github.com/colinhacks/zod) | Runtime validation | MIT |

## Reference material

The BSV chapters follow the subject order of the *BSV Language Reference Guide*
and are informed by the documentation shipped with `bsc`. The explanations and
examples here are written for code0.HDL. A page that reproduces or reworks
material from another source says so in its own reference note and carries the
original licence and copyright.

## Corrections

If something here is attributed incorrectly, or a component is missing, contact
the project maintainer.
