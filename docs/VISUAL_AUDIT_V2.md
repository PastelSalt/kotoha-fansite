# Kotoha Fan Site (`kotoha-v2`) — Visual Audit & Design Improvement Report

**Date:** 2026-12-05  
**Branch:** `kotoha-v2` (React 19 + Vite 6 MPA + Express 4, served from `dist/` via `server/index.js`)  
**Scope:** End-to-end visual, layout, responsive, accessibility, and interactive audit of the migrated `kotoha-v2` build across 9 public viewports (`1920×1080`, `1366×768` EN/JA, `1000×800` EN/JA, `768×1024`, `390×844` EN/JA, `360×800`, `800×360`), reduced-motion, API error states, `/login`, and `/admin` (using Playwright with seed-matched API fixtures), plus a tiered roadmap of visual enhancements ordered from **Standard -> Intermediate -> Niche**.

---

## Executive Summary & v1 -> v2 Progress Scorecard

The `kotoha-v2` React + Express migration achieves **1:1 Clover Scrapbook visual fidelity** while resolving the major P0/P1 regressions documented in the v1 audit (`docs/VISUAL_AUDIT_REPORT.md`):

| Audit Check / Bug (v1 -> v2) | v2 Verified Status | Notes |
| --- | --- | --- |
| Horizontal overflow across all viewports | **Pass (`0px`)** | `0` overflow across all 9 public runs & 4 `/admin` / `/login` runs |
| WCAG AA contrast failures (`4.5:1`) | **Pass (`0` failing)** | `.foot__brand` links (`--green-900`), `.sticker` & `.marquee` (`--green-700`) fixed |
| Page errors & CSP violations | **Pass (`0` errors, `0` CSP)** | `gsap`, `gsap/SplitText`, `lucide-react`, `canvas-confetti` bundled locally; `script-src 'self'` |
| Marquee reverse `InvalidStateError` | **Pass** | Finite `HEADROOM` iteration bounds (`client/src/public/lib/marquee.js`) prevent WAAPI throws |
| `1000×800` JA nav & `390px` menu wrap | **Pass** | Nav collapses at `<= 1120px`; `.menu-btn`, `.nav-pill__links a`, `.motion-toggle` stay single-line |
| `800×360` landscape loader collision | **Pass** | Logo, spinner status, and credit row reposition cleanly (`max-height: 500px`) |
| `15px` pink right strip (`scrollbar-gutter`) | **Pass** | Removed `scrollbar-gutter: stable` from `html` (`client/src/styles/v2/layout.css`) |
| `360px` Discography heading clipping | **Pass** | Min clamp lowered to `30px` (`--fs` on `.sec-title__en`); heading fits inside `360px` |
| Mobile Lightbox close (`×`) button clipped | **Pass (`clipped: false`)** | Inset to `top: 8px; right: 8px` on `<= 699px` (`330..370px` inside `390px` viewport) |
| Calm mode `:hover` resets | **Pass** | `.sleeve__disc` (`none`), `.tile img` (`none`), `.btn` (`none`) verified in Playwright |
| `loadHome()` error fallback & lang race | **Pass** | Both `#home-video` & `#home-news` show `StateNote` (`data-state="error"`) even across lang swaps |
| `<ol>` achievement sentinel validity | **Pass** | Uses `<li className="list-sentinel">` + viewport IO root below `<= 799px` |
| Admin mobile topbar accessible names | **Pass** | Preserved `.visually-hidden` spans instead of `display: none` below `900px` |

While the foundation is solid, visual inspection of the newly captured screenshots and DOM audit metrics highlights **8 remaining visual/UX rough edges** plus high-leverage opportunities to elevate the site from "faithful 1:1 port" to an unforgettable fan experience.

---

## 1. Remaining Visual & UX Findings in `kotoha-v2` (Observed)

