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
npm test           # logic tests (node --test)
npm run test:e2e   # build + browser tests in installed Edge (E2E_CHANNEL=chrome for Chrome)
```

Needs Node 22.18+ (tests rely on Node's built-in TypeScript type stripping).

## Stack

React 19, TypeScript, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 8, lucide-react, oxlint.

## Pages

| Route | Page |
| --- | --- |
| `/` | Home: hero, featured vehicles, 3D showroom, services by discipline, facility tour, team |
| `/showroom` | Vehicle grid with type and make filters, search and sort (state stored in the URL) |
| `/showroom/:id` | Vehicle details with gallery, specs and booking links (prefill the contact form) |
| `/configurator` | 3D build configurator (build stored in the URL; the 3D model loads on demand) |
| `/workshop` | Facilities, day-to-day work, facility tour |
| `/services` | Twelve services in three disciplines, each linkable as `/services#<id>` |
| `/about` | Company story, mission, values |
| `/team` | The eight team members |
| `/contact` | Validated contact form (demo mode: nothing is sent) and contact details |
| `/faq`, `/policies`, `/privacy`, `/terms`, `/credits` | Help, legal and image credits |
| `*` | 404 |

## Structure

```
src/
  config/site.ts      fictional business details, currency, distance unit, nav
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
e2e/                  browser tests: accessibility, layout, links and user journeys
```

## Replacing content

- **Business details:** edit `src/config/site.ts`. All details are fictional.
- **Currency / distance:** `siteConfig.currency` (ISO code) and `siteConfig.distanceUnit` (`'km'` or `'mi'`; data is stored in km).
- **Photos:** edit `src/config/images.ts`. Vehicle photos go in `vehiclePhotos` keyed by vehicle id; vehicles without one show a labelled placeholder.
- **Inventory:** `src/data/vehicles.ts` is sample data. To use a database, reimplement the functions in `src/services/*` with the same signatures.
- **Contact form:** `src/services/inquiryService.ts` currently returns `{ status: 'demo' }`.

## Deployment note

This is a single-page app: configure the host to rewrite unknown paths to `index.html` so deep links like `/showroom/ferrari-488-gtb-2019` work, but return a 404 for missing files under `/assets`. `vercel.json` does both.
