// API integration tests: the real handler and SQL against an in-process Postgres (PGlite).
// Run with: npm test
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { before, describe, test } from 'node:test'
import { faqGroups } from '../src/content/faq.ts'
import { workshopServices } from '../src/data/services.ts'
import { sampleVehicles } from '../src/data/vehicles.ts'
import { addDays, bookingWindow, defaultWorkshop, weekdayOf } from '../src/lib/booking.ts'
import { handle } from '../server/app.ts'
import { hashPassword } from '../server/auth.ts'
import type { Db } from '../server/db.ts'
import { devAdmin, startLocal } from '../server/local.ts'
import { migrate } from '../server/migrate.ts'
import { jsonb, sql } from '../server/sql.ts'

process.env.QUIET_LOGS = '1'
const ORIGIN = 'http://test.local'
let db: Db
let ipCounter = 0
/** Each test gets its own client IP so rate limits from one test don't leak into another. */
const freshIp = () => `10.0.0.${++ipCounter}`

interface Call { body?: unknown; form?: FormData; cookie?: string; headers?: Record<string, string>; ip?: string; origin?: string | null }
async function call(method: string, path: string, opts: Call = {}) {
  const headers = new Headers(opts.headers)
  if (opts.origin !== null) headers.set('origin', opts.origin ?? ORIGIN)
  headers.set('x-real-ip', opts.ip ?? '127.0.0.1')
  if (opts.cookie) headers.set('cookie', opts.cookie)
  let body: BodyInit | undefined
  if (opts.form) body = opts.form
  else if (opts.body !== undefined) {
    headers.set('content-type', 'application/json')
    body = JSON.stringify(opts.body)
  }
  const res = await handle(new Request(`${ORIGIN}/api${path}`, { method, headers, body }))
  const text = await res.text()
  let json: any
  try { json = JSON.parse(text) } catch { json = text }
  return { status: res.status, json, headers: res.headers }
}

async function login(email: string, password: string) {
  const r = await call('POST', '/auth/login', { body: { email, password }, ip: freshIp() })
  assert.equal(r.status, 200, JSON.stringify(r.json))
  return r.headers.get('set-cookie')!.split(';')[0]
}

async function addStaff(email: string, role: string, password = 'a-long-test-password') {
  const [row] = await db.query<{ id: string }>(sql`insert into staff (email, name, role, password_hash) values (${email}, ${role}, ${role}, ${await hashPassword(password)}) returning id`)
  return { id: row.id, cookie: await login(email, password) }
}

/** The next bookable weekday (Mon–Fri) under the default workshop hours. */
function nextWeekday(offset = 0) {
  let d = addDays(bookingWindow(defaultWorkshop).first, offset)
  while (['sat', 'sun'].includes(weekdayOf(d))) d = addDays(d, 1)
  return d
}

const booking = (over: Record<string, unknown> = {}) => ({
  serviceIds: ['maintenance'], vehicle: { make: 'Porsche', model: '911', year: 2022 }, date: nextWeekday(), time: '09:00',
  name: 'Test Customer', email: 'booker@example.com', phone: '', notes: 'Oil service', ...over,
})
const inquiry = (over: Record<string, unknown> = {}) => ({
  name: 'Sam Example', email: 'sam@example.com', phone: '', topic: 'General question', subject: '', message: 'Do you service motorcycles?', ...over,
})

let admin: string
let filesDir: string

before(async () => {
  filesDir = mkdtempSync(join(tmpdir(), 'cc-files-'))
  db = await startLocal({ filesDir, quiet: true })
  admin = await login(devAdmin.email, devAdmin.password)
})

