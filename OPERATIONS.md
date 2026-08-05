# Operations TODO

Decisions the published pages depend on and that code cannot answer. Each one is
currently stated on the site as unsettled — none of them is filled in with a
guess. Settle one, then edit both the deployment and the page named beside it.

## Required before advertising is enabled

- [ ] **`NEXT_PUBLIC_SITE_URL`.** Unset, so canonical, alternate and sitemap URLs
      fall back to `http://localhost:3000`. Set it to the real origin in the
      deployment. (`lib/seo.ts`)

- [ ] **Reverse proxy and container logs.** What the proxy in front of the app
      and the Piston container actually record, and for how long. The application
      logs neither submitted code nor requests, but this layer is outside it and
      the privacy page says so rather than claiming silence. Decide, configure,
      and rewrite *Retention* and *Open points* in
      `content/site/privacy.{en,ko}.mdx`.

- [ ] **Log retention period.** Pick a number. "As long as necessary" is not an
      answer the privacy page is allowed to give.

- [ ] **Privacy contact address.** No address exists; the page currently points
      at public GitHub issues and warns against putting personal data in one. A
      mailbox is the fix.

- [ ] **Analytics.** None is installed and the privacy page states that. If one
      is ever added, the page changes in the same commit.

- [ ] **Consent platform.** If advertising is enabled, a Google-certified CMP is
      required for the EEA, the UK and Switzerland. Choose it before the script
      goes in, and name it on the privacy page.

- [ ] **Security reporting.** The repository has no `SECURITY.md`, so the about
      page tells readers to ask for a private channel before filing sandbox
      findings publicly. Add the file and simplify that paragraph.

## When ads go in

- [ ] `NEXT_PUBLIC_ADS_ENABLED=true` and real markup inside
      `components/ads/AdSlot.tsx`. It renders nothing until both are done.
- [ ] Slots belong in the prose only. Never inside the editor, the terminal, the
      waveform view, or beside Run — `AdSlot` takes `suppressed` for the pages
      that must never carry one, and the operational pages set `noAds: true` in
      their frontmatter.
- [ ] Rewrite the *Advertising* section of `content/site/privacy.{en,ko}.mdx` from
      the future tense it is written in now to what is actually running.

## Kept in step by hand

- [ ] The limits table appears in `content/site/about.*.mdx` and
      `content/site/terms.*.mdx`. The values it quotes live in
      `lib/lab/runtimes.ts`, `lib/lab/rateLimit.ts` and
      `infra/piston/docker-compose.yml`. Change one, change the pages.
- [ ] `THIRD_PARTY_NOTICES.md` and the site's licences page list the same
      components. Change one, change the other.
