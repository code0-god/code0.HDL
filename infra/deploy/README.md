# GitHub Pages deployment

The published site is `out/` at **https://code0.ai.kr/**. No base path,
application server, database, deployment workflow or execution service is needed.

## Build and inspect locally

Use Node 22.18+ in the Node 22 line, JDK 17 and Chrome (`CODE0_CHROME` overrides
auto-detection). On Homebrew macOS:

```sh
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
export JAVA_HOME=/opt/homebrew/opt/openjdk@17
npm ci
npm run typecheck
npm run check
npm run build:pages
npm start
```

`build:pages` prepares Chisel, runs `npm run build`, then checks the export.
`build` alone requires an already prepared set in `CHISEL_RUNTIME_DIR`
(default `.cache/chisel-runtime`). Missing or changed bytes fail the build.
Only the reviewed 81 JARs and learner-free bootstrap are copied to
`out/chisel-runtime/<setHash>/`. Do not commit runtime files to the source
branch. CheerpJ stays on `cjrtnc.leaningtech.com`; retain its credit and notices.
Use the static preview for Chisel: `next dev` does not serve the export-only JARs.
`NEXT_PUBLIC_SITE_URL` defaults to the custom origin and is baked into metadata.
`/version.json` contains `deployed` from `DEPLOYED_SHA` or null.

In another terminal, run suites serially, with only one CheerpJ job at a time:

```sh
export LAB_BASE_URL=http://127.0.0.1:3000
npm test
npm run smoke -- --origin "$LAB_BASE_URL" --grade
```

## Publish from a clean source revision

1. Verify the custom domain with GitHub. In repository Settings → Pages choose
   **Deploy from a branch**, `gh-pages`, `/(root)` once the branch exists.
   Set custom domain `code0.ai.kr`. Add an apex DNS CNAME record (Cloudflare flattening) pointing
   to `<user>.github.io` (repository owner's host, no path). Enable **Enforce
   HTTPS** when the certificate is ready.
2. To create or replace the branch, run **`bash scripts/deploy-pages.sh`**.
   It builds locally with the source HEAD as `DEPLOYED_SHA`, creates a temporary
   detached worktree and force-pushes a parentless snapshot of `out/` only to
   `origin/gh-pages`. This replaces that branch's history. Keep no manual edits
   there. `CNAME` preserves the domain; `.nojekyll` keeps `_next/` available.
3. After publication, check `/version.json`, a direct extensionless chapter,
   an old lesson link, a missing URL (`404.html`) and the real browser smoke:

   ```sh
   npm run smoke -- --origin https://code0.ai.kr --grade --sha "$(git rev-parse HEAD)"
   ```

Pages cannot set custom response headers. There is no guaranteed immutable
caching, strong ETag or control of `Content-Encoding`. Verify `.mjs` is served
as JavaScript and `.wasm` as WebAssembly. Check full and ranged JAR downloads
at the live edge: no `Content-Encoding`, correct sizes, 206 and correct
`Content-Range` for byte requests. CheerpJ seeks raw ZIP offsets; a successful
loopback test cannot prove edge behavior. Budget for a 1 GB published site,
100 MB per Git file and a soft 100 GB/month bandwidth limit. Monitor traffic
from compiler and JAR downloads.

## Practice is a self-check

Run and Submit execute in the browser. Submit downloads
`/practice-data/<language>/<chapter>/<slug>/plan.json`, runs the observer,
then downloads `expected.json` alongside it and compares locally. Expected
values and masks are public. Source and observations are not uploaded; results
are not proof of execution. Never publish `Reference.*` or other grader files.
Regenerate plans and expected data offline with
`bash scripts/regenerate-practice-trusted-verilog.sh` (`--check` to verify).
This requires native BSC, Icarus, firtool, JDK 17 and the prepared JAR cache.
