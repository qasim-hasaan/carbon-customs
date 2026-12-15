# Carbon Customs

Frontend for a **fictional concept business** (vehicle showroom + automotive workshop), a demonstration project. Stage 1: no backend, DB, auth or admin.

## Commands
- `npm run dev` / `npm run build` / `npm run preview`
- Verify before finishing: `npm run typecheck && npm run lint && npm test && npm run test:e2e`
- `npm run test:e2e` builds, then runs `e2e/site.test.ts` in an installed browser (Edge by default, `E2E_CHANNEL=chrome` for Chrome): axe and overflow on every route, every internal link and #anchor, deep links, failed chunks, form, filters, gallery, configurator

## Structure
- `src/config/site.ts`: fictional business details, company stats, social handles (not linked), map embed, currency (USD), display distance unit (mi; data is stored in km), nav and legal links
- `src/config/images.ts`: ALL image paths/URLs, incl. `vehiclePhotos`, `serviceImages` (with Commons credits, between the `generated-photos` markers) and `teamPortrait`. Never hard-code image paths in components. Every external photo must appear on `/credits`.
- `src/types/index.ts`: domain types (Vehicle, WorkshopService, Customer, Inquiry, Appointment)
- `src/content/`: static site copy (company story, team, policies, FAQ, service tracks); pages may import it directly.
- `src/data/`: sample data. UI must not import it directly (except Footer's static service links); go through `src/services/*` (async, DB-ready).
- `src/lib/`: pure logic (format, vehicleQuery, validation), covered by `tests/logic.test.ts`
- `src/pages/` one per route, lazy-loaded in `App.tsx` (Home eager); `src/components/` shared UI. No Suspense fallback around routes on purpose: `main.tsx` renders in a transition, so the boot screen in `index.html` covers the first load
- `ErrorBoundary` wraps the page and the 3D viewer: a chunk missing after a deploy shows a reload prompt instead of a blank site
- `vercel.json`: long cache for hashed `/assets` and `/fonts`; asset folders are excluded from the SPA rewrite so a missing file is a 404, not `index.html`. Patterns in `.vercelignore` must stay anchored (`/*.png`), or files under `public/` are dropped from the deploy
- Every page renders `<Seo title description />` (React 19 hoists it into head); `index.html` `data-default` tags are fallbacks for bots without JS
- `scripts/sitemap.ts` writes `public/sitemap.xml` + `robots.txt` during `npm run build` from routes and vehicle data (uses `siteUrl` in `site.ts`)

## Design tokens (src/index.css `@theme`)
bg #0B0B0C · surface #151517 · surface-2 #1C1C1F · line #2A2B2F · line-strong #3A3B40 · fg #F2F2F0 · muted #A3A4A8 · accent #B08D57 (bronze)
Fonts: Barlow Condensed (display, uppercase headings), Inter (body), self-hosted in `public/fonts/` (OFL, Latin subset) and preloaded in `index.html`; no Google Fonts requests. Classes: `.container-page`, `.section`, `.text-link` (links inside sentences, underlined), `.link-line` (links in lists), `.btn .btn-primary|.btn-secondary`, `.field`, `.placeholder-hatch`.
Style: dark, square corners (2px), 1px borders, bronze used sparingly. No heavy gradients, glow, glassmorphism, bright colors or heavy animation. Respect reduced motion.
Layout: never put text over photos; photos run at full brightness beside or above the text (`PageHero`, Home hero). Prefer hairline-ruled rows over boxed icon cards, no small label above headings, numbers only for real sequences. Use each shared block (`TeamSection`, `FacilityTour`, `StatsBand`) on at most two or three pages.
Motion (index.css "Motion system"): `data-reveal="up|image"` + `--i` stagger, revealed once by `useReveals` in Layout; `.intro-settle` for the Home photo. Never animate headlines or text above the fold, it delays LCP. Put `data-reveal` on wrappers, not on elements with their own Tailwind transitions (unlayered rule overrides them).

## Content rules
- The owner asked for a fictional concept site: company history, team, stats, policies and contact details are invented, and the site says so (banner in Layout, footer notice, /terms, policy notices). Keep those labels.
- Fictional contact details must not reach real people: phone in the reserved 555-01xx range, email on the reserved `.example` domain, social profiles shown as handles but never linked, map captioned as a concept location.
- Don't invent certifications or awards from real bodies, and no testimonials attributed to people.
- Vehicle data is SAMPLE and must stay labelled as such; photos are representative of the model, not the listed vehicle.
- Contact form is demo mode: must say clearly that nothing was sent.
- US spelling in copy (color, tire, fiber); official paint names keep their spelling (Arctic Grey).

## Image rules
- The PNGs and `images.jpg` in the project root are the owner's originals: never edit, move, rename or delete them. Work from copies in `public/images/`.
- Only add remote images whose URL was actually loaded and checked for subject; otherwise use the marked placeholder.
- Always set alt text, width/height, lazy-load below the fold, and use `SmartImage`/`VehicleImage` for fallbacks.
- The 3D viewer (three.js, ~700 KB) loads only after the visitor clicks "Explore in 3D" (`CarStage`); keep it off the initial bundle. The poster is `public/images/configurator-poster*.webp`. Studio lighting, floor reflection and textures live in `carMaterials.ts`: the GLB has no usable UVs, so textures are projected triplanar, and it has no brake calipers, so they are generated there. After changing the look, re-render the poster from the live scene (front view, 1600x900 and 960w). Textures from outside sources go on `/credits`.
