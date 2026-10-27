# Deploying code0.HDL

Production supports two topologies. The explicit single-host topology runs the
site and two role-specific Piston containers on one Linux host. The stronger,
recommended topology moves the site, public executor, and grading executor to
three Linux hosts with separate kernels, Docker daemons, and storage.

```
public
  ↓ HTTPS
Cloudflare Tunnel          code0-hdl-tunnel.service
  ↓ 127.0.0.1:3000
Next.js                    code0-hdl.service, 127.0.0.1:3000
  ├─ PISTON_PUBLIC_URL  →  public Piston, 127.0.0.1:2001 or remote
  └─ PISTON_GRADING_URL →  grading Piston, 127.0.0.1:2002 or remote
```

Neither Piston endpoint is tunnelled or proxied. The site is the only public
entry point and applies the origin check, per-caller rate limit, and concurrency
ceiling. A public route to either Piston port skips all three. Next.js remains
bound to `127.0.0.1`; public traffic reaches it only through the tunnel.

## Explicit single-host production

This topology is supported only with the exact opt-in shown below. It uses two
privileged containers, separate loopback ports, and separate data directories.
That is routing and state separation, not a security boundary. Both containers
share one kernel, Docker daemon, and storage host with the site. A container
compromise, daemon compromise, or resource exhaustion can affect the whole
host.

Ports `2001` and `2002` must stay bound to loopback. Never tunnel, proxy, or
otherwise publish either port. The three-host topology in the next section is
the recommended upgrade when the executors need host-level isolation.

### Start both role-specific executors

Run the existing Piston bootstrap twice from the production checkout. Every
role-specific value is distinct, including the Compose project, container,
published port, and data directory.

```sh
cd ~/code0.HDL/infra/piston
mkdir -p "$HOME/.local/share/code0-hdl/piston-public" \
  "$HOME/.local/share/code0-hdl/piston-grading"

COMPOSE_PROJECT_NAME=code0-hdl-piston-public \
PISTON_CONTAINER=code0-hdl-piston-public \
PISTON_URL=http://127.0.0.1:2001 \
PISTON_PUBLISHED_PORT=2001 \
PISTON_BIND_ADDRESS=127.0.0.1 \
PISTON_DATA_DIR="$HOME/.local/share/code0-hdl/piston-public" \
./bootstrap.sh

COMPOSE_PROJECT_NAME=code0-hdl-piston-grading \
PISTON_CONTAINER=code0-hdl-piston-grading \
PISTON_URL=http://127.0.0.1:2002 \
PISTON_PUBLISHED_PORT=2002 \
PISTON_BIND_ADDRESS=127.0.0.1 \
PISTON_DATA_DIR="$HOME/.local/share/code0-hdl/piston-grading" \
./bootstrap.sh

curl -fsS http://127.0.0.1:2001/api/v2/runtimes | head -c 200
curl -fsS http://127.0.0.1:2002/api/v2/runtimes | head -c 200
```

`PISTON_URL` above tells each bootstrap which new endpoint to populate and
verify. It does not belong in `/etc/code0-hdl.env`; production uses the two
role-specific URL variables.

### Migrate from the legacy local executor

Keep the old service on `127.0.0.1:2000` while starting and verifying the new
containers on `2001` and `2002` with the commands above. Only after both new
runtime endpoints answer, stop and remove the legacy service and container:

```sh
sudo systemctl disable --now code0-hdl-piston.service
sudo rm -f /etc/systemd/system/code0-hdl-piston.service
sudo systemctl daemon-reload
docker rm -f piston_api
```

Next, replace the executor settings in `/etc/code0-hdl.env` with the exact
single-host values under *The environment file*. Remove any legacy
`PISTON_URL` line. Run `~/code0.HDL/infra/deploy/deploy.sh` only after port
`2000` no longer answers. The deploy refuses a legacy service, `piston_api`
container, or API still present on that port.

## Recommended three-host executor setup

Build one restricted deployment archive on a trusted workstation or the site
host, then transfer that archive to **each** remote executor host. The public
executor must never receive the full checkout or `practice/` hidden graders.

