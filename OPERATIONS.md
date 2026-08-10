# Operations TODO

Decisions the published pages depend on and that code cannot answer. Each one is
currently stated on the site as unsettled — none of them is filled in with a
guess. Settle one, then edit both the deployment and the page named beside it.

## Required before advertising is enabled

- [x] **`NEXT_PUBLIC_SITE_URL`.** Set to `https://hdl.code0.ai.kr` in
      `/etc/code0-hdl.env`. It is baked in at build time, so changing it needs a
      deploy rather than a restart. `infra/deploy/deploy.sh` refuses to run
      without it, and refuses a localhost value. (`lib/seo.ts`,
      `infra/deploy/README.md`)

- [x] **`TRUSTED_PROXY_HOPS`.** Set to `1` for the Cloudflare Tunnel connector.
      The rate limit is charged to the `x-forwarded-for` entry that many places
      from the right, because the leftmost entry is the caller's to write. The
      external forged-prefix check reaches 429, confirming callers cannot mint
      a fresh budget by rotating that header. (`lib/lab/rateLimit.ts`,
      `infra/deploy/README.md`)

- [x] **Executor boundary.** The chosen deployment is explicit single-host
      production: Next.js on `127.0.0.1:3000`, public Piston on
      `127.0.0.1:2001`, and grading Piston on `127.0.0.1:2002`. The Piston roles
      use distinct privileged containers and data directories, with
      `PISTON_ALLOW_SINGLE_HOST_PRODUCTION=I_ACCEPT_SHARED_KERNEL_AND_DOCKER_DAEMON`.
      This separates routing and state, not trust. Both executors share the
      site's kernel, Docker daemon, and storage host, so compromise or resource
      exhaustion can affect the whole machine. Keep both Piston ports
      loopback-only and never tunnel or proxy them. Three hosts with separate
      kernels, daemons, storage, and executor firewalls remain the recommended
      upgrade.
      (`infra/deploy/README.md`)

- [ ] **Reverse proxy and executor logs.** Confirm what the proxy in front of
       the app and both Piston executor containers actually record. The privacy
       page states that access logs may contain IP address, time, URL, status and
       user agent, and are used only for operation and abuse response. Verify the
       deployment matches that, and narrow the logging if it does not.

- [ ] **Log retention period.** The privacy page's *Retention* section currently
      says access logs are kept "as long as operating the service and responding
      to misuse requires". Replace that with a concrete period — a stated number
      of days or months — in `content/site/privacy.{en,ko}.mdx`.

- [ ] **Privacy contact address.** No public address exists. Configure a mailbox
      before launch, then add it to both privacy pages.

- [ ] **Analytics.** None is installed and the privacy page states that. If one
      is ever added, the page changes in the same commit.

- [ ] **Consent platform.** If advertising is enabled, a Google-certified CMP is
      required for the EEA, the UK and Switzerland. Choose it before the script
      goes in, and name it on the privacy page.

- [ ] **Security reporting.** Define a private reporting channel before launch
      and publish only that channel in the About page.

## When ads go in

- [ ] `NEXT_PUBLIC_ADS_ENABLED=true` and real markup inside
      `components/ads/AdSlot.tsx`. It renders nothing until both are done.
- [ ] Slots belong in the prose only. Never inside the editor, the terminal, the
      waveform view, or beside Run — `AdSlot` takes `suppressed` for the pages
      that must never carry one, and the operational pages set `noAds: true` in
      their frontmatter.
- [ ] Rewrite the *Advertising and third-party cookies* section of
      `content/site/privacy.{en,ko}.mdx` from the conditional it is written in now
      to what is actually running, and name the consent platform.

## Kept in step by hand

- [ ] The limits table lives in `content/site/about.*.mdx` only. The values it
      quotes come from
      `lib/lab/runtimes.ts`, `lib/lab/rateLimit.ts` and
      `infra/piston/docker-compose.yml`. Runtime memory profiles come from
      `lib/lab/runtimes.ts`; concurrency and the container ceiling must preserve
      their documented aggregate bound. Change one, change the pages.
- [ ] `THIRD_PARTY_NOTICES.md` and the site's licences page list the same
      components. Change one, change the other.

## Deliberately not published

- The execution allowlist in `lib/lab/runtimes.ts` also accepts C, C++ and Rust,
  which the interface offers no way to select. The about page states only that a
  language outside the supported list is rejected. Naming the extras there would
  advertise a use the site does not exist for; if they are ever exposed in the
  UI, the about page gains them at the same time.
