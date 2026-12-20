import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { activeStatuses, dateProblem, formatHours, formatTime, isDate, slotsFor, todayIn } from '../../src/lib/booking.ts'
import { budgetOptions, customizationCategories, labelOf, values } from '../../src/lib/requests.ts'
import { EMAIL, inquiryTopics, PHONE, validateInquiry } from '../../src/lib/validation.ts'
import { parseVehicleQuery } from '../../src/lib/vehicleQuery.ts'
import { siteConfig } from '../../src/config/site.ts'
import { currentUser, allows } from '../auth.ts'
import { getContent, getWorkshop } from '../content.ts'
import { db, pgCode, pgConstraint } from '../db.ts'
import { cachedOk, conflict, HttpError, idempotencyKey, newReference, notFound, ok, parse, rateLimit, readForm, readJson } from '../http.ts'
import { log } from '../log.ts'
import { email, notify, notifyStaff, siteUrl } from '../notify.ts'
import { join, likeTerm, sql, type Sql } from '../sql.ts'
import { extensionOf, pathPrefix, readImage, storage } from '../storage.ts'
import type { Ctx, RouteDef } from '../types.ts'
import { fullColumns, listColumns, toVehicle, type VehicleRow } from '../vehicles.ts'

// Vehicles ----------------------------------------------------------------------------------

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
  featured: z.literal('1').optional(),
})

const rankAvailability = sql`case v.availability when 'available' then 0 when 'incoming' then 1 when 'reserved' then 2 else 3 end`
const orderBy: Record<string, Sql> = {
  recommended: sql`v.featured desc, ${rankAvailability}, v.created_at desc`,
  'price-asc': sql`v.price asc`,
  'price-desc': sql`v.price desc`,
  'year-desc': sql`v.year desc`,
  'mileage-asc': sql`v.mileage_km asc`,
  'power-desc': sql`v.power_hp desc`,
}

/** Builds the showroom filter; shared with the admin inventory list. */
export function vehicleFilters(params: URLSearchParams): Sql[] {
  const q = parseVehicleQuery(params)
  const where: Sql[] = []
  if (q.segment !== 'all') where.push(sql`v.segment = ${q.segment}`)
  if (q.make) where.push(sql`v.make = ${q.make.slice(0, 60)}`)
  if (q.availableOnly) where.push(sql`v.availability <> 'sold'`)
  for (const term of q.search.slice(0, 100).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8)) {
    where.push(sql`(v.make || ' ' || v.model || ' ' || coalesce(v.trim, '') || ' ' || v.year || ' ' || v.body_style || ' ' || v.exterior_color) ilike ${likeTerm(term)}`)
  }
  return where
}

export async function listVehicles(params: URLSearchParams, where: Sql[]) {
  const { page, pageSize } = parse(pageQuery, Object.fromEntries(params))
  const sort = orderBy[parseVehicleQuery(params).sort] ?? orderBy.recommended
  const cond = where.length ? join(where, ' and ') : sql`true`
  // Rows and total in parallel: two HTTP round trips at the cost of one.
  const [rows, [{ total }]] = await Promise.all([
    db().query<VehicleRow>(sql`select ${listColumns} from vehicles v where ${cond} order by ${sort}, v.id limit ${pageSize} offset ${(page - 1) * pageSize}`),
    db().query<{ total: number }>(sql`select count(*)::int as total from vehicles v where ${cond}`),
  ])
  return { items: rows.map((r) => toVehicle(r)), meta: { total, page, pageSize } }
}

const vehicles: RouteDef = ['GET', '/vehicles', async ({ url }) => {
  const where = [sql`v.archived_at is null`, ...vehicleFilters(url.searchParams)]
  if (url.searchParams.get('featured') === '1') where.push(sql`v.featured`)
  const { items, meta } = await listVehicles(url.searchParams, where)
  return cachedOk(items, ['vehicles'], meta)
}]