describe('platform', () => {
  test('migrations are idempotent and the seed runs once', async () => {
    await migrate(db, () => {})
    const [{ n }] = await db.query<{ n: number }>(sql`select count(*)::int as n from vehicles`)
    assert.equal(n, sampleVehicles.length)
    const [{ c }] = await db.query<{ c: number }>(sql`select count(*)::int as c from customers`)
    assert.equal(c, 0, 'no customer data is seeded')
  })

  test('copy-v2 updates seeded copy and leaves edited rows alone', async () => {
    const old = JSON.parse(readFileSync(new URL('../server/copy-v1.json', import.meta.url), 'utf8'))
    const now = { service: workshopServices.find((s) => s.id === 'maintenance')!, car: sampleVehicles.find((v) => v.id === 'ferrari-488-gtb-2019')! }
    assert.notEqual(now.service.summary, old.services.maintenance.summary, 'the service copy was rewritten')
    // Put one database back to how seed-v1 left it, with one service edited by staff since.
    const s = old.services.maintenance, v = old.vehicles[now.car.id]
    await db.query(sql`update services set name = ${s.name}, summary = ${s.summary}, benefits = ${s.benefits}::text[], includes = ${s.includes}::text[] where id = 'maintenance'`)
    await db.query(sql`update services set summary = 'Edited by staff' where id = 'diagnostics'`)
    await db.query(sql`update vehicles set description = ${v.description}, features = ${v.features}::text[] where id = ${now.car.id}`)
    await db.query(sql`update site_content set value = ${jsonb(old.faq)} where key = 'faq'`)
    await db.query(sql`delete from schema_migrations where name = 'copy-v2'`)

    await migrate(db, () => {})

    const services = await db.query<{ id: string; summary: string }>(sql`select id, summary from services where id in ('maintenance', 'diagnostics') order by id`)
    assert.deepEqual(services.map((r) => r.summary), ['Edited by staff', now.service.summary])
    const [car] = await db.query<{ description: string; features: string[] }>(sql`select description, features from vehicles where id = ${now.car.id}`)
    assert.deepEqual([car.description, car.features], [now.car.description, now.car.features])
    const [faq] = await db.query<{ value: unknown }>(sql`select value from site_content where key = 'faq'`)
    assert.deepEqual(faq.value, faqGroups)
  })

  test('vehicles-v3 adds the newer sample vehicles to a database seeded before them', async () => {
    const old = JSON.parse(readFileSync(new URL('../server/copy-v1.json', import.meta.url), 'utf8'))
    const added = sampleVehicles.filter((v) => !old.vehicles[v.id]).map((v) => v.id)
    assert.ok(added.length > 0, 'the sample inventory has vehicles newer than the first seed')
    await db.query(sql`delete from vehicles where id = any(${added}::text[])`)
    await db.query(sql`delete from schema_migrations where name = 'vehicles-v3'`)

    await migrate(db, () => {})

    const rows = await db.query<{ id: string }>(sql`select id from vehicles where id = any(${added}::text[]) order by id`)
    assert.deepEqual(rows.map((r) => r.id), [...added].sort())
    assert.equal((await call('GET', '/vehicles?type=truck')).json.meta.total, 1)
    assert.equal((await call('GET', '/vehicles?type=hatchback')).json.meta.total, 2)
  })

  test('health, unknown routes and wrong methods answer in JSON', async () => {
    assert.equal((await call('GET', '/health')).json.data.database, 'ok')
    const missing = await call('GET', '/nope')
    assert.equal(missing.status, 404)
    assert.equal(missing.json.error.code, 'not_found')
    assert.equal((await call('DELETE', '/vehicles')).status, 405)
  })

  test('state-changing requests need a same-origin Origin header', async () => {
    assert.equal((await call('POST', '/inquiries', { body: inquiry(), origin: null })).status, 403)
    assert.equal((await call('POST', '/inquiries', { body: inquiry(), origin: 'https://evil.example' })).status, 403)
  })

  test('malformed requests are refused with a 4xx, never a server error', async () => {
    assert.equal((await call('POST', '/inquiries', { body: inquiry(), origin: 'null', ip: freshIp() })).status, 403, 'opaque Origin from a sandboxed frame')
    assert.equal((await call('GET', '/vehicles/%E0')).status, 404, 'broken percent-encoding')
    assert.equal((await call('GET', `/admin/availability?date=${nextWeekday()}&exclude=abc`, { cookie: admin })).status, 422, 'exclude must be a booking id')
  })

  test('responses are not cached unless public, and never sniffed', async () => {
    const r = await call('GET', '/auth/me')
    assert.equal(r.headers.get('cache-control'), 'no-store')
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
    const pub = await call('GET', '/vehicles')
    assert.match(pub.headers.get('vercel-cache-tag')!, /vehicles/)
  })
})

describe('vehicles', () => {
  test('lists, filters, searches, sorts and paginates on the server', async () => {
    const all = await call('GET', '/vehicles')
    assert.equal(all.json.meta.total, sampleVehicles.length)
    assert.equal(all.json.data.at(-1).availability, 'sold', 'recommended order puts sold last')
    assert.equal(all.json.data[0].description, undefined, 'list payload leaves out long text')
    const porsche = await call('GET', '/vehicles?type=suv&make=Porsche')
    assert.deepEqual(porsche.json.data.map((v: any) => v.model), ['Cayenne'])
    const search = await call('GET', '/vehicles?q=huracan%20evo')
    assert.equal(search.json.meta.total, 0, 'accents are not folded: Huracán ≠ huracan')
    assert.equal((await call('GET', '/vehicles?q=evo%20orange')).json.meta.total, 0)
    assert.equal((await call('GET', '/vehicles?q=2021%20lamborghini')).json.meta.total, 1)
    const cheap = await call('GET', '/vehicles?sort=price-asc&pageSize=3')
    assert.deepEqual(cheap.json.data.map((v: any) => v.pricing.price), [8900, 26900, 27900])
    const page = await call('GET', '/vehicles?pageSize=5&page=5')
    assert.equal(page.json.data.length, 1)
    assert.equal((await call('GET', '/vehicles?available=1')).json.meta.total, sampleVehicles.length - 1)
    assert.equal((await call('GET', '/vehicles?q=100%25')).json.meta.total, 0, 'LIKE wildcards are escaped')
    const porsches = await call('GET', '/vehicles?make=Porsche&sort=price-desc')
    assert.deepEqual(porsches.json.data.map((v: any) => v.model), ['Cayenne', '911'])
    const suvs = (await call('GET', '/vehicles?type=suv&sort=mileage-asc')).json.data
    assert.equal(suvs.length, 5)
    assert.ok(suvs.every((v: any, i: number) => i === 0 || suvs[i - 1].mileageKm <= v.mileageKm))
    assert.equal((await call('GET', '/vehicles?type=motorcycle&q=urus')).json.meta.total, 0)
    assert.ok((await call('GET', '/vehicles?available=1')).json.data.every((v: any) => v.availability !== 'sold'))
  })

  test('one vehicle, makes, and 404 for unknown ids', async () => {
    const v = await call('GET', '/vehicles/ferrari-488-gtb-2019')
    assert.equal(v.json.data.specs.powerHp, 661)
    assert.ok(v.json.data.features.length > 0)
    assert.equal((await call('GET', '/vehicles/nope')).status, 404)
    assert.ok((await call('GET', '/vehicles/makes')).json.data.includes('Ducati'))
  })

  test('bad paging input is rejected, not trusted', async () => {
    assert.equal((await call('GET', '/vehicles?pageSize=5000')).status, 422)
  })
})

