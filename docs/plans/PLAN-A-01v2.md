# PLAN-A-01v2 — React + Express Migration & Live Neon Database Migration Plan

**Branch:** `kotoha-v2` (branched from `main` @ `2189f7c`)  
**Date:** 2026-12-02  
**Status:** Draft — awaiting Owner decisions (§2) before Phase 1 execution  
**References:** `docs/DESIGN_SYSTEM.md`, `docs/VISUAL_AUDIT_REPORT.md`, `docs/plans/PROGRESS.md`, `docs/plans/MIGRATION.md`, `db/migrations/0001_init.sql`, `vercel.json`

---

## 1. Executive Summary & Feasibility Verdict

### Verdict: **Yes — Fully Possible (High Confidence)**

Migrating `kotoha-fansite` from static HTML + vanilla ES modules + grouped Vercel `(req, res)` functions to **React (Vite) + Express** while **migrating/preserving the live Neon PostgreSQL database** is completely feasible without losing content, admin accounts, analytics history, or the "Clover Scrapbook" visual identity.

### Key Architectural Problems & Constraints (Must Be Handled Upfront)

1. **Express on Vercel Serverless vs. Standalone Node Server:**
   - Today `vercel.json` serves `public/` and routes `/api/{public,auth,admin,track}` to 4 standalone Node functions.
   - Express can run **both** on Vercel Serverless (exporting the Express `app` from `server/app.js` and wrapping it in a single `api/index.js` Vercel Function with `/api/(.*)` rewrite) **and** as a standalone Node HTTP server (`server/index.js`) for local development or non-Vercel hosting.
   - Keeping Vercel Functions in `sin1` preserves `x-vercel-ip-country` (used by `/api/public/geo`), `PUBLIC_CACHE` (`s-maxage=60, stale-while-revalidate=86400`), and free static CDN delivery.

2. **`navigator.sendBeacon` `text/plain` Content-Type Trap:**
   - `public/js/public/track.js` sends analytics beacons using `navigator.sendBeacon('/api/track', JSON.stringify(...))`, which browsers transmit as `Content-Type: text/plain;charset=UTF-8` (not `application/json`).
   - Express's `express.json()` **ignores `text/plain` bodies**, which would silently drop all analytics. `/api/track` must use `express.text({ type: ['text/plain', 'application/json'], limit: '16kb' })` and parse JSON explicitly.

3. **Reverse Proxy Headers, `__Host-` Cookies & `assertSameOrigin`:**
   - `lib/auth.js` relies on `req.headers['x-forwarded-proto'] === 'https'` to set `__Host-kf_session` (`Secure; HttpOnly; SameSite=Strict; Path=/`).
   - `lib/http.js` relies on `x-forwarded-host`, `x-forwarded-for`, and `origin`.
   - Express **must** set `app.set('trust proxy', 1)` and pass raw `req`/`res` cleanly to `lib/auth.js` and `lib/http.js` helpers (and avoid calling `express.json()` before routes that expect `req.body` or raw stream handling without matching `lib/http.js:readJson`).

4. **First-Paint Spinning Loader & Pre-Paint State (No FOUC):**
   - Currently `public/index.html` paints `#fe9fb9` + the two CSS-spinning clovers immediately before any JS module loads, and `public/js/motion-boot.js` + `public/js/prepaint.js` set `data-motion`, `lang`, and `data-loader-art` synchronously in `<head>`.
   - A standard empty `<div id="root"></div>` React mount would flash blank pink while Vite's JS bundle downloads. Therefore, `client/index.html` **must retain** the critical loader CSS, static SVG spinner markup, and classic blocking `motion-boot.js` / `prepaint.js` scripts (or inline minimal critical pre-paint config if CSP permits — keeping external blocking scripts avoids CSP hash churn), and React should hand off smoothly once ready (`waitForAssets` → iris exit → unmount/remove loader).

5. **Strict Content Security Policy (CSP) & Subresource Integrity (SRI):**
   - `vercel.json` enforces `script-src 'self' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net` (no `'unsafe-inline'`, no `'unsafe-eval'`).
   - Vite production builds emit external hashed ES module scripts (compatible with strict CSP), **and** bundling `gsap`, `lucide-react`, and `canvas-confetti` via npm eliminates third-party CDN/SRI breakage risks and simplifies offline/local dev. Note: `vite dev` HMR uses WebSocket/inline styles in development only; production `vite build` must pass `vercel.json` CSP with zero violations.

