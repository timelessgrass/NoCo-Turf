# NoCo Turf Co. — nocoturf.com

Rebuild of nocoturf.com (artificial turf, Northern Colorado) by To The Max Media. Astro 7 static site on
Netlify; every page ships its content in the raw HTML so search engines and answer engines can read it.

## State: production website

`src/data/site.ts` has `PRELAUNCH = false` and records the September 29, 2026 launch. The public site serves
the current design, indexable pages and a populated sitemap. The historical design checkpoint is retained
in `DESIGN-PENDING.md`; it does not describe the current release state.

The December 10 upkeep sweep is prepared on an isolated review branch. It is not a production release.
Publishing and client delivery are held for Ty's review. Check the canonical project brief for the current
workstream and evidence, rather than treating this README as deployment confirmation.

## Run

```sh
npm ci
npm run dev -- --host 127.0.0.1
npm run build      # prebuild checks → astro build → dist checks
npm test           # astro check + node:test suites
npm run check:sources # strict source-review audit; overdue reviews fail this separate check
```

Node 24 (matches netlify.toml).

Production prebuild reports overdue research-review dates as warnings while invalid records and the
other content checks remain fatal. The weekly publishing job reports the review backlog and includes
missed posts since the publication journal began. Failed source fetches never advance verification dates.

## Where things live

| What | Where |
|---|---|
| The rules every part of the build agrees on | `docs/CONTRACTS.md` |
| Decisions and why (territory, phone, stack, URLs) | `.site/decisions/` |
| Business facts — the only source of anything the site says about NoCo | `.site/truth/brief.json` → `src/data/brief.ts` |
| Claims register (approved: false → cannot appear in copy) | `.site/truth/claims.json` |
| Photo/review proof inventory | `.site/truth/proof.json` |
| Where NoCo works, where TIMELESS works | `src/data/territory.mjs` |
| Services (each unconfirmed until Brian confirms) | `src/data/services.ts` |
| Shared facts by layer: state law, city codes, water providers, rebates, drought, climate, soil | `src/data/layers/*.json` |
| Town page drafts | `src/content/towns/*.json` |
| Guides (rules, rebates, HOA, water savings, cost) | `src/content/guides/*.md` |
| Case studies (from Brian's job ledger) | `src/content/work/*.json` |
| The town publication gate (3+ blocks, 2+ town-specific, a real photo) | `src/lib/town-gate.mjs` |
| Old URL → new URL map (current site, 2024 WordPress, GoDaddy builder) | `public/_redirects`, `docs/REDIRECTS.md` |
| Lead form endpoint → Make → Brian's inbox + TTM portal | `netlify/functions/lead.mjs` (env `NOCO_LEAD_WEBHOOK`) |
| Research and strategy (local only while the repo is public) | `.site/research/`, `.site/strategy/`, `archive/` |

## Pushing costs build minutes

Netlify builds on every push to `main`, on Brian's account. Commit locally; push only on Ty's explicit
"push" / "deploy" / "ship".

## Release and account checks

- NoCo's number is 970-528-1076 (2026-10-01); its GBP phone must match. 720-630-0108 stays with TIMELESS Grand Strand and is banned on NoCo pages.
- GBP address model decided (storefront vs service-area); NAP byte-identical across GBP, site, JSON-LD, listings.
- A live test lead reaches Brian's inbox, the portal and the notification — confirmed by Brian.
- Keep `PRELAUNCH = false` on production and preserve intentional noindex on private/conversion routes and markdown mirrors.
- Confirm the apex redirect and legacy URL map after a release. Netlify account protection and complete deploy history need authorized account access.
- Run the full build and tests, inspect phone and desktop pages, and verify every newly published post on the public site.

## SVG build dependency patch

The scoped npm override pins `css-what` to `8.1.0` below `svgo`. This addresses the selector parser advisories without downgrading Astro. Keep the checked-in lockfile and supported Node version. Remove the override when upstream accepts the patched version, then rerun the build and tests before release.

The weekly selector also verifies the latest journal batch with `--verify-live`, even after more than seven days. A journal entry records the deploy request, not proof that deployment succeeded. Missing or redirected articles are retried with an empty rebuild-trigger commit when needed; unavailable verification fails explicitly. A verified quiet week does not trigger a build.