describe('inquiries', () => {
  test('a valid inquiry is stored once, with a customer record and queued notifications', async () => {
    const ip = freshIp()
    const key = crypto.randomUUID()
    const first = await call('POST', '/inquiries', { body: inquiry({ email: 'Sam@Example.com', vehicleId: 'ferrari-488-gtb-2019', topic: 'Vehicle inquiry' }), headers: { 'idempotency-key': key }, ip })
    assert.equal(first.status, 201, JSON.stringify(first.json))
    assert.match(first.json.data.reference, /^INQ-[A-Z0-9]{8}$/)
    const again = await call('POST', '/inquiries', { body: inquiry({ email: 'sam@example.com' }), headers: { 'idempotency-key': key }, ip })
    assert.equal(again.json.data.reference, first.json.data.reference, 'same key returns the same inquiry')
    const [{ n }] = await db.query<{ n: number }>(sql`select count(*)::int as n from inquiries where idempotency_key = ${key}`)
    assert.equal(n, 1)
    const customers = await db.query<{ email: string; source: string }>(sql`select email, source from customers where email = 'sam@example.com'`)
    assert.deepEqual(customers, [{ email: 'sam@example.com', source: 'vehicle_inquiry' }], 'email is normalized and deduplicated')
    const sent = await db.query<{ audience: string; status: string }>(sql`select audience, status from notifications where subject like ${`%${first.json.data.reference}%`} order by audience`)
    assert.deepEqual(sent.map((s) => s.audience), ['customer', 'staff'])
    assert.ok(sent.every((s) => s.status === 'pending'), 'held in the outbox until email is configured')
  })

  test('a second inquiry from the same email reuses the customer', async () => {
    await call('POST', '/inquiries', { body: inquiry({ email: 'repeat@example.com' }), ip: freshIp() })
    await call('POST', '/inquiries', { body: inquiry({ email: 'repeat@example.com', message: 'Another question here' }), ip: freshIp() })
    const [{ n }] = await db.query<{ n: number }>(sql`select count(*)::int as n from customers where email = 'repeat@example.com'`)
    assert.equal(n, 1)
  })

  test('invalid input gets field errors; unknown vehicles and fields are handled', async () => {
    const bad = await call('POST', '/inquiries', { body: { name: 'A', email: 'nope', topic: 'Boats', message: 'short' }, ip: freshIp() })
    assert.equal(bad.status, 422)
    assert.deepEqual(Object.keys(bad.json.error.fields).sort(), ['email', 'message', 'name', 'topic'])
    const ghost = await call('POST', '/inquiries', { body: inquiry({ vehicleId: 'no-such-car' }), ip: freshIp() })
    assert.equal(ghost.status, 422)
    assert.ok(ghost.json.error.fields.vehicleId)
    const notJson = await handle(new Request(`${ORIGIN}/api/inquiries`, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'text/plain' }, body: 'hi' }))
    assert.equal(notJson.status, 415)
  })

  test('preferred dates follow the real calendar and the workshop hours', async () => {
    const ask = (preferredDate: string) => call('POST', '/inquiries', { body: inquiry({ topic: 'Book a service', preferredDate }), ip: freshIp() })
    const impossible = await ask(`${Number(nextWeekday().slice(0, 4)) + 1}-02-30`)
    assert.equal(impossible.status, 422, 'a day that does not exist is a field error, not a crash')
    assert.ok(impossible.json.error.fields.preferredDate)
    let sunday = nextWeekday()
    while (weekdayOf(sunday) !== 'sun') sunday = addDays(sunday, 1)
    assert.equal((await ask(sunday)).status, 422, 'closed on Sundays by default')
    await call('PUT', '/admin/content/workshop', { cookie: admin, body: { ...defaultWorkshop, hours: { ...defaultWorkshop.hours, sun: { open: '10:00', close: '14:00' } } } })
    assert.equal((await ask(sunday)).status, 201, 'open once the hours say so')
    await call('PUT', '/admin/content/workshop', { cookie: admin, body: defaultWorkshop })
  })

  test('the honeypot field drops bot submissions quietly', async () => {
    const r = await call('POST', '/inquiries', { body: inquiry({ email: 'bot@example.com', website: 'http://spam' }), ip: freshIp() })
    assert.equal(r.status, 201)
    assert.equal((await db.query(sql`select 1 from customers where email = 'bot@example.com'`)).length, 0)
  })

  test('public forms are rate limited per client', async () => {
    const ip = freshIp()
    for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/inquiries', { body: inquiry({ email: `rl${i}@example.com` }), ip })).status, 201)
    const blocked = await call('POST', '/inquiries', { body: inquiry({ email: 'rl6@example.com' }), ip })
    assert.equal(blocked.status, 429)
    assert.ok(Number(blocked.headers.get('retry-after')) > 0)
  })
})

