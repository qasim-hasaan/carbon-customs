# Carbon Customs

Site and staff platform for a **fictional concept business** (vehicle showroom + automotive workshop). The business is invented; the platform is real: Neon Postgres, one Vercel Function behind `/api`, private Vercel Blob, staff admin at `/admin`. Architecture, schema, API and operations: `docs/BACKEND.md`.

## Commands
- `npm run dev` / `npm run build` / `npm run preview`
- Verify before finishing: `npm run typecheck && npm run lint && npm test && npm run test:e2e`
- `npm run dev` and `npm run preview` serve `/api` locally against PGlite in `.data/` (no env vars; local admin printed on first start). `npm test` runs logic tests and API integration tests (`tests/api.test.ts`) on an in-memory PGlite
- `npm run test:e2e` builds, then runs `e2e/site.test.ts` in an installed browser (Edge by default, `E2E_CHANNEL=chrome` for Chrome) against a fresh in-memory database and the production CSP: axe and overflow on every route, every internal link and #anchor, deep links, failed chunks, forms (contact, booking, custom build), filters, gallery, configurator, admin sign-in and journeys, axe on every admin screen

## Structure
- `src/config/site.ts`: fictional business details, company stats, social handles (not linked), map embed, currency (USD), display distance unit (mi; data is stored in km), nav and legal links
- `src/config/images.ts`: ALL image paths/URLs, incl. `vehiclePhotos`, `serviceImages` (with Commons credits, between the `generated-photos` markers) and `teamPortrait`. Never hard-code image paths in components. Every external photo must appear on `/credits`.
- `src/types/index.ts`: domain types (Vehicle, VehicleListItem, WorkshopService, Inquiry, BookingRequest, CustomizationRequest)
- `server/`: API router (`app.ts`), routes (`routes/public|auth|admin|maintenance.ts`), auth and RBAC (`auth.ts`, map in `src/lib/permissions.ts`), `db.ts` + `sql.ts` (parameterized `sql` tag only; never interpolate input), storage, email outbox. Every admin route calls `requireUser(req, permission)` and scopes rows for sales/workshop. Bodies go through zod schemas that drop unknown keys
- `db/migrations/`: SQL, applied in order by `npm run build` on Vercel. Never edit a deployed migration; add a new, backward-compatible one
- `src/admin/`: staff dashboard (lazy chunk, own layout); `src/admin/ui.tsx` components, `src/admin/lib.ts` hooks
- `src/content/`: static site copy (company story, team, policies, FAQ, service tracks); pages may import it directly.
- `src/data/`: SAMPLE data, now only the database seed. UI must not import it directly (except Footer's static service links); go through `src/services/*` (API client).
- `src/lib/`: pure logic shared by the site, admin and server (format, vehicleQuery, validation, booking rules, permissions, option lists), covered by `tests/logic.test.ts`. Files the server imports use explicit `.ts` extensions
- `src/pages/` one per route, lazy-loaded in `App.tsx` (Home eager); `src/components/` shared UI. No Suspense fallback around routes on purpose: `main.tsx` renders in a transition, so the boot screen in `index.html` covers the first load
- `ErrorBoundary` wraps the page and the 3D viewer: a chunk missing after a deploy shows a reload prompt instead of a blank site
- `vercel.json`: `/api/*` and `/sitemap.xml` rewrite to the function; long cache for hashed `/assets` and `/fonts`; asset folders are excluded from the SPA rewrite so a missing file is a 404, not `index.html`. It also holds the CSP: the inline script in `index.html` is allowed by its sha256 hash, so changing that script means updating the hash. Daily cron at `/api/cron/daily`. Patterns in `.vercelignore` must stay anchored (`/*.png`), or files under `public/` are dropped from the deploy
- Every page renders `<Seo title description />` (React 19 hoists it into head); `index.html` `data-default` tags are fallbacks for bots without JS
- `scripts/robots.ts` writes `robots.txt` during `npm run build`; the sitemap is served live by the API from the routes list in `server/routes/public.ts` (add new public routes there) and the database

## Design tokens (src/index.css `@theme`)
bg #080808 · surface #111111 · surface-2 #1C1D1F · line #232427 · line-strong #3A3C40 · fg #E9E7E2 · muted #969A9E · accent #EE3F3F (signal red, text and marks) · action #B3202A (primary buttons) · blood #9B1724 (accent on paper)
`.theme-paper` re-points the tokens to off-white paper and ink for light chapters.
Fonts: Barlow Condensed (display, uppercase headings), Inter (body), IBM Plex Mono (`.label`, `.mono`: specs, indexes, captions), self-hosted in `public/fonts/` (OFL, Latin subset) and preloaded in `index.html`; no Google Fonts requests. Classes: `.display` (+ `-xl|-lg|-md`), `.label`, `.container-page`, `.section`, `.text-link` (links inside sentences, underlined), `.link-line` (links in lists), `.btn .btn-primary|.btn-secondary`, `.field`, `.placeholder-hatch`.
Style: dark, square corners (2px), 1px borders, red used sparingly (one mark or action per view). No heavy gradients, glow, glassmorphism, bright colors or heavy animation. Respect reduced motion.
Layout: never put text over photos; photos run at full brightness beside or above the text (`PageHero`, Home hero). Prefer hairline-ruled rows over boxed icon cards. Mono chapter marks (`ChapterMark`: number + label) only on homepage chapters, page heroes and service disciplines, nowhere else; numbers only for real sequences. Use each shared block (`TeamSection`, `FacilityTour`, `StatsBand`) on at most two or three pages.
Motion: GSAP + ScrollTrigger + Lenis in `src/hooks/useMotion.ts` (mounted once in Layout); CSS keeps only pre-reveal states under `html.motion`, so no JS or reduced motion shows everything still. Hooks: `data-reveal="up|image|wipe|mask"` + `--i` stagger (inside: `.line > span`, `.settle-in`, `.draw`, `.marker`), `data-parallax="0.1"` (put it on a wrapper, never on an element with its own reveal), entrances `.swap-in`, `.page-enter`, `.intro-settle`, `.reel-in`. Animate transforms only above the fold (LCP), never opacity on the h1 or hero image. Elements that handle their own wheel (3D canvas, dialogs) get `data-lenis-prevent`. The e2e suite runs with reduced motion except the "with motion" test.

## Content rules
- The owner asked for a fictional concept site: company history, team, stats, policies and contact details are invented, and the site says so (footer notice, /terms, policy notices; the owner had the top banner removed). Keep those labels.
- Fictional contact details must not reach real people: phone in the reserved 555-01xx range, email on the reserved `.example` domain, social profiles shown as handles but never linked, map captioned as a concept location.
- Don't invent certifications or awards from real bodies, and no testimonials attributed to people.
- Vehicle data is SAMPLE and must stay labelled as such; photos are representative of the model, not the listed vehicle.
- Forms (contact, booking, custom build) really store submissions; under each one, `siteConfig.formNotice` says the business is a concept and no real sale or booking follows. Booking results must say the request is not confirmed until staff confirm it. Never show a price as binding: quotes are written offers.
- No production admin credentials in code: the first super administrator comes from `POST /api/auth/setup` with `ADMIN_SETUP_TOKEN` (see README). Customer emails are never sent outside production (`VERCEL_ENV`).
- US spelling in copy (color, tire, fiber); official paint names keep their spelling (Arctic Grey).

## Image rules
- The PNGs and `images.jpg` in the project root are the owner's originals: never edit, move, rename or delete them. Work from copies in `public/images/`.
- Only add remote images whose URL was actually loaded and checked for subject; otherwise use the marked placeholder.
- Photos (vehicles, services, facility areas) go through `node scripts/images.mjs [filter]`: each entry in `scripts/image-sources.json` (Commons file, aspect, focus, zoom, widths) is cropped from the original (cached in gitignored `.cache/images`) into WebP widths under `public/images/{vehicles,services,facility}`, never wider than the crop. It writes `src/config/image-sizes.json` (`responsive(name)` in images.ts builds src/srcset from it) and `docs/image-manifest.json` (source, author, license, crop, usage). Keep containers at the file's aspect (cards and galleries 16:10); use `position` on a SiteImage when a layout crops tighter. Facility photos are illustrative and labelled so.
- Always set alt text, width/height, lazy-load below the fold, and use `SmartImage`/`VehicleImage` for fallbacks.
- Homepage chapter `MachineChapter` scripts the same scene (`buildScene` with `scripted` and `stage`: dial, light blades, softbox built in code) along a scroll path; its chunk loads only when the chapter is about a screen away, never under reduced motion or without WebGL (still render + list instead).
- Films (`films` in images.ts, public/videos, Mixkit) load when near the viewport, play only while visible, never autoplay under reduced motion, and always have a pause button.
- The 3D viewer (three.js, ~700 KB) loads only after the visitor clicks "Explore in 3D" (`CarStage`) or nears the homepage 3D chapter; keep it off the initial bundle. The poster is `public/images/configurator-poster*.webp`. Studio lighting, floor reflection and textures live in `carMaterials.ts`: the GLB has no usable UVs, so textures are projected triplanar, and it has no brake calipers, so they are generated there. Homepage car and paint swatches (`public/images/studio/`) are alpha renders of the same scene: `scripts/render-studio.mjs` against `npm run dev` (hero 1000-3200w, swatches 800-2400w; it renders at device scale 2 and skips widths wider than the car). After changing the look, re-render them and the posters with `scripts/render-poster.mjs` (desktop 960-2560w, plus a near-square phone frame served through `<picture>` in CarStage). Textures from outside sources go on `/credits`.