### 1.1 `1366×768` Laptop Hero Center Crowding
- **Observed in:** `laptop-1366-home-en.png`, `laptop-1366-home-ja.png`, and `audit-results.json` (`homeGeometry`).
- **Details:**
  - At `1920×1080`, `.home-badge` (`left: 46%; bottom: 15%`) sits cleanly in the center gap (`badgeOverlapsLeft: false, badgeOverlapsRight: false`). At `1366×768` (`laptop-1366`), however, vertical compression places `.home-badge` directly over Kotoha's chin/collar area just above `.scroll-cue` (`scrollCueOverlapsHomeComp: true`), and `.home-video__stamp` (`PICK UP!`) brushes closely against the bottom-right corner of the News card above it.
  - Under `@media (max-width: 1199px)`, `.home-badge` hides already, and in `1000×800` / `768×1024` / `390×844`, `.scroll-cue` overlaps the lower edge of `.home-comp` because both are positioned relative to the bottom of `.scene--home`.

### 1.2 Scroll-Driven `.reveal` Premature Transparency ("Ghost Cards")
- **Observed in:** `audit-results.json` (`SECTIONS 1920`) and `mobile-360-discography.png`.
- **Details:**
  - At `1920×1080`, `SECTIONS['news'].minRevealOpacity` measured **`0`**, meaning cards near the lower fold of a section remain invisible (`opacity: 0`) during the first frame when `scrollIntoView({ block: 'start' })` lands on a tall section.
  - In `mobile-360-discography.png`, the first `.sleeve` card entering from the bottom of the screen renders washed-out (`~0.35` opacity) because `v2-reveal-in` starts from `opacity: 0; transform: translateY(44px)` across `animation-range: entry 0% entry 90%`, so partially visible cards at the bottom edge of mobile screens look faded rather than present.

### 1.3 `360px` Discography Subtitle Wrapping & Dashed Tail
- **Observed in:** `mobile-360-discography.png`.
- **Details:**
  - On narrow `360px` viewports, `.sec-title__ja` (`ディスコグラフィ・実績`) wraps inside its green pill onto two lines (`ディスコグラフィ・` / `実績`), leaving the `::after` dashed line floating centered to the right of both lines rather than cleanly aligned on a single badge row.

### 1.4 `800×360` Landscape Loader Credit Wrap
- **Observed in:** `landscape-800x360-loader.png`.
- **Details:**
  - Inside `.loader__made`, `"This is a fan-project made by: Moeko Works"` wraps to `"Works"` on a second line next to the logo mark at `800×360` because `max-width: 44%` constrains the flex row slightly too tightly in short landscape viewports.

### 1.5 Micro-Typography Below the `13px` Readability Floor
- **Observed in:** `audit-results.json` (`SMALL TEXTS 1920` & `ADMIN SMALL TEXTS 1366`).
- **Details:**
  - Although body copy obeys `--fs-body`, `DESIGN_SYSTEM.md` specifies *"Nothing smaller than 13 px."* Currently, **11 public elements** (`9px`–`12.5px`) and **7 admin elements** (`12px`–`12.5px`) fall under `13px`:
    - Public: `.label-chip` (`12px`), `.ticket__stub span` (`12px`), `.flip__unit small` (`11px`), `.week__day` (`11px`), `.week__tag` (`10px`), `.stamp` (`11px`), `.ribbon` (`12px`), `.badge-round text` (`12.5px`), `.sec-title__num small` (`9px`), `.facts dt` (`12px`), `.tile__credit` (`12px`).
    - Admin: `.pill--owner` / `.pill--draft` (`12.5px`), `.sidebar__label` (`12px`), `.tile__ok` (`12.5px`), `.kpi__sub` (`12.5px`), `.chart-legend` (`12.5px`), `.chart-note` (`12.5px`).

### 1.6 Mobile Lightbox Controls Overlay the Image Border
- **Observed in:** `mobile-390-lightbox.png`.
- **Details:**
  - At `390px`, the `40×40` `.lightbox__close` (`×`) and `44×44` `.lightbox__nav--prev` / `.lightbox__nav--next` (`<` / `>`) buttons overlap the left, right, and top-right corners of the artwork inside the `<dialog>`, covering image details on 16:9 fan art.

### 1.7 Admin Mobile Dashboard Orphan Tile & Dialog Controls
- **Observed in:** `admin-390-dashboard.png` and `admin-1366-news-dialog.png`.
- **Details:**
  - On `390×844` mobile, `.tiles` uses a 2-column grid for 5 items (`Videos`, `News`, `Achievements`, `Discography`, `Gallery`), leaving `Gallery` alone on row 3 as an unbalanced half-width tile (even though `/api/admin/summary` already returns `archived` count!).
  - In `admin-1366-news-dialog.png`, the `.segmented` radio group (`Draft (hidden)` / `Published (visible)`) spans `100%` width while its pill children hug the left side, creating a hollow white bar on the right.