6. **Neon Serverless Connection Limits & Cold Wake (~10 s):**
   - Neon free-tier compute sleeps after ~5 minutes of idle time and takes ~10 s to wake.
   - On Vercel Serverless, opening traditional `pg.Pool` TCP connections per lambda risks connection exhaustion. Keep `@neondatabase/serverless` HTTP (`neon()`) in `lib/db.js` for runtime Express routes on Vercel, and reserve `Pool` (`DATABASE_URL_UNPOOLED`) strictly for CLI scripts (`migrate.js`, `pg_dump`/`pg_restore`). Keep `PUBLIC_CACHE` (`s-maxage=60, stale-while-revalidate=86400`) on `GET /api/public/*`.

7. **Missing `.env.local` in Current Workspace:**
   - `.env.local` is not currently present in the workspace. Before executing any live Neon inspection, branching, dump, or migration step, pull environment variables from Vercel (`vercel env pull .env.local`) or populate `.env.local` from `.env.example`.

8. **Native `@node-rs/argon2` Runtime Compatibility:**
   - `lib/password.js` uses `@node-rs/argon2` (`^2.2.1`), which is already verified on Vercel Node 24 (`sin1`). Keep `engines.node >= 22` and avoid Alpine/musl containers without native build/prebuilt binaries if deploying Express outside Vercel.

---

## 2. Owner Decisions Required Before Phase 1

Please confirm these four choices before implementation starts:

| # | Decision | Option A (Recommended) | Option B |
|---|---|---|---|
| **D1** | **Express Hosting** | **Vercel Serverless Adapter (`api/index.js`) + Static Vite `dist/`** — keeps free hosting, `sin1` region, CDN edge cache, and `x-vercel-ip-country` geo detection | **Standalone Node Server** (Render / Railway / Fly / VPS) — persistent Express process; needs custom geo header/IP lookup and CORS if split from frontend |
| **D2** | **Neon DB Migration Scope** | **Same Live Neon Project (`odd-base-44136456`) via Neon Branching** — create a `kotoha-v2` Neon branch for dev/preview; zero downtime and zero data movement needed because schema is 100% compatible | **Physical Migration to New Neon Project / Region / Account** — `pg_dump` / `pg_restore` to a brand-new Neon instance + env var cutover |
| **D3** | **Frontend Language** | **TypeScript (`.tsx`)** — strict types for API responses, i18n keys, and admin forms | **JavaScript (`.jsx`)** — faster migration, matches existing JS codebase |
| **D4** | **Motion & Icon Libraries** | **Bundle via npm (`gsap`, `lucide-react`, `canvas-confetti`)** — removes external jsdelivr dependency and SRI maintenance | **Keep CDN `<script>` tags** with pinned SRI hashes |

---

## 3. Target Architecture & Directory Structure

### 3.1 Proposed Workspace Layout