```sh
cd ~/code0.HDL
./infra/deploy/create-executor-bundle.sh /tmp/code0-hdl-piston.tar.gz
scp /tmp/code0-hdl-piston.tar.gz EXECUTOR_USER@10.42.0.21:/tmp/
```

`scp` is only an example transfer method; the bundle script, not its transport,
is the boundary. Do not copy the repository, `practice/`, `data`, or `.cache`.
Both hosts receive the same `infra/piston` bundle, then independently create
their own `infra/piston/data` and `.cache` storage while bootstrapping.

On each executor, replace `EXECUTOR_IP` with that host's private address. The
public executor example is `10.42.0.21`; repeat with `10.42.0.22` for grading.

```sh
mkdir -p ~/code0-hdl-executor
tar -xzf /tmp/code0-hdl-piston.tar.gz -C ~/code0-hdl-executor
cd ~/code0-hdl-executor/infra/piston
PISTON_BIND_ADDRESS=10.42.0.21 PISTON_URL=http://10.42.0.21:2000 ./bootstrap.sh
curl -fsS http://10.42.0.21:2000/api/v2/runtimes | head -c 200
```

Before bootstrapping, configure each executor firewall to allow TCP port `2000`
from only the site host's fixed private address, for example `10.42.0.10`, and
deny every other source. The Compose restart policy keeps the independently
bootstrapped executor running after Docker restarts. From the site host, verify
both endpoints before configuring the site:

```sh
curl -fsS http://10.42.0.21:2000/api/v2/runtimes | head -c 200
curl -fsS http://10.42.0.22:2000/api/v2/runtimes | head -c 200
```

This upgrade provides the kernel, Docker daemon, and storage host separation
that single-host production does not. The repository cannot prove that distinct
remote names resolve to distinct machines, so the operator must enforce that
placement and the firewall boundary.

## Site host account

Everything below runs as **your own login account**, from a checkout in your
home directory. That is the right shape for a private repository with one
maintainer: a separate service account adds a layer of `sudo -u` to every
command and buys isolation from a threat you control.

What you give up is worth naming. The runner executes what the workflow says,
the workflow comes from the repository, and it runs as you — so it can read
`~/.ssh`, your tokens, and everything else in your home. The bound on that is
"if my GitHub account is compromised, so is my Linux account".

Split it into a service account when either of those stops being true: someone
else gains push access, or the repository stops being private.

## Before anything is public

The public origin, proxy count, and two executor URLs are always required.
Single-host production also requires its explicit acknowledgement. `deploy.sh`
refuses to run unless the selected topology matches these values.

### `PISTON_PUBLIC_URL` and `PISTON_GRADING_URL`

For the three-host topology, these are distinct remote HTTP(S) origins for the
public and grading executors. Use only scheme, remote host, and optional port;
credentials, non-root paths, queries, fragments, localhost-style names, and
loopback or link-local addresses are rejected before backend I/O.

For explicit single-host production, they must be exactly
`http://127.0.0.1:2001` and `http://127.0.0.1:2002`, and
`PISTON_ALLOW_SINGLE_HOST_PRODUCTION` must be exactly
`I_ACCEPT_SHARED_KERNEL_AND_DOCKER_DAEMON`. The check also inspects the named
containers, their pinned image, loopback port publications, and distinct data
mounts. `PISTON_ALLOW_INSECURE_LOCAL` must be absent in either production mode.

The remote deploy check parses literal URLs only. It does not resolve DNS or
prove machine separation, so the recommended three-host topology still depends
on operator-controlled placement and firewalls.

### `TRUSTED_PROXY_HOPS`

The number of proxies **you** run in front of the app. With the Cloudflare
Tunnel connector alone that starts at `1`, then the public check below confirms
the value against the headers Cloudflare actually sends.

