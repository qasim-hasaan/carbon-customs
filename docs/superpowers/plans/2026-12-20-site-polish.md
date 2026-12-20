# Site polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove captions and credit lines from pages, rewrite the copy in one voice, replace borrowed photos with better ones, and tighten the pages that drag.

**Architecture:** Same React/Vite site and API. Page copy lives in `src/pages`, `src/components`, `src/content`, `src/config/site.ts`; database copy (services, vehicle text, FAQ) is updated by a guarded `copy-v2` migration step. Photos go through `scripts/images.mjs`, extended to accept direct image URLs found through Openverse.

**Tech Stack:** React 19, Tailwind 4, Vite, node:test, Playwright (e2e), PGlite (tests), sharp (image pipeline).

**Spec:** `docs/superpowers/specs/2026-12-20-site-polish-design.md`

## Global Constraints

- Keep, shortened: one footer concept line, `siteConfig.formNotice` under each form, the notices on /policies, /privacy, /terms, the map's concept caption on /contact.
- Credits for external photos appear only on `/credits` (linked from the footer as "Image credits"); every external photo must appear there.
- Headlines (h1, h2) across the public site: no word "vision"; "obsession" only in the homepage h1; no "one roof", "one building", "premium", "curated"; no two h2 with the same text.
- No invented certifications, awards or testimonials. US spelling; official paint names keep theirs.
- Service ids, track anchors (`service-and-repair`, `performance-engineering`, `styling-and-protection`) and the home ids `machine-title`, `inside-title` stay.
- Photos: licenses CC0, PDM, CC BY, CC BY-SA only; checked by eye before use; no crowds, no readable plates, correct model.
- Design tokens, fonts and motion rules in CLAUDE.md are unchanged.
- Work on branch `polish/copy-images-layout`; never push to `master` without the user's go-ahead.

## Review Focus

1. A visitor following `/services#<service-id>` (from the footer or home, also while already on /services) expects that service's row open and scrolled into view. Pinned in Task 2.
2. A staff member who edited a service, vehicle or FAQ in production expects the edit to survive the copy update. Pinned in Task 4.
3. Every external photo still credited after the swap (author, license, source link). Pinned in Task 5.
4. The first sample vehicle's gallery shows "n / N" with N equal to its photo count; the e2e gallery test assumes 3. Pinned in Task 5.
5. Phones at 320–390 px: no horizontal overflow after the layout changes. Already pinned by the e2e "renders cleanly at every width" tests; run them in every task that changes layout.

---

### Task 1: Strip captions, credit lines and notes

**Files:**
- Modify: `src/pages/Home.tsx`, `src/components/FacilityTour.tsx`, `src/components/VehicleGallery.tsx`, `src/pages/VehicleDetails.tsx`, `src/components/Footer.tsx`, `src/config/site.ts`
- Test: `e2e/site.test.ts`

**Interfaces:**
- Produces: `siteConfig.conceptNotice` (one sentence covering concept business, demo data, photos show the model; the footer appends the credits link and trademark note).

