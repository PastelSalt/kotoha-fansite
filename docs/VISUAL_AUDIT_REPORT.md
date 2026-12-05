# Kotoha Fan Site — Code Analysis & Playwright Visual Audit Report

**Audit Date:** 2026-12-02  
**Repository:** `kotoha-fansite` (branch `main`, HEAD `2189f7c`)  
**Scope:** Static code analysis across `public/`, `api/`, `lib/`, `scripts/`, `db/`, and `docs/` + live headless Chromium Playwright audit (visual, layout geometry, responsive matrix, WCAG 2.1 AA contrast, typography, motion/reduced-motion, accessibility, CSP/SRI, and interactive behavior).  
**Codebase Changes:** None — read-only audit; this report is the only file written in the workspace.

---

## 1. Audit Environment & Methodology

- **Server:** Local `scripts/dev-server.js` (`http://localhost:3456`) serving `public/` with production `vercel.json` security headers and Content Security Policy (CSP).
- **Browser:** Headless Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) driven via `playwright-core`.
- **Network & Fixtures:** Because `.env.local` is not present in this workspace, `/api/**` endpoints were intercepted via `page.route()` with fixtures modeled directly on `db/seed.sql`, `api/public.js`, `api/admin.js`, and `lib/analytics.js` (including an upcoming release dated `2026-12-25` so `#home-soon` / `#disco-soon` rendered, a recent news item dated `2026-11-28` so `.stamp` `NEW` rendered, and local `/assets/bg/*.webp` gallery items). External CDN assets (Google Fonts `Fredoka`, `M PLUS Rounded 1c`, `Yomogi`; `gsap@3.15.0`; `SplitText@3.15.0`; `canvas-confetti@1.9.4`; `lucide@1.48.0`; `animate.css@4.1.1`; YouTube thumbnails) loaded live over the network under the real CSP and SRI checks.
- **Viewports & Pages Audited:**
  - **Public site (`/`):** Desktop `1920×1080` (EN), Laptop `1366×768` (EN & JA + Loader), Breakpoint edge `1000×800` (EN & JA), Tablet `768×1024` (touch, EN + Menu), Mobile `390×844` (touch, EN & JA + Loader + Menu + Lightbox), Small Phone `360×800` (touch, EN), Landscape Phone `800×360` (touch, EN + Loader), plus `prefers-reduced-motion: reduce` and `/api/public/home` abort test.
  - **Auth & Admin (`/login`, `/admin`):** `1366×768` / `1366×900` (EN & JA) and `390×844` across Login, Dashboard + Analytics charts, News + Add dialog, Gallery, Accounts, Forced Password Change, and Mobile Drawer.

---

## 2. Executive Summary & Scorecard

The **"Clover Scrapbook"** redesign and the **Admin UI refresh** achieve strong visual identity, rich layering, clean CSP compliance, and solid security fundamentals. Across all 9 browser sessions, **zero CSP violations**, **zero broken visible assets**, and **78–84 loaded web font faces** (`Fredoka`, `M PLUS Rounded 1c`, `Yomogi`) were recorded.

However, the Playwright audit uncovered **1 uncaught runtime JavaScript error** in the marquee, **several responsive layout collisions and silent content clipping** (especially at `360px`, `800×360`, and `1000px` JA, consistent with `docs/plans/PROGRESS.md` noting D5 mobile/tablet polish is still open), **4 WCAG 2.1 AA contrast failures**, **widespread `< 13px` typography** contradicting `docs/DESIGN_SYSTEM.md`, **a home API error-state race condition**, and **incomplete calm-mode hover resets**.

| Area | Status | Key Highlights |
|---|---|---|
| **Security, CSP & SRI** | **Pass** | 0 CSP violations across all public & admin views; SRI pinned on CDN JS/CSS; strict `SameSite=Strict`, Argon2id, parameterized SQL. |
| **Runtime JS Stability** | **Needs Fix** | Uncaught `InvalidStateError` in `marquee.js` during reverse/pause; `loadHome()` error/lang race; `openLightbox()` `.no-anim` fallback bug. |
| **Desktop Layout (`1920` / `1366`)** | **Fair** | Strong composition overall, but 15px pink `scrollbar-gutter` strip beside `.backdrop`/`.loader`, Home `.home-badge` & `.scroll-cue` overlaps, and `1000px` JA nav wrapping. |
| **Mobile & Landscape (`390` / `360` / `800×360`)** | **Action Needed** | `360px` Discography cards & title clipped by `overflow: clip`; `390px` JA `メニュー` wraps onto 2 lines; `800×360` loader fact overlaps credit; `390px` lightbox close button clips off-screen. |
| **WCAG AA Contrast & Typography** | **Action Needed** | 4 AA contrast misses (footer link `4.42:1`, small green stickers/marquee `4.20:1`); 11+ public & 6 admin UI elements below the documented `13px` minimum. |
| **Motion & Accessibility** | **Fair** | Loader clovers spin cleanly (`4s`/`2.5s`, `12s`/`8s` calm); skip-link, menu focus trap & lightbox ESC work. Calm-mode hover rules miss `.btn`, `.sleeve__disc`, `.tile img`; admin mobile icon buttons lack `aria-label`. |
| **Admin Panel (`/login`, `/admin`)** | **Good** | Cohesive theme, clean SVG charts, responsive drawer & dialogs; minor mobile topbar a11y label gap and `18px` login sticker contrast (`4.20:1`). |