describe('bookings', () => {
  test('availability counts bays; a full slot rejects the next booking; cancelling frees it', async () => {
    const date = nextWeekday(7)
    const slot = async () => (await call('GET', `/availability?date=${date}`)).json.data.slots.find((s: any) => s.time === '10:00')
    assert.equal((await slot()).remaining, 3)
    const refs: string[] = []
    for (let i = 0; i < 3; i++) {
      const r = await call('POST', '/appointments', { body: booking({ date, time: '10:00', email: `bay${i}@example.com` }), ip: freshIp() })
      assert.equal(r.status, 201, JSON.stringify(r.json))
      assert.equal(r.json.data.status, 'pending', 'a request is never shown as confirmed')
      refs.push(r.json.data.reference)
    }
    assert.equal((await slot()).remaining, 0)
    const full = await call('POST', '/appointments', { body: booking({ date, time: '10:00', email: 'late@example.com' }), ip: freshIp() })
    assert.equal(full.status, 409)
    assert.equal((await db.query(sql`select 1 from customers where email = 'late@example.com'`)).length, 0, 'no customer is created for a failed booking')
    const bays = await db.query<{ bay: number }>(sql`select bay from appointments where reference = any(${refs}::text[]) order by bay`)
    assert.deepEqual(bays.map((b) => b.bay), [1, 2, 3])
    await db.query(sql`update appointments set status = 'cancelled' where reference = ${refs[1]}`)
    assert.equal((await slot()).remaining, 1)
    const again = await call('POST', '/appointments', { body: booking({ date, time: '10:00', email: 'late@example.com' }), ip: freshIp() })
    assert.equal(again.status, 201)
  })

  test('the database itself refuses a double-booked bay', async () => {
    const [c] = await db.query<{ id: string }>(sql`insert into customers (email, name, source) values ('dbl@example.com', 'D', 'booking') returning id`)
    const date = nextWeekday(14)
    const insert = (ref: string) => db.query(sql`insert into appointments (reference, customer_id, service_ids, vehicle_make, vehicle_model, slot_date, slot_time, bay)
      values (${ref}, ${c.id}, '{maintenance}', 'A', 'B', ${date}::date, '11:00', 1)`)
    await insert('BK-DBL00001')
    await assert.rejects(insert('BK-DBL00002'), (e: any) => e.code === '23505')
  })

  test('dates, times and services are checked against the workshop calendar', async () => {
    const sunday = (() => { let d = nextWeekday(); while (weekdayOf(d) !== 'sun') d = addDays(d, 1); return d })()
    const cases: [Record<string, unknown>, string][] = [
      [{ date: sunday }, 'date'],
      [{ date: '2020-01-06' }, 'date'],
      [{ time: '07:00' }, 'time'],
      [{ time: '09:30' }, 'time'],
      [{ serviceIds: ['teleportation'] }, 'serviceIds'],
      [{ serviceIds: [] }, 'serviceIds'],
      [{ vehicle: { make: '', model: '911' } }, 'vehicle.make'],
    ]
    for (const [over, field] of cases) {
      const r = await call('POST', '/appointments', { body: booking(over), ip: freshIp() })
      assert.equal(r.status, 422, `${JSON.stringify(over)} → ${r.status}`)
      assert.ok(r.json.error.fields[field], `${field} in ${JSON.stringify(r.json.error.fields)}`)
    }
  })
})

describe('custom build requests', () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82])
  const build = (over: Record<string, unknown> = {}) => ({
    name: 'Rae Builder', email: 'rae@example.com', categories: ['exhaust', 'tuning'], vehicle: { make: 'BMW', model: 'M3' }, budget: '15k_30k',
    description: 'Valved exhaust and a stage 1 tune, road car.', consultation: true, ...over,
  })
  const form = (data: unknown, files: [Uint8Array<ArrayBuffer>, string][] = []) => {
    const f = new FormData()
    f.set('data', JSON.stringify(data))
    for (const [bytes, name] of files) f.append('images', new File([bytes], name))
    return f
  }

  test('stores the request and its photos; photos are staff-only', async () => {
    const r = await call('POST', '/customizations', { form: form(build(), [[png, 'ref.png']]), ip: freshIp() })
    assert.equal(r.status, 201, JSON.stringify(r.json))
    const [img] = await db.query<{ pathname: string; content_type: string }>(sql`select i.pathname, i.content_type from customization_images i join customization_requests r on r.id = i.request_id where r.reference = ${r.json.data.reference}`)
    assert.equal(img.content_type, 'image/png')
    assert.equal((await call('GET', `/media/${img.pathname}`)).status, 401)
    const asAdmin = await call('GET', `/media/${img.pathname}`, { cookie: admin })
    assert.equal(asAdmin.status, 200)
    assert.equal(asAdmin.headers.get('cache-control'), 'private, no-store')
  })

  test('rejects files that are not really images, too many files, and bad categories', async () => {
    const fake = await call('POST', '/customizations', { form: form(build(), [[new TextEncoder().encode('<script>alert(1)</script>'), 'x.png']]), ip: freshIp() })
    assert.equal(fake.status, 415)
    const many = await call('POST', '/customizations', { form: form(build(), Array.from({ length: 6 }, () => [png, 'a.png'] as [Uint8Array<ArrayBuffer>, string])), ip: freshIp() })
    assert.equal(many.status, 422)
    const cats = await call('POST', '/customizations', { form: form(build({ categories: ['time-travel'] })), ip: freshIp() })
    assert.equal(cats.status, 422)
    assert.equal((await db.query(sql`select 1 from customization_images ci join customization_requests r on r.id = ci.request_id join customers c on c.id = r.customer_id where c.email = 'nobody@example.com'`)).length, 0)
  })
})

