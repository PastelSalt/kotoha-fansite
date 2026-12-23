# Plan: `kotoha-v3` Visual Hierarchy Overhaul & Experimental Redesign

**Date:** 2026-12-05  
**Base Branch:** `kotoha-v2` (React 19 + Vite 6 MPA + Express 4 + Neon PostgreSQL)  
**Experiment Branch:** `kotoha-v3-experiment` (branched cleanly from `kotoha-v2` so the 1:1 `kotoha-v2` build stays preserved for A/B comparison)  
**Input Audit:** [VISUAL_AUDIT_V2.md](file:///c:/Users/Moeko/Documents/MoekoWorks/kotoha-fansite/docs/VISUAL_AUDIT_V2.md)

---

## 1. Goal, Design Vision & Non-Negotiable Constraints

### Problem Statement
In `kotoha-v2`, every UI block sits inside nearly identical `.paper` cards on top of dense background illustrations. While playful, it creates flat visual priority on key screens:
- At `1366×768`, hero cards cover most of Kotoha's illustration while `.home-badge`, `.scroll-cue`, and `PICK UP!` compete visually for the center axis.
- Nested scrollable panes (`.news-list`, `.sleeves`, `.timeline`) trap content inside inner scrollbars on desktop and trigger premature CSS scroll-driven fades ("ghost cards") near viewport edges.
- Admin analytics (`dashboard`) stacks every breakdown card sequentially into a ~4,000px vertical scroll, and mobile renders 5 tiles into a 2-column grid leaving an orphan card.

### Core Vision: **"Clover Editorial Zine"**
Shift from uniform scrapbook cards to a strict **4-tier visual hierarchy** so every viewport has **one unmistakable Hero Focal Point**, clear breathing room around Kotoha's artwork, and progressive secondary details:

| Tier | Role | Surface Treatment | Contrast & Scale Rules |
| --- | --- | --- | --- |
| **L0 — Art Stage** | Illustrated backdrop & open character showcase | Section-tinted radial/directional scrim (`pointer-events: none`), zero overlapping widgets over eyes/face | Clean breathing corridor around hero silhouette |
| **L1 — Focal Spotlight** | Primary CTA / featured media / hero release per section | Elevated `--paper` (`--shadow-lift`), stitch border (`stitch`), crisp hero border accent | Largest heading weight (`clamp` hero scale), single primary action |
| **L2 — Editorial Cards** | Feeds, shelves, timeline entries, breakdown panels | Restrained `--paper-soft` / matte card with subtle SVG washi fiber grain, no stitch, lighter shadow | Scannable title -> date/meta -> max 1–2 metadata chips |
| **L3 — Quiet Meta** | Secondary labels, micro-copy, footer legal/credits, counters | Ghost/tinted pills or quiet type on scrim/paper (`--ink-soft`) | Strict **`>= 13px`** floor on all readable text (`4.5:1` AA minimum) |

### Non-Negotiable Constraints (`CLAUDE.md` & Architecture)
- **Native free scroll only:** Zero scroll-snap, zero smooth-scroll interception (`Lenis` etc.); only CSS scroll-driven progressive enhancement + `IntersectionObserver`.
- **Site voice only:** Speech bubbles and captions never put words in Kotoha's mouth.
- **Zero backend API / Neon schema breaking changes:** Express routes (`/api/public/*`, `/api/track`, `/api/auth/*`, `/api/admin/*`) and PostgreSQL schema stay 100% compatible.
- **Strict CSP & Motion Safety:** All JS remains bundled via Vite (`script-src 'self'`), all DB text renders through React JSX text nodes, and `data-motion="calm"` / `prefers-reduced-motion: reduce` disables choreography/loops cleanly.

---

## 2. Visual Hierarchy System (Tokens, Typography & Motion Architecture)

### 2.1 Surface, Texture & Scrim Overhaul (`tokens.css`, `components.css`, `sections.css`)
- **Explicit Elevation Tokens:** Introduce `--shadow-stage` (soft diffuse focal lift), `--surface-paper-grain` (inline 2% SVG `feTurbulence` data-URI paper fiber pattern — CSP-safe under `img-src data:` without extra HTTP requests), and `--surface-frosted` (used selectively for floating nav & single Hero Spotlight dock, replacing opaque card walls over art).
- **Scrim Directionality:** Tailor scrims per viewport orientation so light paper areas have predictable `> 6:1` separation without greying out Kotoha's hair/face silhouette.

### 2.2 Typography Floor & Bilingual Discipline
Eliminate all 11 public and 7 admin sub-13px readable text warnings identified in `VISUAL_AUDIT_V2.md`:
- Enforce **`13px` minimum** on all informational text (`.facts dt`, `.tile__credit`, `.ribbon`, `.sidebar__label`, `.pill`, `.kpi__sub`, `.chart-note`, `.chart-legend`, `.tile__ok`, `.stamp`), reserving sub-13px sizes strictly for ornamental vector badge arcs (`textPath`) or vertical stub stamps if decorative.
- Add `text-wrap: balance;` on `.sec-title__en`, `.note__title`, `.soon__title`, and `.sleeve__title`; add `text-wrap: pretty;` on `.about-bio p` and `.note__text`.
- Apply `:lang(ja)` `font-feature-settings: "palt" 1;` on headings, pills, and timeline titles for proportional Japanese punctuation spacing.

### 2.3 Scroll Reveal & Navigation Indicator Redesign (`motion.css`, `SiteNav.jsx`)
- **Eliminate Ghost Cards:** Change `v2-reveal-in` from `opacity: 0; transform: translateY(44px)` over `entry 0% entry 90%` -> `opacity: 0.78; transform: translateY(20px)` over `entry 0% entry 45%`, and drop `v2-reveal-out` fade-out on exit so scrolled content is always immediately readable.
- **Replace Floating Nav Dot with Pill Background Morph:** Instead of `--dot-x` offset pixel calculation under links (which can lag/desync on viewport resize transitions), render the active nav state as a high-contrast sliding pill fill inside `.nav-pill__links` plus a sleek bottom scroll-progress hairline under the header bar + the animated `clover-meter`.

---

## 3. Major Breaking Experiments by Section (Public Site)

### Experiment A — Home: **"Character-First Magazine Cover" + Dedicated "Pulse Strip"**
**Why break v2 Home:** v2 packs Brand, Socials, Stream Ticket, 7-day Week Strip, Coming Soon, Fan Art of the Moment, Latest News (×2), Latest Video, Rotating Badge, Scroll Cue, and Marquee into a single `100svh` 3-column sandwich. At `1366×768`, Kotoha's artwork is squeezed and the center badge collides visually.

**Experimental Architecture (`HomeSection.jsx` + `PulseStrip.jsx`):**
1. **Above-the-Fold Magazine Cover (`#home`, strictly uncluttered):**
   - **Open Center (~55–60% visual opening):** Kotoha's illustration breathes with zero floating round badge in the center gap and zero stamps colliding into cards.
   - **Left Anchor Column (Top-left + Bottom-left):**
     - Crisp Kotoha wordmark + 1 concise single-line role subtitle (`HaKoniwalily · HoneyWorks · Singer / VTuber` — replacing 3 multi-line chips).
     - Compact icon+handle social rail.
     - Horizontal slim **Next Stream Boarding Pass** (`Tuesdays & Fridays · 21:00 JST`), showing `"TONIGHT"` glow state on stream days, live countdown, interactive `"Copy local time / .ics"` reminder button, and direct TwitCasting/Twitch links when `LIVE NOW`.
   - **Right Corner Spotlight Dock (`max-width: 390px`, single L1 Focal Module):**
     - Combines Featured Video and Latest Headline behind a **segmented switcher pill** (`[▶ Latest Work | ★ Headline]`), defaulting to Latest Work Polaroid and showing a compact single-line alert pill for the newest News headline above it.
   - **Bottom Edge:** Centered frosted pill `"Scroll for more! ✿"` sitting strictly in bottom margin flow *above* the diagonal marquee ribbon (zero card intersection at `1366×768` or mobile).
2. **New Band Directly Below Fold — "The Pulse Strip" (`#pulse`):**
   - Breaks Coming Soon, This Week in JST (`Mon–Sun`), and Fan Art of the Moment out of the Home fold into a wide, airy horizontal 3-card editorial shelf bridging Home -> About. Gives each card L2 breathing room without shrinking laptop Hero elements.

---

### Experiment B — About: **"Open Zine Spread & Interactive Character Dossier"**
**Why break v2 About:** v2 splits About into 3 cramped equal columns (`Facts Card | Bio + Hashtags | Standing Pose`).

**Experimental Architecture (`AboutSection.jsx`):**
- **Asymmetric 2-Column Zine Spread (`42% Stage / 58% Dossier`):**
  - **Left Column (`42%` Full-Height Stage):** Large clover backdrop behind Kotoha's standing pose (`pose-900.webp`) with 3 floating peripheral stat tokens anchored cleanly outside her silhouette (`🎂 June 10`, `📏 152 cm`, `🍀 Kotorisu`) + interactive `"Tap Kotoha"` confetti bounce.
  - **Right Column (`58%` Editorial Spread):** Large pull-quote lead sentence, lined notebook bio below with `text-wrap: pretty`, an open typographic Facts grid (clean hairlines instead of boxing everything inside a nested card), and click-to-copy hashtag pills (`#ことらじ`, `#ことぴく`, `#ことメモ`) with inline copied feedback toast.

---

### Experiment C — News & Works: **"Cinema Screening Room + Editorial Newspaper Feed"**
**Why break v2 News:** Desktop forces both News notes and More Videos into fixed `max-height` scrollable boxes while capping News importance equally across cards.

**Experimental Architecture (`NewsSection.jsx`):**
1. **Top Row — "Screening Room" (Video Takes Hero Priority):**
   - Full-width **16:9 Cinema Stage** (`VideoPolaroid` with rich metadata bar: publish date, title, click-to-load `youtube-nocookie.com` embed, external YouTube link) paired with a vertical/horizontal **"Up Next" playlist rail** featuring visible `"NOW PLAYING"` clover badges and crisp hover/focus titles.
2. **Bottom Row — Editorial Newspaper Layout (Natural Page Scroll):**
   - Eliminates the inner scrollable `.news-list` box on desktop! Instead, renders Card #1 (`isRecent`) as a wide **L1 Featured Lead Banner**, followed by remaining items in a clean 2–3 column masonry/grid with a paginated `"Load older news"` button (`usePagedList`) matching Gallery's natural page flow.

---

### Experiment D — Discography & Achievements: **"Interactive Vinyl Shelf + Milestone Ledger"**
**Why break v2 Discography:** Inner scrollboxes hide older releases/achievements, cards with no YouTube thumbnail look repetitive, and at `360px` the JA subtitle pill wraps awkwardly.

**Experimental Architecture (`DiscographySection.jsx`):**
1. **Section Header Fix:** Drop `--` trailing dash under `<= 420px` and allow fluid subtitle wrapping cleanly outside the green badge or single-line clamp so `360px` looks razor-sharp.
2. **Release-Type Filter & Interactive Vinyl Shelf:**
   - Horizontal filter chips (`All`, `Single`, `Album / EP`, `Tie-in`, `Cover / Collab`) filter loaded releases client-side.
   - Square **Turntable Sleeves:** Continuous smooth vinyl disc spin on `:hover` / `:focus-within` (in `data-motion="full"`), custom release-type colored clover center hub dot, and an inline **"Quick Play ▶"** toggle for tracks with a `youtubeId` (plays without leaving Discography).
3. **Year-Grouped Collapsible Milestones Ledger:**
   - Removes the inner `.timeline` scrollbar box on desktop. Shows the **latest 2 years** expanded by default and summarizes earlier years (`2024`, `2023`, `2022`…) inside crisp interactive accordion year pills so visitors grasp Kotoha's career span at a glance without hitting a tiny scrolling cage.

---

### Experiment E — Gallery: **"Curated Exhibition Wall + Unobstructed Studio Lightbox"**
**Why break v2 Gallery:** At `390px`, lightbox navigation and close controls sit on top of the fan art image border, and visitors cannot browse by artist.

**Experimental Architecture (`GallerySection.jsx`):**
1. **Artist Spotlight Filter Bar:** Dynamic `.chip` filter bar extracted automatically from loaded artist handles (`All`, `@kuroli`, `@snowclole`, `@Parfait_Pie_12`, etc.), updating masonry layout seamlessly.
2. **Unobstructed Studio Lightbox (`<dialog className="lightbox">`):**
   - Restructure lightbox into **3-zone vertical flex/grid chrome** (`Top Header [counter + close ×] | Middle Stage [artwork centered, nav buttons outside artwork on desktop / inside bottom footer on mobile] | Bottom Caption Bar [prev `<` · artist credit + original source link ↗ · next `>`]`).
   - Add touch swipe (`pointerdown` / `pointerup` horizontal delta) on mobile, neighbor prefetch (`index ± 1`), and optional Polaroid/Clean frame toggle.

---

### Experiment F — JST Seasonal Accents & Hidden 4-Leaf Clover Hunt
- **Milestone Hero Ribbon:** On June 10 (Birthday) and July 8 (Debut Anniversary) JST, display a subtle commemorative site-voice ribbon on `#home` + celebratory sparkle palette.
- **Seasonal Full-Motion Palette:** Shift cursor sparkle colors subtly by JST season (sakura pink in Spring, fresh clover in Summer, amber maple in Autumn, frost white in Winter) when `data-motion="full"`.
- **Hidden 3-Clover Easter Egg:** Tapping the **Nav logo**, **About pose**, and **About corner mascot** lights up 3 tiny clover silhouettes in the Footer (`1/3`, `2/3`, `3/3`) and triggers a golden clover confetti burst on completion.

---

### Section 3.5 — Mobile-First Visual Experience & Ergonomics (`<= 799px`)
To make mobile phones (`390×844`, `360×800`) and touch tablets feel purposefully designed rather than a stacked desktop column:
1. **Portrait Mobile Poster Cover (`#home`, `<= 799px` portrait):** Open a dedicated `~34svh` breathing art window (`home-art-window`) between Logo+Role (above her hat) and Socials+Countdown (below her chin), paired with a bottom-up vignette scrim (`scrim--home`) so Kotoha's winking portrait remains vivid and unobstructed on first load.
2. **Floating Bottom Thumb Dock (`MobileDock.jsx`, `<= 799px` & `min-height: 501px`):** Thumb-zone 5-section quick bar (`Home | About | News | Music | Art` / JA equivalents) with crisp SVG icons, `13px` bold labels, active pink pill highlight, `env(safe-area-inset-bottom)` safe-area inset, and generous footer bottom padding (automatically hidden on `<= 500px` landscape or while the full-screen menu is open).
3. **Horizontal Swipeable Editorial Rails (Native Free Scroll, Zero Scroll-Snap):**
   - `#pulse` `.pulse-grid` switches on `<= 799px` to a horizontal peek carousel (`84vw`, max `340px` cards) cutting mobile vertical scroll height significantly.
   - `#news` `.cinema__rail` becomes a compact horizontal thumbnail filmstrip (`176px` cards) so the Lead News Story surfaces immediately below the player.
   - `.filter-bar` (Discography & Gallery) gets a soft right-edge fade mask (`mask-image`) so clipped chips clearly afford horizontal swiping.
4. **Compact Touch-First Cards & Safe Typography (`>= 13px`):**
   - Horizontal top-stub `.ticket__stub` boarding pass under `<= 499px` so Countdown digits + reminder actions fit comfortably without cramping.
   - Compact `min(280px, 76vw)` `.clover-stage` and 2-up paired short profile facts in About; tighter `88px` Discography vinyl sleeves (`<= 540px`); slimmer `.tile__credit` strips on mobile Gallery tiles (`<= 699px`) revealing more artwork.
   - Mobile Admin (`<= 640px`): horizontal 3-up Hero KPI metric bar and single-row horizontally scrollable `.analytics-tabs` strip with right-edge fade mask.

---

## 4. Admin Panel Visual Hierarchy Overhaul (`/admin` & `/login`)

| Screen / Component | Visual Issue in `v2` | `v3` Redesign Solution | Target Files |
| --- | --- | --- | --- |
| **Dashboard Content Tiles** | 5 tiles in 2-col mobile grid leave `Gallery` as an orphan half-width card (`390px`) | Add **6th `Archive` tile** displaying `summary.archived` (already returned by `/api/admin/summary`) -> symmetric `2×3` mobile & `3×2` / `6×1` desktop grid | `DashboardPage.jsx`, `admin.css` |
| **Dashboard Analytics Scroll** | 12+ vertical stat panels create ~4,000px dashboard height | Introduce **Analytics Tabs** (`Overview | Audience | Traffic | Engagement`) with persistent top 3 Hero KPI cards (enlarged tabular numerals + subtle period badge) | `AnalyticsSection.jsx`, `admin.css` |
| **Mobile Charts Interaction** | `<VisitsChart />` relies mainly on desktop hover/focus; no tap hint on mobile | Support tap-to-inspect (`onClick` / `onPointerDown` selecting bar index + tap-again/outside clear) on `VisitsChart` & `HoursChart` | `AnalyticsSection.jsx` |
| **Modal Segmented Controls** | `.segmented` stretches `100%` wide leaving hollow empty white space (`admin-1366-news-dialog.png`) | Give `.segmented` `width: fit-content` (or equal 50/50 split `flex: 1` inside dialogs) | `admin.css`, `ContentPage.jsx` |
| **Readability Floor** | 7 admin text styles (`12px`–`12.5px`) sit below `13px` | Promote all sidebar group headers, KPI sub-labels, pill badges, and chart legends to `13px` | `admin.css` |

---

## 5. Phased Implementation Plan & File Map

| Phase | Scope | Primary Files Touched | Verification Gate |
| --- | --- | --- | --- |
| **Phase 0** | Create branch `kotoha-v3-experiment` from `kotoha-v2` | Git branch only | `git branch --show-current` -> `kotoha-v3-experiment` |
| **Phase 1: System & Hierarchy** | Surface/grain tokens, `>= 13px` floor, Japanese `palt`, `.reveal` ghost-card fix, nav active-pill transition | `client/src/styles/v2/{tokens,base,components,sections,motion}.css`, `SiteNav.jsx` | CSS build passes; `contrastFail: 0`; informational `smallTexts: 0` |
| **Phase 2: Home & About Overhaul** | Magazine-cover `#home`, `#pulse` strip, `.ics`/local-time export, asymmetric About dossier | `HomeSection.jsx`, `PulseStrip.jsx` (new), `AboutSection.jsx`, `countdown.js`, `layout.css`, `locales/{en,ja}.json` | Zero hero badge/stamp overlaps at `1920`, `1366`, `1000`, `768`, `390`, `360` |
| **Phase 3: News, Discography & Gallery** | Cinema screening stage, lead news feed, vinyl filter/preview shelf, collapsible timeline, artist filter & unobstructed Lightbox | `NewsSection.jsx`, `DiscographySection.jsx`, `GallerySection.jsx`, `PublicApp.jsx`, `components.css`, `layout.css` | Valid landmarks/lists; mobile Lightbox buttons outside artwork corners |
| **Phase 4: Admin Dashboard & Polish** | 6th Archive tile, tabbed Analytics, touch chart tooltips, dialog `.segmented` fix, seasonal/clover-hunt delight | `DashboardPage.jsx`, `AnalyticsSection.jsx`, `ContentPage.jsx`, `admin.css`, `fx.js`, `Footer.jsx`, `locales/admin/{en,ja}.json` | Symmetric mobile tiles; working tabbed analytics & touch chart tooltips |
| **Phase 4.5: Mobile Visual Priority** | Portrait `#home` art window + vignette scrim, floating thumb-zone `MobileDock`, horizontal swipeable Pulse/News rails, compact boarding-pass ticket, touch Admin KPI bar | `MobileDock.jsx` (new), `PublicApp.jsx`, `HomeSection.jsx`, `CloverSprite.jsx`, `layout.css`, `components.css`, `admin.css`, `locales/{en,ja}.json` | Unobstructed Kotoha face at `390`/`360`; docked nav & footer clearance; zero sub-`13px` text |
| **Phase 5: Build & Full Playwright Audit** | `npm.cmd run build`, Express smoke test, Playwright 13-run audit + visual comparison screenshots | `dist/`, `scratch/pw-audit/audit.mjs` (updated selectors if needed) | `overflowX: 0`, `contrastFail: 0`, `pageErrors: 0`, `cspViolations: 0`, `minRevealOpacity >= 0.75` |

---

## 6. Verification Acceptance Criteria

Before merging `kotoha-v3-experiment` (or cherry-picking winning experiments back to `kotoha-v2`):
1. `npm.cmd run build` completes with zero Rollup/Vite warnings or errors.
2. Express standalone smoke test (`node server/index.js`) returns `200` on `/`, `/login`, `/admin` and exact status codes/headers on `/api/*`.
3. Playwright audit across all desktop (`1920×1080`, `1366×768`), breakpoint (`1000×800`), tablet (`768×1024`), mobile (`390×844`, `360×800`), and short landscape (`800×360`) viewports verifies:
   - `overflowX: 0` everywhere
   - `contrastChecks.failing.length === 0`
   - `homeGeometry` overlap flags all `false` (`navOverlapsHomeComp`, `badgeOverlaps*`, `scrollCueOverlaps*`, `stampOutsideViewport`, `bubbleOutsideViewport`)
   - `minRevealOpacity >= 0.75` on every visible section after scroll
   - `pageErrors: 0`, `cspViolations: 0`
4. Side-by-side visual screenshot review against `kotoha-v2` confirms both desktop and mobile (`390×844`, `360×800`, `800×360`) feel purposeful, uncluttered around Kotoha's portrait, comfortable in thumb-zone ergonomics, and unmistakably true to Kotoha's world.
