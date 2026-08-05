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

Only the grammar's `name` field is added at load time, in `lib/highlight.ts`.
Nothing else in that file is modified.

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
and are informed by the documentation shipped with `bsc`. Following a subject
order is not reproduction; the explanations and examples here are written for
code0.HDL. A page that does reproduce or rework material from another source says
so in its own reference note and carries the original licence and copyright.

## Corrections

If something here is attributed incorrectly, or a component is missing, open an
issue at <https://github.com/code0-god/code0.HDL/issues>.