### 1.8 Blank Containers During Neon Cold Starts
- **Observed in:** Code review of `HomeSection.jsx`, `NewsSection.jsx`, `DiscographySection.jsx`, `GallerySection.jsx`.
- **Details:**
  - Because Vite + React renders immediately once the loader dismisses (or if Tier 1 hits the 4s cap while a cold Neon DB is still waking up), `[data-state="loading"]` renders an empty `div` instead of paper-2 skeleton placeholders matching `.note`, `.polaroid`, `.sleeve`, and `.tile` heights.

---

## 2. Tier 1 — Standard Visual & UX Improvements (High Impact, Foundational)

These fixes directly address the concrete layout, readability, and loading polish items observed above with minimal architectural change.

1. **Refine Hero Center Clearance at `1100px–1440px` (`client/src/styles/v2/layout.css`)**
   - Hide `.home-badge` on shorter laptop heights (`@media (max-height: 820px) { .home-badge { display: none; } }`) so Kotoha's face/collar remain unobstructed at `1366×768` while preserving the badge at `1920×1080`.
   - Give `.scroll-cue` flow-safe bottom spacing on Home by switching `.scene--home` flex/grid flow so `.home-comp` bottom padding keeps `.scroll-cue` and `.marquee` strictly below cards at every viewport (`1366×768`, `1000×800`, `390×844`).
   - Add `margin-top: var(--s-2)` on `.home-video` so `PICK UP!` never touches the bottom border of `.home-notes`.

2. **Eliminate `.reveal` "Ghost Cards" (`client/src/styles/v2/motion.css`)**
   - Soften `v2-reveal-in` starting opacity from `0` to `0.78` and travel distance from `translateY(44px)` to `translateY(22px)`, and tighten `animation-range` to `entry 0% entry 55%` (removing `v2-reveal-out` fade on exit). Cards near viewport edges stay legible on both desktop scroll-jumps and `360px` mobile.

3. **Fix `360px` Discography Subtitle Pill & `800×360` Loader Wrap (`components.css`, `layout.css`)**
   - Allow `.sec-title__ja` below `420px` to shrink slightly (`font-size: var(--fs-meta); white-space: nowrap;`) and hide the decorative `::after` dash (`display: none`) below `400px` so `ディスコグラフィ・実績` sits cleanly on a single line.
   - At `@media (max-height: 500px)`, raise `.loader__made` `max-width` to `58%` so the credit stays on a single crisp line.

4. **Enforce `>= 13px` Readability on Content Labels (`tokens.css`, `components.css`, `admin.css`)**
   - Bump informational labels (`.facts dt`, `.tile__credit`, `.ribbon`, `.sidebar__label`, `.pill`, `.kpi__sub`, `.chart-note`, `.chart-legend`, `.tile__ok`) from `12px`/`12.5px` up to `13px`, keeping sub-13px sizes strictly for ornamental stamps/tiny SVG micro-text (`NO.`, vertical ticket stub `.ticket__stub`).

5. **Keep Mobile Lightbox Controls Outside the Image Frame (`components.css`, `layout.css`)**
   - On `<= 699px`, place `.lightbox` navigation (`prev` / `next`) inline inside a bottom control bar next to the counter caption (or below the image), and offset `.lightbox` top padding (`padding-top: 48px`) so `.lightbox__close` sits neatly in the white Polaroid frame margin instead of covering the artwork.

6. **Balance Admin Mobile Tile Grid & Dialog Segmented Controls (`DashboardPage.jsx`, `admin.css`)**
   - Add a 6th tile linking to `#/archive` (displaying `summary.archived`, which `/api/admin/summary` already returns!) so the `2×3` mobile grid has zero orphan tiles.
   - Make `.segmented` `width: fit-content; max-width: 100%;` (or give options equal `flex: 1` inside dialogs) so there is no awkward empty white track inside the `Add news` modal.

7. **Add Public Skeleton Placeholders for Cold DB States**
   - Add lightweight `.skeleton` cards inside `#home-news`, `#home-video`, `#news-list`, `#disco-list`, `#achievements-list`, and `#masonry` while `status === 'loading'`, reusing `--paper` / `--paper-2` tokens so a sleeping Neon cold start never leaves blank transparent voids over artwork.