describe('authentication', () => {
  test('wrong passwords fail with one generic message; the account locks after five', async () => {
    await addStaff('lock@carboncustoms.example', 'sales', 'the-right-password')
    const attempt = (password: string) => call('POST', '/auth/login', { body: { email: 'lock@carboncustoms.example', password }, ip: freshIp() })
    const unknown = await call('POST', '/auth/login', { body: { email: 'ghost@carboncustoms.example', password: 'x' }, ip: freshIp() })
    for (let i = 0; i < 5; i++) {
      const r = await attempt('wrong-password')
      assert.equal(r.status, 401)
      assert.equal(r.json.error.message, unknown.json.error.message, 'same message for unknown accounts')
    }
    assert.equal((await attempt('the-right-password')).status, 401, 'locked even with the right password')
  })

  test('sessions: me, logout, and a fake cookie', async () => {
    const cookie = await login(devAdmin.email, devAdmin.password)
    assert.equal((await call('GET', '/auth/me', { cookie })).json.data.role, 'super_admin')
    await call('POST', '/auth/logout', { cookie })
    assert.equal((await call('GET', '/auth/me', { cookie })).status, 401)
    assert.equal((await call('GET', '/auth/me', { cookie: 'cc_session=forged' })).status, 401)
    const [row] = await db.query<{ token_hash: string }>(sql`select token_hash from sessions limit 1`)
    assert.match(row.token_hash, /^[0-9a-f]{64}$/, 'only a hash of the token is stored')
  })

  test('setup is closed without the env token and once staff exist', async () => {
    delete process.env.ADMIN_SETUP_TOKEN
    assert.equal((await call('POST', '/auth/setup', { body: { token: 'x', name: 'A', email: 'a@b.co' }, ip: freshIp() })).status, 404)
    process.env.ADMIN_SETUP_TOKEN = 'correct-setup-token'
    assert.equal((await call('POST', '/auth/setup', { body: { token: 'wrong', name: 'A', email: 'a@b.co' }, ip: freshIp() })).status, 403)
    assert.equal((await call('POST', '/auth/setup', { body: { token: 'correct-setup-token', name: 'A', email: 'a@b.co' }, ip: freshIp() })).status, 409)
    delete process.env.ADMIN_SETUP_TOKEN
  })

  test('invite link sets a password once; the account can then sign in', async () => {
    const r = await call('POST', '/admin/staff', { cookie: admin, body: { name: 'New Hire', email: 'hire@carboncustoms.example', role: 'workshop' } })
    assert.equal(r.status, 201, JSON.stringify(r.json))
    const token = r.json.data.invitePath.split('#token=')[1]
    const set = await call('POST', '/auth/password/reset', { body: { token, password: 'short' }, ip: freshIp() })
    assert.equal(set.status, 422)
    assert.equal((await call('POST', '/auth/password/reset', { body: { token, password: 'a-good-long-password' }, ip: freshIp() })).status, 200)
    assert.equal((await call('POST', '/auth/password/reset', { body: { token, password: 'another-long-password' }, ip: freshIp() })).status, 400, 'links work once')
    await login('hire@carboncustoms.example', 'a-good-long-password')
  })

  test('forgot-password answers the same for unknown emails', async () => {
    const a = await call('POST', '/auth/password/forgot', { body: { email: devAdmin.email }, ip: freshIp() })
    const b = await call('POST', '/auth/password/forgot', { body: { email: 'nobody@carboncustoms.example' }, ip: freshIp() })
    assert.equal(a.status, 200)
    assert.deepEqual(a.json, b.json)
  })
})

