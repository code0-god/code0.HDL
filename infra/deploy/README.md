# Deploying code0.HDL

Production uses three Linux hosts: one site host and two distinct Piston
executor hosts. The site host runs the docs site, public tunnel, and GitHub
Actions runner that replaces the site on every push to `main`.

```
public
  ↓ HTTPS
Cloudflare Tunnel          code0-hdl-tunnel.service
  ↓ 127.0.0.1:3000
Next.js                    code0-hdl.service
  ├─ PISTON_PUBLIC_URL  →  public Piston host
  └─ PISTON_GRADING_URL →  grading Piston host
```

Neither Piston host is tunnelled. The site is the only public entry point and
applies the origin check, per-caller rate limit, and concurrency ceiling. A
public route to either Piston port skips all three. Next.js remains bound to
`127.0.0.1`; public traffic reaches it only through the tunnel.

The repository cannot prove that three endpoint names mean three machines.
Before release, the operator must place the site host, public executor, and
grading executor on independent kernels, Docker daemons, and persistent storage.
Each executor host's firewall must allow its Piston port from only the site
host's fixed address, with no public or peer-executor access. That firewall is
the operator-enforced boundary; deployment URL checks cannot replace it.

## Executor host setup

Build one restricted deployment archive on a trusted workstation or the site
host, then transfer that archive to **each** executor host. The public executor
must never receive the full checkout or `practice/` hidden graders.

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

Four settings decide whether the public instance is safe. `deploy.sh` refuses
to run without valid values for all of them.

### `PISTON_PUBLIC_URL` and `PISTON_GRADING_URL`

These are distinct remote HTTP(S) origins for the public and grading executor
hosts. Use only scheme, remote host, and optional port; credentials, non-root
paths, queries, fragments, localhost-style names, and loopback/link-local
addresses are rejected before any backend request. `PISTON_ALLOW_INSECURE_LOCAL`
must be absent in production.

The deploy check parses literal URLs only. It does not resolve DNS or establish
machine separation, so release still requires the independent-host and firewall
boundary above.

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
npm run build
```

`bootstrap.sh` remains the local development entry point. Do not run it on the
site host: it starts a co-hosted Piston stack for local development, not this
production topology.

### 2. The environment file

```sh
sudo tee /etc/code0-hdl.env >/dev/null <<'EOF'
NODE_ENV=production
PORT=3000
PISTON_PUBLIC_URL=http://10.42.0.21:2000
PISTON_GRADING_URL=http://10.42.0.22:2000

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

## What a deploy does

`.github/workflows/deploy.yml` on a push to `main` runs [`deploy.sh`](deploy.sh),
which:

1. reads `/etc/code0-hdl.env` and refuses to continue if the public origin,
   hop count, or either executor origin is missing or unsafe
2. rejects matching, local, or non-origin executor URLs, then verifies
   `/api/v2/runtimes` on both remote executors
3. `npm ci`, `npm run typecheck`, `npm test` — the full suite, against the
   running executors, so a green deploy means the toolchains still execute
   through their intended executor path
4. builds into `.next.staging`, leaving the running `.next` untouched
5. moves the live build aside to `.next.previous` and the staging build into
   place, then restarts the service
6. waits for it to answer, then runs the execution API checks against it
7. on any failure past the swap: puts `.next.previous` back and restarts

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