---

## 3. Tier 2 — Intermediate Craft & Visual Polish (Design-System Elevation)

Once the Tier 1 polish items are landed, these refinements deepen the Clover Scrapbook tactile quality and editorial hierarchy without adding visual clutter:

1. **Subtle Washi Paper Fiber Texture on `.paper` Cards**
   - Add a 2–3% opacity inline SVG `feTurbulence` noise background-image overlay (or subtle warm fiber gradient) on `.paper` and `.paper--panel` surfaces so notes read as real stationery rather than flat `#fffaf2` rectangles.

2. **Scroll Affordance Masks on Desktop Fixed-Height Lists (`news-list`, `sleeves`, `timeline`, `film`)**
   - Apply a soft `mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent)` when desktop containers overflow (`news-list`, `sleeves`, `achievements-list`), plus a subtle `"Scroll for more"` micro-cue or pill fading once scrolled, so visitors immediately notice there are 20+ items inside those boxes.

3. **Bilingual Typographic Refinement (EN + JA)**
   - Add `text-wrap: balance;` on `.sec-title__en`, `.note__title`, `.soon__title`, and `.sleeve__title`, and `text-wrap: pretty;` on `.about-bio p`, `.note__text`, and `.board-note`.
   - Enable `font-feature-settings: "palt" 1;` on Japanese headings/stamps (`:lang(ja) .sec-title__ja`, `.mini-title__ja`, `.note__title`) for noticeably tighter, magazine-grade Japanese punctuation spacing (`「」` / `・` / `、`).

4. **Section Artwork Focal-Point Tuning & Vignette Continuity**
   - Tune `object-position` per artwork (`.backdrop__art[data-art="..."] img`) on ultrawide (`21:9` / `1920×1080`) vs portrait (`390×844`) viewports so Kotoha's face/eyes consistently sit cleanly in the unobstructed center or clear zone between paper columns.
   - Soften the sharp upper scalloped wave edge between `#gallery` and `<footer>` on dark/colorful gallery tiles by adding generous bottom clearance (`padding-bottom: var(--s-8)`) before `.foot::before`.

5. **Film-Strip "Now Playing" Visual State (`NewsSection.jsx`)**
   - Add a crisp green active border + tiny play badge on the selected `.film__frame[aria-current='true']` thumbnail and display its title in a hover/focus caption strip so browsing past covers/MVs feels tactile and clear even before clicking.

6. **Admin Analytics Mobile & Comparison Polish**
   - Add touch `onPointerDown` / `onClick` selection on `<VisitsChart />` and `<HoursChart />` bars so mobile admins (`390px`) can tap any bar to read the exact tooltip figure (currently pointerover works well on mouse hover, while touch users rely on tap-to-inspect).
   - Display a subtle subtle summary pill or delta (e.g., vs previous period or share %) inside the Audience & Engagement bar headers for faster at-a-glance reading.

---

## 4. Tier 3 — Niche & Signature Fansite Details ("Oshi-katsu" Delight)

