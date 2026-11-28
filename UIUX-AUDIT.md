# ProtectMyMobile — UI/UX, Accessibility & Performance Audit

**Audit scope:** `src/layouts/`, `src/components/`, `src/styles/`, `public/`, and key pages (`index`, `emergency`, `banks`, `mobile-providers`, `report-experience` → `community-experiences`, `prevention`, `news` + `news/[slug]`, `statistics`, `theft-map`, `[location]`, plus `the-problem` and `slides/[id]` where shared patterns appear).  
**Standard:** WCAG 2.2 AA, mobile-first (`375px` viewport), `>=44px` touch targets (per `DESIGN.md`), and crisis-user task flow.  
**Phase:** Phase 1 — Audit only. No source files were modified.

---

## Executive Summary & Dimension Scorecard

ProtectMyMobile has a strong editorial foundation (self-hosted variable fonts, warm-paper/ink palette, semantic `<main id="main-content">` on every public page, accessible `<details>` data tables beneath charts, and a clean two-layout `DirectoryEntry` component). However, the audit identified several high-severity regressions affecting **crisis usability, WCAG 2.2 AA contrast, Tailwind v4 cascade behaviour, keyboard focus, and mobile overlays**:

| Audit Dimension | Status | Key Issues |
|---|---|---|
| **1. Mobile-first (`375px`), tap targets (`>=44px`), spacing, overflow** | **Needs work** | Many primary CTAs, nav links, footer links, filter tabs, phone links, and form buttons are `16px–36px` tall. `html, body { overflow-x: hidden }` breaks `position: sticky`. Year-by-year bar labels crowd at `375px` on `/statistics`. Mobile menu drawer nav clips behind absolute footer. |
| **2. Navigation (header, mobile menu, footer, emergency access)** | **Critical gaps** | Mobile header emergency CTA is an **unlabelled red triangle icon**. `SiteSearch` is mounted **twice** inside `<header class="backdrop-blur-md">`, trapping `fixed` modal positioning, duplicating `Cmd+K`, stealing focus on every page load, and lacking a mobile close button. Desktop nav omits Banks, Mobile Providers, Theft Map, and Resources. |
| **3. Readability (type scale, line length, hierarchy)** | **Critical bug** | **Unlayered `h1`–`h4`, `a`, and `.container` rules in `src/styles/global.css` override Tailwind v4 `@layer utilities`**, breaking heading sizes and link underlines site-wide. Heading levels skip (`h1→h3`, `h2→h4`) on `Footer`, `emergency`, `banks`, `mobile-providers`, `theft-map`, `prevention`, `statistics`. Mobile body copy drops to `12px` (`text-xs`) on `prevention` and `[location]`. |
| **4. Colour contrast & WCAG 2.2 AA** | **Critical failures** | Multiple invisible/unreadable combinations: `text-foreground` on `bg-foreground` (`1:1`) in `news/[slug]` CTA; `bg-primary text-primary` (`1:1`) in `SiteSearch` Data badge; `.prose` `#374151` (`1.70:1`) and Chart.js `#16130f`/`#374151` (`1.06:1`–`1.70:1`) in dark mode; dark-mode semantic tokens (`--color-destructive-hover`, `--color-warning`, `--color-success`) aren't overridden (`2.30:1`–`2.48:1`); `text-destructive-foreground/70` (`3.33:1` light / `2.81:1` dark); `*:focus-visible` outline (`--color-primary`) is invisible inside inverted `bg-foreground` sections. |
| **5. Emergency CTA clarity (just-stolen phone user)** | **Mixed** | `/emergency` is reachable in 1 tap from the homepage hero above the fold and from every page header, **but** the mobile header button has no text label, `/emergency` step cards lack borders (paper-on-paper), `101` isn't a `tel:101` link, the 1–5 stepper isn't interactive/labelled, and `[location]` pages have no above-the-fold emergency CTA or linked "If stolen" actions. Mobile FAB renders on `/emergency` itself and remains keyboard-focusable while hidden. |
| **6. Page speed & image sizing** | **Moderate waste** | `@fontsource-variable/newsreader/opsz.css` ships `129 KB` (`woff2`) vs `57 KB` weight-only. `AnimatedNewsSection` and `AnimatedResources` ship React islands solely for fade-in (and stay `opacity: 0` without JS / disappear on print via `[class*="animate-"] { display: none }`). `index`, `statistics`, and `theft-map` SSR-fetch Convex data then re-fetch client-side. `theft-map` loads Leaflet from `unpkg.com` at bottom of `<body>` without JS SRI. `public/Scenarios` ships `31 MB` (unreferenced `.pptx` + `.png` JPEGs + `2880×1620` `.webp`); `og-image*.png` are `876 KB`–`1.1 MB`; `hero-london.jpg` (`2048×1012`, `160 KB`) has no `width`/`height`, WebP variant, or `Cache-Control` rule. |

---

## Prioritised Findings

### P1 — Critical (Broken UX, Severe Accessibility / Contrast Failures, Crisis-Flow Blockers)

#### P1-1: Unlayered base CSS in `global.css` overrides Tailwind v4 utilities site-wide
- **File path(s):** `src/styles/global.css` (lines 308–492, 699–702)
- **Problem:** Tailwind CSS v4 places all utility classes inside `@layer utilities`. `src/styles/global.css` declares unlayered element and component rules (`h1`–`h4`, `a`, `img`, `*`, `.container`, `.card`, `.btn`). Per the CSS Cascade specification, unlayered styles beat `@layer utilities` regardless of specificity. As a result:
  - `h1`–`h4` font sizes and weights (`h2 { font-size: 2.25rem }`, `h3 { font-size: 1.75rem }`, `h4 { font-size: 1.5rem }` at `>=1024px`) override Tailwind classes such as `text-xs`, `text-sm`, `text-base`, `text-lg`, `font-sans` (e.g., `SiteSearch` category headings `<h3>` render at `22–28px` serif instead of `12px` sans; `Footer` `<h4>` headings render at `24px`; `statistics.astro` `<h2>Sources & Methodology</h2>` renders at `36px` serif instead of `14px` uppercase; `prevention.astro` card titles render at `28px`).
  - `a { text-decoration: none; }` overrides `underline` and `hover:underline` on every link (including CookieConsent, Footer, inline emergency/privacy links).
  - `.container` padding overrides `px-*` utilities.
- **Proposed fix:** Wrap element defaults (`html`, `body`, `h1`–`h6`, `a`, `img`, `*`) in `@layer base { ... }` and custom helper classes (`.container`, `.card`, `.btn`, `.stat-number`, `.section`) in `@layer components { ... }` so Tailwind utility overrides work as intended. Remove duplicate/conflicting `word-break` declarations between `h1` (line 325) and `h1..h6` (line 399).
- **Impact:** High — restores intended typography, heading scale, link underlines, and spacing across every page on the site.
- **Risk:** `med` (some pages relying inadvertently on unlayered heading sizes should be visually spot-checked after layering, though pages already carry explicit Tailwind classes on headings).

