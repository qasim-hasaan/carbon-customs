# Site polish: copy, captions, photos, layout

Date: 2026-12-20. Approved in conversation ("go with stock photos, run with it").

## Intent

Carbon Customs is a portfolio piece: a fictional brand with a real platform. Someone landing on it
should believe the brand at first glance. Today three things work against that: captions and
disclaimers everywhere, copy that repeats itself (headline words "obsession" and "vision" three times
each on the homepage; "one roof / one building / one team" on nearly every page), and borrowed
photos (car-show crowds, parking garages, number plates, trade-show stands) that sit badly next to
the owner's own renders. Some pages drag: Services is 12 near-identical rows, Workshop repeats
Services and the homepage, About repeats the homepage manifesto.

## Goals

- Remove photo captions, credit lines and "representative / illustrative / concept render" notes from
  pages. Credits live only on `/credits`, linked from the footer.
- Rewrite site copy in one voice: short, concrete, confident. No jargon, no filler ("premium",
  "curated"), no headline word used twice across the site's headlines. Cut body text by about a third.
- Replace every borrowed photo with a better one, judged by eye: dark or clean backgrounds, no crowds,
  no readable plates, correct subject.
- Adjust layouts that drag (Services, Workshop, About, homepage collage).

## Non-goals

- No new design system, colors, fonts or motion system. The tokens and rules in CLAUDE.md stand.
- No change to the 3D configurator, the studio renders, the films, the admin, forms or the API
  (beyond the copy migration below).
- Service names and ids stay (anchors, bookings and the admin depend on ids).

## Anti-goals (a failure even if it works)

- The site stops saying it is a concept business. Kept, shortened: one footer line, the one-line
  notice under each form, the policy/terms page notices, the SAMPLE label on vehicle data.
- A photo swap that is worse or shows the wrong model. If nothing better is found, the current photo stays.
- Copy that invents certifications, awards, testimonials or real-world claims.
- Broken deep links (`/services#<service-id>`, `#<track-anchor>`), failed e2e or axe checks.
- Production database copy that a staff member edited gets overwritten.

## Approaches considered (photos)

1. Free stock sites (Unsplash, Pexels): chosen by the user. Both block automated access (bot
   protection / 403), and going around that is not acceptable. **Used instead: Openverse**
   (api.openverse.org), a public API over freely licensed photos (mostly Flickr photographers and
   Commons), filtered to licenses that allow commercial use and modification (CC0, PDM, CC BY,
   CC BY-SA). Credits go on `/credits`, as now.
2. Better Commons picks only: same pipeline, small gain (Commons car photos are mostly show floors).
3. AI renders in the owner's style: most consistent, but costs credits and only covers places.

## Design

### Text to remove
- Home: manifesto figcaption; "Representative photo of the model" under the reel; "Photo: author,
  license" in the service index; film captions; the facility collage and its "Illustrative images…" line;
  the paint explorer's clearcoat/roughness/flake numbers and the "physically based materials" paragraph.
- FacilityTour: the source note. VehicleGallery: the figcaption. VehicleDetails: "Photos are
  representative of the model." Footer: "Concept profiles, not live accounts."
- Footer notice shortened to one sentence that covers: concept business, demo data, photos show the
  model not the listed car, link to image credits, trademarks.
- Alt text keeps "(representative photo of the model)" for vehicles: it is read only by screen readers.

### Copy
- One voice across pages, components, `src/content/*`, `src/config/site.ts` (tagline, notices),
  `src/data/services.ts`, `src/data/vehicles.ts` (descriptions, features), FAQ, SEO descriptions.
- Headline words used once: "Obsession" only in the hero; no "vision", "one roof", "one building".
- Plain words: "paint protection film" before "PPF"; explain ECU tuning, dyno in passing or avoid.
- US spelling; official paint names keep their spelling.

### Copy in the database
Services, vehicle descriptions/features and the FAQ are seeded once (`seed-v1` in `server/migrate.ts`).
New step `copy-v2`: for each row, update to the new copy **only where the row still equals the
seed-v1 value**, read from a frozen snapshot `server/copy-v1.json` (generated once from today's
`src/data` and `src/content/faq.ts` before any edit). Fresh databases get the new copy through
`seed-v1` and `copy-v2` is a no-op there.

### Photos
- `scripts/images.mjs` accepts entries with a direct `url` plus `author`, `license`, `licenseUrl`,
  `page` instead of a Commons `source`; everything else (crop, widths, WebP, manifest, sizes) is shared.
- Slots: 13 vehicles (1–3 views each, aim for 2+), 12 services, 6 facility areas. Owner renders,
  studio renders, films and posters stay.
- Each candidate is downloaded and looked at before use. `vehiclePhotos` / `serviceImages` /
  facility entries in `src/config/images.ts` are updated with the new credits; `/credits` keeps
  listing every external photo.

### Layout
- Home: drop the photo collage under the films (films stay, uncaptioned); new headlines for the
  machine chapter, "Inside" and closing; paint explorer simplified as above.
- Services: each of the three tracks becomes: heading + one-line intro + one large photo + a list of
  its services as disclosure rows (`<details>` with `id=<service-id>`): name on the row; open shows
  summary, what is included, and "Book". `/services#<id>` opens and scrolls to that row. The
  "how it works" steps and FAQ stay. Target: about a third of today's length.
- Workshop: remove "A clean, organized place to work" (repeats Services and the tour); keep day-to-day
  work, the facility tour (minus its note) and the closing call to action.
- About: remove "How we work" (same list as the homepage manifesto); hero text no longer repeats the
  homepage intro.
- Other pages (Showroom, Vehicle, Configurator, Team, Contact, Book, Custom build, FAQ, Policies,
  Privacy, Terms, Credits, 404): copy pass only, plus fixes found while reviewing screenshots.

## Delivery
- Branch `polish/copy-images-layout`; Vercel builds a preview for review. Production changes only
  when the user says so (merge to `master`).
- Checks before handing over: `npm run typecheck && npm run lint && npm test && npm run test:e2e`,
  e2e and logic tests updated where they assert old copy. Screenshots of every main page, desktop and phone.

## Left to the builder
- Exact wording, which photo wins for each slot, crop focus points.
- Which service photo represents each track on the Services page.