Ideas tailored specifically to Kotoha / HaKoniwalily / Kotorisu fan culture while respecting `CLAUDE.md` (**native free scroll only, calm-mode safe, and never putting words in Kotoha's mouth**):

1. **Seasonal & Anniversary JST Theme Accents**
   - Currently `celebrateSpecialDays()` triggers clover confetti only on **June 10 (Birthday)** and **July 8 (VTuber Debut Anniversary)**. Expand this gracefully in JST:
     - **June 10 / July 8:** Special celebratory ribbon banner on the Home ticket/header (`🎉 Birthday` / `🍀 Debut Anniversary`), celebratory gold-and-clover confetti palette, and golden clover glow on `.home-badge`.
     - **Seasonal Micro-Accents:** Subtle seasonal tinting of cursor sparkles (sakura pinks in spring Mar–Apr, fresh clover greens in May–Aug, warm amber maple in autumn Oct–Nov, snow-white sparkles in Dec–Feb) gated strictly behind `data-motion="full"`.

2. **Interactive Turntable Vinyl Discography Cards**
   - On desktop hover/focus (or tap preview button), spin `.sleeve__disc` continuously in `full` motion mode with a custom color-coded center label dot matching `releaseType` (pink for `single`, mint for `album`, gold for `tie_in`, lavender for `collab`), plus an optional compact **"Listen preview"** toggle that expands a mini inline YouTube player directly under the release if `youtubeId` is present.

3. **Stream-Day Ticket Atmosphere + "Add to Calendar / Copy Local Time"**
   - On Tuesdays & Fridays (JST) before 21:00 JST, shift `.ticket__stub` into a celebratory `"TONIGHT"` highlight state; while `is-live`, gently pulse `.ticket.is-live` with a direct **"Watch stream ↗"** link chip (switching between TwitCasting/Twitch/YouTube links).
   - Add a tiny tactile pill button on `#stream-schedule` (`Copy local time` / `.ics` stream reminder download) so international Kotorisu fans across time zones can convert `21:00 JST` or add the Tuesday/Friday schedule to their calendar in one click.

4. **Gallery Artist Spotlight Filter & Tactile Scrapbook Viewer**
   - Allow filtering the masonry `#masonry` grid by artist handle (`All`, `@kuroli`, `@snowclole`, `@Parfait_Pie_12`, etc., derived dynamically from loaded items) via horizontally scrollable `.chip` pills above the grid — turning the gallery into an instant artist showcase.
   - Enhance the Lightbox with touch swipe left/right navigation on mobile, smooth image preload (`new Image().src`) for `index ± 1`, and a subtle Polaroid/Clean frame toggle.

5. **Hidden "4-Leaf Clover Hunt" Easter Egg (Site-Voice Only)**
   - Visitors can already tap the `.nav-pill__logo` and About pose for confetti + `boing`. Make the 3 tappable clover mascots across the site (**Home logo**, **About full-body pose**, **About corner `mascot-peek`**) quietly light up a tiny 3-clover counter pill in the footer (or trigger a rare gold clover confetti shower once all 3 have been discovered in a session), giving playful Kotorisu fans a charming secret without changing the clean default UI.

---

## 5. Recommended Implementation Roadmap

| Priority | Item | Category | Target Files | Effort |
| --- | --- | --- | --- | --- |
| **P1** | Hide `.home-badge` on `max-height: 820px` + `.home-video` top gap + `.scroll-cue` flow spacing | Tier 1 (Standard) | `client/src/styles/v2/layout.css` | Small |
| **P1** | Tune `.reveal` start opacity (`0.78`) & `animation-range` to end ghost cards | Tier 1 (Standard) | `client/src/styles/v2/motion.css` | Small |
| **P1** | Fix `360px` JA subtitle pill wrap & `800×360` loader credit wrap | Tier 1 (Standard) | `components.css`, `layout.css` | Small |
| **P1** | Inset mobile Lightbox controls below/in Polaroid frame (`<= 699px`) | Tier 1 (Standard) | `components.css`, `layout.css`, `GallerySection.jsx` | Small |
| **P1** | Add 6th `Archive` dashboard tile (`2×3` mobile symmetry) & fix dialog `.segmented` | Tier 1 (Standard) | `DashboardPage.jsx`, `admin.css` | Small |
| **P2** | Raise micro-labels to `>= 13px` across public & admin | Tier 1 (Standard) | `components.css`, `tokens.css`, `admin.css` | Small |
| **P2** | Add Cold-Start `.skeleton` loading cards to public sections | Tier 1 (Standard) | `HomeSection.jsx`, `NewsSection.jsx`, `DiscographySection.jsx`, `GallerySection.jsx` | Medium |
| **P2** | Add scroll-fade edge masks, paper grain, & bilingual `text-wrap` / `palt` | Tier 2 (Intermediate) | `components.css`, `layout.css`, `base.css` | Small–Medium |
| **P2** | Admin touch tap-to-inspect bar tooltips on `VisitsChart` & `HoursChart` | Tier 2 (Intermediate) | `AnalyticsSection.jsx` | Small |
| **P3** | Artist filter chips + swipe navigation in Lightbox | Tier 3 (Niche) | `GallerySection.jsx`, `layout.css` | Medium |
| **P3** | Stream-day `.ics` / local-time copy + JST birthday/anniversary themes + Discography vinyl spin | Tier 3 (Niche) | `HomeSection.jsx`, `DiscographySection.jsx`, `fx.js` | Medium |