const makes: RouteDef = ['GET', '/vehicles/makes', async () => {
  const rows = await db().query<{ make: string }>(sql`select distinct make from vehicles where archived_at is null order by make`)
  return cachedOk(rows.map((r) => r.make), ['vehicles'])
}]

const vehicle: RouteDef = ['GET', '/vehicles/:id', async ({ params }) => {
  const [row] = await db().query<VehicleRow>(sql`select ${fullColumns} from vehicles v where v.id = ${params.id} and v.archived_at is null`)
  if (!row) throw notFound('This vehicle is not listed.')
  return cachedOk(toVehicle(row, true), ['vehicles', `vehicle-${params.id}`])
}]

// Services and content ----------------------------------------------------------------------

export const serviceColumns = sql`id, name, category, summary, benefits, includes, applies_to as "appliesTo", active, position`

const services: RouteDef = ['GET', '/services', async () => {
  const rows = await db().query(sql`select ${serviceColumns} from services where active order by position, name`)
  return cachedOk(rows, ['services'])
}]

const content: RouteDef = ['GET', '/content', async () => {
  const [faq, announcement, workshop] = await Promise.all([getContent('faq'), getContent('announcement'), getWorkshop()])
  return cachedOk({ faq, announcement: announcement.active ? announcement : null, workshop, hours: formatHours(workshop.hours) }, ['content'])
}]

// Booking availability ----------------------------------------------------------------------

async function bookedCounts(date: string, excludeId?: string) {
  const rows = await db().query<{ time: string; n: number }>(sql`
    select to_char(slot_time, 'HH24:MI') as time, count(*)::int as n from appointments
    where slot_date = ${date}::date and status = any(${activeStatuses}::text[]) ${excludeId ? sql`and id <> ${excludeId}` : sql``}
    group by 1`)
  return new Map(rows.map((r) => [r.time, r.n]))
}

export async function availability(date: string, excludeId?: string) {
  const settings = await getWorkshop()
  const problem = dateProblem(settings, date)
  if (problem) return { date, slots: [], message: problem }
  const booked = await bookedCounts(date, excludeId)
  return { date, slots: slotsFor(settings, date).map((time) => ({ time, remaining: Math.max(0, settings.capacity - (booked.get(time) ?? 0)) })) }
}

const availabilityRoute: RouteDef = ['GET', '/availability', async ({ url }) => {
  const date = url.searchParams.get('date') ?? ''
  if (!isDate(date)) throw new HttpError(422, 'invalid', 'Choose a valid date.', { date: 'Choose a valid date.' })
  return ok(await availability(date))
}]

// Submissions -------------------------------------------------------------------------------

const optionalPhone = z.string().trim().max(30).optional().refine((p) => !p || PHONE.test(p), 'Please enter a valid phone number, or leave it blank.').transform((p) => p || null)
const contactFields = {
  name: z.string().trim().min(2, 'Please enter your full name.').max(100),
  email: z.string().trim().toLowerCase().max(254).regex(EMAIL, 'Please enter a valid email address, like name@example.com.'),
  phone: optionalPhone,
  /** Honeypot: hidden from people, filled in by bots. */
  website: z.string().max(500).optional(),
}
const vehicleFields = z.object({
  make: z.string().trim().min(1, 'Enter the make.').max(60),
  model: z.string().trim().min(1, 'Enter the model.').max(60),
  year: z.number().int().min(1900, 'Enter a valid year.').max(2100, 'Enter a valid year.').optional(),
})

/** Upserts the customer by email in the same statement as the submission (one per address, no duplicates). */
const upsertCustomer = (c: { name: string; email: string; phone: string | null }, source: string, when: Sql = sql``) => sql`
  insert into customers (email, name, phone, source) select ${c.email}::text, ${c.name}::text, ${c.phone}::text, ${source}::text ${when}
  on conflict (email) do update set last_contact_at = now(), updated_at = now(), phone = coalesce(customers.phone, excluded.phone)
  returning id`

const customerIdOf = (emailAddress: string) => db().query<{ id: string }>(sql`select id from customers where email = ${emailAddress}`).then((r) => r[0]?.id)

