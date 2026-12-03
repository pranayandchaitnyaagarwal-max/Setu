# Adhikar Setu — agent notes

## Standing instructions

- **Use a skill for every task.** Before starting work, load the most specific
  available skill (e.g. `seo-audit`, `frontend-design`, `impeccable`,
  `animate`, `review-animations`, `write-swift`) and follow it. If no skill
  matches, say so explicitly and proceed with the repo conventions below.
- Keep existing site content, translations and visual design intact unless the
  task is specifically about them.
- Prefer verified, visible increments: build, run, screenshot, then report.

## Project facts

- Next.js 14 App Router app in `welfare-next-app/`.
- Canonical host: `https://sabka-adhikar.vercel.app` (`SITE_URL` /
  `NEXT_PUBLIC_SITE_URL`). `setu-liard.vercel.app` 308-redirects to it.
- Repo: `pranayandchaitnyaagarwal-max/Setu`. Push to `master` and `master:main`.
- Deploys go through GitHub push; the Vercel MCP/CLI is not authorised for this
  project.

## Build & verify

- Production build needs a `DATABASE_URL` value even when no database is
  running:
  `$env:DATABASE_URL="postgresql://user:pass@localhost:5432/setu"; npm run build`
- The service worker only registers in production (`layout.jsx`). In dev it is
  off, so chunks are never stale. If a browser profile still has the old
  worker, unregister it and clear `adhikar-setu-shell-v1`.
- Headless Chrome helpers live in `%TEMP%` (`cdp-shot.mjs`, `cdp-eval.mjs`).
  Use a dedicated `--user-data-dir` and never kill all `chrome.exe`.

## Product rules

- Hero figures must come from shipped data (`src/lib/siteStats.js`), never be
  typed in.
- The hero globe is oriented to India via `INDIA_YAW` in
  `PlanetBackground.jsx`; the model is a GLB with its own UVs, so the yaw was
  found empirically, not from longitude math.
- Official onboarding: mailbox OTP → automated confidence → moderator confirms
  the posting → six-month re-verification. Never grant write access on the
  strength of an email address alone.
- `/demotesting` provisions one shared demo citizen (`demo@adhiksetu.in`) with
  full access. It is unlinked and `noindex`.