- [ ] **Step 1: Write the failing test** `pages carry no photo captions or credit lines`: for each path in `routes` except `/credits`, `/privacy`, `/terms`, `/policies`, read `document.body.innerText` and assert it matches none of `/Representative photo/i`, `/Illustrative/i`, `/Photo: /`, `/Concept render/i`, `/Concept profiles/i`, `/not the concept facility/i`.
- [ ] **Step 2: Run** `npm run test:e2e` — Expected: the new test FAILS on `/` and `/workshop`.
- [ ] **Step 3: Remove** the manifesto figcaption, reel caption, service-index credit line, film captions, the `tour` collage in `Inside` (and its `tour` array and disclaimer), the FacilityTour note, the VehicleGallery figcaption, the VehicleDetails "Photos are representative" sentence, the footer "Concept profiles" line. Shorten the footer notice to `{conceptNotice} <Link to="/credits">Image credits</Link>. Makes and models are trademarks of their owners.`
- [ ] **Step 4: Run** `npm run typecheck && npm run lint && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 5: Commit** `fix: drop photo captions and credit lines from pages`

### Task 2: Layout: Services, Workshop, About, home paint explorer

**Files:**
- Modify: `src/pages/Services.tsx`, `src/content/serviceTracks.ts`, `src/pages/Workshop.tsx`, `src/pages/About.tsx`, `src/pages/Home.tsx`
- Test: `e2e/site.test.ts`

**Interfaces:**
- Produces: `serviceTracks[i].photo: string` — a key of `serviceImages` used as the track's large photo.

- [ ] **Step 1: Write the failing test** `services: a #service link opens its row`: open `/services#ecu-tuning`; assert `details#ecu-tuning` has `open`; then click a footer link to `/services#ceramic` (same page); assert `details#ceramic` has `open` and its top is within the top half of the viewport. (Use the real ceramic service id from `src/data/services.ts`.)
- [ ] **Step 2: Run** `npm run test:e2e` — Expected: FAIL (no `details` elements).
- [ ] **Step 3: Services:** each track section = heading + `t.text` + one large 16:10 photo (`serviceImages[t.photo]`) beside a list of `<details id={s.id}>` rows; `<summary>` shows index and name; open shows summary, "What's included" list (`s.includes`), "Book" link to `/book?service=<id>`. Drop the "Why it matters" list from the page. On load and on `hashchange`, open the matching `details` and `scrollIntoView()`. Keep the "how it works" steps, FAQ and closing section.
- [ ] **Step 4: Workshop:** delete the "A clean, organized place to work" section and its `facilities` array. **About:** delete the "How we work" section. **Home paint explorer:** delete the clearcoat/roughness/flake `dl` and the "physically based" paragraph (keep the heading, swatches and the studio link; one short line beside the link).
- [ ] **Step 5: Run** `npm run typecheck && npm run lint && npm test && npm run test:e2e` — Expected: all PASS, including deep links and overflow at every width.
- [ ] **Step 6: Commit** `feat: shorter services page; trim repeats on workshop, about and home`

### Task 3: Copy pass: pages, components, content, config

**Files:**
- Modify: every public page in `src/pages/` (not `src/admin/`), `src/components/{CtaSection,FacilityTour,MachineChapter,PageHero,TeamSection,StatsBand,Navbar,Footer,IntroCurtain}.tsx` where they hold copy, `src/content/{company,team,serviceTracks,policies}.ts`, `src/config/site.ts` (`tagline`, `formNotice`, `support`), `src/config/images.ts` (alt text only where wrong), `<Seo description>` on each page, `index.html` `data-default` meta.
- Test: `e2e/site.test.ts`

- [ ] **Step 1: Write the failing test** `headlines do not repeat themselves`: collect `h1, h2` text from every path in `routes` (skip `/admin`); assert no headline matches `/\bvision\b|one roof|one building|premium|curated/i`; assert `/obsession/i` appears only in the `/` h1; assert no two h2 share the same text (case-insensitive).
- [ ] **Step 2: Run** `npm run test:e2e` — Expected: FAIL on "Anatomy of Obsession", "Where vision becomes machine", "Your vision. Our obsession.", "One team, one building".
- [ ] **Step 3: Rewrite** headings and body copy to the spec's voice (short, concrete, no jargon, body cut by about a third). Keep every ID and route. Keep all concept/demo notices (Global Constraints), shortened where possible.
- [ ] **Step 4: Run** `npm run typecheck && npm run lint && npm run test:e2e` — Expected: all PASS (update e2e lines that wait on old text, e.g. `Business policies` h1, only if the text changed).
- [ ] **Step 5: Commit** `copy: one voice across the site`

### Task 4: Database copy (services, vehicles, FAQ) with a guarded update

**Files:**
- Create: `server/copy-v1.json` (frozen snapshot, generated before any data edit)
- Modify: `server/migrate.ts`, `src/data/services.ts`, `src/data/vehicles.ts`, `src/content/faq.ts`
- Test: `tests/api.test.ts`

**Interfaces:**
- `server/copy-v1.json`: `{ services: Record<id, { name, summary, benefits: string[], includes: string[] }>, vehicles: Record<id, { description, features: string[] }>, faq: FaqGroup[] }`, written from the current `workshopServices`, `sampleVehicles`, `faqGroups`.
- `migrate.ts`: new step `{ name: 'copy-v2', run: copyStatements }` after `seed-v1`. `copyStatements(): Sql[]` — one `update … where id = … and <every listed column> = <snapshot value>` per service and vehicle, and `update site_content set value = <new faq> where key = 'faq' and value = <snapshot faq>`.

