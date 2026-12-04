# Carbon Customs

Frontend for a vehicle showroom + automotive workshop. Stage 1: no backend, DB, auth or admin.

## Commands
- `npm run dev` / `npm run build` / `npm run preview`
- Verify before finishing: `npm run typecheck && npm run lint && npm test && npm run build`

## Structure
- `src/config/site.ts`: business details, placeholders, currency (USD), distance unit (km), nav links
- `src/config/images.ts`: ALL image paths/URLs. Never hard-code image paths in components.
- `src/types/index.ts`: domain types (Vehicle, WorkshopService, Customer, Inquiry, Appointment)
- `src/data/`: sample data. UI must not import it directly (except Footer's static service links); go through `src/services/*` (async, DB-ready).
- `src/lib/`: pure logic (format, vehicleQuery, validation), covered by `tests/logic.test.ts`
- `src/pages/` one per route, lazy-loaded in `App.tsx` (Home eager); `src/components/` shared UI
- Every page renders `<Seo title description />` (React 19 hoists it into head); `index.html` `data-default` tags are fallbacks for bots without JS
- `scripts/sitemap.ts` writes `public/sitemap.xml` + `robots.txt` during `npm run build` from routes and vehicle data (uses `siteUrl` in `site.ts`)

## Design tokens (src/index.css `@theme`)
bg #0B0B0C · surface #151517 · surface-2 #1C1C1F · line #2A2B2F · line-strong #3A3B40 · fg #F2F2F0 · muted #A3A4A8 · accent #B08D57 (bronze)
Fonts: Barlow Condensed (display, uppercase headings), Inter (body), self-hosted in `public/fonts/` (OFL, Latin subset) and preloaded in `index.html`; no Google Fonts requests. Classes: `.container-page`, `.section`, `.eyebrow`, `.btn .btn-primary|.btn-secondary`, `.field`, `.placeholder-hatch`.
Style: dark, square corners (2px), 1px borders, bronze used sparingly. No heavy gradients, glow, glassmorphism, bright colors or heavy animation. Respect reduced motion.
Motion (index.css "Motion system"): `data-reveal="up|image|heading"` + `--i` stagger, revealed once by `useReveals` in Layout; `.intro`/`--d` for page-load entrances; `.parallax` is CSS scroll-driven. Put `data-reveal` on wrappers, not on elements with their own Tailwind transitions (unlayered rule overrides them).

## Content rules
- Never invent history, years, certifications, awards, stats, testimonials, staff names, addresses or phone numbers. Use `[Placeholder]` values in `site.ts`.
- Vehicle data is SAMPLE and must stay labelled as such.
- Contact form is demo mode: must say clearly that nothing was sent.

## Image rules
- The two PNGs in the project root are the owner's originals: never edit, move, rename or delete them. Work from copies in `public/images/`.
- Only add remote images whose URL was actually loaded and checked for subject; otherwise use the marked placeholder.
- Always set alt text, width/height, lazy-load below the fold, and use `SmartImage`/`VehicleImage` for fallbacks.