Production accepts only a canonical positive integer (`1`, `2`, ...). It rejects
`0`, leading zeroes, signs, decimals and whitespace, because each either means
no trusted proxy or obscures the topology this value must describe. Local
`bootstrap.sh` remains loopback-only and may deliberately run unproxied with
`TRUSTED_PROXY_HOPS=0 ./bootstrap.sh`; do not use that setting in production.

`x-forwarded-for` is a list the caller starts and each proxy appends to, so its
leftmost entry is whatever the caller typed. The rate limit charges the entry
`TRUSTED_PROXY_HOPS` from the right, which is the first one a proxy of yours
wrote. Set it too high and callers share a budget; set it to `0` and they all
share one; read the leftmost entry — which is what this used to do — and anyone
mints a fresh budget per request by rotating a header.

Check it once the tunnel is up, from a phone off wifi:

```sh
# 20 requests with a rotating forged prefix. Some of them must come back 429.
for i in $(seq 1 20); do
  curl -s -o /dev/null -w '%{http_code} ' -X POST https://YOUR-TUNNEL/api/lab/execute \
    -H "Origin: https://YOUR-TUNNEL" -H 'Content-Type: application/json' \
    -H "X-Forwarded-For: 203.0.113.$i" \
    -d '{"language":"not-a-language","files":[]}'
done; echo
```

All 400s and no 429 means the limit is being bypassed. Raise the hop count by
one and try again.

### `NEXT_PUBLIC_SITE_URL`

The public origin — the Cloudflare hostname published to the tunnel, which is
not something this repository can know. Add the domain to Cloudflare, create a
named tunnel, and publish a hostname such as `hdl.example.com` to
`http://127.0.0.1:3000` before writing the environment file.

It is baked into the bundle at **build** time — canonical links, `hreflang`
alternates, `sitemap.xml`, `robots.txt` — so changing it means a deploy, not a
restart. The value must match the published hostname exactly; otherwise the
canonical URLs and sitemap advertise an address different from the one users
visit.

### `LAB_ALLOWED_ORIGINS`

Only for callers on **other** origins. Same-origin requests are always allowed,
and through the tunnel the browser's `Origin` and the `Host` the app receives
are both the published hostname — so leave this empty unless another site is
calling in.

## Site host setup

### 1. Check out and build the site host

Your account needs to reach the private repository. If `ssh -T git@github.com`
already answers with your username, nothing more is needed.

```sh
git clone git@github.com:code0-god/code0.HDL.git ~/code0.HDL
cd ~/code0.HDL
npm ci
JAVA_HOME=/path/to/jdk17 npm run prepare:chisel
npm run build
```

The repository-root `bootstrap.sh` remains the local development entry point.
Do not run it on the site host because it starts the legacy local stack on port
`2000`. Explicit single-host production uses `infra/piston/bootstrap.sh` twice,
with the role-specific settings shown above.

### 2. The environment file

```sh
sudo tee /etc/code0-hdl.env >/dev/null <<'EOF'
NODE_ENV=production
PORT=3000
PISTON_PUBLIC_URL=http://127.0.0.1:2001
PISTON_GRADING_URL=http://127.0.0.1:2002
PISTON_ALLOW_SINGLE_HOST_PRODUCTION=I_ACCEPT_SHARED_KERNEL_AND_DOCKER_DAEMON

# The public origin. Baked in at build time — a change here needs a deploy.
NEXT_PUBLIC_SITE_URL=https://hdl.example.com

# Start with one Cloudflare Tunnel hop, then run the public check above.
TRUSTED_PROXY_HOPS=1

# Other origins allowed to call the execution API. Same-origin is automatic.
LAB_ALLOWED_ORIGINS=
EOF
sudo chown root:"$USER" /etc/code0-hdl.env
sudo chmod 0640 /etc/code0-hdl.env
```

Do not carry a legacy `PISTON_URL` into this file. For the recommended
three-host topology, replace the two loopback URLs with the distinct remote
origins and omit `PISTON_ALLOW_SINGLE_HOST_PRODUCTION`.

### 3. The units

```sh
sudo ~/code0.HDL/infra/deploy/install-units.sh
```

