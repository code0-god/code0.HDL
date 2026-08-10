# Operations TODO

Decisions the published pages depend on and that code cannot answer. Each one is
currently stated on the site as unsettled — none of them is filled in with a
guess. Settle one, then edit both the deployment and the page named beside it.

## Required before advertising is enabled

- [ ] **`NEXT_PUBLIC_SITE_URL`.** Unset, so canonical, alternate and sitemap URLs
      fall back to `http://localhost:3000`. Set it to the real origin in
      `/etc/code0-hdl.env`. It is baked in at build time, so changing it needs a
      deploy rather than a restart — and on ngrok's free tier the address changes
      every time the tunnel restarts. `infra/deploy/deploy.sh` refuses to run
      without it, and refuses a localhost value. (`lib/seo.ts`,
      `infra/deploy/README.md`)

- [ ] **`TRUSTED_PROXY_HOPS`.** The number of proxies in front of the app; ngrok
      alone is `1`. The rate limit is charged to the `x-forwarded-for` entry that
      many places from the right, because the leftmost entry is the caller's to
      write. Unset means every caller shares one budget. Set it in
      `/etc/code0-hdl.env` and check it from outside with the loop in
       `infra/deploy/README.md` — all 400s and no 429 means it is wrong.
       (`lib/lab/rateLimit.ts`)

- [ ] **Remote executor boundary.** Set distinct `PISTON_PUBLIC_URL` and
      `PISTON_GRADING_URL` origins in `/etc/code0-hdl.env`; production deploys
      reject local, loopback, credentialed, path-bearing, queried, fragmented,
      or equal values before backend I/O. `PISTON_ALLOW_INSECURE_LOCAL` must be
      absent. Before release, use separate kernels, Docker daemons, and storage
      for site, public executor, and grading executor hosts, then firewall each
      executor Piston port to allow only the site host's fixed address. This
      repository cannot prove that machine separation. (`infra/deploy/README.md`)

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

- [ ] The limits table lives in `content/site/terms.*.mdx` only; the about pages
      link to it rather than repeating it. The values it quotes come from
      `lib/lab/runtimes.ts`, `lib/lab/rateLimit.ts` and
      `infra/piston/docker-compose.yml`. Change one, change the pages.
- [ ] `THIRD_PARTY_NOTICES.md` and the site's licences page list the same
      components. Change one, change the other.

## Deliberately not published

- The execution allowlist in `lib/lab/runtimes.ts` also accepts C, C++ and Rust,
  which the interface offers no way to select. The terms page states only that a
  language outside the supported list is rejected. Naming the extras there would
  advertise a use the site does not exist for; if they are ever exposed in the
  UI, the terms page gains them at the same time.