describe('authorization', () => {
  let sales: { id: string; cookie: string }
  let workshop: { id: string; cookie: string }
  before(async () => {
    sales = await addStaff('sales@carboncustoms.example', 'sales')
    workshop = await addStaff('workshop@carboncustoms.example', 'workshop')
  })

  test('admin endpoints need a session, and each area its role', async () => {
    assert.equal((await call('GET', '/admin/overview')).status, 401)
    assert.equal((await call('GET', '/admin/staff', { cookie: sales.cookie })).status, 403)
    assert.equal((await call('GET', '/admin/customers', { cookie: workshop.cookie })).status, 403)
    assert.equal((await call('GET', '/admin/appointments', { cookie: sales.cookie })).status, 403)
    assert.equal((await call('POST', '/admin/vehicles', { cookie: sales.cookie, body: {} })).status, 403)
    assert.equal((await call('GET', '/admin/audit', { cookie: workshop.cookie })).status, 403)
    assert.equal((await call('GET', '/admin/overview', { cookie: workshop.cookie })).status, 200)
  })

  test('sales staff cannot open or reassign a customer assigned to someone else', async () => {
    await call('POST', '/inquiries', { body: inquiry({ email: 'vip@example.com' }), ip: freshIp() })
    const [c] = await db.query<{ id: string }>(sql`select id from customers where email = 'vip@example.com'`)
    const [adminRow] = await db.query<{ id: string }>(sql`select id from staff where email = ${devAdmin.email}`)
    assert.equal((await call('GET', `/admin/customers/${c.id}`, { cookie: sales.cookie })).status, 200, 'unassigned is visible')
    assert.equal((await call('PATCH', `/admin/customers/${c.id}`, { cookie: sales.cookie, body: { assignedTo: adminRow.id } })).status, 403)
    assert.equal((await call('PATCH', `/admin/customers/${c.id}`, { cookie: admin, body: { assignedTo: adminRow.id } })).status, 200)
    assert.equal((await call('GET', `/admin/customers/${c.id}`, { cookie: sales.cookie })).status, 404)
    const list = await call('GET', '/admin/customers?q=vip', { cookie: sales.cookie })
    assert.equal(list.json.meta.total, 0)
  })

  test('workshop staff progress jobs but cannot confirm or reschedule', async () => {
    const r = await call('POST', '/appointments', { body: booking({ date: nextWeekday(3), time: '13:00', email: 'job@example.com' }), ip: freshIp() })
    const [a] = await db.query<{ id: string }>(sql`select id from appointments where reference = ${r.json.data.reference}`)
    assert.equal((await call('PATCH', `/admin/appointments/${a.id}`, { cookie: workshop.cookie, body: { status: 'confirmed' } })).status, 403)
    assert.equal((await call('PATCH', `/admin/appointments/${a.id}`, { cookie: admin, body: { status: 'completed' } })).status, 409, 'pending cannot jump to completed')
    assert.equal((await call('PATCH', `/admin/appointments/${a.id}`, { cookie: admin, body: { status: 'confirmed' } })).status, 200)
    assert.equal((await call('PATCH', `/admin/appointments/${a.id}`, { cookie: workshop.cookie, body: { time: '14:00' } })).status, 403)
    assert.equal((await call('PATCH', `/admin/appointments/${a.id}`, { cookie: workshop.cookie, body: { status: 'in_progress', assignedTo: workshop.id } })).status, 200)
    const moved = await call('PATCH', `/admin/appointments/${a.id}`, { cookie: admin, body: { time: '14:00' } })
    assert.equal(moved.status, 409, 'in-progress jobs are not rescheduled')
    const [n] = await db.query<{ kind: string }>(sql`select kind from notifications where kind = 'booking_confirmed' limit 1`)
    assert.ok(n, 'customer is notified on confirmation')
  })

  test('staff management guards against lockout and self-escalation', async () => {
    const [me] = await db.query<{ id: string }>(sql`select id from staff where email = ${devAdmin.email}`)
    assert.equal((await call('PATCH', `/admin/staff/${me.id}`, { cookie: admin, body: { active: false } })).status, 409)
    assert.equal((await call('PATCH', `/admin/staff/${sales.id}`, { cookie: sales.cookie, body: { role: 'super_admin' } })).status, 403)
    assert.equal((await call('PATCH', `/admin/staff/${sales.id}`, { cookie: admin, body: { role: 'admin' } })).status, 200)
    assert.equal((await call('GET', '/auth/me', { cookie: sales.cookie })).status, 401, 'a role change ends the old session')
  })

  test('the outbox never exposes message bodies (they can hold password links)', async () => {
    const r = await call('GET', '/admin/notifications', { cookie: admin })
    assert.ok(r.json.data.length > 0)
    assert.ok(r.json.data.every((n: any) => n.body_text === undefined && n.body_html === undefined))
  })
})