---

## 3. Runtime Errors, Telemetry & Behavioral Audit

### 3.1 Uncaught Page Error: Marquee Web Animation `InvalidStateError` (P0)
- **Observed in Playwright (`laptop-1366`):**
  ```text
  InvalidStateError: Failed to execute 'pause' on 'Animation': Cannot play reversed Animation with infinite target effect end.
  ```
- **Where:** `public/js/public/motion/marquee.js:20-43` (`sync()` / `anim.pause()` / `anim.play()`).
- **Cause:** Even with `HEADROOM = 1000`, when the visitor scrolls up (`playbackRate < 0`) and then triggers `sync()` or `build()` while `anim` is reversed or transitioning visibility/calm-mode, Chromium throws `InvalidStateError` when `pause()`/`play()` interacts with a negative-rate infinite animation near/past boundary conditions.
- **Fix:** Guard `anim.play()` / `anim.pause()` and `updatePlaybackRate()` cleanly (or avoid `iterations: Infinity` with negative playbackRate by clamping `currentTime` inside `[duration, HEADROOM * 2 * duration]` before `play()`/`pause()`, or wrapping in a safe state check).

### 3.2 `loadHome()` Error-State Bug & Boot Race Condition (P1)
- **Where:** `public/js/public/main.js:102-113` and `262-288`.
- **Static analysis:** In `loadHome()`, the `catch` block populates `stateNote('error', ...)` **only** in `#home-video`, forgets to update `#home-video.dataset.state`, and leaves `#home-news` completely untouched (`data-state="loading"`, empty).
- **Observed in Playwright (`reducedMotionAndHomeError`):** When `/api/public/home` was aborted during boot, `#home-video` initially received `.state-note` (error), and then `resolveInitialLanguage()` finished `setLang()` → `onLangChange` (`main.js:270`), saw `state.home` was truthy (`{ video: null, news: [] }`), and **overwrote `#home-video` and `#home-news` with empty-state messages** (`homeVideoState: "ready"`, `homeNewsState: "ready"`, `homeNewsChildren: 1`) — silently erasing the retry button and telling the user there are no videos/news!
- **Fix:** Set `state.home = null` (or `{ error: true }`) on failure, render `stateNote('error', ...)` on both `#home-video` and `#home-news` (setting `dataset.state = 'error'`), and have `onLangChange` re-render the error state instead of empty state when `state.home` failed.

### 3.3 `openLightbox()` Disables Dialog Fade Transition in Fallback & Calm Mode (P2)
- **Where:** `public/js/public/gallery.js:97-103`.
- **Code:**
  ```js
  const show = async () => {
    fillLightbox();
    dlg.classList.add('no-anim');
    dlg.showModal();
    await pic.decode().catch(() => {});
  };
  if (!document.startViewTransition || isCalm() || !thumb) { dlg.classList.remove('no-anim'); show(); return; }
  ```