It renders the site and Cloudflare tunnel units with your user, this checkout's
path, and the absolute paths to `npm` and `cloudflared`, then writes a
sudoers rule allowing exactly two commands — the restart and the journal read
that `deploy.sh` needs — and validates it before leaving it in place. It does
not install, render, enable, or require Docker access for a local Piston unit.

None of that is left as a value to remember, and two of them have already bitten
this setup.

systemd does not read a login shell's `PATH`. A distro `nodejs` package and an
nvm install coexist happily, and `npm`'s shebang is `env node`, so the unit's
`PATH` — not the path to npm — decides which node runs. Pick the wrong one and
the service dies on syntax that node cannot parse (`SyntaxError: Unexpected
token '?'` for `??` on Node 12) while everything the maintainer types by hand
works. The installer resolves node and npm **as the service user**, refuses
anything below Node 20, and writes the node directory into the unit's `PATH`.

A sudoers rule naming a binary that lives elsewhere never matches, which shows
up as a deploy hanging on a password prompt nobody is there to answer.

The site unit also gives up after five failures in five minutes rather than
restarting forever. A fault that will not heal otherwise burns a core and
buries the first error under thousands of identical ones.

Install a maintained Node 20+ through the host's normal package manager, then
run the installer again. It resolves Node for the service user and refuses a
version below 20; do not use mutable download or `curl | shell` recipes here.

Re-run it after editing a template or moving the checkout.

```sh
sudo systemctl enable --now code0-hdl
curl -fsS http://127.0.0.1:3000 >/dev/null && echo up
```

### 4. The runner

See *What to set up on GitHub* below for the registration. Install it as a
service under your own account, so it works in the same checkout the units run
from:

```sh
sudo ./svc.sh install "$USER"
sudo ./svc.sh start
```

### 5. The tunnel

Create a dashboard-managed tunnel under *Networking → Tunnels*, and publish the
chosen hostname to `http://127.0.0.1:3000`. The connector token is a secret. Put
only the token itself in a root-owned file; `--token-file` keeps it out of the
unit and the process command line.

```sh
read -rsp "Cloudflare tunnel token: " TUNNEL_TOKEN; echo
printf '%s\n' "$TUNNEL_TOKEN" | sudo tee /etc/code0-hdl-cloudflare.token >/dev/null
unset TUNNEL_TOKEN
sudo chown root:"$USER" /etc/code0-hdl-cloudflare.token
sudo chmod 0640 /etc/code0-hdl-cloudflare.token

sudo CLOUDFLARED=/usr/local/bin/cloudflared \
  NODE=/usr/local/bin/node NPM=/usr/local/bin/npm \
  ./infra/deploy/install-units.sh
sudo systemctl enable --now code0-hdl-tunnel
```

The dashboard should report the connector as Healthy. Verify the hostname
before changing `NEXT_PUBLIC_SITE_URL`; the old public route can stay up until
the new one returns 200 and executes an example.

## What to set up on GitHub

Only two things, and one of them is already true.

1. **Keep the repository private.** This is what makes a self-hosted runner
   acceptable at all: on a public repository, a pull request from anyone runs
   their code on this machine, and this machine is production. Nothing else in
   this document matters more.

2. **Register a runner for this repository.** *Settings → Actions → Runners →
   New self-hosted runner*, Linux x64. Follow the download and `config.sh`
   commands it shows, adding the label the workflow asks for:

   ```sh
   ./config.sh --url https://github.com/code0-god/code0.HDL \
               --token THE-TOKEN-THE-PAGE-SHOWS \
               --labels code0-hdl --name code0-hdl-prod
   ```

   `--labels code0-hdl` is not on the command the page shows, and without it the
   workflow — which asks for `[self-hosted, code0-hdl]` — never finds this
   runner and the job queues forever.

   Register it **for the repository**, not the organisation, and do not reuse a
   runner other repositories can schedule onto — their workflows would run on
   the production host.

Not needed:

- **A deploy key.** The workflow fetches with the SSH key already on the
  account that owns the checkout.