#### P1-2: `SiteSearch` modal trapped inside sticky `backdrop-blur` header, mounted twice, steals focus on load, and lacks a mobile close button
- **File path(s):** `src/components/HeaderMobile.tsx` (lines 101–165), `src/components/SiteSearch.tsx` (lines 65, 83–110, 198–265)
- **Problem:** Five compounding defects in global site search:
  1. `SiteSearch` renders **inside** `<header class="... backdrop-blur-md sticky top-0 z-50">`. As noted in `HeaderMobile.tsx` line 166 for the mobile menu, `backdrop-filter` creates a containing block for `position: fixed` descendants—trapping the search backdrop and modal inside the ~68px header box.
  2. `HeaderMobile.tsx` renders `<SiteSearch />` **twice** (line 130 desktop, line 143 mobile). Both mount global `Cmd/Ctrl+K` listeners, opening two stacked dialogs on shortcut press.
  3. On initial mount (`isOpen === false`), `SiteSearch`'s `useEffect` (lines 99–106) immediately calls `triggerButtonRef.current?.focus()`, **stealing keyboard focus on every page load** and bypassing the Skip to main content link.
  4. On mobile (`<768px`), the `ESC` close button has `hidden md:block` (line 261), leaving **no visible close button** in the search modal when the query is empty.
  5. `categoryColors.Data` (line 65) is `'bg-primary text-primary'` — **1:1 contrast**, rendering the Statistics icon completely invisible in both light and dark modes. In addition, the `<input>` has no `<label>`/`aria-label`, and closing on mobile does not restore focus to the mobile trigger button.
- **Proposed fix:** Lift search open state to `HeaderMobile` (or portal/render a single modal outside `<header>`), mount one search dialog and one `Cmd/Ctrl+K` listener, track previous `isOpen` with a ref so focus only restores on *closing* (not initial mount) to whichever trigger opened it, add an always-visible `size-11` Close button and `aria-label="Search site"` on the input, and change `categoryColors.Data` to `'bg-primary-muted text-primary'`.
- **Impact:** High — fixes broken modal positioning, keyboard accessibility, and mobile usability on every page.
- **Risk:** `low`

#### P1-3: Mobile header emergency CTA is icon-only (no text label) for stressed crisis users
- **File path(s):** `src/components/HeaderMobile.tsx` (lines 144–150)
- **Problem:** On `<1024px` (where most theft victims browse from a borrowed phone), the persistent emergency CTA in the top bar is a `size-11` red square containing only `<AlertTriangle />` with no visible text label. This violates `DESIGN.md` ("Never use an icon alone without a text label") and forces a panicked user to guess what a red warning icon does instead of immediately seeing "Stolen?" / "Help". Meanwhile, desktop displays `Phone Stolen?`.
- **Proposed fix:** Change the mobile header emergency link to a compact pill (`min-h-11 px-2.5 sm:px-3`) displaying `<AlertTriangle className="size-4 shrink-0" aria-hidden="true" />` + `<span>Stolen?</span>` (or `Emergency`), while keeping the wordmark clean at `375px` (`min-w-0 truncate` is already in place; verify total right-cluster width fits `375px` cleanly: `ThemeToggle` is already hidden `<400px`, leaving Search `44px` + `Stolen?` `~92px` + Menu `44px` + gaps `12px` = `192px`, leaving `~151px` for `ProtectMyMobile` at `text-base`/`text-lg`).
- **Impact:** High — makes the 1-tap emergency path unmistakably clear from every page on mobile.
- **Risk:** `low`

#### P1-4: Invisible / failing-contrast text in `news/[slug].astro` Community CTA and dark-mode article prose
- **File path(s):** `src/pages/news/[slug].astro` (lines 356–378, 514–535)
- **Problem:**
  1. Lines 356–378: Inside `<div class="... bg-foreground text-background">`, the heading uses `text-foreground` (**`1:1` — completely invisible in both light and dark modes**), the subtext uses `text-muted-foreground` (`3.17:1` light — fails AA), and the CTA link uses `bg-foreground text-background hover:bg-foreground` (blends seamlessly into the identical `bg-foreground` container with no border or hover change).
  2. Line 516: Scoped `<style>` hardcodes `.prose { color: #374151; }` and `.prose blockquote { color: #6b6459; }`. In dark mode (`bg-card` `#1d1913`), `#374151` yields **`1.70:1` contrast**, making every news article body unreadable.
- **Proposed fix:** In the Community CTA, use `text-background` for heading, `text-background/80` for body copy, and `bg-background text-foreground hover:bg-neutral-100` (with `min-h-11`) for the button. In `<style>`, replace `#374151` with `var(--color-foreground)` and `#6b6459` with `var(--color-muted-foreground)` and `#c8322b` with `var(--color-destructive)`.
- **Impact:** High — fixes completely invisible CTA copy and unreadable dark-mode articles.
- **Risk:** `low`

#### P1-5: Dark-mode semantic tokens fail WCAG 2.2 AA contrast across alerts, buttons, badges, and charts
- **File path(s):** `src/styles/global.css` (lines 157–203), `src/pages/emergency.astro` (line 133), `src/pages/the-problem.astro` (line 134), `src/components/CommunityStats.tsx` (line 87), `src/pages/[location].astro` (lines 831, 837), `src/components/DirectoryEntry.astro` (line 270)
- **Problem:** Verified contrast calculations expose systemic WCAG 2.2 AA (`4.5:1` normal text, `3.0:1` large text) failures:
  - **Dark mode missing overrides in `.dark` (`global.css`):** `--color-destructive-hover` stays `#a8271f` (`2.30:1` on `destructive-subtle` `#3a1512`, `2.48:1` on `card` `#1d1913`), `--color-warning` stays `#9a4f00` (`2.33:1` on `warning-subtle` `#362a12`), `--color-success` stays `#2f6b4f` (`2.46:1` on `success-subtle` `#16281e`), and `--color-destructive` `#d84a42` with `#fff` text is `4.22:1` (fails AA `4.5:1` for normal-sized text on buttons/alerts!).
  - **`text-destructive-foreground/70` on `bg-destructive`** (`emergency.astro` line 133, `the-problem.astro` line 134, `CommunityStats.tsx` line 87): **`3.33:1` in light mode, `2.81:1` in dark mode** — fails AA for body/caption text.
  - **`text-destructive` on dark inverted card** (`[location].astro` lines 831 & 837, `#c8322b` on `bg-foreground`+`bg-background/10` `#2d2a26`): **`2.68:1` in light mode, `3.23:1` in dark mode** — fails AA!
  - **`DirectoryEntry.astro` `.entry-site` ("Website" link)** uses `var(--color-neutral-400)` (`#a39b8d` on `#faf8f5` = **`2.60:1` light**, `#6b6459` on `#1d1913` = **`2.99:1` dark** — fails AA in both modes!).