- **Bug:** The fallback branch removes `.no-anim` and immediately calls `show()`, which adds `.no-anim` back and never removes it (unlike the View Transition branch's `vt.finished.finally(...)`). As a result, `<dialog class="lightbox">` never runs its `@starting-style` fade/scale transition in browsers without `startViewTransition` or after calm mode is toggled.

### 3.4 Calm Mode (`data-motion="calm"`) Still Runs Hover Animations (P1)
- **Where:** `public/css/v2/motion.css:136` vs `components.css:74, 268, 318`.
- **Code:** `:root[data-motion='calm'] :is(.polaroid, .tile, .sleeve__disc, .btn, .chip, .mascot-peek):hover { translate: none; rotate: var(--rest-rot, 0deg); }`
- **Verified live in Playwright (`laptop-1366` after clicking Motion toggle to `calm`):**
  - Hovering `.sleeve`: `.sleeve__disc` moved to **`translate: 38%; rotate: 120deg`** (CSS selector was `.sleeve:hover .sleeve__disc`, not `.sleeve__disc:hover`).
  - Hovering `.tile`: `.tile img` scaled to **`scale: 1.04`** (zoom is on `.tile:hover img`, not `.tile:hover`).
  - Hovering `.btn`: `.btn` shifted to **`transform: matrix(1, 0, 0, 1, 0, -2)`** (`.btn:hover` uses `transform: translateY(-2px)`, not `translate`).

### 3.5 Scroll-Driven `.reveal` Inside `.news-list` Hides Bottom Cards Until Scrolled (P2)
- **Observed in Playwright (`desktop-1920`, `laptop-1366`):** On `#news`, `minRevealOpacity` measured **`0`** on `.note.reveal` items inside `.news-list`.
- **Cause:** `.news-list` has `overflow: auto; max-height: ...` (`layout.css:148`), making it the nearest scrollport for `animation-timeline: view()` (`motion.css:58-62`). Notes below `.news-list`'s fold stay at `opacity: 0` until the inner container scrolls, and partially visible notes fade smoothly out/in; in `laptop-1366-news-ja.png`, the 3rd/4th partially clipped notes appear dimmed (`opacity < 1`).

### 3.6 Other Behavioral & Security Checks (Verified Passing)
- **CSP & Network (`telemetry`):** 0 `securitypolicyviolation` events across all 9 contexts; 0 failed responses on public pages (on `/login`, the expected `401` from `GET /api/auth/me` logs a standard browser resource console error).
- **Loader (`laptop-1366`):** `.clover-spinner__outer` and `.clover-spinner__inner` spin from first paint (`4s` / `2.5s` in full motion; `12s` / `8s` with `prefers-reduced-motion: reduce`), all 4 petals light up (`petalsLit: 4`), and loader dismissed at `3006 ms` (`loadMs: "3006"`).
- **Video Polaroid (`laptop-1366`):** Clicking `#home-video .polaroid__photo` swapped in `https://www.youtube-nocookie.com/embed/032NxAyaLfQ?autoplay=1&rel=0&playsinline=1`.
- **Lightbox (`1920×1080`):** Opens `dialog[open]`, locks scroll (`html.scroll-locked`), `ArrowRight` advances `1 / 8` → `2 / 8`, `Escape` closes and unlocks scroll.
- **Mobile Menu (`390×844`):** Opens `.is-open`, moves focus to `[data-menu-close]`, locks scroll, `Escape` closes, unlocks scroll, and restores focus to `[data-menu-open]`.
- **Skip Link (`1366×768`):** First `Tab` focuses `.skip-link` and moves it on-screen (`top: -21` → visible in `laptop-1366-home-en.png`).
- **Tracking Beacons:** Captured `page_view`, `loader_timing`, `video_play`, `language_switch`, and `section_dwell` in `/api/track` POSTs.
- **Nav Dot & `aria-current` (`main.js:158-162`):** Staying at `>= 1000px` (`1920` → `1200`) kept `--dot-x` aligned (`deltaPx: 0`) because `--dot-x` is local to `#nav-links`. However:
  1. `$$('[data-nav-link]')` also sets `aria-current="true"/"false"` on `.nav-pill__logo`, `#home-fanart`'s "See the gallery" chip (`home.js:77`), and the footer "Back to top" button.
  2. Scrolling to `#site-footer` clears `aria-current` on `#nav-links a`, leaving `.nav-pill__dot` stranded under `gallery` (`dotX: 362px`, `activeNav: null`).
  3. Loading at `< 1000px` (where `#nav-links` is `display: none`) and resizing across `1000px` leaves `--dot-x` uninitialized (`offsetLeft === 0`) until the next section intersection.

---

## 4. Visual & Responsive Findings (Screenshot + Geometry Audit)

### 4.1 360px Discography Content & Title Clipping (P0)
- **Observed in:** `mobile-360-discography.png` (and edge-tight in `mobile-390-discography-en.png`).
- **Symptom:** At `360px`, the `DISCOGRAPHY` heading's trailing gold clover is clipped off the right edge, and **both the `#disco-soon` ("Coming soon") dashed border/card and the `.paper--grid` releases card extend past the right edge of the screen and are sliced off by `.scene { overflow: clip }`** (so `overflowX` stayed `0` while content clipped!).
- **Root Cause:**
  1. `.scene__inner` (`public/css/v2/layout.css:79`) declares `display: grid` without `grid-template-columns: minmax(0, 1fr)`, so its implicit track expands to `min-content` width (`~385px`) forced by `.sec-title__en` (`DISCOGRAPHY` at `40px` + `.sec-title__num` `62px` + clover).
  2. `.soon--wide` (`layout.css:278`) sets `grid-template-columns: 1fr` instead of `minmax(0, 1fr)`.
- **Fix:** Add `grid-template-columns: minmax(0, 1fr)` on `.scene__inner` and `.soon--wide` at `<= 799px`, and reduce `.sec-title__en` minimum fluid size on narrow phones (e.g. `clamp(30px, 1.1rem + 4vw, 86px)` or `overflow-wrap` / tighter `gap` on `< 420px`) so `DISCOGRAPHY 🍀` fits inside `328px`.

### 4.2 `1000px` Japanese Navbar Two-Line Wrapping & Hero Overlap (P0)
- **Observed in:** `breakpoint-1000-home-ja.png` (`1000×800`, `navPillRect: { top: 12, bottom: 102 }`, `navOverlapsHomeComp: true`).
- **Symptom:** Right above the `max-width: 999px` mobile-menu switch, all five Japanese nav links (`ホー\nム`, `プロ\nフィール`, `ニュー\nス`, `ディスコグラ\nフィ`, `ギャラ\nリー`) and `モーショ\nンON` wrap onto 2 vertical lines. The expanded `90px`-tall pill overlaps the `LATEST NEWS` heading below it.
- **Root Cause:** `.nav-pill__links a` (`components.css:328`) and `.motion-toggle` (`components.css:119`) omit `white-space: nowrap`, and `999px` is too narrow for the full desktop pill in Japanese.
- **Fix:** Add `white-space: nowrap` to `.nav-pill__links a` and `.motion-toggle`, and raise the mobile-menu collapse breakpoint from `max-width: 999px` to `max-width: 1120px` (matching `.home-comp`'s `1099px` breakpoint, or shrink padding/gap at `1000–1150px`).

### 4.3 `390px` Japanese `メニュー` Button Two-Line Wrapping (P1)
- **Observed in:** `mobile-390-home-ja.png`, `mobile-390-about-ja.png`.
- **Symptom:** The green `.menu-btn` pill wraps `メニュー` into `メ\nニュー` at `390px` (while `360px` EN `menu` fits on one line).
- **Cause:** `.menu-btn` (`layout.css:36-39`) lacks `white-space: nowrap` and `flex: none`.

### 4.4 `800×360` Landscape Phone Loader Collision (P1)
- **Observed in:** `landscape-800x360-loader.png`.
- **Symptom:** At `360px` viewport height, `.loader__status` (`top: 50%; translate: 0 -50%`) pushes `#loader-fact` ("Did you know? …") directly on top of `.loader__made` (`right: 4%; bottom: 5%`), overlapping the Moeko Works logo and credit text.
- **Fix:** Add a `@media (max-height: 500px)` rule in `layout.css` to stack `.loader__status` higher (`top: 42%`), hide or compact `.loader__fact`, or dock `.loader__made` to `left: 5%; bottom: 5%` alongside `.loader__logo` (or top-left).

### 4.5 15px Pink `scrollbar-gutter` Strip Beside `.backdrop` and `.loader` (P1)
- **Observed in:** All desktop, laptop, and tablet screenshots (`desktop-1920-*`, `laptop-1366-*`, `tablet-768-*`, `landscape-800x360-*`), and confirmed by `overflowX: -15`.
- **Symptom:** A solid `15px` `--pink-300` (`#fe9fb9`) vertical bar appears on the right edge of every full-bleed background artwork and the loader screen.
- **Cause:** `html { scrollbar-gutter: stable; }` (`layout.css:16`) reserves 15px on the root element outside the layout viewport, while `.backdrop` and `.loader` use `position: fixed; inset: 0` (which fills only the layout viewport inside the gutter).
- **Fix:** Remove `scrollbar-gutter: stable` on `html` (or use `scrollbar-gutter: stable` only when scroll-locked if needed, or accept normal scrollbar overlap / `overflow-y: scroll` / custom width).

### 4.6 Home Overlay & Decoration Collisions (`1920×1080` & `1366×768`) (P1)
- **Observed in:** `desktop-1920-home.png`, `laptop-1366-home-en.png`, `laptop-1366-home-ja.png`, and `homeGeometry` telemetry:
  - **`1920×1080`:** `.home-badge` (`left: 36%; bottom: 13%`, `layout.css:109`) overlaps the right edge of `#home-fanart` (`badgeOverlapsLeft: true`). `.scroll-cue` (`bottom: 92px`, `layout.css:110`) touches/overlaps the upper edge of the tilted `.marquee` (`scrollCueOverlapsMarquee: true`).
  - **`1366×768`:** `.home-badge` sits over Kotoha's chin/collar, and `.scroll-cue` intersects the bottom of `.home-badge` (`scrollCueOverlapsHomeComp: true`) and touches `.marquee` in JA (`scrollCueOverlapsMarquee: true`).
- **Fix:** Shift `.home-badge` slightly right/higher (or hide below `1500px` where the center character gap narrows) and raise `.scroll-cue` slightly (`bottom: 108px` or place it cleanly above the marquee with a subtle pill backdrop).

### 4.7 Mobile Lightbox Close Button Clipped & Nav Arrows Over Artwork (P1)
- **Observed in:** `mobile-390-lightbox.png` (`close: { left: 352, right: 392, vw: 390, clipped: true }`).
- **Symptom:** `.lightbox__close` (`top: -14px; right: -14px`, `components.css:408`) extends `2px` beyond the `390px` viewport right edge (`14px` on narrower phones if dialog width reaches `94vw`), and `.lightbox__nav--prev/next` overlap the image edges directly over artwork details.
- **Fix:** On `@media (max-width: 699px)`, inset `.lightbox__close` inside the dialog frame (`top: 8px; right: 8px`) and adjust padding/controls below the image or with subtle translucent backing.

### 4.8 Additional Responsive & Layout Notes (P2)
- **`390px` `DISCOGRAPHY` title (`mobile-390-discography-en.png`):** The gold clover after `DISCOGRAPHY` is clipped at the right viewport border.
- **`1366×768` JA Footer (`laptop-1366-footer-ja.png`):** Column 4 (`イラストクレジット`) wraps beneath its gold clover icon because `.mini-title` uses `flex-wrap: wrap` (`layout.css:114`) without keeping the icon inline (`flex-wrap: nowrap` or smaller clamp on footer `.mini-title__en`).
- **`800×360` Landscape About (`landscape-800x360-about.png`):** `.v-text` (`ことはってどんな人？`) is only hidden at `max-width: 799px` (`layout.css:271, 279`), so at `800px` it remains visible and collides with `.about-bio`. Also `.scene--home` at `800×360` renders the 2-column grid in a `360px`-tall viewport, leaving only the logo and two social pills above the fold.
- **Mobile Home Stacking (`tablet-768-home.png`, `mobile-390-home-en.png`):** Below `800px`, `.home-comp__left` (6 blocks including `#home-soon` and `#home-fanart`) stacks completely above `.home-comp__right` (`LATEST NEWS` + featured video polaroid), pushing the featured video far below the fold.
- **About `.mascot-peek` (`desktop-1920-about.png`):** Positioned at `bottom: -6px` with `.deco-parallax`, leaving only the mascot's hat peeking at the bottom edge of the `1080px` screen.
- **Footer Contact Link Wrapping (`desktop-1920-footer.png`):** `"Moeko Works contact form ↗"` splits awkwardly across lines (`...contact\nform ↗`).
- **Discography Placeholder Covers (`tablet-768-discography.png`):** Long titles inside `112px` `.sleeve__cover` break mid-word (`影響力∞アイ\nドル`, `オトメノホン\nキ`).

---

## 5. Typography, Design System & WCAG AA Contrast Audit

### 5.1 Violation of `docs/DESIGN_SYSTEM.md` "Nothing Smaller Than 13 px" Rule (P2)
`docs/DESIGN_SYSTEM.md` §2 & §7 specify **"Nothing smaller than 13 px"** / **"body never under 13 px"**. Playwright found **11 public elements** (plus `.sleeve__cover b` at `10px`) and **6 admin elements** below `13px`:

| Context | Selector / Element | File & Line | Computed Size |
|---|---|---|---|
| Public | `.sec-title__num small` ("NO.") | `components.css:437` | **9 px** |
| Public | `.week__tag` ("21:00") | `components.css:526` | **10 px** |
| Public | `.sleeve__cover b` ("TIE-IN") | `components.css:277` | **10 px** |
| Public | `.flip__unit small` ("days/hrs/min/sec") | `components.css:163` | **11 px** |
| Public | `.week__day` ("MON…SUN") | `components.css:523` | **11 px** |
| Public | `.stamp` ("NEW") | `components.css:214` | **11 px** |
| Public | `.maker-card small` ("MADE BY") | `layout.css:204` | **11 px** |
| Public | `.label-chip` ("HaKoniwalily") | `components.css:493` | **12 px** |
| Public | `.ticket__stub span` ("Next stream" in EN; `13px` in JA) | `components.css:140` | **12 px** |
| Public | `.ribbon` ("Latest") | `components.css:198` | **12 px** |
| Public | `.facts dt` ("BIRTHDAY…") | `components.css:251` | **12 px** |
| Public | `.tile__credit` ("by @kuroli") | `components.css:313` | **12 px** |
| Public | `.badge-round text` (circular SVG path) | `components.css:475` | **12.5 px** |
| Admin | `.chart__tick` (SVG axis ticks) | `admin.css:330` | **11 px** |
| Admin | `.sidebar__label` ("Content", "Records", "Account") | `admin.css:222` | **12 px** |
| Admin | `.field__count` ("0 / 500") | `admin.css:157` | **12 px** |
| Admin | `.pill`, `.tile__ok`, `.kpi__sub`, `.chart-legend`, `.chart-note` | `admin.css:124, 311, 319, 347, 351` | **12.5 px** |

### 5.2 WCAG 2.1 AA Contrast Audit (P1)
Measured in Chromium using WCAG 2.1 relative luminance and alpha compositing against `#fffaf2` (paper) / `#fe9fb9` (pink base) / `#ffe2eb` (footer):

| Element | Colors (FG / BG) | Size & Weight | Ratio | AA Target | Result |
|---|---|---|---|---|---|
| `.foot__brand a` (footer contact link) | `--green-700` `#2f7a1f` on `--pink-100` `#ffe2eb` | `15–17 px`, `500` | **4.42:1** | 4.50:1 | **FAIL** |
| `#gallery-end` (`.sticker--sm` on `360–390px`) | `#fff` on `--green-600` `#4e8a2c` | `17.16–17.31 px`, `700` | **4.20:1** | 4.50:1 | **FAIL** |
| `.marquee__track span` (on `360–768px`) | `#fff` on `--green-600` `#4e8a2c` | `16.48–18.24 px`, `700` | **4.20:1** | 4.50:1 | **FAIL** |
| `/login` `.sticker--sm` (`1366px`) | `#fff` on `--green-600` `#4e8a2c` | `18 px`, `700` | **4.20:1** | 4.50:1 | **FAIL** |
| `.sec-title__en` (`ABOUT`, `NEWS`, etc.) | `--green-500` `#63a23d` on `#fff` stroke | `40–86 px`, `700` | **3.10:1** | 3.00:1 (Large) | Pass (borderline) |
| `.nav-pill__links a` / `aria-current="true"` | `#2f7a1f` / `#b8325f` on paper | `17 px`, `600` | **5.33:1** | 4.50:1 | Pass |
| `.note__title` / `.facts dd` / `.tile__credit` | `--ink` `#2b3326` on paper | `12–22 px` | **12.15–13.09:1** | 4.50:1 | Pass |
| `.week__day.is-stream` / `.soon .sticker` | `#fff` on `--pink-700` `#b8325f` | `11–22 px`, `700` | **5.74:1** | 4.50:1 | Pass |
| `.note .date-chip` / `.note .chip` | `--green-700` `#2f7a1f` on `--green-50` `#f2f9ec` | `13–14 px`, `600–700` | **4.98:1** | 4.50:1 | Pass |
| Admin `.welcome__text p`, `.tile__label`, `.kpi__label` | `--ink-soft` `#56614f` on `--paper` | `13.5–16 px` | **6.28:1** | 4.50:1 | Pass |
| Admin `.kpi__value`, `.pill--draft`, `.pill--owner` | `--pink-700` / `--ink-soft` / `--amber-ink` | `12.5–30 px` | **5.52–5.72:1** | 4.50:1 | Pass |

**Why the 3 green sticker/marquee failures occur:** `--green-600` (`#4e8a2c`) with white text is `4.20:1` — only AA-compliant for **large bold text (`>= 18.67px` bold)**. When fluid `--fs-title` / `--fs-lead` shrinks below `18.67px` on mobile/tablet (or `18px` on `.sticker--sm` in `admin.css:197`), it drops below the large-text threshold and fails 4.5:1. Using `--green-700` (`#2f7a1f`, `5.4:1` on white) as the darker gradient stop or background fixes all three; using `--green-900` (`#1f4f15`) for `.foot__brand a` fixes the footer link.

### 5.3 `.stitch` Density Compliance
Measured visible `.stitch` elements per section: `home`: **1–2** (`#ticket` + `#home-soon` on tall viewports), `about`: **1** (`.profile`), `discography`: **1** (`#disco-soon`), `news`: **0**, `gallery`: **0**, `site-footer`: **0** — well within the 4–6 per screen design-system budget.

---

## 6. Admin Panel & Login Audit

Visual inspection of `login-1366-en.png`, `login-390-en.png`, `admin-1366-dashboard-en.png`, `admin-1366-dashboard-ja.png`, `admin-1366-news.png`, `admin-1366-news-dialog.png`, `admin-1366-gallery.png`, `admin-1366-accounts.png`, `admin-1366-forced.png`, `admin-390-dashboard.png`, and `admin-390-drawer.png` shows a polished, readable, cohesive interface (`overflowX: 0` across all viewports). Issues found:

1. **Mobile Topbar Icon Buttons Lack Accessible Names (`<= 900px`) (P1):**
   - In `public/admin.html:27-28`, `View site` and `Sign out` are `<a ...><i></i> <span>View site</span></a>` and `<button ...><i></i> <span>Sign out</span></button>`.
   - At `@media (max-width: 900px)` (`public/css/admin.css:448`), `.topbar__right .btn span { display: none; }` removes those spans from the accessibility tree, leaving icon-only controls with **no accessible name** (unlike `#nav-toggle`, which correctly uses `<span class="visually-hidden">`).
2. **`.sticker--sm` Contrast on `/login` (`1366px`) (P1):**
   - `admin.css:192, 197` renders `18px` bold white text on `#63a23d → #4e8a2c` (`4.20:1` < `4.5:1`).
3. **Sub-13px Admin Typography (P2):**
   - `.sidebar__label` (`12px`), `.field__count` (`12px`), `.pill`, `.tile__ok`, `.kpi__sub`, `.chart-legend`, `.chart-note` (`12.5px`), `.chart__tick` (`11px`).
4. **Dashboard Grid Balance (`1366px`, P3):**
   - `stat-grid` (`minmax(290px, 1fr)`) puts 3 cards on row 1 and 1 orphan card (`Countries`) on row 2 under Audience, and 3+2 cards under Engagement (`admin-1366-dashboard-en.png`).

---

## 7. Static Code, Architecture & Asset Hygiene Findings

1. **Invalid HTML Nesting & Mobile Paging Bug in `lists.js` (`public/js/public/lists.js:23-26` + `layout.css:277`) (P1):**
   - `pagedList()` appends `<div class="list-sentinel">` directly inside `<ol class="timeline">` (`#achievements-list`), which is invalid HTML (`<div>` cannot be a direct child of `<ol>`).
   - At `<= 799px`, `layout.css:277` sets `.news-list, .sleeves, .disco-comp .timeline { max-height: none; overflow: visible; }`. Because `pagedList` creates `new IntersectionObserver(..., { root: container })`, a non-scrolling `overflow: visible` container exposes `sentinel` inside its own box immediately — if more than 1 page of records exists, mobile could eagerly auto-fetch all pages at once instead of paginating on page scroll.
2. **Dead / Leftover CSS & Unused Assets (P3):**
   - `public/css/v2/tokens.css:5`: `@layer legacy` is declared, though `site.css` was deleted.
   - `public/css/v2/sections.css:26-27`: `.art` and `.art > img` are unused now that backgrounds live in `.backdrop`.
   - `public/css/v2/motion.css:38, 70`: `.push-in` and `.art-camera > img` have no matching HTML elements.
   - `public/css/v2/layout.css:266`: `.v-text--home` selector does not exist in `index.html`.
   - `public/css/v2/layout.css:142`: `drop-shadow(0 0 0 var(--white))` has `0px` blur/offset (a visual no-op).
   - `public/assets/svg/clover-fill.svg`, `clover-outline.svg`, `divider.svg` are unused v1 files still emitted by `scripts/optimize-images.js:95-97` (`clover-outline.svg` is also a hollow outline, contrary to v2 direction).
   - `docs/DESIGN_SYSTEM.md` §5.4 and `docs/plans/MIGRATION.md` §5 still reference `public/js/public/motion/wipe.js`, which does not exist in the repository.
3. **Bilingual / Content Notes (P2):**
   - In `public/index.html:230, 321, 347`, `.mini-title__en` (`LATEST NEWS`, `LATEST WORKS`, `ACHIEVEMENTS`) and `.sec-title__ja` (`プロフィール`, `ニュース`, `ディスコグラフィ・実績`, `ファンアート`) are intentionally fixed bilingual pairs, while `#home-fanart` (`public/js/public/home.js:75`) dynamically switches `.mini-title__en` between `"FAN ART"` and `"ファンアート"` — slightly inconsistent styling semantics on the same Home screen.
   - `public/js/public/data.js:18` lists `{ id: 'booth', label: 'BOOTH (goods)', url: 'https://hanon-goods.booth.pm/' }` (shared HaKoniwalily/Hanon BOOTH store, documented in `docs/plans/FORHANON.md:266`).

---

## 8. Prioritized Remediation Plan

### P0 — Critical (Runtime Error & Severe Layout Clipping)
1. **Fix `marquee.js` `InvalidStateError` (`public/js/public/motion/marquee.js`):** Wrap `play()`/`pause()` and negative-rate transitions safely (keep `currentTime` safely positive inside headroom bounds before `pause()`/`play()` and guard against thrown `InvalidStateError`).
2. **Fix `360px` Discography horizontal clipping (`public/css/v2/layout.css:79, 278` & `components.css:440`):** Add `grid-template-columns: minmax(0, 1fr)` to `.scene__inner` and `.soon--wide` (at `<= 799px`), and lower the minimum `clamp()` font-size of `.sec-title__en` on narrow phones so `DISCOGRAPHY 🍀` fits inside `328px` without slicing `#disco-soon` or `.sleeves`.
3. **Fix `1000px` JA Navbar wrapping & overlap (`public/css/v2/components.css:119, 328` & `layout.css:24`):** Add `white-space: nowrap` to `.nav-pill__links a` and `.motion-toggle`, and move the mobile-menu breakpoint from `999px` to `1120px` (or compact pill spacing from `1000px`–`1140px`).

### P1 — High (Responsive Polish, Accessibility, Contrast & Error States)
4. **Fix `390px` JA `メニュー` wrapping (`public/css/v2/layout.css:36`):** Add `white-space: nowrap; flex: none;` to `.menu-btn`.
5. **Fix `800×360` Landscape Loader collision (`public/css/v2/layout.css:246-259`):** Add `@media (max-height: 500px)` rules so `.loader__status` and `.loader__made` do not collide.
6. **Fix `15px` pink `scrollbar-gutter` strip (`public/css/v2/layout.css:16`):** Remove `scrollbar-gutter: stable` from `html` (or compensate `.backdrop`/`.loader` width) so full-bleed artwork reaches the right edge.
7. **Resolve Home `.home-badge` & `.scroll-cue` overlaps (`public/css/v2/layout.css:109-111`):** Reposition `.home-badge` / `.scroll-cue` so neither overlaps `#home-fanart` or `.marquee` at `1920×1080` and `1366×768`.
8. **Fix Mobile Lightbox close button clipping (`public/css/v2/components.css:408`):** Inset `.lightbox__close` (`top: 8px; right: 8px`) on `@media (max-width: 699px)`.
9. **Fix WCAG 2.1 AA contrast failures (`public/css/v2/tokens.css`, `components.css`, `layout.css`, `admin.css`):**
   - Darken `.foot__brand a` (or footer links on `--pink-100`) from `--green-700` (`4.42:1`) to `--green-900` (`#1f4f15`).
   - Use `--green-700` (`5.4:1`) on `.sticker`, `.sticker--sm`, and `.marquee` (or keep text `>= 18.67px` bold everywhere) so white-on-green passes AA at all viewport sizes.
10. **Fix `loadHome()` error-state race (`public/js/public/main.js:102-113, 270`):** Render `stateNote('error', ...)` into both `#home-video` and `#home-news`, set `dataset.state = 'error'`, and guard `onLangChange` against overwriting error states with empty states.
11. **Fix Calm Mode hover selectors (`public/css/v2/motion.css:136`):** Disable `:root[data-motion='calm']` hover movement on `.btn:hover` (`transform: none`), `.sleeve:hover .sleeve__disc` (`translate: none; rotate: none`), and `.tile:hover img` (`scale: none`).
12. **Add accessible names for Admin mobile topbar buttons (`public/admin.html:27-28`):** Replace `display: none` text hiding with `.visually-hidden` below `900px` (or add `data-i18n-attr="aria-label:..."`).
13. **Fix `lists.js` `<ol>` sentinel & mobile observer (`public/js/public/lists.js:23-26`):** Use `<li class="list-sentinel" aria-hidden="true">` when `container.tagName === 'OL' || container.tagName === 'UL'`, and switch `root` to `null` (viewport) when `getComputedStyle(container).overflowY === 'visible'`.

### P2 — Medium (Design System Alignment & UX Refinements)
14. **Audit `< 13px` text sizes:** Raise `.label-chip`, `.ticket__stub span`, `.ribbon`, `.facts dt`, `.tile__credit`, `.flip__unit small`, `.week__day`, `.stamp`, `.maker-card small` and admin `.sidebar__label` / `.pill` / `.kpi__sub` where legible without breaking compact layouts, or update `docs/DESIGN_SYSTEM.md` to explicitly exempt micro-badges/axis ticks.
15. **Fix `1366×768` JA Footer heading wrap & `800px` `.v-text`:** Add `flex-wrap: nowrap` on footer `.mini-title`, hide `.v-text` up to `max-width: 899px` (or when `max-height: 500px`), and prevent awkward wrapping on `.foot__brand a`.
16. **Fix `openLightbox()` `.no-anim` fallback (`public/js/public/gallery.js:103`)** and **polish `markNav()`** (skip non-nav `[data-nav-link]` buttons for `aria-current`, park/hide `.nav-pill__dot` on footer, recalculate `--dot-x` on resize across `1000px`).
17. **Consider mobile Home order (`<= 799px`):** Move Featured Video & Latest News above secondary Home widgets (`#home-soon`, `#home-fanart`), or show a compact top summary so first-screen mobile visitors see Kotoha's latest work immediately.

### P3 — Low (Code & Asset Cleanup)
18. Remove dead CSS (`@layer legacy`, `.art`, `.art-camera`, `.push-in`, `.v-text--home`, zero-blur `drop-shadow`), stop generating unused v1 SVGs (`clover-fill.svg`, `clover-outline.svg`, `divider.svg`) in `scripts/optimize-images.js`, and remove stale `wipe.js` mentions from `docs/DESIGN_SYSTEM.md` and `docs/plans/MIGRATION.md`.