describe('admin operations', () => {
  const car = {
    make: 'Aston Martin', model: 'Vantage', trim: null, year: 2024, category: 'car', segment: 'sports', condition: 'used', mileageKm: 3200, price: 189000,
    negotiable: false, availability: 'available', featured: false, engine: '4.0L twin-turbo V8', powerHp: 656, torqueNm: 800, transmission: '8-speed automatic',
    drivetrain: 'Rear-wheel drive', fuel: 'Gasoline', bodyStyle: 'Coupe', exteriorColor: 'Podium Green', interiorColor: null, acceleration: 3.4,
    description: 'Test listing.', features: ['Sports exhaust'],
  }

  test('vehicle lifecycle: create (ignoring injected fields), edit, archive, restore', async () => {
    const created = await call('POST', '/admin/vehicles', { cookie: admin, body: { ...car, id: 'hacked', archived_at: '2020-01-01', created_at: '1999-01-01' } })
    assert.equal(created.status, 201, JSON.stringify(created.json))
    const id = created.json.data.id
    assert.equal(id, 'aston-martin-vantage-2024')
    assert.equal((await call('GET', `/vehicles/${id}`)).status, 200)
    const dup = await call('POST', '/admin/vehicles', { cookie: admin, body: car })
    assert.equal(dup.json.data.id, 'aston-martin-vantage-2024-2', 'ids stay unique')
    const edited = await call('PUT', `/admin/vehicles/${id}`, { cookie: admin, body: { ...car, price: 179000, availability: 'reserved' } })
    assert.equal(edited.json.data.pricing.price, 179000)
    assert.equal((await call('PUT', `/admin/vehicles/${id}`, { cookie: admin, body: { ...car, price: -5 } })).status, 422)
    await call('POST', `/admin/vehicles/${id}/archive`, { cookie: admin })
    assert.equal((await call('GET', `/vehicles/${id}`)).status, 404, 'archived vehicles leave the site')
    await call('POST', `/admin/vehicles/${id}/restore`, { cookie: admin })
    assert.equal((await call('GET', `/vehicles/${id}`)).status, 200)
    const [log] = await db.query<{ details: any }>(sql`select details from audit_log where action = 'vehicle_updated' and entity_id = ${id}`)
    assert.deepEqual(log.details.price, [189000, 179000])
  })

  test('vehicle photos upload, show publicly with long caching, and delete', async () => {
    const webp = Uint8Array.from([...new TextEncoder().encode('RIFF'), 0, 0, 0, 0, ...new TextEncoder().encode('WEBPVP8 ')])
    const f = new FormData()
    f.set('file', new File([webp], 'photo.webp'))
    f.set('alt', 'front three-quarter')
    f.set('width', '1600')
    f.set('height', '1000')
    const up = await call('POST', '/admin/vehicles/bmw-m5-competition-2021/photos', { cookie: admin, form: f })
    assert.equal(up.status, 201, JSON.stringify(up.json))
    const photo = up.json.data.photos[0]
    assert.match(photo.src, /^\/api\/media\/vehicles\/bmw-m5-competition-2021\/[0-9a-f-]{36}\.webp$/)
    const served = await call('GET', photo.src.replace('/api', ''))
    assert.equal(served.status, 200)
    assert.match(served.headers.get('cache-control')!, /immutable/)
    assert.equal(served.headers.get('vercel-cache-tag'), 'vehicle-bmw-m5-competition-2021', 'deleting the photo purges this tag')
    assert.equal(served.headers.get('content-type'), 'image/webp')
    const del = await call('DELETE', `/admin/vehicles/bmw-m5-competition-2021/photos/${photo.id}`, { cookie: admin })
    assert.equal(del.json.data.photos, undefined)
    assert.equal((await call('GET', photo.src.replace('/api', ''))).status, 404)
  })

  test('quote flow moves the request and the lead forward; sent quotes are locked', async () => {
    const f = new FormData()
    f.set('data', JSON.stringify({ name: 'Quote Me', email: 'quote@example.com', categories: ['wrap'], vehicle: { make: 'Audi', model: 'RS 6' }, budget: '5k_15k', description: 'Satin black full wrap please, thanks.', consultation: false }))
    const r = await call('POST', '/customizations', { form: f, ip: freshIp() })
    const [b] = await db.query<{ id: string; customer_id: string }>(sql`select id, customer_id from customization_requests where reference = ${r.json.data.reference}`)
    const created = await call('POST', `/admin/customizations/${b.id}/quotes`, { cookie: admin, body: { items: [{ label: 'Full wrap', amount: 6500 }, { label: 'Door shuts', amount: 900 }], validUntil: nextWeekday(30) } })
    assert.equal(created.status, 201, JSON.stringify(created.json))
    const quote = created.json.data.quotes[0]
    assert.equal(quote.total, 7400)
    assert.equal((await call('PATCH', `/admin/quotes/${quote.id}`, { cookie: admin, body: { status: 'accepted' } })).status, 409, 'drafts are sent before they are accepted')
    assert.equal((await call('PATCH', `/admin/quotes/${quote.id}`, { cookie: admin, body: { status: 'sent' } })).status, 200)
    assert.equal((await call('PATCH', `/admin/quotes/${quote.id}`, { cookie: admin, body: { items: [{ label: 'Cheaper', amount: 1 }] } })).status, 409)
    const [c] = await db.query<{ lead_status: string }>(sql`select lead_status from customers where id = ${b.customer_id}`)
    assert.equal(c.lead_status, 'quotation_sent')
    const detail = await call('GET', `/admin/customizations/${b.id}`, { cookie: admin })
    assert.equal(detail.json.data.status, 'quoted')
  })

  test('customer timeline, notes and erasure', async () => {
    const [c] = await db.query<{ id: string }>(sql`select id from customers where email = 'quote@example.com'`)
    await call('POST', `/admin/customers/${c.id}/notes`, { cookie: admin, body: { body: 'Called back, wants satin finish.' } })
    const detail = await call('GET', `/admin/customers/${c.id}`, { cookie: admin })
    assert.equal(detail.json.data.notes.length, 1)
    assert.equal(detail.json.data.customizations.length, 1)
    assert.equal(detail.json.data.quotes.length, 1)
    assert.ok(detail.json.data.messages.length >= 2)
    const erased = await call('DELETE', `/admin/customers/${c.id}`, { cookie: admin })
    assert.equal(erased.status, 204)
    assert.equal((await db.query(sql`select 1 from customers where id = ${c.id}`)).length, 0)
    assert.equal((await db.query(sql`select 1 from quotes where customer_id = ${c.id}`)).length, 0)
    // Staff alerts quote the customer's details, so they go too.
    assert.equal((await db.query(sql`select 1 from notifications where body_text like '%quote@example.com%'`)).length, 0)
  })

  test('content: the banner only links inside the site; hours feed the public content', async () => {
    const evil = await call('PUT', '/admin/content/announcement', { cookie: admin, body: { active: true, text: 'Hi', linkLabel: 'Go', linkTo: 'javascript:alert(1)' } })
    assert.equal(evil.status, 422)
    const offsite = await call('PUT', '/admin/content/announcement', { cookie: admin, body: { active: true, text: 'Hi', linkLabel: 'Go', linkTo: '//evil.example/path' } })
    assert.equal(offsite.status, 422, 'protocol-relative links leave the site')
    assert.equal((await call('PUT', '/admin/content/announcement', { cookie: admin, body: { active: true, text: 'Open late Thursdays', linkLabel: 'Book', linkTo: '/book' } })).status, 200)
    const content = await call('GET', '/content')
    assert.equal(content.json.data.announcement.text, 'Open late Thursdays')
    assert.deepEqual(content.json.data.hours[0], { days: 'Monday – Friday', time: '8 AM – 6 PM' })
    const badHours = await call('PUT', '/admin/content/workshop', { cookie: admin, body: { ...defaultWorkshop, hours: { ...defaultWorkshop.hours, mon: { open: '18:00', close: '08:00' } } } })
    assert.equal(badHours.status, 422)
  })

  test('the daily job needs the cron secret and cleans expired rows', async () => {
    delete process.env.CRON_SECRET
    assert.equal((await call('GET', '/cron/daily')).status, 401, 'refuses when no secret is configured')
    process.env.CRON_SECRET = 'cron-test-secret'
    assert.equal((await call('GET', '/cron/daily', { headers: { authorization: 'Bearer wrong' } })).status, 401)
    await db.query(sql`insert into rate_limits (key, window_start) values ('old', now() - interval '3 days')`)
    const r = await call('GET', '/cron/daily', { headers: { authorization: 'Bearer cron-test-secret' } })
    assert.equal(r.status, 200)
    assert.ok(r.json.data.rateLimits >= 1)
  })

  test('the daily sweep deletes only old files that nothing points to', async () => {
    const [v] = await db.query<{ id: string }>(sql`select id from vehicles limit 1`)
    const kept = `vehicles/${v.id}/${crypto.randomUUID()}.webp`
    const orphan = `customer/${crypto.randomUUID()}/${crypto.randomUUID()}.jpg`
    const fresh = `customer/${crypto.randomUUID()}/${crypto.randomUUID()}.jpg`
    const preview = `preview/customer/${crypto.randomUUID()}/${crypto.randomUUID()}.jpg`
    await db.query(sql`insert into vehicle_photos (vehicle_id, pathname, alt, position) values (${v.id}, ${kept}, '', 99)`)
    const twoDaysAgo = new Date(Date.now() - 2 * 86400_000)
    for (const p of [kept, orphan, fresh, preview]) {
      mkdirSync(join(filesDir, p, '..'), { recursive: true })
      writeFileSync(join(filesDir, p), 'x')
      if (p !== fresh) utimesSync(join(filesDir, p), twoDaysAgo, twoDaysAgo)
    }
    const r = await call('GET', '/cron/daily', { headers: { authorization: 'Bearer cron-test-secret' } })
    assert.equal(r.status, 200)
    assert.ok(existsSync(join(filesDir, kept)), 'a file a row points to stays')
    assert.ok(!existsSync(join(filesDir, orphan)), 'an old unreferenced file goes')
    assert.ok(existsSync(join(filesDir, fresh)), 'a file from an upload still in progress stays')
    assert.ok(existsSync(join(filesDir, preview)), 'preview deployments\' files are left to them')
  })

  test('the daily email run skips messages older than a few days', async () => {
    const sent: string[] = []
    const realFetch = globalThis.fetch
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)).subject)
      return new Response('{}', { status: 200 })
    }) as typeof fetch
    Object.assign(process.env, { RESEND_API_KEY: 'test', EMAIL_FROM: 'site@example.com' })
    try {
      await db.query(sql`insert into notifications (kind, audience, recipient, subject, body_text, body_html, created_at)
        values ('test', 'staff', 'staff@example.com', 'old message', '', '', now() - interval '10 days'),
               ('test', 'staff', 'staff@example.com', 'new message', '', '', now())`)
      await call('GET', '/cron/daily', { headers: { authorization: 'Bearer cron-test-secret' } })
      assert.ok(sent.includes('new message'))
      assert.ok(!sent.includes('old message'))
      const [old] = await db.query<{ status: string }>(sql`select status from notifications where subject = 'old message'`)
      assert.equal(old.status, 'pending', 'still in the outbox for a manual retry')
    } finally {
      globalThis.fetch = realFetch
      delete process.env.RESEND_API_KEY
      delete process.env.EMAIL_FROM
    }
  })

  test('two admins adding the same model at once both succeed, with different ids', async () => {
    const twin = { ...car, make: 'Lotus', model: 'Emira', trim: null, year: 2025 }
    const [a, b] = await Promise.all([1, 2].map(() => call('POST', '/admin/vehicles', { cookie: admin, body: twin })))
    assert.deepEqual([a.status, b.status], [201, 201], JSON.stringify([a.json, b.json]))
    assert.notEqual(a.json.data.id, b.json.data.id)
  })

  // Last: it demotes a super administrator, which ends that person's sessions.
  test('two super administrators demoting each other at once leaves one in charge', async () => {
    await db.query(sql`update staff set role = 'admin' where role = 'super_admin' and email <> ${devAdmin.email}`)
    const other = await addStaff('second-super@example.com', 'super_admin')
    const [me] = await db.query<{ id: string }>(sql`select id from staff where email = ${devAdmin.email}`)
    const results = await Promise.all([
      call('PATCH', `/admin/staff/${other.id}`, { cookie: admin, body: { role: 'admin' } }),
      call('PATCH', `/admin/staff/${me.id}`, { cookie: other.cookie, body: { role: 'admin' } }),
    ])
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
    const [{ n }] = await db.query<{ n: number }>(sql`select count(*)::int as n from staff where role = 'super_admin' and active`)
    assert.equal(n, 1)
  })
})