- [ ] **Step 1: Generate the snapshot** with a one-off script in the scratchpad (not committed) that imports the three data modules and writes `server/copy-v1.json`. Commit it alone: `chore: snapshot of the seeded copy`.
- [ ] **Step 2: Write the failing test** `copy-v2 updates seeded copy and leaves edited rows alone`: set service `maintenance` summary to the snapshot value and service `diagnostics` summary to `'Edited by staff'`; `delete from schema_migrations where name = 'copy-v2'`; run `migrate(db, () => {})`; assert `maintenance` summary equals the new `workshopServices` value and `diagnostics` summary is still `'Edited by staff'`. Same pattern for one vehicle description and the FAQ value.
- [ ] **Step 3: Run** `npm test` — Expected: FAIL (`copy-v2` does not exist yet, or the copy is unchanged).
- [ ] **Step 4: Implement** `copyStatements` and rewrite `src/data/services.ts` (summary, benefits, includes; names may be tidied only if ids stay), `src/data/vehicles.ts` (description, features), `src/content/faq.ts` in the spec's voice.
- [ ] **Step 5: Run** `npm run typecheck && npm run lint && npm test && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Commit** `copy: rewrite services, vehicles and FAQ; migrate unedited rows`

### Task 5: Better photos

**Files:**
- Modify: `scripts/images.mjs`, `scripts/image-sources.json`, `src/config/images.ts` (`vehiclePhotos`, `serviceImages`, facility entries), generated `public/images/**`, `src/config/image-sizes.json`, `docs/image-manifest.json`; remove the unused `services/carbon-fiber-portrait` entry and its files.
- Test: `tests/logic.test.ts`, `e2e/site.test.ts` (gallery count)

**Interfaces:**
- `image-sources.json` entry may carry `url`, `page`, `author`, `license`, `licenseUrl` instead of `source`; `images.mjs` uses them as the info record and caches the download under `.cache/images/<out with / replaced by _>.<ext>`.

- [ ] **Step 1: Write the failing test** `every external photo is credited`: for every value in `vehiclePhotos` (each photo), `serviceImages`, and `images` entries with `credit`, assert `author`, `license`, `sourceUrl` are non-empty strings and `sourceUrl` starts with `https://`. (Passes today; it guards the swap.) Also: `vehiclePhotos[sampleVehicles[0].id].length === 3` to match the gallery e2e test.
- [ ] **Step 2: Extend** `images.mjs` for direct-URL entries; run `node scripts/images.mjs services/maintenance` — Expected: unchanged output for an existing Commons entry.
- [ ] **Step 3: Source** candidates per slot via `https://api.openverse.org/v1/images/?q=<subject>&license=cc0,pdm,by,by-sa&size=large` (generic User-Agent `CarbonCustomsImagePipeline/1.0`, ≤ 1 request/2 s). Download previews to the scratchpad, look at each, keep only clear wins. Order: 13 vehicles (2–3 views where possible, 3 for the first sample vehicle), 12 services, 6 facility areas.
- [ ] **Step 4: Update** `image-sources.json` and run `node scripts/images.mjs`; update the matching entries in `src/config/images.ts` (src via `responsive`, alt text, `credit(...)`).
- [ ] **Step 5: Run** `npm run typecheck && npm run lint && npm test && npm run test:e2e` — Expected: all PASS; `/credits` lists the new photos.
- [ ] **Step 6: Commit** `images: replace borrowed photos with cleaner, darker shots`

### Task 6: Review and preview

- [ ] **Step 1:** Full-page screenshots of `/`, `/showroom`, a vehicle page, `/services`, `/workshop`, `/about`, `/team`, `/contact`, `/configurator` at 1440 and 390 wide; fix anything off (spacing, crops, orphaned words) in the owning file.
- [ ] **Step 2: Run** `npm run typecheck && npm run lint && npm test && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 3:** Push the branch; confirm the Vercel preview build is READY; hand the preview link to the user. Merge to `master` only on their go-ahead.