- **Proposed fix:**
  - In `global.css` `.dark`: keep `--color-destructive` at `#c8322b` (or `#c42f28`, `>=5.3:1` with `#fff` text; or define a separate lighter text token `--color-destructive-text` / adjust `--color-destructive-hover` to `#f28b82` for text-on-dark uses while keeping hover bg dark—note `--color-destructive-hover` is currently used both as button hover bg AND as text colour on `destructive-subtle`, so check usages carefully), and override `--color-warning: #f5b95b` (`>=7:1` on `#362a12`) and `--color-success: #7bd1a6` (`>=7:1` on `#16281e`).
  - Replace `text-destructive-foreground/70` with `text-destructive-foreground/95` (`>=4.9:1` light) or solid `text-destructive-foreground`.
  - In `[location].astro` lines 831/837, style the Emergency card link with `bg-destructive text-destructive-foreground` badge/pill or `text-background` with a destructive accent border so text contrast exceeds `7:1`.
  - In `DirectoryEntry.astro`, change `.entry-site` colour from `var(--color-neutral-400)` to `var(--color-muted-foreground)` (`5.51:1` light, `6.36:1` dark) and give it `min-height: 44px` tap padding.
- **Impact:** High — resolves widespread WCAG 2.2 AA contrast failures in both light and dark themes.
- **Risk:** `low` for individual page/component fixes (`emergency`, `the-problem`, `CommunityStats`, `[location]`, `DirectoryEntry`); `med` for `.dark` `--color-destructive-hover` because it is shared between hover backgrounds and text foregrounds (audit all usages before changing that single token).

#### P1-6: Invisible keyboard focus ring inside inverted (`bg-foreground`) sections
- **File path(s):** `src/styles/global.css` (lines 699–702)
- **Problem:** `*:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }` uses `--color-primary` (`#16130f` light / `#faf8f5` dark). Inside inverted `bg-foreground` sections (`#16130f` light / `#faf8f5` dark)—which include the hero on `index`, `banks`, `mobile-providers`, `prevention`, `statistics`, `[location]`, and the CTA sections on `index`, `prevention`, `the-problem`, `[location]`—the focus outline is the **exact same colour as the background (`1:1` contrast)**! Furthermore, `mobile-providers.astro` line 135 applies `focus:outline-none` on `#provider-search`. This fails WCAG 2.2 SC 2.4.7 (Focus Visible) and SC 2.4.11/2.4.13.
- **Proposed fix:** Change `*:focus-visible` to `outline: 2px solid var(--color-ring); outline-offset: 2px;` (consistent with `DESIGN.md` line 65 `ring: "#C8322B"`, dark `#E0685F`, or a dual-ring `outline` + `box-shadow` so focus is high-contrast on light, dark, *and* red `bg-destructive` surfaces). Remove `focus:outline-none` on `#provider-search`.
- **Impact:** High — restores WCAG 2.2 AA keyboard focus visibility across every hero and inverted section.
- **Risk:** `low`

#### P1-7: Emergency page (`/emergency`) missing card borders, non-clickable `101` phone number, non-interactive stepper, broken geolocation button, and redundant FAB
- **File path(s):** `src/pages/emergency.astro` (lines 61, 143–152, 157–262, 340–363, 377, 422–486), `src/layouts/Layout.astro` (lines 180–208)
- **Problem:** On the single highest-stakes page for a theft victim:
  1. Step cards `#step-1`..`#step-5` and "After Immediate Steps" have `bg-card` with **no `border border-border`**, making them invisible paper-on-paper boxes in light mode (violating `DESIGN.md`).
  2. Step 4 (`line 242`) displays `Or call 101 for non-emergency police assistance` as **plain unlinked text** instead of a tappable `<a href="tel:101">101</a>`.
  3. The 1–5 circle strip (lines 143–152) looks like a progress/jump bar but is unlabelled, non-clickable `<div>`s—missing the chance for a stressed user to jump straight to `3. Block SIM`, `4. Police`, or `5. Banks` in one tap.
  4. The "Use my current location" button (`#tr-detect-location`, line 434) is `16px` tall AND **always fails** because `src/worker.ts` line 38 sets `Permissions-Policy: ... geolocation=()`, blocking `navigator.geolocation` site-wide.
  5. `Layout.astro` renders `#mobile-fab` ("Phone Stolen?") **on `/emergency` itself**, linking back to `/emergency`, AND when hidden (`opacity-0 translate-y-24`), it lacks `pointer-events-none` and `inert`/`tabindex="-1"`, leaving an invisible keyboard-focusable link in the tab order on every page.
  6. JSON-LD Step 6 (`emergency.astro` line 61) uses double quotes `"${SITE_URL}/emergency#wipe"` instead of template backticks, emitting literal `${SITE_URL}`.
- **Proposed fix:**
  - Add `border border-border` to step cards and "After Immediate Steps" card; fix `#helpful-yes` hover from `hover:bg-neutral-100` to `hover:bg-neutral-200`.
  - Make `101` a tappable `tel:101` link (`inline-flex items-center min-h-11 ...` or underlined bold button alongside online report).
  - Turn the 1–5 stepper into compact labelled jump links (`1 Lock`, `2 Passwords`, `3 SIM`, `4 Police`, `5 Banks`) with `min-h-11` targets scrolling to `#step-1`..`#step-5`.
  - Hide or remove `#tr-detect-location` while `Permissions-Policy` blocks geolocation (or check `navigator.permissions` and hide if denied/disallowed) so users aren't presented a guaranteed-broken button; add `role="status"` / `role="alert"` on `#tr-success` and `#tr-error`, stack the form footer on mobile, and raise inputs/submit button to `min-h-11`.
  - In `Layout.astro`, do not render `#mobile-fab` when `resolvedPath === '/emergency'`, add `pointer-events-none` and `inert` (toggled in JS) when hidden, add `aria-hidden="true"` to its `<svg>`, and offset `bottom-[calc(1.5rem+env(safe-area-inset-bottom))]`.
  - Fix line 61 backtick syntax in JSON-LD.
- **Impact:** High — directly improves crisis task completion, keyboard accessibility, and visual clarity on the site's core emergency page.
- **Risk:** `low`

#### P1-8: `html, body { overflow-x: hidden }` breaks `position: sticky` across the site
- **File path(s):** `src/styles/global.css` (lines 308–316)
- **Problem:** Setting `overflow-x: hidden` on both `html` and `body` causes browsers to compute `overflow-y: auto` on `body`, creating a scroll container that **breaks `position: sticky`** on `<header class="sticky top-0">` (`HeaderMobile.tsx`) and on the sticky submit bar in `SecurityCheckup.tsx` (line 377).
- **Proposed fix:** Replace `overflow-x: hidden` with `overflow-x: clip` on `html` and `body` (supported in all modern browsers; prevents horizontal overflow without creating a scroll container, keeping `position: sticky` working).
- **Impact:** High — ensures the sticky header (and its 1-tap emergency button) actually stays pinned while scrolling on every page.
- **Risk:** `low`