```text
kotoha-fansite/
├── api/
│   └── index.js                # Thin Vercel Function entry: `export default app` (Express)
├── server/
│   ├── app.js                  # Express app factory (middleware + routes, testable without listening)
│   ├── index.js                # Standalone HTTP listener (`PORT=3000`, loads .env.local for local dev)
│   ├── middleware/
│   │   ├── security.js         # Security headers / CSP (dev parity with vercel.json), trust proxy
│   │   ├── origin.js           # assertSameOrigin wrapper for state-changing routes
│   │   ├── auth.js             # Express wrappers for requireAdmin / requireOwner
│   │   └── error.js            # Maps HttpError -> structured JSON + 500 fallback
│   └── routes/
│       ├── public.js           # GET /api/public/{home,geo,videos,news,achievements,discography,gallery}
│       ├── auth.js             # /api/auth/{login,logout,me,change-password,preferences,logout-others}
│       ├── admin.js            # /api/admin/{summary,analytics,videos,news,achievements,discography,gallery,archive,activity,accounts}
│       └── track.js            # POST /api/track (parses text/plain + application/json)
├── lib/                        # Reused verbatim (business logic, SQL, Argon2id, Cloudinary, analytics)
│   ├── analytics.js
│   ├── archive.js
│   ├── auth.js
│   ├── cloudinary.js
│   ├── db.js
│   ├── http.js
│   ├── paging.js
│   ├── password.js
│   └── validate.js
├── client/                     # Vite + React frontend
│   ├── index.html              # Preserves critical pink loader CSS, SVG spinner, SEO JSON-LD, blocking boot scripts
│   ├── public/                 # Static pass-through: assets/, locales/, favicon*, robots.txt, sitemap.xml, google*.html, js/prepaint.js, js/motion-boot.js
│   └── src/
│       ├── main.tsx            # React Router entry: `/` (eager), `/login` & `/admin/*` (lazy-loaded chunks)
│       ├── styles/v2/          # Existing tokens.css, base.css, components.css, sections.css, layout.css, motion.css, admin.css
│       ├── context/            # I18nProvider, MotionProvider, AuthProvider
│       ├── hooks/              # useTrack, useCountdown, usePagedList, useScrollLife, useBackdrop, useMarquee
│       ├── components/common/  # CloverSprite, Icon, LangPill, MotionToggle, Sticker, StateNote
│       ├── pages/public/       # PublicPage + Home, About, News, Discography, Gallery, Footer, MobileMenu, Lightbox
│       └── pages/admin/        # LoginPage, AdminLayout, ForcedPassword, Dashboard (+ SVG Charts), ContentManager, GalleryManager, Archive, Activity, Accounts, MyAccount
├── db/                         # Unchanged: migrations/0001_init.sql + seed.sql
├── scripts/                    # migrate.js, run-sql.js, admin-bootstrap.js, seed-gallery.js, optimize-images.js, prelaunch-reset.js
├── docs/
├── package.json                # Unified dependencies + workspaces or single root scripts (`dev`, `build`, `preview`, `start`)
├── vite.config.ts              # Outputs to `dist/`, proxies `/api/*` to Express `:3001` during `vite dev`
└── vercel.json                 # `outputDirectory: "dist"`, `/api/(.*)` -> `/api/index.js`, SPA fallback excluding static/API paths
```

### 3.2 API & Route Contract Parity
All existing endpoints remain **100% URL- and payload-compatible** during the migration so frontend and backend can be verified independently:
- `GET /api/public/{home,geo,videos,news,achievements,discography,gallery}`
- `POST /api/track`
- `POST /api/auth/{login,logout,change-password,preferences,logout-others}` & `GET /api/auth/me`
- `/api/admin/{summary,analytics,videos,news,achievements,discography,gallery,archive,activity,accounts}`
- Client routes: `/` (Public), `/login` (Admin sign-in), `/admin` (Admin SPA; hash or nested routes `/admin/news`, `/admin/gallery`, etc. with backwards-compatible `#/news` redirect).

---

## 4. Live Neon Database Migration Plan

### 4.1 Schema Compatibility Audit (`db/migrations/0001_init.sql`)
All **13 tables** (`schema_migrations`, `admin_users`, `admin_sessions`, `login_attempts`, `videos`, `news`, `achievements`, `discography_items`, `gallery_images`, `archived_content`, `activity_log`, `analytics_events`, `analytics_daily`), sequence `admin_number_seq` (starts at 2, minvalue 2), trigger function `set_updated_at()`, and partial unique index `admin_users_single_owner` are pure PostgreSQL 17 and **require zero schema changes** for React + Express.

### 4.2 Scenario A — Keep Live Neon Project (`odd-base-44136456`) with Branch Isolation (Recommended)
Use Neon's copy-on-write branching so `kotoha-v2` never risks mutating production data while testing Express:

1. **Pull current secrets locally (do not commit `.env.local`):**
   ```powershell
   vercel env pull .env.local
   npm.cmd run db:status
   ```
2. **Create an isolated Neon branch `kotoha-v2` from `main` (`br-tiny-credit-b3dga6s5`):**
   - Via Neon Console or Neon CLI: create branch `kotoha-v2` parented to `main` (inherits all 13 tables, `admin_users`, seeded content, gallery metadata, and analytics history).
   - Point `.env.local` (`DATABASE_URL` and `DATABASE_URL_UNPOOLED`) and Vercel **Preview** env vars (scoped to branch `kotoha-v2`) to the `kotoha-v2` Neon branch.
3. **Future Schema Changes (if any `0002_*.sql` is added later):**
   - Always take a Neon restore point/snapshot on `main` first (`docs/plans/PROGRESS.md` §1 rule 5).
   - Use backward-compatible expand-and-contract SQL migrations so production (`main`) and preview (`kotoha-v2`) never break mid-deploy.
4. **Production Cutover:**
   - Merge `kotoha-v2` → `main` on GitHub. Production Vercel already points `DATABASE_URL` at Neon `main`, yielding **zero-downtime cutover with zero data copy risk**.

### 4.3 Scenario B — Physical Migration to a New Neon Project / Region / Account
Use this procedure **only** if moving live data to a brand-new Neon project/database:

1. **Pre-Flight Snapshot & Baseline Counts (Source DB):**
   - Export `.env.local` with `SRC_DATABASE_URL_UNPOOLED` (the unpooled direct host, without `-pooler`, required by `pg_dump`).
   - Run baseline audit queries against source DB and record output:
     ```sql
     SELECT table_name,
            (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I', table_name), false, true, '')))[1]::text::int AS row_count
       FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;

     SELECT last_value, is_called FROM admin_number_seq;
     SELECT * FROM schema_migrations ORDER BY name;
     ```
2. **Provision Target Neon Project:**
   - Create target Neon project (PostgreSQL 17, recommended region `aws-ap-southeast-1` Singapore to match Vercel `sin1`).
   - Copy target pooled `TGT_DATABASE_URL` and unpooled `TGT_DATABASE_URL_UNPOOLED`.
3. **Maintenance Window (Brief Write Freeze for Zero Data Loss):**
   - Avoid admin edits for ~5 minutes during dump/restore (optionally set a temporary read-only flag on admin mutations or avoid signing in).
   - Note: `analytics_events` may receive public `POST /api/track` rows during cutover; if 100% analytics parity is desired, capture `MAX(id)` before cutover and replay delta rows post-DNS/env swap, or accept the ~2-minute beacon delta.
4. **Dump & Restore (`pg_dump` / `pg_restore`):**
   - Run using PostgreSQL 17 client tools against **unpooled** endpoints:
     ```powershell
     pg_dump "$env:SRC_DATABASE_URL_UNPOOLED" `
       --format=custom `
       --no-owner `
       --no-privileges `
       --file="kotoha_prod_backup.dump"

     pg_restore `
       --dbname="$env:TGT_DATABASE_URL_UNPOOLED" `
       --no-owner `
       --no-privileges `
       --clean `
       --if-exists `
       --exit-on-error `
       "kotoha_prod_backup.dump"
     ```
   - *(Fallback if `pg_dump` is unavailable locally: run `npm.cmd run db:migrate` on target and transfer table data + reset identity sequences `OVERRIDING SYSTEM VALUE` + `setval('admin_number_seq', ...)` via Node script.)*
   - Delete `kotoha_prod_backup.dump` locally after verification (it contains `admin_users.password_hash` and `admin_sessions.token_hash`).
5. **Post-Restore Verification Checklist (Target DB):**
   - [ ] Row counts for all 13 tables match source baseline (`videos`, `news`, `achievements`, `discography_items`, `gallery_images`, `archived_content`, `activity_log`, `admin_users`, `admin_sessions`, `login_attempts`, `analytics_events`, `analytics_daily`, `schema_migrations`).
   - [ ] `admin_number_seq` `last_value` and `is_called` match source (`SELECT last_value, is_called FROM admin_number_seq`).
   - [ ] Identity sequences on all tables are synced (`MAX(id)` ≤ `pg_get_serial_sequence` current value) so new inserts never hit duplicate primary keys.
   - [ ] Triggers (`*_updated_at` calling `set_updated_at()`) and partial unique index `admin_users_single_owner` exist (`\d+ admin_users`).
   - [ ] `npm.cmd run db:status` reports `0001_init.sql` as `applied`.
   - [ ] Verify existing Cloudinary `secure_url` values in `gallery_images` load and Argon2id login works against the target DB.
6. **Cutover & Rollback Window:**
   - Update `DATABASE_URL` (and `DATABASE_URL_UNPOOLED` if stored) in Vercel Project Settings (**Sensitive**, Production + Preview) and trigger a redeploy.
   - Smoke-test `/api/public/home`, `/api/public/gallery`, `/login` → `/admin` dashboard, and `/api/track`.
   - Keep the old Neon project intact (read-only / unused) for **7–14 days** as an instant rollback target before deleting.

---

## 5. Phase-by-Phase Implementation Roadmap

### Phase 0: Environment & Baseline
- Pull `.env.local` (`vercel env pull .env.local`) and verify `npm.cmd run db:status`.
- Set up the `kotoha-v2` Neon branch (Scenario A) or provision target Neon DB (Scenario B).
- Keep `docs/VISUAL_AUDIT_REPORT.md` as the visual parity and regression checklist.

### Phase 1: Express Backend & Vercel Adapter
- Install `express` (and `tsx` / `concurrently` / `@types/express` if TypeScript).
- Build `server/app.js` + `server/index.js` + `api/index.js`:
  - `app.set('trust proxy', 1)`
  - Security headers middleware mirroring `vercel.json` (used in standalone/local mode; Vercel edge headers still apply in prod).
  - `/api/track` route using `express.text({ type: ['text/plain', 'application/json'], limit: '16kb' })`, preserving bot/admin-cookie/origin/flood filtering and `204` response.
  - `/api/public`, `/api/auth`, `/api/admin` Express routers delegating to the existing `lib/` modules (`db.js`, `auth.js`, `password.js`, `validate.js`, `paging.js`, `archive.js`, `cloudinary.js`, `analytics.js`).
  - Central error middleware translating `HttpError` (`status`, `code`, `message`, `fields`) cleanly.
- **Verification:** API parity tests comparing all GET/POST/PATCH/DELETE responses, status codes, `Cache-Control` headers, `__Host-kf_session` cookie attributes, and `401`/`403`/`422`/`409` error shapes against current handlers.

### Phase 2: Live Neon Database Execution
- Execute Scenario A (Neon branch verification) or Scenario B (`pg_dump` / `pg_restore` + checklist).
- **Verification:** Point Express `server/index.js` at the Neon branch/target and test all read/write flows end-to-end (including draft creation + archive + restore).

### Phase 3: Vite + React Core Foundation
- Set up `vite.config.ts` (`root: 'client'`, `build.outDir: '../dist'`, `server.proxy: { '/api': 'http://localhost:3001' }`).
- Preserve `client/index.html` critical paint architecture:
  - Pink `#fe9fb9` background + static `.loader` markup so the two clovers rotate from frame 0.
  - Classic non-module blocking `/js/motion-boot.js` and `/js/prepaint.js` in `<head>` (no inline scripts → CSP stays strict).
  - Copy `public/assets/`, `public/locales/`, favicons, `robots.txt`, `sitemap.xml`, and verification HTML into `client/public/`.
- Port shared CSS (`public/css/v2/*.css` + `admin.css`) preserving exact `@layer` order (`tokens, base, components, sections, motion` — removing dead `@layer legacy`).
- Build React providers:
  - `I18nProvider`: loads `/locales/{en,ja}.json` (or `/locales/admin/{en,ja}.json`), syncs `document.documentElement.lang`, `?lang=`, `localStorage kf_lang`, and `/api/public/geo`.
  - `MotionProvider`: syncs `localStorage kf_motion`, `prefers-reduced-motion`, and `html[data-motion]`.
  - `useTrack`: preserves `section_dwell`, `page_view`, `loader_timing`, and `data-track` event beacons.

### Phase 4: Public Site React Migration + Visual Audit Fixes
Port every section and interactive behavior while fixing the issues documented in `docs/VISUAL_AUDIT_REPORT.md`:
- `Loader`: rotating clover pair, `waitForAssets()` (Tier 1/Tier 2, 3s/6s/10s), wave text, rotating facts, iris exit, plus `@media (max-height: 500px)` fix for `800×360` landscape collision.
- `Backdrop` & `NavPill` & `MobileMenu`:
  - Crossfading fixed backdrop, active-section `IntersectionObserver`, scroll progress clover meter, `confettiBurst` logo click, mobile focus trap + `Escape`.
  - **Audit fixes included:** `white-space: nowrap` on nav links/motion toggle/`.menu-btn`, raise nav collapse breakpoint to `1120px` (fixes `1000px` JA 2-line wrap), remove `scrollbar-gutter: stable` strip beside `.backdrop`/`.loader`, fix `markNav()` `aria-current` scope + footer dot parking + resize observer across breakpoint.
- `HomeSection`:
  - `StreamTicket` (JST countdown + flip digits + `LIVE NOW`), `WeekStrip` (JST Mon–Sun), `ComingSoonMini`, `FanArtCard`, `LatestNews`, `VideoPolaroid` (YouTube privacy embed facade), `Marquee`.
  - **Audit fixes included:** fix `marquee.js` reverse `InvalidStateError`, fix `loadHome()` error/lang race condition, adjust `.home-badge` / `.scroll-cue` placement to remove overlaps at `1920×1080` and `1366×768`.
- `AboutSection`, `NewsSection`, `DiscographySection`, `GallerySection`, `Footer`:
  - `CloverStage` (tappable pose + boing + confetti + June 10 / July 8 celebration), `FilmStrip` + `VideoPolaroid`, `ReleaseSleeve` + `AchievementsTimeline`, `Masonry` + `Lightbox` (View Transitions API + keyboard arrows + `Escape`).
  - **Audit fixes included:** `grid-template-columns: minmax(0, 1fr)` on `.scene__inner` and `.soon--wide` + responsive `.sec-title__en` clamp (fixes `360px` Discography clipping), `<li class="list-sentinel">` inside `<ol>` + viewport root fallback on mobile, inset mobile `.lightbox__close`, fix `openLightbox()` `.no-anim` fallback, fix calm-mode hover resets (`.btn`, `.sleeve:hover .sleeve__disc`, `.tile:hover img`), and fix the 4 WCAG AA contrast pairs (`--green-900` footer link, `--green-700` stickers/marquee).

### Phase 5: Login & Admin SPA Migration
- Lazy-load `/login` and `/admin/*` via `React.lazy()` so public visitors download **0 bytes** of admin code.
- Port `LoginPage`, `ForcedPasswordChange` (live 5-rule checklist), `AdminLayout` (topbar + collapsible sidebar + mobile drawer + accessible `visually-hidden` labels for icon-only buttons `<= 900px`), `DashboardPage` (KPIs + SVG `VisitsChart` & `HoursChart` + `ResizeObserver`), `ContentManager` (Videos + YouTube lookup, News + Links Editor, Achievements, Discography), `GalleryManager` (Cloudinary signed XHR upload + client-side canvas WebP downscale >10 MB / >25 MP), `ArchivePage`, `ActivityPage`, `AccountsPage` (Owner-only), `MyAccountPage`.

### Phase 6: Deployment, CSP & Full Playwright Verification
- Update `vercel.json`:
  - `"buildCommand": "npm run build"`
  - `"outputDirectory": "dist"`
  - Rewrites:
    - `/api/(.*)` → `/api/index.js`
    - SPA fallback for `/login` and `/admin(/.*)?` (and `/`) without shadowing `/api/*`, `/assets/*`, `/locales/*`, `/robots.txt`, `/sitemap.xml`, or `/favicon*`.
  - Keep all security headers, `no-store` / `X-Robots-Tag: noindex, nofollow` on `/(admin|login)` and `/api/(.*)`, and asset caching rules.
- Run full Playwright visual, layout, contrast, CSP, reduced-motion, and end-to-end API audit across all viewports (`1920`, `1366`, `1000`, `768`, `390`, `360`, `800×360`, `/login`, `/admin`).
- Deploy `kotoha-v2` to Vercel Preview, verify with Owner, and merge to `main` only after explicit Owner approval.

---

## 6. Risks, Pitfalls & Rollback Strategy

| Risk | Impact | Mitigation |
|---|---|---|
| Express `express.json()` drops `sendBeacon` `text/plain` | Analytics stop recording | Use `express.text({ type: ['text/plain', 'application/json'] })` on `/api/track` + automated Playwright beacon test |
| SPA rewrite catches `/api/*` or `sitemap.xml` | API returns `index.html` instead of JSON | Place `/api/(.*)` rewrite before SPA catch-all and exclude `/assets/`, `/locales/`, `sitemap.xml`, `robots.txt`, `google*.html` |
| Static loader flashes or fails to dismiss if React throws | Visitors stuck behind loader | Keep 12 s CSS `loader-failsafe` animation + top-level React ErrorBoundary calling `loader.classList.add('is-done')` |
| Neon cold start (~10 s) times out Express request | Blank Home or failed admin fetch | Keep `lib/db.js` connection retry + 15 s client timeout + `PUBLIC_CACHE` (`s-maxage=60, stale-while-revalidate=86400`) |
| `pg_dump` / `pg_restore` sequence drift on physical DB move | `23505` duplicate key or skipped `admin_number_seq` | Explicitly verify `admin_number_seq` and all table identity sequences post-restore (§4.3 step 5) |
| Production regression after merge to `main` | Live site broken | **Instant Vercel Rollback:** promote previous v1 production deployment in Vercel Dashboard (0 s), and/or keep `main` pre-merge tag; for Scenario B DB move, keep old Neon project intact 7–14 days |
