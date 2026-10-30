# Cloudtype deployment

Deploy one Docker service from this repository. The production process is
Node 22 running `next start`, as uid/gid 1000, listening on `0.0.0.0:$PORT`.
There are no executor services, privileged containers, compiler processes,
databases, or server-side learner-code execution.

## Cloudtype settings

1. Connect the GitHub repository in Cloudtype and select its Dockerfile
   deployment option, with the repository root as the build context.
2. Use `Dockerfile`; expose HTTP port `3000` and set `PORT=3000`. If selecting a
   different port, change both settings together.
3. Set the build argument `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin.
   Canonical links and sitemap URLs are built from it; changing the domain
   requires rebuilding.
4. Configure a health check on `GET /api/version`. A 200 means the site process
   answers; it does not prove browser runtime execution. The Dockerfile also
   supplies a local health check.
5. Start with one instance, about 1 GiB memory and one CPU, then measure traffic.
   This is a deployment starting point, not a measured concurrency guarantee.
   Browser compiler memory belongs to each learner's device, not this budget.
   Build workers need more memory than the serving container.
6. Set `TRUSTED_PROXY_HOPS` to the actual trusted proxy count. Confirm how the
   Cloudtype ingress appends or replaces `X-Forwarded-For`, `X-Forwarded-Host`,
   and `X-Forwarded-Proto`; do not guess from the number of DNS services.
   With no trusted hop, callers share one conservative budget.

The old self-hosted `Deploy` workflow, service units and deployment script
have been removed. Cloudtype's GitHub integration owns deployment; this
repository does not call a deployment API. The optional manual `lab` workflow
is not a publication gate while GitHub Actions billing is unavailable.
Do not re-enable the old self-hosted workflow.

## Environment

| Variable | Use |
| --- | --- |
| `PORT` | Runtime HTTP port; default 3000 |
| `NEXT_PUBLIC_SITE_URL` | Build-time canonical HTTPS origin |
| `TRUSTED_PROXY_HOPS` | Runtime trusted ingress hop count for origin/rate checks |
| `PRACTICE_ALLOWED_ORIGINS` | Optional comma-separated additional origins; same-origin is automatic |
| `CHISEL_RUNTIME_DIR` | Image sets `/opt/chisel-runtime`; no external volume needed |
| `DEPLOYED_SHA` | Optional build identity, supplied as Docker build argument |
| `CODE0_CHROME` | Local validation only: Chrome executable if not auto-discovered |

No execution-backend environment variables or secrets are required. The grade
API accepts a versioned observation trace, not source code. It validates size,
format, revision, check order and values, with a 12-request/minute per-client
budget. Multiple instances have independent in-memory rate budgets; put a
shared limit at the ingress before scaling horizontally.

## Chisel assets and compression

The build stage installs JDK 17 and runs `npm run prepare:chisel`. It downloads
the 81 JARs pinned in `lib/chisel-runtime/upstream.json`, verifies their SHA-256
hashes, builds the learner-free launcher and compatibility patch, and checks
the resulting immutable set against `lib/chisel-runtime/manifest.json`.
JDK, HDL compilers and the download cache are absent from the final image.

CheerpJ 4.3 is loaded from `https://cjrtnc.leaningtech.com/4.3/loader.js`.
Do not mirror the CheerpJ runtime. The existing localized credit and notices
remain part of the product. Only the Chisel JARs are self-hosted.

`/chisel-runtime/<setHash>/<name>.jar` must **never** have a Content-Encoding
header, including `identity`. Preserve Range, If-Range, Content-Length, strong
ETag, 206/304/416 responses and `immutable, no-transform` caching. Disable
Cloudflare or other ingress compression/transformations specifically for this
path. Normal page/JS compression may remain enabled. Validate the public edge
after deployment; a passing local container cannot prove a CDN configuration.

## Local pre-push gate

Use Node 22.18 or newer in the Node 22 line, JDK 17 and installed Chrome.
On the author's Mac:

```sh
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
export JAVA_HOME=/opt/homebrew/opt/openjdk@17
npm ci
npm run prepare:chisel
npm run typecheck
npm run check
npm run build
```

In another terminal, start the built site:

```sh
TRUSTED_PROXY_HOPS=1 npm start -- -H 127.0.0.1 -p 3000
```

Run suites serially, never concurrently:

```sh
LAB_BASE_URL=http://127.0.0.1:3000 npm test
npm run test:ui
npm run test:practice
npm run smoke -- --origin http://127.0.0.1:3000 --grade
node scripts/practice-observation/browser-corpus.mjs --origin=http://127.0.0.1:3000
```

The corpus command runs all 95 starters and references in real Chrome and
compares the 190 verdicts with the migration baseline. Only one CheerpJ workload
runs at a time. Stop any previous owned Chisel validation before starting it.
No browser execution may be replaced with precomputed results.

Then validate the production image:

```sh
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://hdl.example.com \
  --build-arg DEPLOYED_SHA="$(git rev-parse HEAD)" -t code0-hdl:local .
docker run --rm --name code0-hdl-local -p 127.0.0.1:3100:3000 \
  --memory=1g --cpus=1 -e TRUSTED_PROXY_HOPS=1 code0-hdl:local
```

In another terminal:

```sh
npm run smoke -- --origin http://127.0.0.1:3100 --grade
docker image inspect code0-hdl:local --format '{{.Size}}'
docker stats --no-stream code0-hdl-local
docker stop code0-hdl-local
```

Smoke runs actual browser Run for all three HDLs, actual browser starter-fail
and reference-pass Submit for each HDL, malformed/wrong-trace rejection, and
the removed execution endpoint boundary. It fails on missing Chrome, runtime
assets, execution errors or incorrect verdicts. It does not click ads.

## Offline grading authoring

Only a trusted workstation needs native `bsc`, `iverilog`, `vvp`, `firtool`,
JDK 17 and the pinned Chisel JAR cache. Provision the cache with
`npm run prepare:chisel`, or set `CHISEL_JAR_CACHE` to an existing verified cache.
The migration was generated with BSC 2026.01 and Icarus 13.0.

```sh
bash scripts/regenerate-practice-trusted-verilog.sh
bash scripts/regenerate-practice-trusted-verilog.sh --check
```

The existing generator regenerates the authored BSV checker RTL, then all
browser observation plans and native reference traces. Generated plans live
under `practice/**/observation/plan.json`; expected values, masks and references
stay under `practice/**/grader/`. Never hand-edit generated artifacts. Chisel
generation compares native chiseltest observations with the original native
Verilog checker schedule before publishing them.

Trace comparison is an educational self-check, not proof that an untrusted
browser executed a particular source. A copied correct trace is indistinguishable
from an honestly produced one without server execution or trusted attestation.
Reference files and unrevealed expected values still must not be published.
