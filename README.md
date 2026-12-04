# Carbon Customs (website, stage 1: frontend)

Marketing and showroom site for Carbon Customs, a vehicle showroom and automotive workshop for cars and motorcycles. Frontend only: no backend, database or authentication yet.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type check + production build to dist/
npm run preview    # serve the production build
npm run lint       # oxlint
npm run typecheck  # tsc -b
npm test           # logic tests (node --test, no extra deps)
```

Needs Node 22.18+ (tests rely on Node's built-in TypeScript type stripping).

## Stack

React 19, TypeScript, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 8, lucide-react, oxlint.

## Pages

| Route | Page |
| --- | --- |
| `/` | Home: hero, introduction, featured vehicles, workshop preview, services, call to action |
| `/showroom` | Vehicle grid with type filter, search and sort (state stored in `?type=&q=&sort=`) |
| `/showroom/:id` | Vehicle details with specs and an Inquire button (prefills the Contact subject) |
| `/workshop` | Facilities, technicians, activities, capabilities, services offered |
| `/services` | Eight workshop services, each linkable as `/services#<id>` |
| `/about` | What the business does, philosophy, quality and customer experience |
| `/contact` | Validated contact form (demo mode: nothing is sent), contact placeholders |
| `*` | 404 |

## Structure

```
src/
  config/site.ts      business details (placeholders), currency, distance unit, nav
  config/images.ts    every image path/URL, incl. per-vehicle photos
  types/              Vehicle, WorkshopService, Customer, Inquiry, Appointment
  data/               SAMPLE vehicles and service definitions
  services/           async data access layer (swap for Supabase/API here)
  lib/                formatting, showroom query logic, form validation
  hooks/useAsync.ts   loads data from services in components
  components/         layout, navbar, footer, cards, image fallbacks
  pages/              one file per route
  index.css           design tokens (@theme) and base/component styles
public/images/        resized WebP copies of the two original photos
tests/                node:test checks for query logic and validation
```

## Replacing content

- **Business details:** edit `src/config/site.ts`. Everything in `[brackets]` is a placeholder.
- **Currency / distance:** `siteConfig.currency` (ISO code) and `siteConfig.distanceUnit` (`'km'` or `'mi'`; data is stored in km).
- **Photos:** edit `src/config/images.ts`. Vehicle photos go in `vehicleImages` keyed by vehicle id; vehicles without one show a labelled placeholder.
- **Inventory:** `src/data/vehicles.ts` is sample data. To use a database, reimplement the functions in `src/services/*` with the same signatures.
- **Contact form:** `src/services/inquiryService.ts` currently returns `{ status: 'demo' }`.

## Deployment note

This is a single-page app: configure the host to rewrite unknown paths to `index.html` so deep links like `/showroom/cc-001` work.
