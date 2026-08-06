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
share one; leave the app reading the leftmost entry — which is what it used to
do — and anyone can mint a fresh budget per request by rotating a header.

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

The public origin, and it is baked into the bundle at **build** time — canonical
links, `hreflang` alternates, `sitemap.xml`, `robots.txt`. Changing it means a
rebuild, not a restart.

On ngrok's free tier the address changes every time the tunnel restarts, so
every tunnel restart needs a deploy. Get a reserved domain before leaving this
running unattended.

### `LAB_ALLOWED_ORIGINS`

Only needed for callers on **other** origins. Same-origin requests are always
allowed, and through the tunnel the browser's `Origin` and the `Host` the app
receives are both the tunnel's — so leave this empty unless the blog is calling
in, and do **not** start ngrok with `--host-header=rewrite`, which replaces the
Host and breaks the same-origin match.

## One-time host setup

```sh
sudo useradd --system --create-home --home-dir /srv/code0.HDL code0
sudo usermod -aG docker code0            # Piston needs privileged containers

sudo -u code0 git clone git@github.com:code0-god/code0.HDL.git /srv/code0.HDL
cd /srv/code0.HDL
sudo -u code0 ./bootstrap.sh             # first run downloads several GB
```

`bootstrap.sh` is the development entry point and starts the site with `nohup`.
Production does not use that half — stop it and let systemd own the process:

```sh
sudo -u code0 ./shutdown.sh              # leaves the Piston data in place
```

### The environment file

```sh
sudo install -m 0640 -o root -g code0 /dev/null /etc/code0-hdl.env
sudo tee /etc/code0-hdl.env >/dev/null <<'EOF'
NODE_ENV=production
PORT=3000
PISTON_URL=http://127.0.0.1:2000

# The public origin. Baked in at build time — a change here needs a deploy.
NEXT_PUBLIC_SITE_URL=https://YOUR-TUNNEL

# How many proxies you run. ngrok alone is 1. See above before changing.
TRUSTED_PROXY_HOPS=1

# Other origins allowed to call the execution API. Same-origin is automatic.
LAB_ALLOWED_ORIGINS=
EOF
```

Mode `0640` and group `code0`: the service reads it, nobody else does.

### The units

```sh
sudo cp infra/deploy/*.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now code0-hdl-piston
sudo systemctl enable --now code0-hdl
curl -fsS http://127.0.0.1:3000 >/dev/null && echo "site up"
```

### The deploy user's one privilege

`deploy.sh` restarts the service and reads its journal. Give it exactly that and
nothing else:

```sh
sudo tee /etc/sudoers.d/code0-hdl >/dev/null <<'EOF'
code0 ALL=(root) NOPASSWD: /bin/systemctl restart code0-hdl, /bin/journalctl -u code0-hdl *
EOF
sudo visudo -c
```

Check the paths against `command -v systemctl journalctl` — a wrong path in a
sudoers rule is a rule that never matches, and the deploy will ask for a
password no one is there to type.

### The runner

The repository is private, which is what makes a self-hosted runner acceptable
at all. Keep it that way: on a public repository a pull request from anyone runs
their code on this machine, and this machine is production.

Register a runner **for this repository only**, with the labels the workflow
asks for, and do not reuse one that other repositories can schedule onto:

```sh
# Settings → Actions → Runners → New self-hosted runner
./config.sh --url https://github.com/code0-god/code0.HDL \
            --labels code0-hdl --name code0-hdl-prod
sudo ./svc.sh install code0
sudo ./svc.sh start
```

### The tunnel

```sh
sudo tee /etc/ngrok.yml >/dev/null <<'EOF'
version: 3
agent:
  authtoken: YOUR_TOKEN
endpoints:
  - name: site
    url: https://YOUR-RESERVED-DOMAIN     # omit for a random free address
    upstream:
      url: 3000
EOF
sudo chmod 0600 /etc/ngrok.yml            # it holds an account credential
sudo systemctl enable --now code0-hdl-tunnel
```

## What a deploy does

`.github/workflows/deploy.yml` on a push to `main` runs
[`deploy.sh`](deploy.sh), which:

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
only irreversible step is a directory rename, and it is reversible until the
health check passes.

A failed deploy leaves the previous version running and the workflow red. It
does not leave a half-built site up: overwriting `.next` under a live `next
start` makes it serve pages whose chunk hashes no longer exist, which is why the
build goes to a staging directory rather than on top.

## Checking a deploy by hand

```sh
systemctl status code0-hdl
sudo journalctl -u code0-hdl -n 50
curl -fsS http://127.0.0.1:3000 >/dev/null && echo ok
curl -fsS http://127.0.0.1:2000/api/v2/runtimes | head -c 200
```

Rolling back to the previous commit is a deploy like any other:

```sh
cd /srv/code0.HDL && sudo -u code0 git reset --hard <sha> && sudo -u code0 ./infra/deploy/deploy.sh
```

## From a phone, off wifi, before calling it public

- the home page, and its demo running
- a docs page, an example edited and run, output and waveform
- a hard refresh, and a URL typed in directly rather than followed
- `/robots.txt` and `/sitemap.xml` naming the public origin, not localhost
- the rate-limit check at the top of this file
