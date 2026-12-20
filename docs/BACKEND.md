# Backend: architecture, database, API and operations

## Architecture

```
Browser ──> Vercel CDN ──> static site (dist/)            SPA routes rewrite to index.html
                      └──> /api/*  ──> api/index.ts ──> server/app.ts (router)
                                                       ├─ Neon Postgres (HTTP driver)
                                                       ├─ Vercel Blob (private store)
                                                       └─ Resend (email, optional)
Vercel Cron (daily) ──> /api/cron/daily
```

- **One function** serves every API route (`vercel.json` rewrites `/api/(.*)` to `/api`), so one warm instance answers all requests. The handler is a Web-standard `fetch(Request) => Response`; locally the same handler runs inside Vite (`vite.config.ts`, `localApi`) and in the tests.
- **Database access** uses the Neon serverless HTTP driver: no connection pool to exhaust, one round trip per query or per non-interactive transaction (`db().transaction([...])`). Queries are written with the `sql` tag in `server/sql.ts`, which turns values into `$n` parameters; identifiers are never interpolated from input.
- **Caching**: public reads (`/vehicles`, `/services`, `/content`, `/sitemap.xml`) are cached at the Vercel CDN for an hour with `Vercel-Cache-Tag`; admin writes delete the matching tags (`vehicles`, `services`, `content`, `vehicle-<slug>`), so changes show within about a second (CDN propagation). Everything else is `Cache-Control: no-store`. Uploaded vehicle photos have unique paths and are cached for a year, tagged `vehicle-<slug>` so a deleted photo stops being served; customer photos are `private, no-store`.
- **Background work** (email delivery after a request) runs with `waitUntil`, after the response is sent.

## Environments

| | Database | Blob paths | Email |
| --- | --- | --- | --- |
| Local / tests / e2e | PGlite in `.data/pglite` (`memory://` for tests) | `.data/files` | never sent |
| Vercel Preview | same Neon database, schema `preview` (`DB_SCHEMA=preview`) | prefixed `preview/` | staff only, customers skipped |
| Vercel Production | Neon, schema `public` | no prefix | sent when configured |

Preview isolation: every query in a preview runs inside a transaction that first sets `search_path` to the `preview` schema, so preview deployments cannot read or change production rows. A Neon branch per preview would be stronger isolation; enabling Neon's Vercel branching later needs no code change (unset `DB_SCHEMA`).

## Database

Migrations are plain SQL in `db/migrations/NNN_name.sql`, applied in order by `server/migrate.ts`. `npm run build` runs them on Vercel (`scripts/migrate.ts`) before the new deployment goes live, recording each in `schema_migrations`; a failure fails the build and the previous deployment keeps serving. Rules:

- Never edit a migration that has been deployed; add a new file.
- Keep migrations backward compatible with the deployment that is still live (add columns as nullable or with defaults, drop in a later release).
- Statements are split on a `;` at the end of a line.

The one-time seed (`seed-v1`) loads the sample inventory, services, FAQ and workshop settings. It creates no customers or staff.

| Table | Purpose and key constraints |
| --- | --- |
| `staff` | Staff accounts. Unique lowercase email, role check, scrypt password hash (null until set), failed-login counter and lock time. |
| `sessions` | Signed-in sessions: SHA-256 of the token (the token itself is only in the cookie) and expiry. |
| `password_tokens` | One-time invite and reset links (hashed), with expiry and use time. |
| `customers` | One row per email (unique, lowercase). Lead status, first-contact source, assignee, last contact time. |
| `customer_notes` | Staff notes on a customer. |
| `vehicles` | Inventory (slug id). Price, mileage and specs as typed columns with checks; `archived_at` soft delete. |
| `vehicle_photos` | Uploaded photos: Blob pathname, alt text, order, size. |
| `services` | Workshop services; `active` hides one without deleting it. |
| `inquiries` | Contact form messages; reference, status, assignee, unique idempotency key. |
| `appointments` | Booking requests: services, vehicle, date, time, **bay**, status. A partial unique index on `(slot_date, slot_time, bay)` for pending, confirmed and in-progress bookings makes double booking impossible even under concurrent requests. |
| `customization_requests`, `customization_images` | Build requests and their private reference photos. |
| `quotes` | Line items (jsonb), total, validity, status draft → sent → accepted / declined / withdrawn. |
| `notifications` | Email outbox: recipient, subject, bodies, status, attempts, last error. |
| `site_content` | CMS values (faq, announcement, workshop), validated by `server/content.ts`. |
| `audit_log` | Who changed what; details hold field names and status changes, never customer details or secrets. |
| `rate_limits` | Fixed-window counters keyed by bucket and a SHA-256 of the client IP. |