- **Secrets.** Nothing in the workflow reads one. The public origin and the hop
  count live in `/etc/code0-hdl.env` on the host, because the build needs them
  before any secret would be available and because they are not secret.
- **Workflow permissions.** The deploy never uses `GITHUB_TOKEN`.

Worth checking once: *Settings → Actions → General* has Actions enabled for the
repository, and *Workflow permissions* can stay at read-only.

## Browser Chisel runtime

Public Run for all three HDLs executes in the browser; Practice Submit still
uses the private server grading path. CheerpJ 4.3 / Java 17 is loaded only from
`https://cjrtnc.leaningtech.com/4.3/loader.js`. Do not mirror its runtime files.
The execution UI credits CheerpJ and links to the complete localized notices.

Install JDK 17 through the host package manager and set `JAVA_HOME` in
`/etc/code0-hdl.env` if it is not the default JDK. Provisioning requires Node 22
and `java`/`javac` 17; it does not run sbt or resolve floating dependencies:

```sh
npm run prepare:chisel
```

This verifies exactly 81 upstream JARs against `lib/chisel-runtime/upstream.json`,
using `infra/piston/.cache/chisel-jars` when available or fetching the pinned
Maven Central URLs. It builds the Scala Array.copy compatibility patch and the
learner-free launcher from `scripts/chisel-runtime/`, with fixed ZIP timestamps,
sorted bootstrap entries and Java 8 target bytecode. It then verifies every
served hash and the whole set hash against `lib/chisel-runtime/manifest.json`.
A mismatch fails before publishing. Original cached JARs are never modified.

The default static storage is `.cache/chisel-runtime/<setHash>/`, outside git.
`CHISEL_RUNTIME_DIR` can select an absolute persistent directory; use the same
value during provisioning and in the Next service environment. `CHISEL_JAR_CACHE`
can select another source cache. Versions are published atomically and older
versions are retained for already-open pages and rollback. Do not overwrite
immutable versions or remove them while an old build may still reference them.

The Next `/chisel-runtime/<setHash>/<name>.jar` route serves only manifest-listed
JARs, with `Cache-Control: public, max-age=31536000, immutable, no-transform`,
strong SHA-256 ETags, `Accept-Ranges: bytes`, GET/HEAD, conditional 304,
single-range 206 and unsatisfiable-range 416. It never sends Content-Encoding:
even `identity` is rejected by CheerpJ 4.3. Keep proxy/CDN compression disabled
for this route and preserve Range, If-Range and ETag. Other site assets retain
their normal compression. No nginx sidecar is required.