/** Pretends to succeed for bots that fill the honeypot, so they don't retry with a different trick. */
const botResponse = (prefix: string) => ok({ reference: newReference(prefix), status: 'received' }, { status: 201 })

async function existing(table: Sql, key: string | null) {
  if (!key) return undefined
  const [row] = await db().query<{ reference: string }>(sql`select reference from ${table} where idempotency_key = ${key}`)
  return row?.reference
}

const inquirySchema = z.object({
  ...contactFields,
  topic: z.enum(inquiryTopics, 'Please choose what your inquiry is about.'),
  subject: z.string().trim().max(200).optional().default(''),
  message: z.string().trim().min(10, 'Please write a message of at least 10 characters.').max(5000),
  vehicleId: z.string().trim().max(120).optional().transform((v) => v || null),
  preferredDate: z.string().trim().optional().transform((v) => v || null),
})

const inquiries: RouteDef = ['POST', '/inquiries', async ({ req }) => {
  const body = parse(inquirySchema, await readJson(req))
  if (body.website) return botResponse('INQ')
  const workshop = await getWorkshop()
  const rules = validateInquiry({ ...body, phone: body.phone ?? '', vehicleId: body.vehicleId ?? '', preferredDate: body.preferredDate ?? '' }, todayIn(workshop.timezone), workshop)
  if (Object.keys(rules).length) throw new HttpError(422, 'invalid', 'Some details need attention.', rules as Record<string, string>)
  await rateLimit(req, 'inquiry', 5, 600)
  const key = idempotencyKey(req)
  const prior = await existing(sql`inquiries`, key)
  if (prior) return ok({ reference: prior, status: 'received' })

  const reference = newReference('INQ')
  const source = body.vehicleId ? 'vehicle_inquiry' : 'contact_form'
  try {
    await db().query(sql`
      with c as (${upsertCustomer(body, source)})
      insert into inquiries (reference, customer_id, topic, subject, message, vehicle_id, preferred_date, idempotency_key)
      select ${reference}::text, c.id, ${body.topic}::text, ${body.subject}::text, ${body.message}::text, ${body.vehicleId}::text, ${body.preferredDate}::date, ${key}::uuid from c`)
  } catch (e) {
    if (pgCode(e) === '23503') throw new HttpError(422, 'invalid', 'That vehicle is no longer listed.', { vehicleId: 'That vehicle is no longer listed. Choose another or leave it blank.' })
    if (pgCode(e) === '23505' && pgConstraint(e)?.includes('idempotency')) return ok({ reference: (await existing(sql`inquiries`, key))!, status: 'received' })
    throw e
  }

  const customerId = await customerIdOf(body.email)
  const rows: [string, string][] = [['Reference', reference], ['Inquiry', body.topic], ['Regarding', body.subject], ['Preferred date', body.preferredDate ?? ''], ['Message', body.message]]
  await notify([{ kind: 'inquiry_received', audience: 'customer', to: body.email, customerId, email: email({
    subject: `We received your message (${reference})`, heading: 'Message received',
    intro: [`Hello ${body.name},`, 'Thank you for contacting Carbon Customs. Your message is with our team and we reply within one working day.'], rows,
  }) }])
  await notifyStaff('inquiry_alert', email({
    subject: `New inquiry: ${body.topic} (${reference})`, heading: 'New website inquiry',
    intro: [`${body.name} sent a message through the website.`], rows: [['Email', body.email], ['Phone', body.phone ?? ''], ...rows],
    action: { label: 'Open in admin', url: siteUrl('/admin/inquiries') },
  }), customerId)
  log.info('inquiry received', { reference })
  return ok({ reference, status: 'received' }, { status: 201 })
}]