#### P1-9: `print` stylesheet hides all scroll-animated sections (`[class*="animate-"] { display: none !important }`)
- **File path(s):** `src/styles/global.css` (line 970)
- **Problem:** `@media print` sets `[class*="animate-"] { display: none !important; }` to hide pulsing decorative elements, which also matches `.animate-on-scroll`, `.animate-on-scroll-scale`, and `.animate-fade-in`. Any section using those classes disappears completely when printed. Additionally, `.animate-on-scroll { opacity: 0; }` hides content permanently if JS fails or before hydration on `AnimatedNewsSection` and `AnimatedResources`.
- **Proposed fix:** Restrict the print selector to `.animate-pulse, .animate-bounce, .animate-spin` instead of `[class*="animate-"]`, and force `.animate-on-scroll, .animate-on-scroll-scale { opacity: 1 !important; transform: none !important; }` in `@media print` and `@media (prefers-reduced-motion: reduce)`.
- **Impact:** High — prevents blank sections in printed guides and ensures content visibility for reduced-motion / slow-JS users.
- **Risk:** `low`

#### P1-10: `[location].astro` lacks an above-the-fold emergency CTA and interactive links in the "If stolen" card
- **File path(s):** `src/pages/[location].astro` (lines 575–660, 761–786)
- **Problem:** Location pages (`/london`, `/westminster`, `/manchester`, etc.) are primary SEO landing pages for someone searching "phone stolen in London/Westminster". Yet the hero contains **no emergency CTA**, and the "If stolen" card (lines 647–659) renders static, unlinked bullet text ("Lock/erase immediately", "Block SIM with carrier", "Report to {policeForce}"). The user must scroll past 4 full sections to the bottom of the page to reach `/emergency`. Additionally, `tel:999` and `tel:101` (lines 764, 768) are `20px`-tall bare links, and "Report Online" (line 782) is `36px` tall.
- **Proposed fix:** Add a prominent `Phone stolen? Act now` CTA (`min-h-11`, `bg-destructive text-destructive-foreground`) in the hero action bar (alongside a `Prevention guide` link), link the "If stolen" card items to `/emergency`, `/mobile-providers`, and `#report-police`, and make `tel:999`, `tel:101`, and `Report Online` `min-h-11` buttons. *(Do not alter any Westminster statistics or figures.)*
- **Impact:** High — gives theft victims landing on city/borough pages a 1-tap emergency path above the fold.
- **Risk:** `low`

---

### P2 — High / Medium Priority (Touch Targets, Landmarks/ARIA, Dark-Mode Charts, Double-Fetching, Assets)

#### P2-1: Widespread touch targets under `44px` across navigation, CTAs, filters, and forms
- **File path(s):**
  - `src/styles/global.css` (line 851: `.touch-target` set to `40px` instead of `44px`, and only inside `@media (pointer: coarse)`)
  - `src/pages/index.astro` (lines 86, 93 hero CTAs `py-2`; lines 108–113 quick links with zero vertical padding)
  - `src/components/Footer.astro` (lines 20, 36–181, 190 — all footer links `~20px` tall)
  - `src/components/HeaderMobile.tsx` (lines 117–137 desktop nav links & emergency CTA `py-2` `~32–36px`)
  - `src/pages/mobile-providers.astro` (lines 135, 147 — `.network-filter` buttons `py-1.5 text-xs` `~28px`, search input `py-2` `~38px`)
  - `src/pages/banks.astro` (line 168 — search input `py-2` `~38px`)
  - `src/pages/prevention.astro` (lines 77, 82, 311 — hero & bottom CTAs `py-2 text-xs` `~32px`)
  - `src/components/StatShareGrid.tsx` (line 66 — `Share` button `text-xs` with zero padding `~16px`)
  - `src/components/dashboard/TrendsChart.tsx` (lines 83–98 toggle buttons `py-1 text-xs` `~24px`) & `src/components/dashboard/ChartDataTable.tsx` (line 17 `<summary>` `~16px`) & `src/components/StatisticsDashboard.tsx` (line 111 CSV button `~32px`)
  - `src/components/AnimatedNewsSection.tsx` (line 106 mobile "View All News" `~20px`)
  - `src/components/CommunityVoting.tsx` (lines 164–169 Back/Next/Submit `py-2` `~40px`)
- **Problem:** `DESIGN.md` sets `44px` as a hard minimum touch target. Across mobile (`375px`), primary CTAs, filter pills, footer links, share buttons, and form controls fall between `16px` and `38px`, causing mis-taps—especially for stressed users on the move.
- **Proposed fix:** Update `.touch-target` in `global.css` to `min-height: 44px; min-width: 44px;` unconditionally (or `min-h-11` via Tailwind), and add `min-h-11` / adequate vertical padding (`py-2.5`–`py-3`) to all interactive buttons, links, filter tabs, and inputs listed above.
- **Impact:** High — eliminates mobile tap-target friction site-wide.
- **Risk:** `low`

#### P2-2: Heading hierarchy skips (`h1→h3`, `h2→h4`) and missing ARIA state/live regions
- **File path(s):**
  - `src/components/Footer.astro` (line 11 `<h2>` → lines 30, 69, 96, 141 `<h4>`, skipping `<h3>`)
  - `src/pages/banks.astro` & `src/pages/mobile-providers.astro` (`<h1>` → `DirectoryEntry` `<h3>` and Important Notes `<h3>`, no `<h2>` on page; filter buttons lack `aria-pressed`; no `aria-live="polite"` result count)
  - `src/pages/emergency.astro` (line 341 `<h2>` → lines 344–359 `<h4>`, skipping `<h3>`)
  - `src/pages/prevention.astro` (lines 198, 263, 307 use `<h3>` for top-level sibling sections)
  - `src/pages/statistics.astro` (lines 253, 268 use `<h3>` for top-level sibling sections)
  - `src/pages/theft-map.astro` (lines 128, 153 use `<h3>` without a preceding `<h2>` when `recentReports` is empty; line 76 puts `role="img"` on an interactive Leaflet map container, hiding map buttons/links from screen readers!)
  - `src/pages/news.astro` (lines 199–210 missing initial `aria-pressed`; `#article-count` missing `aria-live="polite"`; line 284 `<h3>` in sibling section)
  - `src/components/HeaderMobile.tsx` (line 178 mobile drawer lacks `role="dialog"`, `aria-modal="true"`, `aria-label="Navigation menu"`)
  - `src/components/CookieConsent.astro` (line 2 lacks `role="region"` and `aria-label="Cookie notice"`)
