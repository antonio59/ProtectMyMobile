# AGENTS (scripts)

## Package Identity
- Utility scripts (e.g., OG image conversion).

## Setup & Run
- Convert OG image: `node scripts/convert-og-image.mjs` (writes JPEG under ~150 KB)
- Verify published stats vs live data: `npx tsx scripts/verify-statistics.ts` (needs `PUBLIC_CONVEX_URL`)
- Remove synthetic seed records: `npx tsx scripts/delete-seed-data.ts` (dry-run; add `--apply`, needs `PUBLIC_CONVEX_URL` + `CONVEX_ADMIN_TOKEN`/`CRON_SECRET`)
- Check the Worker bundle for unresolved Node builtin `require()` calls: `node scripts/check-worker-bundle.mjs` (runs automatically at the end of `pnpm run build`)
- Runtime smoke test of the article and cron routes in workerd: `pnpm run smoke:worker` (build first)
- Admin session JWT on workerd: `node scripts/check-admin-jwt-workerd.mjs` (also runs from `pnpm test`)
- Uses `@resvg/resvg-js` and `sharp`; ensure deps installed (`pnpm install`).

## Patterns & Conventions
- Keep scripts ESM (`type: module`).
- Write outputs to `public/` (e.g., `og-image.jpg`).

## Touch Points
- `scripts/convert-og-image.mjs`
- `scripts/check-worker-bundle.mjs`, `scripts/smoke-article-route.mjs` — guard against the v1.1.5 `/news/<slug>` 500 (see `astro.config.mjs`)
- `scripts/check-admin-jwt-workerd.mjs` — sign and verify an admin JWT inside workerd
- `scripts/verify-statistics.ts` — recompute published figures from Convex; exits non-zero on drift
- `scripts/delete-seed-data.ts` — one-off removal of `Met Police 2024`/`Home Office Est.` sources (already run in prod)

## Pre-PR Checks
- If scripts changed: run the script you modified and verify output in `public/`.