const bookingSchema = z.object({
  ...contactFields,
  serviceIds: z.array(z.string().max(40)).min(1, 'Choose at least one service.').max(6, 'Choose up to six services.'),
  vehicle: vehicleFields,
  date: z.string().refine(isDate, 'Choose a date.'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a time.'),
  notes: z.string().trim().max(2000).optional().default(''),
})

/**
 * Claims the lowest free bay for the slot and saves the booking in one statement. The partial
 * unique index on (slot_date, slot_time, bay) makes a concurrent double booking fail instead of
 * overfilling the slot; we then retry once with the next free bay.
 */
function insertAppointment(b: z.infer<typeof bookingSchema>, reference: string, key: string | null, capacity: number) {
  return db().query<{ reference: string }>(sql`
    with free as (
      select n as bay from generate_series(1, ${capacity}::int) n
      where not exists (select 1 from appointments a where a.slot_date = ${b.date}::date and a.slot_time = ${b.time}::time and a.bay = n and a.status = any(${activeStatuses}::text[]))
      order by n limit 1
    ), c as (${upsertCustomer(b, 'booking', sql`where exists (select 1 from free)`)})
    insert into appointments (reference, customer_id, service_ids, vehicle_make, vehicle_model, vehicle_year, slot_date, slot_time, bay, notes, idempotency_key)
    select ${reference}::text, c.id, ${b.serviceIds}::text[], ${b.vehicle.make}::text, ${b.vehicle.model}::text, ${b.vehicle.year ?? null}::int, ${b.date}::date, ${b.time}::time, free.bay, ${b.notes}::text, ${key}::uuid
    from c, free
    returning reference`)
}

const appointments: RouteDef = ['POST', '/appointments', async ({ req }) => {
  const b = parse(bookingSchema, await readJson(req))
  if (b.website) return botResponse('BK')
  const settings = await getWorkshop()
  const problem = dateProblem(settings, b.date)
  if (problem) throw new HttpError(422, 'invalid', problem, { date: problem })
  if (!slotsFor(settings, b.date).includes(b.time)) throw new HttpError(422, 'invalid', 'Choose one of the available times.', { time: 'Choose one of the available times.' })
  const chosen = await db().query<{ id: string; name: string }>(sql`select id, name from services where active and id = any(${b.serviceIds}::text[])`)
  if (chosen.length !== new Set(b.serviceIds).size) throw new HttpError(422, 'invalid', 'One of the chosen services is not available.', { serviceIds: 'One of the chosen services is not available.' })
  await rateLimit(req, 'booking', 5, 600)
  const key = idempotencyKey(req)
  const prior = await existing(sql`appointments`, key)
  if (prior) return ok({ reference: prior, status: 'pending' })

  const reference = newReference('BK')
  let rows: { reference: string }[] = []
  for (let attempt = 0; attempt < 2 && rows.length === 0; attempt++) {
    try {
      rows = await insertAppointment(b, reference, key, settings.capacity)
      if (rows.length === 0) break
    } catch (e) {
      if (pgCode(e) === '23505' && pgConstraint(e) === 'appointments_bay_slot_key') continue
      if (pgCode(e) === '23505' && pgConstraint(e)?.includes('idempotency')) return ok({ reference: (await existing(sql`appointments`, key))!, status: 'pending' })
      throw e
    }
  }
  if (rows.length === 0) throw conflict('That time has just been taken. Please choose another time.')

  const customerId = await customerIdOf(b.email)
  const when = `${new Date(`${b.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}, ${formatTime(b.time)}`
  const details: [string, string][] = [['Reference', reference], ['Requested time', when], ['Services', chosen.map((s) => s.name).join(', ')], ['Vehicle', `${b.vehicle.year ?? ''} ${b.vehicle.make} ${b.vehicle.model}`.trim()], ['Notes', b.notes]]
  await notify([{ kind: 'booking_received', audience: 'customer', to: b.email, customerId, email: email({
    subject: `Booking request received (${reference})`, heading: 'Booking request received',
    intro: [`Hello ${b.name},`, 'We have your request. It is not confirmed yet: our service team checks the workshop schedule and confirms the time with you, usually within one working day.'], rows: details,
    outro: `Need to change something? Call ${siteConfig.contact.phone} or reply to this email.`,
  }) }])
  await notifyStaff('booking_alert', email({
    subject: `New booking request: ${when} (${reference})`, heading: 'New booking request',
    intro: [`${b.name} asked for a workshop slot. Confirm or decline it in the admin.`], rows: [['Email', b.email], ['Phone', b.phone ?? ''], ...details],
    action: { label: 'Review bookings', url: siteUrl('/admin/appointments') },
  }), customerId)
  log.info('booking requested', { reference })
  return ok({ reference, status: 'pending', date: b.date, time: b.time }, { status: 201 })
}]

const customizationSchema = z.object({
  ...contactFields,
  categories: z.array(z.enum(values(customizationCategories))).min(1, 'Choose at least one kind of work.').max(10),
  vehicle: vehicleFields,
  budget: z.enum(values(budgetOptions), 'Choose a budget range.'),
  description: z.string().trim().min(20, 'Describe the build in at least 20 characters.').max(5000),
  targetDate: z.string().optional().refine((d) => !d || isDate(d), 'Choose a valid date.').transform((d) => d || null),
  consultation: z.boolean().default(false),
})

const MAX_REFERENCE_IMAGES = 5

const customizations: RouteDef = ['POST', '/customizations', async ({ req }) => {
  const form = await readForm(req)
  let data: unknown
  try {
    data = JSON.parse(String(form.get('data') ?? ''))
  } catch {
    throw new HttpError(400, 'bad_json', 'The form data could not be read.')
  }
  const body = parse(customizationSchema, data)
  if (body.website) return botResponse('CB')
  if (body.targetDate && body.targetDate <= todayIn((await getWorkshop()).timezone)) throw new HttpError(422, 'invalid', 'Choose a date in the future.', { targetDate: 'Choose a date in the future.' })
  const files = form.getAll('images').filter((f) => f instanceof File && f.size > 0)
  if (files.length > MAX_REFERENCE_IMAGES) throw new HttpError(422, 'invalid', `Attach up to ${MAX_REFERENCE_IMAGES} photos.`, { images: `Attach up to ${MAX_REFERENCE_IMAGES} photos.` })
  const images = await Promise.all(files.map((f) => readImage(f, 'images')))
  await rateLimit(req, 'customization', 5, 600)
  const key = idempotencyKey(req)
  const prior = await existing(sql`customization_requests`, key)
  if (prior) return ok({ reference: prior, status: 'received' })

  const id = randomUUID()
  const reference = newReference('CB')
  const uploaded = images.map((img) => ({ ...img, pathname: `${pathPrefix()}customer/${id}/${randomUUID()}.${extensionOf(img.type)}` }))
  await Promise.all(uploaded.map((u) => storage().put(u.pathname, u.bytes, u.type)))
  try {
    await db().transaction([
      sql`with c as (${upsertCustomer(body, 'custom_build')})
        insert into customization_requests (id, reference, customer_id, categories, vehicle_make, vehicle_model, vehicle_year, budget, description, target_date, consultation, idempotency_key)
        select ${id}::uuid, ${reference}::text, c.id, ${body.categories}::text[], ${body.vehicle.make}::text, ${body.vehicle.model}::text, ${body.vehicle.year ?? null}::int, ${body.budget}::text,
          ${body.description}::text, ${body.targetDate}::date, ${body.consultation}::boolean, ${key}::uuid from c`,
      ...uploaded.map((u) => sql`insert into customization_images (request_id, pathname, content_type, size_bytes) values (${id}, ${u.pathname}, ${u.type}, ${u.bytes.length})`),
    ])
  } catch (e) {
    // Nothing references the files if the insert failed: remove them rather than leave orphans.
    await storage().del(uploaded.map((u) => u.pathname)).catch((err) => log.error('orphan cleanup failed', err))
    if (pgCode(e) === '23505' && pgConstraint(e)?.includes('idempotency')) return ok({ reference: (await existing(sql`customization_requests`, key))!, status: 'received' })
    throw e
  }

  const customerId = await customerIdOf(body.email)
  const details: [string, string][] = [['Reference', reference], ['Vehicle', `${body.vehicle.year ?? ''} ${body.vehicle.make} ${body.vehicle.model}`.trim()],
    ['Work', body.categories.map((c) => labelOf(customizationCategories, c)).join(', ')], ['Budget', labelOf(budgetOptions, body.budget)],
    ['Consultation', body.consultation ? 'Requested' : ''], ['Photos', images.length ? String(images.length) : ''], ['Description', body.description]]
  await notify([{ kind: 'customization_received', audience: 'customer', to: body.email, customerId, email: email({
    subject: `Custom build request received (${reference})`, heading: 'Build request received',
    intro: [`Hello ${body.name},`, 'Thank you. The studio team will review your request and contact you to talk it through. Any price we give you will come as a written quote; nothing is charged or booked yet.'], rows: details,
  }) }])
  await notifyStaff('customization_alert', email({
    subject: `New custom build request (${reference})`, heading: 'New custom build request',
    intro: [`${body.name} sent a build request.`], rows: [['Email', body.email], ['Phone', body.phone ?? ''], ...details],
    action: { label: 'Open in admin', url: siteUrl('/admin/custom-builds') },
  }), customerId)
  log.info('customization requested', { reference, images: images.length })
  return ok({ reference, status: 'received' }, { status: 201 })
}]

// Media -------------------------------------------------------------------------------------

const MEDIA_PATH = /^([a-z_]+\/)?(vehicles|customer)\/([a-z0-9-]{1,120})\/[0-9a-f-]{36}\.(webp|jpg|png)$/

/**
 * Serves files from the private Blob store. Vehicle photos are public and cached at the CDN
 * for a year (each upload has a unique path), tagged with their vehicle so that deleting a photo
 * purges the CDN copy. Customer photos need a signed-in staff member.
 */
async function media({ req, params }: Ctx) {
  const pathname = params['*']
  const m = MEDIA_PATH.exec(pathname)
  if (!m) throw notFound()
  const isPublic = m[2] === 'vehicles'
  if (isPublic) {
    const [row] = await db().query(sql`select 1 from vehicle_photos where pathname = ${pathname}`)
    if (!row) throw notFound()
  } else {
    const user = await currentUser(req)
    if (!user) throw new HttpError(401, 'unauthenticated', 'Please sign in.')
    if (!allows(user.role, 'customizations')) throw new HttpError(403, 'forbidden', 'You do not have permission to view this file.')
    const [row] = await db().query(sql`select 1 from customization_images where pathname = ${pathname}`)
    if (!row) throw notFound()
  }
  const file = await storage().get(pathname)
  if (!file) throw notFound()
  return new Response(file.body, {
    headers: {
      'Content-Type': file.contentType,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': isPublic ? 'public, max-age=31536000, immutable' : 'private, no-store',
      ...(isPublic && { 'Vercel-Cache-Tag': `vehicle-${m[3]}` }),
    },
  })
}

// SEO ---------------------------------------------------------------------------------------

const pages = ['/', '/showroom', '/configurator', '/workshop', '/services', '/book', '/custom-build', '/about', '/team', '/contact', '/faq', '/policies', '/privacy', '/terms', '/credits']

const sitemap: RouteDef = ['GET', '/sitemap.xml', async () => {
  const rows = await db().query<{ id: string }>(sql`select id from vehicles where archived_at is null order by created_at desc`)
  const urls = [...pages, ...rows.map((r) => `/showroom/${r.id}`)].map((p) => `  <url><loc>${siteConfig.siteUrl}${p}</loc></url>`).join('\n')
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Vercel-CDN-Cache-Control': 'max-age=3600', 'Vercel-Cache-Tag': 'vehicles' },
  })
}]

export const publicRoutes: RouteDef[] = [
  vehicles, makes, vehicle, services, content, availabilityRoute, inquiries, appointments, customizations, sitemap,
  ['GET', '/media/*', media],
]