- **Proposed fix:** Fix heading levels so every page follows a strict `h1 → h2 → h3` outline (in `Footer.astro`, change wordmark `<h2>` to `<p>` and column headings `<h4>` to `<h2>` or `<h3>`; add `<h2 class="sr-only">` or visible `<h2>` before directory lists; promote sibling `<h3>` sections to `<h2>`). Change `#theft-map` from `role="img"` to `role="region"`. Add `aria-pressed` and `aria-live="polite"` to filter controls and result counts. Add dialog semantics to `#mobile-menu` and region semantics to `CookieConsent`.
- **Impact:** Medium-High — resolves WCAG 2.2 SC 1.3.1 (Info and Relationships) and SC 4.1.2 (Name, Role, Value) violations across every key page.
- **Risk:** `low`

#### P2-3: Mobile menu drawer nav clips behind absolute footer and uses `100vh` + undefined `bg-neutral-50`
- **File path(s):** `src/components/HeaderMobile.tsx` (lines 181, 202, 222–249)
- **Problem:** `#mobile-menu` uses `style={{ maxHeight: 'calc(100vh - 220px)' }}` on `<nav>` plus an `absolute bottom-0` footer. Because the menu header (`~76px`), two CTA buttons (`~144px`), and footer (`~50px`) total `~270px`, the last links (`Product Recommendations`, `Resources`) scroll behind the footer and are partially obscured on shorter screens (and `100vh` overflows behind mobile browser toolbars). Also, `bg-neutral-50` is only defined under `.dark` in `global.css`, falling back to cool Tailwind grey in light mode instead of warm `bg-neutral`.
- **Proposed fix:** Make `#mobile-menu` a `flex flex-col h-dvh` container, replace `style={{ maxHeight: ... }}` with `flex-1 min-h-0 overflow-y-auto`, make the footer a normal flow `shrink-0` element (with `pb-[calc(1rem+env(safe-area-inset-bottom))]`), and replace `bg-neutral-50` with `bg-neutral`.
- **Impact:** Medium — prevents clipped mobile nav links on small phones (`375×667`).
- **Risk:** `low`

#### P2-4: Chart.js colours and Leaflet popups break in dark mode
- **File path(s):** `src/lib/chartPalette.ts`, `src/components/dashboard/LocationsChart.tsx` (line 55), `src/components/dashboard/SeasonalChart.tsx` (line 30), `src/components/TheftTrendsChart.tsx` (lines 40–56), `src/pages/theft-map.astro` (lines 311–348)
- **Problem:**
  1. `CHART_SERIES_COLORS[0]` is hardcoded `'#16130f'` (ink). On dark mode's `#1d1913` card, the primary chart series has **`1.06:1` contrast (invisible)**.
  2. `LocationsChart.tsx` hardcodes y-axis tick colour `'#374151'` (**`1.70:1` on dark card — unreadable**), and `CHART_GRID` / `CHART_TOOLTIP_BASE` are hardcoded light colours.
  3. On `theft-map.astro`, Leaflet renders popups with a white background (`.leaflet-popup-content-wrapper`), while popup text uses `text-primary` and `text-muted-foreground`. In dark mode, `text-primary` flips to `#faf8f5`—making theft counts **white-on-white (`1.05:1`)** inside the popup!
- **Proposed fix:** In `theft-map.astro`, style `.leaflet-popup-content-wrapper` and `.leaflet-popup-tip` using `background: var(--color-card); color: var(--color-foreground);` (or keep popup text explicitly ink). In Chart.js components, read computed CSS variables (`--color-foreground`, `--color-muted-foreground`, `--color-border`, `--color-card`) at chart build time and re-render on `.dark` class mutation (`MutationObserver`), replacing hardcoded `#374151`/`#16130f`/`#f59e0b`.
- **Impact:** Medium-High — makes Statistics charts and Theft Map popups readable in dark mode.
- **Risk:** `low` for `theft-map.astro` popup CSS; `med` for reactive dark-mode Chart.js theme syncing across 6 chart components.

#### P2-5: Unnecessary SSR + client double-fetching on `index.astro`, `statistics.astro`, and `theft-map.astro`
- **File path(s):** `src/pages/index.astro` (lines 40–44, 158–164), `src/components/TheftTrendsChart.tsx` (lines 161–190), `src/pages/statistics.astro` (lines 25–39, 119), `src/pages/theft-map.astro` (lines 11–28, 55–72, 252–292)
- **Problem:**
  - `index.astro` blocks SSR TTFB fetching `getMonthlyTrends(6, ...)` from Convex solely to check `trendsData.data.length > 0`, then renders `<TheftTrendsChart client:visible />` *without* passing `trendsData`—causing the browser to fetch the exact same query again while showing a skeleton.
  - `theft-map.astro` SSR-fetches `theftReports:list`, yet leaves all 4 top stat tiles as `-` until client JS re-fetches `theftReports:list` a second time.
  - `statistics.astro` SSR-fetches `getTheftStats()` and then `StatisticsDashboard` fetches `getTheftStats()` again via `useDashboardData`.
- **Proposed fix:** Pass `initialData={trendsData}` into `TheftTrendsChart` so it skips the redundant client fetch and renders immediately when visible. On `theft-map.astro`, compute and render the 4 stat tile values from the already-fetched SSR `reports` array (no `-` flash, works without JS) and pass serialized reports or skip re-fetching them. Pass `initialStats` into `StatisticsDashboard`.
- **Impact:** High — reduces TTFB waste, eliminates double Convex calls, and removes `-` / skeleton flashes.
- **Risk:** `low` (for passing `initialData` to `TheftTrendsChart` and SSR-populating `theft-map` stats).

#### P2-6: Unnecessary React hydration for static homepage sections (`AnimatedNewsSection`, `AnimatedResources`)
- **File path(s):** `src/pages/index.astro` (lines 12–13, 116, 166), `src/components/AnimatedNewsSection.tsx`, `src/components/AnimatedResources.tsx`
- **Problem:** Both components are static lists of links hydrated as React islands (`client:visible`) solely to trigger an `IntersectionObserver` `.is-visible` fade-in. This ships React component code + 13 `lucide-react` icons to the client, delays painting those sections until JS hydrates (`opacity: 0` initially), and leaves `AnimatedResources` cards borderless (`border-transparent` + broken `hover: transition` class).
- **Proposed fix:** Convert `AnimatedNewsSection` and `AnimatedResources` to zero-JS Astro components (`.astro`) with proper `border border-border` cards, removing two React islands from the homepage.
- **Impact:** Medium-High — cuts homepage client JS, eliminates `opacity: 0` hydration flash, and fixes missing card borders.
- **Risk:** `low`

