# Deploying code0.HDL

One Linux host runs everything: the docs site, the execution backend, the public
tunnel, and the GitHub Actions runner that replaces the site on every push to
`main`.

```
public
  ↓ HTTPS
ngrok                      code0-hdl-tunnel.service
  ↓ 127.0.0.1:3000
Next.js                    code0-hdl.service
  ↓ 127.0.0.1:2000
Piston (docker)            code0-hdl-piston.service
```

Piston is never tunnelled. It is the part that runs submitted code, and the site
in front of it is what applies the origin check, the per-caller rate limit and
the concurrency ceiling. A tunnel straight to port 2000 skips all three.

## Which account runs it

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

Three settings decide whether the public instance is safe, and two of them fail
quietly if they are wrong. `deploy.sh` refuses to run without them.

### `TRUSTED_PROXY_HOPS`

The number of proxies **you** run in front of the app. With ngrok alone that is
`1`.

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

The public origin — the address ngrok answers on, which is **not** something
this repository can know. Claim it before writing the environment file:
<https://dashboard.ngrok.com/domains> gives one static domain on the free plan,
of the form `something.ngrok-free.app`.

It is baked into the bundle at **build** time — canonical links, `hreflang`
alternates, `sitemap.xml`, `robots.txt` — so changing it means a deploy, not a
restart. That is the reason to claim a domain rather than take the random
address: without one, ngrok hands out a new address every time the tunnel
restarts, and every restart becomes a deploy with a stale sitemap in between.

The same address goes in `/etc/ngrok.yml`. If the two disagree, the browser's
`Origin` stops matching the `Host` the app sees and every execution request is
rejected as cross-origin.

### `LAB_ALLOWED_ORIGINS`

Only for callers on **other** origins. Same-origin requests are always allowed,
and through the tunnel the browser's `Origin` and the `Host` the app receives
are both the tunnel's — so leave this empty unless the blog is calling in, and
do **not** start ngrok with `--host-header=rewrite`, which replaces the Host and
breaks the same-origin match.

## One-time host setup

### 1. Clone and bootstrap

Your account needs to reach the private repository. If `ssh -T git@github.com`
already answers with your username, nothing more is needed.

```sh
git clone git@github.com:code0-god/code0.HDL.git ~/code0.HDL
cd ~/code0.HDL
./bootstrap.sh                 # first run downloads several GB
```

`bootstrap.sh` is the development entry point and starts the site with `nohup`.
Production does not use that half — stop it and let systemd own the process:

```sh
./shutdown.sh                  # leaves the Piston data in place
```

### 2. The environment file

```sh
sudo tee /etc/code0-hdl.env >/dev/null <<'EOF'
NODE_ENV=production
PORT=3000
PISTON_URL=http://127.0.0.1:2000

# The public origin. Baked in at build time — a change here needs a deploy.
NEXT_PUBLIC_SITE_URL=https://YOUR-TUNNEL

# How many proxies you run. ngrok alone is 1. Read the section above first.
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

It renders the three `.service.in` templates with your user, this checkout's
path, and the absolute paths to `docker`, `npm` and `ngrok`, then writes a
sudoers rule allowing exactly two commands — the restart and the journal read
that `deploy.sh` needs — and validates it before leaving it in place.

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

If you install a different Node afterwards, run the installer again — the unit
holds the path it found, not a lookup. That is also why a machine that serves
wants a packaged node rather than one under a version manager: an `nvm install`
moves node out from under the running service, and the unit keeps pointing at
where it used to be. The installer says so when it finds one.

```sh
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### When apt cannot install it

One broken package blocks every dpkg operation on the machine, and an unrelated
one — a kernel module that will not build, say — is enough to stop Node being
installed at all. The official tarball goes around apt entirely and lands on a
path this repository controls:

```sh
cd /tmp
FILE=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/ \
       | grep -o 'node-v22\.[0-9.]*-linux-x64\.tar\.xz' | head -1)
curl -fsSLO "https://nodejs.org/dist/latest-v22.x/$FILE"

sudo mkdir -p /usr/local/lib/nodejs
sudo tar -xJf "$FILE" -C /usr/local/lib/nodejs
sudo ln -sfn "/usr/local/lib/nodejs/${FILE%.tar.xz}" /usr/local/lib/nodejs/current
for b in node npm npx; do
    sudo ln -sfn "/usr/local/lib/nodejs/current/bin/$b" "/usr/local/bin/$b"
done
/usr/local/bin/node --version
```

The `current` symlink is the point: upgrading is a re-extract and a retarget,
and the path the unit holds never changes.

Name the paths when reinstalling the units, since a version manager earlier in
your `PATH` would otherwise win:

```sh
sudo NODE=/usr/local/bin/node NPM=/usr/local/bin/npm ./infra/deploy/install-units.sh
```

Re-run it after editing a template or moving the checkout.

```sh
sudo systemctl enable --now code0-hdl-piston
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

Token from <https://dashboard.ngrok.com/get-started/your-authtoken>, domain from
<https://dashboard.ngrok.com/domains>.

```sh
sudo tee /etc/ngrok.yml >/dev/null <<'EOF'
version: "2"
authtoken: YOUR_TOKEN
tunnels:
  site:
    proto: http
    addr: 3000
    domain: YOUR-DOMAIN.ngrok-free.app
EOF
# Same shape as /etc/code0-hdl.env: root owns it, the service account reads it.
# 0600 root-only looks safer and is not — the unit runs as you, and ngrok exits
# 1 on a config it cannot open, with the reason only in the journal.
sudo chown root:"$USER" /etc/ngrok.yml
sudo chmod 0640 /etc/ngrok.yml
ngrok config check --config /etc/ngrok.yml
sudo systemctl enable --now code0-hdl-tunnel
```

`domain:` and nothing else — no `host_header`. Rewriting the Host is what breaks
the same-origin match the execution API depends on.

If ngrok was not installed when `install-units.sh` ran, install it and run the
installer again — it skips the tunnel unit when it cannot find the binary.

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

1. reads `/etc/code0-hdl.env` and refuses to continue if the public origin or
   the hop count is missing, or if the origin still points at localhost
2. refuses to continue if the execution backend is not answering
3. `npm ci`, `npm run typecheck`, `npm test` — the full suite, against the
   running backend, so a green deploy means the toolchains still execute on this
   machine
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
curl -fsS http://127.0.0.1:2000/api/v2/runtimes | head -c 200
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
