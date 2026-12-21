# Carbon Customs

<a href="https://carbon-customs-iota.vercel.app"><img src="docs/screenshots/home.webp" alt="Carbon Customs homepage: a studio render of a red Ferrari 458 Spider between the words of the headline Engineered Obsession" width="100%"></a>

Website and staff platform for Carbon Customs, a **fictional concept** vehicle showroom and automotive workshop for cars and motorcycles. The business, people, prices and policies are invented and the site says so; the platform itself is real: inquiries, booking requests and custom build requests are stored, and staff manage them in a protected admin.

**Live: [carbon-customs-iota.vercel.app](https://carbon-customs-iota.vercel.app)** · Admin: `/admin` · Status: active, deployed from `master`

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/configurator.webp" alt="Customization studio: the Ferrari 458 Spider in 3D in the green Verde 27 livery, beside livery chips, exterior color chips, paint finish and carbon-fiber part options"><br><sub><b>Studio</b> · real-time 3D configurator with six liveries, paint, finish, wheels and interior</sub></td>
    <td width="50%"><img src="docs/screenshots/showroom.webp" alt="Showroom page headed The Collection on one line, above category tabs, search and filters and a grid of vehicle cards"><br><sub><b>Showroom</b> · server-side filters, search, sort and paging</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/book.webp" alt="Book a service: checklist of workshop services with descriptions"><br><sub><b>Booking</b> · services, free times per day, held until staff confirm</sub></td>
    <td><img src="docs/screenshots/workshop.webp" alt="Workshop page with a large headline over a photo of service bays"><br><sub><b>Workshop</b> · editorial layout, credited photography</sub></td>
  </tr>
</table>

<p>
  <img src="docs/screenshots/home-m.webp" alt="Homepage on a phone" width="32%">
  <img src="docs/screenshots/showroom-m.webp" alt="Showroom on a phone" width="32%">
</p>

Screenshots are from the live site (December 2026).

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173, with the API and a local database
npm run build      # type check, robots.txt, migrations (only if DATABASE_URL is set), production build
npm run preview    # serve the production build, with the API and the production security headers
npm run lint       # oxlint
npm run typecheck  # tsc -b (site, server, scripts and tests)
npm test           # logic and API integration tests (node --test, in-process Postgres)
npm run test:e2e   # build + browser tests in installed Edge (E2E_CHANNEL=chrome for Chrome)
```

Needs Node 22.18+ (the server and tests run TypeScript through Node's type stripping); Vercel uses Node 26.

No environment variables are needed locally. `npm run dev` starts the same API handler that runs on Vercel, against PGlite (Postgres compiled to WebAssembly) stored in `.data/pglite`, with uploads in `.data/files`. On first start it creates a local super administrator and prints the sign-in details; that account exists only in your local database. Delete `.data/` to start over.

## Stack

| Layer | Choice |
| --- | --- |
| Site | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8 |
| API | One Vercel Function (`api/index.ts`, Web `fetch` handler) routing `/api/*`; zod validation |
| Database | Neon Postgres over HTTP (`@neondatabase/serverless`); plain SQL migrations in `db/migrations` |
| Files | Private Vercel Blob store, served through `/api/media/*` |
| Email | Resend over HTTPS, through an outbox table (optional) |
| Tests | `node:test` + PGlite for the API; playwright-core + axe for the browser |

## What it does

Public site (`src/pages`)
- **Showroom**: filters, search, sort and paging run on the server; vehicle pages, gallery, 3D configurator.
- **Studio** (`/configurator`): the 3D Ferrari 458 Spider with six livery editions (the owner's manifest in `public/liveries`), paint, finish, carbon parts, wheels, calipers and interior; the build lives in a shareable link. The homepage's finish chapter previews four liveries and opens the studio on the one chosen.
- **Contact** (`/contact`): stores the inquiry, creates or updates the customer record, returns a reference.
- **Book a service** (`/book`): choose services, see free times per day, request a slot. The request holds a bay and stays *pending* until staff confirm it; the page says so.
- **Custom build** (`/custom-build`): categories, vehicle, budget, description, target date, consultation, up to five reference photos (resized in the browser).
- FAQ, announcement banner and opening hours come from the CMS.

Admin (`src/admin`, `/admin`)
- Overview from live counts, bookings (confirm, decline, start, complete, cancel, reschedule, assign), inquiries, custom builds with written quotes, customers with history and notes, inventory with photos, services, site content and workshop hours, staff and roles, email outbox, audit log.

Roles: **Super administrator** (everything, including staff and erasing customers), **Administrator** (all operations and content), **Sales** (inquiries, customers, quotes: assigned to them or unassigned), **Workshop** (bookings and builds: assigned to them or unassigned). The server enforces this on every request; see `src/lib/permissions.ts`.

More detail: [docs/BACKEND.md](docs/BACKEND.md) (architecture, database, API, security, operations).

## Structure

```
api/index.ts          Vercel Function entry: hands every /api request to server/app.ts
server/               router, routes (public, auth, admin, maintenance), auth, db, storage, email
db/migrations/        SQL migrations, applied in order during the build
scripts/              migrate.ts (build step), robots.ts (writes robots.txt; the sitemap is served by the API)
src/config/           fictional business details, image paths
src/content/          static copy (company story, team, policies, built-in FAQ)
src/data/             SAMPLE inventory and services: the database seed
src/lib/              shared pure logic: booking rules, validation, permissions, option lists
src/services/         browser API client used by the pages
src/admin/            the staff dashboard (lazy chunk)
src/pages/            one file per public route
tests/                logic tests and API integration tests
e2e/                  browser tests: axe, layout, links, forms, admin journeys
```

## First administrator (production)

There is no built-in production account. With `ADMIN_SETUP_TOKEN` set and no staff yet:

```bash
curl -X POST https://<site>/api/auth/setup \
  -H 'Origin: https://<site>' -H 'Content-Type: application/json' \
  -d '{"token":"<ADMIN_SETUP_TOKEN>","name":"<name>","email":"<email>"}'
```

The response holds a one-time `/admin/set-password#token=…` path (valid 72 hours). Open it, choose a password, then **delete `ADMIN_SETUP_TOKEN`** in Vercel. Further staff are invited from Admin → Staff.

## Deploy

Pushes to `master` deploy to production through the Vercel Git integration; other branches get preview deployments. GitHub Actions (`.github/workflows/ci.yml`) runs type checks, lint, unit/API tests, the browser tests and `npm audit` on every pull request. Environment variables are listed in [.env.example](.env.example).

## Content rules

See [CLAUDE.md](CLAUDE.md): keep the concept-site labels, fictional contact details on reserved ranges, sample inventory labelled as such, and every external photo credited on `/credits`.

## Known limitations

- The business is fictional. Inventory and services are sample data seeded from `src/data`.
- Email is optional: without `RESEND_API_KEY` and a verified sending domain, messages wait in the admin outbox and nothing is sent.

## Credits and licensing

The site's [credits page](https://carbon-customs-iota.vercel.app/credits) lists the sources and licenses of its photos, 3D model and video. Fonts: Barlow Condensed, Inter and IBM Plex Mono (SIL Open Font License). Icons: Lucide (ISC) and Simple Icons (CC0).

The site's own [Terms](https://carbon-customs-iota.vercel.app/terms), [Privacy](https://carbon-customs-iota.vercel.app/privacy) and [Policies](https://carbon-customs-iota.vercel.app/policies) pages cover visitors and customers.