#### P2-7: Font payload bloat (`Newsreader opsz` = `129 KB`) and missing font preloads
- **File path(s):** `src/layouts/Layout.astro` (lines 4–5)
- **Problem:** `Layout.astro` imports `@fontsource-variable/newsreader/opsz.css`, whose Latin variable font (`newsreader-latin-opsz-normal.woff2`) is **`129 KB`** — more than double the weight-only variable font (`newsreader-latin-wght-normal.woff2` = **`57 KB`**). Combined with `archivo-latin-wght-normal.woff2` (`35 KB`), every first visit downloads `164 KB` of WOFF2 with no `<link rel="preload">` for critical fonts, delaying LCP text rendering on mobile 3G/4G connections.
- **Proposed fix:** Switch line 5 from `@fontsource-variable/newsreader/opsz.css` to `@fontsource-variable/newsreader` (saving **`72 KB`** on every initial load while retaining full `200–800` weight range; Newsreader already renders cleanly at default optical size). Optionally add `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the Latin WOFF2 files via Vite `?url` imports.
- **Impact:** Medium-High — `72 KB` (44%) font payload reduction on every first-time page load.
- **Risk:** `low`

#### P2-8: Oversized images, missing `width`/`height` attributes, unreferenced `31 MB` assets, and missing image caching
- **File path(s):** `src/pages/index.astro` (lines 68–76), `src/components/ScenarioCarousel.tsx` (line 93), `src/pages/news/[slug].astro` (lines 245, 452), `public/images/hero-london.jpg`, `public/og-image*.png`, `public/Scenarios/`, `public/_headers`
- **Problem:**
  1. `public/images/hero-london.jpg` is `2048×1012` (`160 KB` JPEG) served identically to `375px` mobile screens with no `width`/`height` attributes, no WebP variant, and **no `Cache-Control` header** in `public/_headers`.
  2. `ScenarioCarousel.tsx` `<img src={src} ... loading="lazy">` lacks `width="2880" height="1620"` (or `aspect-[16/9]`), causing CLS as slides load; moreover, the first slide should use `loading="eager"` when above the fold on `/slides/[id]`. Every slide `.webp` is `2880×1620` (`98–281 KB` each — 2–4× larger than needed for web).
  3. `public/Scenarios/` is **`31 MB`** because it bundles unreferenced `.pptx` decks (`~900 KB` each) and unreferenced `.png` files (actually JPEGs misnamed `.png`, `270–632 KB` each) alongside the `.webp` files actually served by `src/data/scenarios.ts`.
  4. `public/og-image.png` (`876 KB`) and `public/og-image-square.png` (`1.1 MB`) exceed WhatsApp's ~300–600 KB thumbnail limit (likely causing broken previews when users share links via WhatsApp).
- **Proposed fix:**
  - Add `width="2048" height="1012"` to `index.astro` hero `<img>`, add `aspect-[16/9]` + `width="2880" height="1620"` (and `loading={idx === 0 ? 'eager' : 'lazy'}`) to `ScenarioCarousel.tsx`, and add `/images/*` cache rule to `public/_headers`.
  - Separately (medium risk / asset pipeline): generate responsive WebP hero (`800w`/`1600w`), resize scenario `.webp` slides to `1440×810`, compress `og-image*.png` under `250 KB`, and move unreferenced `.pptx` / duplicate `.png` files out of `public/`.
- **Impact:** Medium-High — faster LCP on mobile, zero carousel CLS, better WhatsApp link previews, and smaller Cloudflare asset bundle.
- **Risk:** `low` for `width`/`height`/aspect/`loading` attributes and `public/_headers`; `med` for bulk asset re-encoding/deletion.

#### P2-9: Mobile readability & overflow bugs on `statistics.astro`, `prevention.astro`, and `[location].astro`
- **File path(s):** `src/pages/statistics.astro` (lines 137–150, 229, 284), `src/pages/prevention.astro` (lines 73, 101, 128–136, 153–161, 175–183, 201–289), `src/pages/[location].astro` (lines 627–657, 673, 680–685, 690, 717–739)
- **Problem:**
  1. `statistics.astro` lines 137–150: At `375px`, each of the 7 year-by-year bars is only `~39px` wide, yet 5-digit values (`91,481`, `55,820`, `71,391`) are formatted at full width while only `>=100,000` abbreviates to `117K`—causing bar labels to collide or wrap on narrow phones.
  2. `statistics.astro` line 229: City comparison YoY changes are **always** styled `text-destructive` (alert red), even when theft *fell* (`-26%`, `-21%`), visually contradicting the good news.
  3. `statistics.astro` line 284: "Protection Products" card has `bg-neutral-100 ... hover:bg-neutral-100` (no hover change).
  4. `prevention.astro` and `[location].astro` set primary instructional copy and steps at `text-xs sm:text-sm` (`12px` on mobile), below `DESIGN.md`'s `1rem`/`0.875rem` body scale and tiring to read on mobile.
  5. `[location].astro` lines 680–685 give `High` and `Medium` risk badges identical classes (`bg-foreground text-background`), losing visual differentiation.
- **Proposed fix:** Abbreviate `<100k` bar labels on mobile (`sm:hidden` `91K` / `hidden sm:inline` `91,481`), colour negative YoY changes `text-success` and positive changes `text-destructive` (pure display logic; do not touch data values), fix `hover:bg-neutral-200`, bump mobile instructional body copy from `text-xs sm:text-sm` to `text-sm sm:text-base`, and differentiate `Medium` risk badges (`bg-neutral-200 text-foreground`).
- **Impact:** Medium — fixes crowded mobile chart labels, misleading red trend badges, and tiny mobile body text.
- **Risk:** `low`

#### P2-10: `theft-map.astro` render/CDN issues, borderless cards, and missing JS SRI
- **File path(s):** `src/pages/theft-map.astro` (lines 56–76, 184–197, 224)
- **Problem:**
  1. The 4 stat cards and map container (`bg-card`) have no `border border-border`, disappearing against the `bg-background` paper surface.
  2. Leaflet CSS `<link>` is placed at line 184 (near the end of `<body>` instead of `<head>`), and `leaflet.js` is dynamically loaded from `unpkg.com` without a Subresource Integrity (`integrity` + `crossOrigin`) attribute (unlike the CSS link right above it).
- **Proposed fix:** Add `border border-border` to the 4 stat cards and map container, add SRI `integrity` and `crossOrigin = ''` to the dynamically created Leaflet `<script>` tag, and move Leaflet CSS preloading or keep it scoped cleanly. (Longer term: bundle Leaflet as a dependency to remove `unpkg.com` runtime SPOF and tighten CSP.)
- **Impact:** Medium — restores visual structure, prevents FOUC, and closes an integrity gap on third-party JS.
- **Risk:** `low`

#### P2-11: `CommunityVoting.tsx` broken step 6 flow for non-victims + missing form/progress ARIA
- **File path(s):** `src/components/CommunityVoting.tsx` (lines 142–172), `src/components/OptionGrid.tsx` (lines 26–44), `src/pages/community-experiences.astro` (line 43)
- **Problem:**
  1. When a user selects "No, never had a phone stolen" or "Someone I know" on Step 1, clicking Next jumps to Step 5 (Security measures). On Step 5, `currentStep < 6` shows **Next →** instead of **Submit Anonymously**, advancing to Step 6 whose `showWhen` returns `false`—rendering an **empty blank card with a disabled Next button** so non-victims can never submit!
  2. Progress bar lacks `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`. `OptionGrid` buttons lack `type="button"` and `aria-pressed`. The wrapper card in `community-experiences.astro` lacks full borders (`border-t-4` only).
- **Proposed fix:** Show the Submit button on Step 5 when `formData.had_phone_stolen !== 'yes'` (and update step counter `2 of 2` instead of `5 of 6`), add `role="progressbar"` attributes, add `type="button"` and `aria-pressed={isSelected(option.value)}` to `OptionGrid`, and add `border border-border` to the form card.
- **Impact:** Medium-High — unblocks a dead-end survey flow for non-victim respondents.
- **Risk:** `low`

---

### P3 — Low Priority / Polish

#### P3-1: Desktop & mobile navigation discoverability and `aria-current="page"`
- **File path(s):** `src/components/HeaderMobile.tsx` (lines 24–43, 115–125, 227–241), `src/components/Footer.astro` (lines 68–138), `src/components/SiteSearch.tsx` (lines 14–60)
- **Problem:**
  - Desktop nav has only 4 links (`The Problem`, `Statistics`, `Prevention`, `News`)—omitting `Banks`, `Mobile Providers`, `Theft Map`, and `Resources` (despite the comment claiming everything is reachable via Resources).
  - `/theft-map` is absent from desktop nav, mobile nav, footer, *and* `SiteSearch` data.
  - Neither desktop nor mobile nav marks the active route with `aria-current="page"`.
- **Proposed fix:** Pass `currentPath={Astro.url.pathname}` into `HeaderMobile` to set `aria-current="page"` and active styling; add `/theft-map` to `SiteSearch`, mobile menu, and Footer; consider adding `Banks & SIMs` or `Resources` to desktop nav if editorial budget permits.
- **Impact:** Low-Medium — improves wayfinding and screen-reader orientation.
- **Risk:** `low`

#### P3-2: `ScenarioCarousel.tsx` polish (missing `.no-scrollbar`, dead dots, share menu ARIA & X icon)
- **File path(s):** `src/components/ScenarioCarousel.tsx` (lines 16–21, 86, 108–180)
- **Problem:**
  - `no-scrollbar` class (line 86) is undefined in `global.css`.
  - Slide indicator dots (lines 176–180) never update to show the active slide.
  - Share dropdown lacks `aria-expanded`, `aria-haspopup="menu"`, Escape/outside-click dismissal, uses `lucide-react`'s close `X` icon for "Post on X", uses `alert()` fallback for clipboard failure, and menu items (`py-2` `~36px`) are below `44px`.
  - `scrollBy` always uses `behavior: "smooth"` even when `prefers-reduced-motion: reduce` is enabled.
- **Proposed fix:** Define `.no-scrollbar` in `global.css`, track active slide index via scroll listener to highlight the active dot, respect `matchMedia('(prefers-reduced-motion: reduce)')`, add `aria-expanded` + Escape/outside-click handlers to the share menu, raise menu item height to `min-h-11`, and replace the Lucide `X` icon with the X brand SVG path (matching `news/[slug].astro`).
- **Impact:** Low-Medium — cleaner slide deck usability and accessibility.
- **Risk:** `low`

#### P3-3: Miscellaneous HTML/CSS/token hygiene
- **File path(s):**
  - `src/layouts/Layout.astro` (line 83): `<html lang="en">` should be `<html lang="en-GB">` to match `hreflang="en-GB"` and UK spelling/locale.
  - `src/pages/mobile-providers.astro` (line 117): `text-foreground-subtle` is an undefined token; replace with `text-background/75`.
  - `src/pages/the-problem.astro` (line 86): `bg-destructive text-background` should be `bg-destructive text-destructive-foreground`; line 309 `hover:bg-destructive` should be `hover:bg-destructive-hover`; lines 241 & 250 cards lack `border border-border`.
  - `src/pages/news/[slug].astro` (line 404): hardcoded Facebook hex `hover:bg-[#1877F2] hover:text-white` violates `DESIGN.md`; line 445 related cards link directly to external URLs without an external-link indicator.
  - `src/pages/news.astro` (lines 218, 249, 321–331): `#article-count` excludes `featuredPost` on SSR (`remainingEntries.length`) but includes `featuredPost` after any filter click.
  - `src/components/SecurityCheckup.tsx` (lines 220, 249, 321, 339): cards missing `border border-border`; Yes/No buttons missing `aria-pressed`; progress bar missing `role="progressbar"`; line 198 uses `alert()`.
  - `src/components/Footer.astro` & `src/layouts/Layout.astro` & pages: decorative Lucide SVGs alongside text lack `aria-hidden="true"`.
  - `src/pages/index.astro` (line 148) & `src/pages/prevention.astro` (lines 308–309): `text-neutral-400` inside `bg-foreground` sections violates `DESIGN.md` preference for `text-background/75`.
- **Proposed fix:** Apply targeted class/attribute cleanups in each file.
- **Impact:** Low — improves consistency with `DESIGN.md` and eliminates minor edge-case bugs.
- **Risk:** `low`

---

## Out of Scope / Deferred (Do Not Touch — Owned by Another Team, Narrowed Scope, or Restricted Config)

The following items were observed during the audit and are intentionally **deferred / excluded from Phase 2**:

1. **Files with active PRs from another team (not edited):**
   - `src/pages/banks.astro`, `src/pages/mobile-providers.astro`, `src/data/banks.ts`, `src/data/mobileProviders.ts` (including hardcoded `'Available 24/7'` helpline hours, `h1→h3` skip, `aria-pressed` / `aria-live`, `min-h-11` on network filter tabs/search inputs, `focus:outline-none`, and `text-foreground-subtle`).
   - `src/components/DirectoryEntry.astro` (`.entry-site` contrast `var(--color-neutral-400)` and tap target padding).
   - `src/pages/[location].astro`, `src/data/cityComparison.ts`, `src/data/hotspots.ts` (Westminster figures, above-the-fold emergency CTA, linked "If stolen" bullets, `tel:999`/`tel:101` tap targets, bottom emergency CTA contrast, and Medium risk badge differentiation).
   - `src/lib/news/judge.ts` (not audited or edited).
2. **Deferred architectural / medium-risk / out-of-narrow-scope items:**
   - Full unlayering of `h1`–`h4`, `a`, and `.container` rules into `@layer base` / `@layer components` in `src/styles/global.css` (`P1-1`, medium risk to typography cascade across all pages).
   - Converting `AnimatedNewsSection.tsx` and `AnimatedResources.tsx` to `.astro` (`P2-6`).
   - Passing SSR `initialData` into `TheftTrendsChart.tsx` (`P2-5`).
   - Adding SRI hashes to dynamically loaded `leaflet.js` (`P2-10`) or self-hosting Leaflet (`src/worker.ts` CSP).
   - Fixing `CommunityVoting.tsx` Step 5→6 flow logic (`P2-11`).
   - `src/pages/statistics.astro` mobile bar-label abbreviation, YoY change colour logic, and chart dark-mode theme syncing (`P2-4`, `P2-9`).
   - Removing `#tr-detect-location` geolocation button on `/emergency` (noted as blocked by `Permissions-Policy: geolocation=()` in `src/worker.ts`).
   - Bulk image re-encoding / removing unused `public/Scenarios/*` `.pptx`/`.png` files (`31 MB`) and `og-image*.png` (`1.1 MB`), and `/images/*` cache rules in `public/_headers` (`P2-8`).
   - Dark-mode `--color-destructive-hover` split (shared between hover bg and text foreground).
   - `src/worker.ts`, `wrangler.jsonc`, `.github/**`, `convex/**`, `package.json` dependencies, `pnpm-lock.yaml`, and `CHANGELOG.md`.

---

## Phase 2 Plan & Implementation Record (v1.1.0)

### Implemented in Phase 2

1. **Global styles (`src/styles/global.css`):**
   - Replaced `overflow-x: hidden` with `overflow-x: clip` on `html` and `body` to restore `position: sticky`.
   - Updated `*:focus-visible` to `2px solid var(--color-ring)` so keyboard focus is visible on both light and inverted `bg-foreground` sections.
   - Updated `.touch-target` to `min-height: 44px; min-width: 44px;` unconditionally.
   - Fixed `@media print` to avoid hiding `.animate-on-scroll` sections (`.animate-pulse, .animate-bounce, .animate-spin` only) and forced `.animate-on-scroll` / `.animate-on-scroll-scale` visible in `@media print` and `@media (prefers-reduced-motion: reduce)`.
   - Added dark-mode `.dark` overrides for `--color-warning` (`#f5b95b`) and `--color-success` (`#7bd1a6`).

2. **Header, mobile menu, and global search (`src/components/HeaderMobile.tsx`, `src/components/SiteSearch.tsx`):**
   - Added visible `'Stolen?'` label (`min-h-11`) to the mobile header emergency CTA.
   - Lifted `SiteSearch` to a single controlled modal rendered **outside** `<header class="backdrop-blur-md">`, preventing trapped `fixed` positioning, duplicate `Cmd+K` listeners, and focus stealing on initial mount.
   - Added an always-visible `size-11` Close button on mobile, `aria-label` on the search input, `/theft-map` in search results and mobile nav, and fixed `categoryColors.Data` (`bg-primary text-primary` → `bg-primary-muted text-primary`).
   - Upgraded `#mobile-menu` to `role="dialog" aria-modal="true" aria-label="Navigation menu"` with `flex flex-col h-dvh`, `flex-1 overflow-y-auto`, normal-flow safe-area footer, and warm `bg-neutral` surfaces; raised desktop nav/CTA tap targets to `min-h-11`.

3. **Layout & cookie notice (`src/layouts/Layout.astro`, `src/components/CookieConsent.astro`):**
   - Switched `@fontsource-variable/newsreader/opsz.css` to `@fontsource-variable/newsreader` (`-72 KB` WOFF2 on first load).
   - Updated `<html lang="en-GB">`.
   - Omitted `#mobile-fab` on `/emergency`, added `inert` + `pointer-events-none` toggling when hidden off-screen, `aria-hidden="true"` on its icon, `min-h-11`, and `env(safe-area-inset-bottom)` offset.
   - Added `role="region" aria-label="Cookie notice"` to `CookieConsent.astro`.

4. **Emergency guide (`src/pages/emergency.astro`):**
   - Added `border border-border` and `scroll-mt-24` to step cards (`#step-1`–`#step-5`) and "After Immediate Steps".
   - Converted the 1–5 circle strip into tappable quick-jump links (`1 Lock`, `2 Passwords`, `3 SIM`, `4 Police`, `5 Banks`, `min-h-11`).
   - Added tappable `tel:101` button and inline `tel:101` link in Step 4.
   - Fixed hero subtext contrast (`text-destructive-foreground/95`), heading hierarchy (`h3` under "After Immediate Steps", `h2` on micro-survey), `#helpful-yes` hover state, JSON-LD backtick template bug, report-form `min-h-11` inputs/submit + stacked mobile footer + `role="status"` / `role="alert"`. (Geolocation button left intact per narrowing rules; noted in Deferred.)

5. **Article detail, problem, and community stats contrast (`src/pages/news/[slug].astro`, `src/pages/the-problem.astro`, `src/components/CommunityStats.tsx`):**
   - Fixed invisible `text-foreground` on `bg-foreground` Community CTA and hardcoded `.prose` dark-mode colours in `news/[slug].astro`.
   - Fixed `text-destructive-foreground/70` contrast in `the-problem.astro` and `CommunityStats.tsx`, plus `the-problem.astro` destructive badge token, hover state, card borders, and `min-h-11` CTAs.

6. **Footer, prevention, theft map, news, homepage, and carousel:**
   - `src/components/Footer.astro`: fixed `h2→h4` skip (wordmark `<p>`, columns `<h2>` with scoped sans sizing), added `aria-hidden="true"` on decorative icons, raised link tap targets (`min-h-11`), and added `/theft-map`.
   - `src/pages/prevention.astro`: fixed top-level section `<h2>`/`<h3>` hierarchy, raised CTAs to `min-h-11`, bumped mobile body copy from `text-xs` to `text-sm`, and fixed inverted CTA muted text token.
   - `src/pages/theft-map.astro`: added `border border-border` to stat cards and map container, changed `#theft-map` `role="img"` → `role="region"`, fixed `<h2>` info card headings, and added dark-mode Leaflet popup CSS.
   - `src/pages/news.astro`: added `type="button"` and initial `aria-pressed` on filter buttons, `aria-live="polite"` on `#article-count` (matching `#news-grid` count), and fixed colophon `<h2>` & RSS link target size.
   - `src/pages/index.astro`: added `width="2048" height="1012"` on hero `<img>`, raised hero CTAs and quick-links nav to `min-h-11`, and fixed inverted card subtext token.
   - `src/components/ScenarioCarousel.tsx`: added `width={2880} height={1620}`, `aspect-[16/9]`, and `loading={idx === 0 ? "eager" : "lazy"}`.

7. **Versioning & docs:**
   - Bumped `package.json` `"version"` to `"1.1.0"`.
   - Added plain-English `## [1.1.0] - 2026-11-28` release notes to `cliff.toml` (without touching `CHANGELOG.md`).
   - Updated `DESIGN.md` and `README.md` to document the v1.1.0 UI/UX & emergency-navigation improvements.

### Deferred from Original Phase 2 Plan
- All edits to `banks.astro`, `mobile-providers.astro`, `[location].astro`, `DirectoryEntry.astro`, `public/_headers`, and `statistics.astro` (open PRs / narrowing rules).
- `global.css` `@layer base` unlayering (`P1-1`), `AnimatedNewsSection`/`AnimatedResources` Astro conversion, `TheftTrendsChart` `initialData`, Leaflet JS SRI, `CommunityVoting` step logic, geolocation button removal, and asset re-encoding.