Local development uses the same command before `npm run dev`; the root
`bootstrap.sh` also provisions it. On macOS with Homebrew OpenJDK 17:

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@17 npm run prepare:chisel
npm run dev
```

For an intentional toolchain or launcher update, build with
`node scripts/chisel-runtime/prepare.mjs --print-manifest`, review the printed
manifest and update its checked-in source, then run normal provisioning again.
Never accept new hashes merely to bypass a mismatch. The script keeps CheerpJ
on its CDN and never includes private graders in the runtime.

## What a deploy does

The site host needs Chrome or Chromium for browser-only HDL
execution smoke. Install it with the host's package manager, or set
`CODE0_CHROME` to its executable path in `/etc/code0-hdl.env`. The same browser
resolver as the rendered tests is used; a missing browser fails the smoke
instead of skipping these languages. Chrome runs headlessly with a temporary
profile and visits the actual candidate or live origin, without starting
another Next.js server.

`scripts/smoke-live.mjs` verifies Verilog and BSV output through the site's
native Workers and Chisel through its real CheerpJ iframe. All three public
API paths must reject with `browser_execution_required`. Private grading
still uses the server API. Browser source upload, missing runtime assets,
failed compilation and wrong output cannot pass this smoke. Browser jobs run
serially; a cold Chisel Run needs CDN access and roughly 14.5 MB of Java runtime
plus 47 MB of JAR traffic. Per-phase watchdogs bound startup/preparation to
120 seconds and compilation/simulation to 180 seconds, with at most one fresh
iframe retry. Stop removes the iframe. Tabs share one origin lock.

`.github/workflows/deploy.yml` on a push to `main` runs [`deploy.sh`](deploy.sh),
which:

1. reads `/etc/code0-hdl.env` and refuses to continue if the public origin,
   hop count, or either executor origin is missing or unsafe
2. validates either two distinct remote origins or the exact single-host
   opt-in, loopback URLs, named containers, pinned images, private port binds,
   and separate data mounts
3. rejects any retired local service, legacy `piston_api` container, or API on
   port `2000`, then verifies `/api/v2/runtimes` on both selected executors
4. `npm ci`, verified Chisel runtime provisioning, `next typegen`, `npm run typecheck`, `npm test` — the full suite, against the
   running executors, so a green deploy means the toolchains still execute
   through their intended executor path; test-launched Next.js builds use a
   disposable `.next.test.<pid>` directory and never overwrite live `.next`
5. builds into `.next.staging`, leaving the running `.next` untouched
6. moves the live build aside to `.next.previous` and the staging build into
   place, then restarts the service

The checkout is part of the deployment: the server reads `learn/`, `examples/`, `practice/`,
and `content/` off it at request time, and the workflow resets it to the new
commit before the script runs. A deploy that stops before step 6, or that rolls
back after it, therefore resets the checkout to the commit the live build was
made from (recorded in `.next/DEPLOYED_SHA` at swap time). Without that, the old
build would keep serving against the new commit's content tree.
7. waits for it to answer, then runs the execution API checks against it
8. on any failure past the swap: puts `.next.previous` back and restarts

Everything that can fail happens while the old version is still serving. The
only irreversible step is a directory rename, and it stays reversible until the
health check passes.

A failed deploy leaves the previous version running and the workflow red. It
does not leave a half-built site up: overwriting `.next` under a live `next
start` makes it serve pages whose chunk hashes no longer exist, which is why the
build goes to a staging directory rather than on top.

The workflow deploys `$HOME/code0.HDL`. If the checkout is somewhere else, tell
the runner where — its own `.env` file, next to `svc.sh`, is the simplest place:

```sh
echo "DEPLOY_ROOT=/path/to/code0.HDL" >> ~/actions-runner/.env
sudo ./svc.sh stop && sudo ./svc.sh start
```

## When the port is held by something else

`next start` cannot bind a port another process already has, so the unit dies
with `EADDRINUSE` while the port keeps answering 200 — the site looks fine and
is being served by whatever got there first, usually a `npm start` left behind
by `bootstrap.sh`. The deploy refuses to run in that state now, and its health
check asks systemd before it asks the port.

```sh
sudo ss -ltnp | grep ':3000'
./shutdown.sh                      # stops the site and clears the port
sudo systemctl start code0-hdl
systemctl is-active code0-hdl      # must say active, not activating
```

`bootstrap.sh` and the units both want port 3000, so run only one of them.
Production runs the units.

## Checking a deploy by hand

```sh
systemctl status code0-hdl
sudo journalctl -u code0-hdl -n 50
curl -fsS http://127.0.0.1:3000 >/dev/null && echo ok
set -a; . /etc/code0-hdl.env; set +a
curl -fsS "$PISTON_PUBLIC_URL/api/v2/runtimes" | head -c 200
curl -fsS "$PISTON_GRADING_URL/api/v2/runtimes" | head -c 200
```

The first deploy is worth running by hand rather than by push. It fails safely:

```sh
~/code0.HDL/infra/deploy/deploy.sh
```

Rolling back to an earlier commit is a deploy like any other:

```sh
cd ~/code0.HDL && git reset --hard <sha> && ./infra/deploy/deploy.sh
```

## From a phone, off wifi, before calling it public

- the home page, and its demo running
- a docs page, an example edited and run, output and waveform
- a hard refresh, and a URL typed in directly rather than followed
- `/robots.txt` and `/sitemap.xml` naming the public origin, not localhost
- the rate-limit check at the top of this file
