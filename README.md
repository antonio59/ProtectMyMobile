# ProtectMyMobile 📱🇬🇧

**ProtectMyMobile** is a comprehensive resource for mobile phone theft prevention, statistics, and recovery in the UK. It features real-time data visualization, automated news aggregation, community-driven analytics, and actionable advice to help users protect their devices.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Status](https://img.shields.io/badge/status-live-green.svg)

## 🚀 Tech Stack

- **Framework:** [Astro](https://astro.build) (SSR mode)
- **UI Library:** [React](https://react.dev) (for interactive islands)
- **Styling:** [Tailwind CSS](https://tailwindcss.com) v4
- **Database:** [Convex](https://convex.dev) (Real-time backend)
- **Charts:** [Recharts](https://recharts.org)
- **Hosting:** [Cloudflare Workers](https://workers.cloudflare.com)
- **Icons:** [Lucide React](https://lucide.dev)
- **Package Manager:** pnpm

## 🎨 Design System

The project follows the [Google `design.md` spec](https://github.com/google-labs-code/design.md). The single source of truth is [`DESIGN.md`](./DESIGN.md), which defines:

- **42 color tokens** (primary, destructive, emergency, neutral scale, semantic accents)
- **10 typography scales** (Inter, mobile-first responsive sizing)
- **6 spacing & radius tokens** (`xs` → `2xl`)
- **35 component tokens** (buttons, cards, badges, surfaces, form states)

### Using tokens

Prefer semantic Tailwind utilities over literal colors:

```html
<!-- Good -->
<div class="bg-card rounded-xl shadow-md p-6">
  <h2 class="text-foreground font-bold">Heading</h2>
  <p class="text-muted-foreground">Description</p>
</div>

<!-- Avoid -->
<div class="bg-white rounded-xl shadow-md p-6">
  <h2 class="text-neutral-900 font-bold">Heading</h2>
  <p class="text-neutral-600">Description</p>
</div>
```

### Lint & export

```bash
pnpm run design:lint        # Validate DESIGN.md
pnpm run design:export      # Export tokens to src/styles/design-tokens.json
```

## ✨ Key Features

### 📊 UK Theft Statistics & Live Trends
- **Live Monthly Trends:** Interactive area charts showing theft patterns over time across UK cities
- **Police.uk Integration:** Automated data fetching from official crime statistics API; all charts and published figures are sourced exclusively from recorded police.uk data
- **Verified Figures:** `scripts/verify-statistics.ts` recomputes every published statistic against the live database and fails on drift
- **13 Location Pages:** Detailed theft hotspots for London, Manchester, Birmingham, Liverpool, Leeds, Edinburgh, Glasgow, Bristol, Brighton, and London boroughs
- **Data Visualization:** Stacked area charts with toggle between stacked/lines view

### 📰 Automated News Aggregation
- **12+ News Sources:** Automatically monitors Google News, BBC, Guardian, Sky News, Evening Standard, Metro, Daily Mail, Telegraph, Mirror, ITV, and Independent
- **Smart Categorization:** Articles auto-categorized as Arrests, Seizures, Law Changes, Statistics, or Prevention Tips
- **AI-Assisted Screening:** Optional TypeSafe semantic judgments score each article for phone-theft relevance, UK scope, category, and editorial value; uncertain articles are held as unpublished drafts for admin review (falls back to keyword heuristics when `TYPESAFE_API_KEY` is unset)
- **Relevance Scoring:** Keyword-based filtering to ensure only phone-theft related articles are included
- **RSS Feed:** Subscribe to updates via `/rss.xml`
- **Twice Daily Updates:** Automated cron jobs fetch new articles at 6am and 6pm UTC

### 🔍 Site-Wide Search
- **Command+K Modal:** Quick access search with keyboard shortcut
- **40+ Pages Indexed:** Search across guides, locations, directories, and resources
- **Keyboard Navigation:** Arrow keys to navigate, Enter to select
- **Categorized Results:** Results grouped by category (Emergency, Prevention, Locations, etc.)

### 🗺️ Location-Specific Guides
- **Theft Hotspots:** High-risk areas identified for each city/borough
- **Transport Safety:** Mode-specific advice (Tube, Bus, Rail, Metro)
- **Police Contacts:** Direct links to report theft in each area
- **Breadcrumb Navigation:** Easy navigation back to statistics overview

### 🗳️ Community Analytics
- Anonymous voting system for users to share theft experiences
- Real-time insights on recovery rates, police reporting, and security measures
- IP-based hashing for spam prevention without tracking personal data

### 🛡️ Prevention & Recovery Resources
- **Security Checkup:** Interactive 12-question assessment with personalized recommendations
- **Emergency Guide:** 5-step action plan with tappable quick-jump links (Lock, Passwords, SIM, Police, Banks) and direct tap-to-call `101` for when your phone is stolen
- **Bank Directory:** Emergency contact numbers and recorded opening hours for UK banks
- **Mobile Provider Directory:** Contact numbers and recorded opening hours for network providers to block SIMs
- **Scenario Gallery:** Visual guides showing common theft methods and prevention strategies

### 🎨 UI/UX Improvements
- **Loading Skeletons:** Smooth loading states for async content
- **Print Styles:** Optimized print layouts for emergency guides
- **Breadcrumbs:** Navigation aid on deep pages
- **Mobile Emergency CTA:** Labelled quick-access `Stolen?` button in the mobile header plus a scroll-activated floating button (hidden on `/emergency`)
- **Design System:** [`DESIGN.md`](./DESIGN.md) with semantic tokens, linted via `@google/design.md`
- **Responsive Design:** Mobile-first design with 44px touch targets, accessible dark mode, and keyboard-friendly search modal

## 🛠️ Development

### Prerequisites
- Node.js 20+
- [Convex](https://convex.dev) account

### Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/antonio59/ProtectMyMobile.git
   cd ProtectMyMobile
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Environment Variables:**
   Public build-time values go in `.env` (inlined into the bundle — safe):
   ```env
   PUBLIC_CONVEX_URL=your_convex_deployment_url
   ```
   Secrets go in `.dev.vars` for `wrangler dev` — never `.env`, since Vite
   inlines `import.meta.env` values into the built bundle. See `.env.example`
   for the full list.

4. **Start Convex development server:**
   ```bash
   npx convex dev
   ```

5. **Start Astro development server:**
   ```bash
   pnpm run dev
   ```
   Visit `http://localhost:4321`

## 📂 Project Structure

```
/
├── convex/                  # Convex backend functions & schema
│   ├── schema.ts            # Database schema
│   ├── banks.ts             # Bank queries/mutations
│   ├── newsPosts.ts         # News queries/mutations
│   ├── theftDataPoints.ts   # Crime statistics data
│   └── ...
├── public/                  # Static assets
├── src/
│   ├── components/          # UI Components
│   │   ├── SiteSearch.tsx   # Command+K search modal
│   │   ├── TheftTrendsChart.tsx  # Live trends visualization
│   │   ├── Breadcrumb.astro # Navigation breadcrumbs
│   │   └── ui/Skeleton.tsx  # Loading skeletons
│   ├── data/                # Static data files
│   ├── layouts/             # Astro layouts
│   ├── lib/                 # Utilities & Convex client
│   ├── pages/               # File-based routing
│   │   ├── api/             # Server-side API endpoints
│   │   ├── [location].astro # Location-specific guides (13 cities)
│   │   └── news/            # News listing & article pages
│   ├── styles/              # Global CSS (including print styles)
│   └── worker.ts            # Cloudflare Worker entrypoint (headers, redirects, crons)
├── wrangler.jsonc           # Cloudflare Worker configuration
└── package.json
```

## 🚢 Deployment

The project is deployed as a **Cloudflare Worker** (`@astrojs/cloudflare` adapter).

1. Install deps and build: `pnpm install && pnpm run build`
2. Set secrets: `pnpm wrangler secret put CRON_SECRET` (also `ADMIN_PASSWORD`, `ADMIN_JWT_SECRET`, `CONVEX_ADMIN_TOKEN`, `RESEND_API_KEY`, and optionally `BUILD_HOOK_URL` / `ADMIN_SESSION_VERSION`)
3. Deploy: `pnpm run deploy` (runs `wrangler deploy`)
4. Deploy Convex to production: `npx convex deploy --prod`

`ADMIN_JWT_SECRET` signs the `admin_auth` session cookie with HS256 (`jose` on the Worker). Use at least 32 bytes (`openssl rand -base64 32`). The cookie stays `HttpOnly`, `Secure` in production, and `SameSite=Strict`. Changing how those tokens are signed signs every admin out; sign in again. Rotating `ADMIN_JWT_SECRET` or bumping `ADMIN_SESSION_VERSION` does the same.

Non-secret env vars live in `wrangler.jsonc` under `vars`. For local preview of
the Worker runtime, use `pnpm run preview` (after `pnpm run build`) and put
secrets in `.dev.vars` (gitignored).

### Scheduled Jobs

Cron triggers are declared in `wrangler.jsonc` and dispatched by
`src/worker.ts` to the site's `/api/cron/*` endpoints (authenticated with
`CRON_SECRET`):

| Trigger | Schedule | Jobs |
|---------|----------|------|
| `0 8 * * *` | Daily 8am UTC | police.uk data refresh + WDTK monitor |
| `30 4 * * *` | Daily 4:30am UTC | Retention purge |
| `0 8 * * 0` | Sundays 8am UTC | News fetch |
| `17 7 1 * *` | 1st of month, 07:17 UTC | Directory verification |

## 🏷️ Versioning and Releases

`package.json` (`"version"`) is the single source of truth for the app version, following semantic versioning (`major.minor.patch` — bump **minor** for new user-facing features, **patch** for fixes). The version is read directly from `package.json` via `src/lib/version.ts` and displayed in the site footer with a link to the release notes.

Plain-English release notes live in the `header` of [`cliff.toml`](./cliff.toml) under `## Release notes` (newest version first). Do **not** hand-edit `CHANGELOG.md` — [`.github/workflows/changelog.yml`](./.github/workflows/changelog.yml) runs `git-cliff` on every push to `main` and overwrites it.

To release a user-facing change:
1. Bump `"version"` in `package.json`.
2. Add a `## [x.y.z] - YYYY-MM-DD` section under `## Release notes` in `cliff.toml`.
3. Update `README.md` or other docs if user-visible behaviour changed.
4. Merge to `main` (no manual git tags needed — `CHANGELOG.md` regenerates automatically).

## 📄 License

This project is licensed under the MIT License.