Foreign keys: requests reference customers `on delete restrict` (erasure deletes them explicitly, in one transaction); inquiries reference vehicles `on delete set null`; staff references are `on delete set null`.

## API

All responses are JSON: `{ "data": …, "meta"?: { total, page, pageSize } }` on success and `{ "error": { "code", "message", "fields"? } }` on failure. Status codes: 400 bad input, 401 not signed in, 403 not allowed (or cross-origin write), 404, 405, 409 conflict (slot taken, invalid status change), 413/415 bad upload, 422 validation (with `fields`), 429 rate limited (with `Retry-After`), 503 dependency unavailable. Unexpected errors return a generic 500 and are logged with a stack trace server-side only.

Writes (`POST`, `PUT`, `PATCH`, `DELETE`) must come from the site's own origin (`Origin` header check), which blocks cross-site request forgery together with `SameSite=Lax` cookies. Public submissions accept an `Idempotency-Key` header (UUID): a retry with the same key returns the first result instead of creating a duplicate.

### Public

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/vehicles` | `type`, `make`, `q`, `sort` (`recommended`, `price-asc`, `price-desc`, `year-desc`, `mileage-asc`, `power-desc`), `available=1`, `featured=1`, `page`, `pageSize` (≤100) |
| GET | `/api/vehicles/makes` | Makes in stock |
| GET | `/api/vehicles/:id` | One listed vehicle with description, features, photos |
| GET | `/api/services` | Active services |
| GET | `/api/content` | FAQ, active announcement, workshop settings, formatted opening hours |
| GET | `/api/availability?date=YYYY-MM-DD` | Slots with free bays, or a reason the day cannot be booked |
| POST | `/api/inquiries` | Contact form. 5 per 10 minutes per client |
| POST | `/api/appointments` | Booking request → `pending`. 409 when the slot filled meanwhile |
| POST | `/api/customizations` | `multipart/form-data`: `data` (JSON) and up to five `images` (JPEG, PNG or WebP, checked by content, ≤4 MB each, ≤4.4 MB per request) |
| GET | `/api/media/*` | Vehicle photos (public) and customer photos (staff with access to builds) |
| GET | `/sitemap.xml` | Live sitemap (rewritten to the API) |
| GET | `/api/health` | Database check: 200 or 503 |

### Staff authentication

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/setup` | First super administrator; needs `ADMIN_SETUP_TOKEN` and an empty staff table |
| POST | `/api/auth/login` | Sets the session cookie. Same answer for unknown email and wrong password; 5 failures lock the account for 15 minutes; 10 attempts per 15 minutes per client |
| POST | `/api/auth/logout` | Ends the session |
| GET | `/api/auth/me` | The signed-in staff member |
| POST | `/api/auth/password/reset` | Uses a one-time link token; ends existing sessions |
| POST | `/api/auth/password/forgot` | Emails a reset link if the account exists; the answer never says whether it does |
| POST | `/api/auth/password/change` | Needs the current password; ends other sessions |

### Admin (signed in; permission in brackets)

| Method | Path |
| --- | --- |
| GET | `/api/admin/overview` (all) |
| GET, POST | `/api/admin/vehicles`; GET, PUT `/api/admin/vehicles/:id`; POST `…/:id/archive`, `…/:id/restore` (inventory) |
| POST | `/api/admin/vehicles/:id/photos`; PATCH, DELETE `…/photos/:photoId`; PUT `…/photos/order` (inventory) |
| GET | `/api/admin/appointments`, `/api/admin/availability`; PATCH `/api/admin/appointments/:id` (appointments) |
| GET | `/api/admin/inquiries`; PATCH `/api/admin/inquiries/:id` (crm) |
| GET | `/api/admin/customizations`, `…/:id`; PATCH `…/:id` (customizations); POST `…/:id/quotes`, PATCH `/api/admin/quotes/:id` (quotes) |
| GET | `/api/admin/customers`, `…/:id`; PATCH `…/:id`; POST `…/:id/notes` (crm); DELETE `…/:id` erases (staff) |
| GET | `/api/admin/staff/directory` (all); GET, POST `/api/admin/staff`; PATCH `…/:id`; POST `…/:id/reset-link` (staff) |
| GET | `/api/admin/content`; PUT `/api/admin/content/:key` (content; `workshop` needs settings) |
| GET, POST | `/api/admin/services`; PUT `/api/admin/services/:id` (content) |
| GET | `/api/admin/notifications`; POST `…/:id/retry` (notifications) |
| GET | `/api/admin/audit` (audit) |

Sales and workshop staff see records assigned to them or unassigned, and can assign only themselves. Workshop staff can start and complete jobs; confirming, declining, cancelling and rescheduling stay with administrators. Request bodies are parsed with zod schemas that drop unknown keys, so fields such as ids, timestamps or roles cannot be injected.

### Booking rules

Workshop settings (Admin → Site content): time zone, bays per slot, slot length, earliest and latest booking day, weekly hours and closed dates. A request takes the lowest free bay for its slot in the same statement that inserts it; the unique index rejects a concurrent duplicate and the request retries once with the next bay, then answers 409. Status changes follow `src/lib/booking.ts`: pending → confirmed, declined or cancelled; confirmed → in progress or cancelled; in progress → completed. Customers are emailed (when email is on) on confirmation, decline, cancellation and reschedule; the first email states that the booking is not yet confirmed.

## Security

- Passwords: scrypt (N=2¹⁷, r=8, p=1) with a random salt; at least 12 characters. A dummy hash is checked for unknown emails so response time does not reveal accounts.
- Sessions: 32 random bytes in an `HttpOnly`, `Secure`, `SameSite=Lax`, `__Host-` cookie for 12 hours; the database stores only its SHA-256. Role changes and deactivation end the person's sessions at once.
- One-time links carry their token in the URL fragment, which browsers do not send to servers or in `Referer`.
- Uploads: type decided from the file's bytes, not its name; size limits; stored under random names in a private Blob store; served with `Content-Security-Policy: sandbox` and `nosniff`.
- Headers (`vercel.json`): strict Content Security Policy (scripts only from the site plus one hashed inline script; `wasm-unsafe-eval` for the 3D viewer's Draco decoder), `frame-ancestors 'self'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `X-Robots-Tag: noindex` on `/admin`. Changing the inline script in `index.html` needs a new hash in the CSP (the e2e suite fails on CSP violations).
- Logs are JSON lines with no passwords, tokens or form contents.
- Secrets live only in Vercel environment variables; nothing secret is in the repository or the client bundle.

## Email

`server/notify.ts` writes every email to the `notifications` table first, then delivers it in the background through Resend with an idempotency key. Without `RESEND_API_KEY` and `EMAIL_FROM` nothing is sent and emails wait in the outbox. Outside production (`VERCEL_ENV` other than `production`) customer emails are marked skipped, so previews and tests never email customers. Failed sends are retried by the daily job (up to five attempts, for messages under three days old, so switching email on late never mails customers about old requests) or from Admin → Email outbox. `EMAIL_FROM` must be on a domain verified in Resend.

## Operations

- **Daily job** (`/api/cron/daily`, Vercel Cron, needs `CRON_SECRET`): deletes expired sessions, old reset links and rate-limit counters, retries unsent emails, and removes uploaded files older than a day that no database row points to.
- **Health**: `GET /api/health`. Function logs and errors are in the Vercel dashboard (Logs, Observability). Slow queries (over 500 ms) are logged with their statement shape, not their values.
- **Backups**: Neon keeps point-in-time history for the plan's restore window; restore by creating a branch at a timestamp in the Neon console and pointing `DATABASE_URL` at it, or by copying rows back. For a portable copy: `pg_dump "$DATABASE_URL_UNPOOLED" > backup.sql`. Blob files are not in the database backup; keep the store (it is never deleted by deploys).
- **Rollback**: promote an earlier deployment in Vercel. Because migrations are backward compatible, the older code keeps working with the newer schema.
- **Privacy requests**: a super administrator erases a customer from their record page; this deletes their messages, bookings, build requests, quotes and photos in one transaction (the audit log keeps only the id).

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Build fails at `migrate` | The SQL error is in the build log; fix it in a new migration. `DATABASE_URL` must be set for the environment. |
| `/api/health` returns 503 | Neon status, `DATABASE_URL`, and the function log. |
| Uploads fail with 503 | Neither `BLOB_READ_WRITE_TOKEN` nor `BLOB_STORE_ID` (OIDC connection) is set for that environment. |
| Neon connected with an env prefix | Set `DATABASE_ENV_PREFIX` to that prefix (e.g. `IMMERSIVE_`) so `IMMERSIVE_DATABASE_URL` is used. |
| Emails stay "pending" | `RESEND_API_KEY` / `EMAIL_FROM` unset, or the domain is not verified in Resend (see `last_error` in the outbox). |
| A staff member is locked out | It clears after 15 minutes; a super administrator can also send a password link. |
| Changes do not show on the site | Admin writes purge the CDN; otherwise cached reads refresh within an hour. Check the function log for purge errors. |
