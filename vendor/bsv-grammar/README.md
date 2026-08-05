# vendored BSV grammar

`bluespec.tmLanguage.json` is the TextMate grammar from
[mchanphilly/vscode-bsv](https://github.com/mchanphilly/vscode-bsv), MIT,
copied here with its licence.

Vendored rather than depended on: it is one data file and no code, and the
extension it lives in is built for VS Code, not for a build step.

Shiki registers a grammar by its `name`, which a VS Code grammar does not carry
— it identifies itself by `scopeName`. `lib/highlight.ts` adds the field when it
loads this file. Nothing else here is modified.

Shiki ships no Bluespec grammar of its own, and Verilog was standing in for it.
Verilog does not know `interface`, `method`, `endinterface`, `provisos`,
`Action` or `rule`, which on a BSV page is most of the code. Measured on
`docs/bsv/modules-and-interfaces/example/Stack.bsv`: 18 coloured tokens under
Verilog, 47 under this grammar.
