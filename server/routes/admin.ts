import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { activeStatuses, appointmentStatuses, canTransition, dateProblem, formatTime, isDate, slotsFor, todayIn, type AppointmentStatus } from '../../src/lib/booking.ts'
import { EMAIL } from '../../src/lib/validation.ts'
import { customizationStatuses, inquiryStatuses, leadStatuses, values } from '../../src/lib/requests.ts'
import { roles } from '../../src/lib/permissions.ts'
import { audit, checkAssignee, isRestricted, requireUser, scope } from '../auth.ts'
import { contentSchemas, getContent, getWorkshop, type ContentKey } from '../content.ts'
import { db, pgCode } from '../db.ts'
import { conflict, forbidden, HttpError, newReference, notFound, ok, parse, purge, readForm, readJson } from '../http.ts'
import { log } from '../log.ts'
import { deliver, email, emailEnabled, notify, siteUrl } from '../notify.ts'
import { jsonb, join, likeTerm, sql, type Sql } from '../sql.ts'
import { extensionOf, pathPrefix, readImage, storage } from '../storage.ts'
import type { Ctx, Role, RouteDef, StaffUser } from '../types.ts'
import { fullColumns, slugify, toVehicle, vehicleInput, type VehicleInput, type VehicleRow } from '../vehicles.ts'
import { availability, listVehicles, serviceColumns, vehicleFilters } from './public.ts'
import { passwordLink } from './auth.ts'

// Helpers -----------------------------------------------------------------------------------

const PAGE_SIZE = 25
function paging(url: URL) {
  const page = Math.min(Math.max(Number(url.searchParams.get('page')) || 1, 1), 10_000)
  return { page, pageSize: PAGE_SIZE, limit: sql`limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}` }
}
const listResponse = (items: unknown[], total: number, page: number) => ok(items, { meta: { total, page, pageSize: PAGE_SIZE } })
const uuid = z.uuid('Not a valid id.')
const assignee = uuid.nullable().optional()
const search = (url: URL) => url.searchParams.get('q')?.trim().slice(0, 100) ?? ''

/** Only an active staff member can be assigned work. */
async function checkStaffExists(id: string | null | undefined) {
  if (!id) return
  const [row] = await db().query(sql`select 1 from staff where id = ${id} and active`)
  if (!row) throw new HttpError(422, 'invalid', 'Choose an active staff member.', { assignedTo: 'Choose an active staff member.' })
}

/** Builds `col = value` pairs for the fields present in a validated PATCH body. Column names come from our own map. */
function setFields(body: Record<string, unknown>, columns: Record<string, Sql>): Sql[] {
  return Object.entries(columns).filter(([k]) => body[k] !== undefined).map(([k, col]) => sql`${col} = ${body[k]}`)
}

const longDate = (date: string, time?: string) =>
  `${new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}${time ? `, ${formatTime(time)}` : ''}`

// Overview ----------------------------------------------------------------------------------

const overview: RouteDef = ['GET', '/admin/overview', async ({ req }) => {
  const user = await requireUser(req, 'overview')
  const canSee = (roles: Role[]) => roles.includes(user.role)
  // The workshop's date, not the database's (UTC): in Arizona UTC is already tomorrow from 5 PM.
  const today = todayIn((await getWorkshop()).timezone)
  const [[counts], upcoming, activity] = await Promise.all([
    db().query<Record<string, number>>(sql`select
      (select count(*)::int from vehicles where archived_at is null) as vehicles,
      (select count(*)::int from vehicles where archived_at is null and availability = 'available') as available,
      (select count(*)::int from vehicles where archived_at is null and availability = 'sold') as sold,
      (select count(*)::int from inquiries where status = 'new' and ${scope(user, sql`assigned_to`)}) as new_inquiries,
      (select count(*)::int from appointments where status = 'pending' and ${scope(user, sql`assigned_to`)}) as pending_bookings,
      (select count(*)::int from appointments where status in ('pending', 'confirmed') and slot_date >= ${today}::date and ${scope(user, sql`assigned_to`)}) as upcoming_bookings,
      (select count(*)::int from customization_requests where status not in ('completed', 'cancelled') and ${scope(user, sql`assigned_to`)}) as active_builds,
      (select count(*)::int from customers where ${scope(user, sql`assigned_to`)}) as customers,
      (select count(*)::int from notifications where status in ('pending', 'failed')) as unsent_notifications`),
    canSee(['super_admin', 'admin', 'workshop'])
      ? db().query(sql`select a.id, a.reference, a.slot_date::text as date, to_char(a.slot_time, 'HH24:MI') as time, a.status, a.vehicle_make, a.vehicle_model, c.name as customer_name
          from appointments a join customers c on c.id = a.customer_id
          where a.status in ('pending', 'confirmed') and a.slot_date >= ${today}::date and ${scope(user, sql`a.assigned_to`)}
          order by a.slot_date, a.slot_time limit 8`)
      : Promise.resolve([]),
    canSee(['super_admin', 'admin'])
      ? db().query(sql`select l.action, l.entity_type, l.entity_id, l.created_at, s.name as staff_name from audit_log l left join staff s on s.id = l.staff_id order by l.created_at desc limit 10`)
      : Promise.resolve([]),
  ])
  return ok({ counts: { ...counts, unsent_notifications: canSee(['super_admin', 'admin']) ? counts.unsent_notifications : undefined }, upcoming, activity, emailEnabled: emailEnabled() })
}]

// Inventory ---------------------------------------------------------------------------------

const adminVehicles: RouteDef = ['GET', '/admin/vehicles', async ({ req, url }) => {
  await requireUser(req, 'inventory')
  const status = url.searchParams.get('status') ?? 'active'
  const where = vehicleFilters(url.searchParams)
  if (status === 'active') where.push(sql`v.archived_at is null`)
  if (status === 'archived') where.push(sql`v.archived_at is not null`)
  const { items, meta } = await listVehicles(url.searchParams, where)
  return ok(items, { meta })
}]

async function loadVehicle(id: string) {
  const [row] = await db().query<VehicleRow>(sql`select ${fullColumns} from vehicles v where v.id = ${id}`)
  if (!row) throw notFound('Vehicle not found.')
  return toVehicle(row, true)
}

const adminVehicle: RouteDef = ['GET', '/admin/vehicles/:id', async ({ req, params }) => {
  await requireUser(req, 'inventory')
  return ok(await loadVehicle(params.id))
}]

const vehicleValues = (v: VehicleInput) => sql`${v.make}, ${v.model}, ${v.trim}, ${v.year}, ${v.category}, ${v.segment}, ${v.condition}, ${v.mileageKm}, ${v.price},
  ${v.negotiable}, ${v.availability}, ${v.featured}, ${v.engine}, ${v.powerHp}, ${v.torqueNm}, ${v.transmission}, ${v.drivetrain}, ${v.fuel},
  ${v.bodyStyle}, ${v.exteriorColor}, ${v.interiorColor}, ${v.acceleration}, ${v.description}, ${v.features}::text[]`
const vehicleCols = sql`make, model, trim, year, category, segment, condition, mileage_km, price, negotiable, availability, featured, engine, power_hp,
  torque_nm, transmission, drivetrain, fuel, body_style, exterior_color, interior_color, acceleration, description, features`

const createVehicle: RouteDef = ['POST', '/admin/vehicles', async ({ req }) => {
  const user = await requireUser(req, 'inventory')
  const v = parse(vehicleInput, await readJson(req))
  const base = slugify(`${v.make} ${v.model} ${v.trim ?? ''} ${v.year}`) || 'vehicle'
  const taken = new Set((await db().query<{ id: string }>(sql`select id from vehicles where id = ${base} or id like ${`${base}-%`}`)).map((r) => r.id))
  let id = base
  // Two admins adding the same model at once can pick the same free id: the loser takes the next one.
  for (let attempt = 1; ; attempt++) {
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
    try {
      await db().transaction([
        sql`insert into vehicles (id, ${vehicleCols}) values (${id}, ${vehicleValues(v)})`,
        audit(user, 'vehicle_created', 'vehicle', id, { price: v.price, availability: v.availability }),
      ])
      break
    } catch (e) {
      if (pgCode(e) !== '23505' || attempt === 5) throw e
      taken.add(id)
    }
  }
  await purge('vehicles')
  return ok(await loadVehicle(id), { status: 201 })
}]

const updateVehicle: RouteDef = ['PUT', '/admin/vehicles/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'inventory')
  const v = parse(vehicleInput, await readJson(req))
  const [before] = await db().query<{ price: number; availability: string }>(sql`select price, availability from vehicles where id = ${params.id}`)
  if (!before) throw notFound('Vehicle not found.')
  await db().transaction([
    sql`update vehicles set (${vehicleCols}) = (${vehicleValues(v)}), updated_at = now() where id = ${params.id}`,
    audit(user, 'vehicle_updated', 'vehicle', params.id, {
      ...(before.price !== v.price && { price: [before.price, v.price] }),
      ...(before.availability !== v.availability && { availability: [before.availability, v.availability] }),
    }),
  ])
  await purge('vehicles', `vehicle-${params.id}`)
  return ok(await loadVehicle(params.id))
}]

/** Archiving hides a vehicle from the site but keeps it (inquiries may reference it). Vehicles are never hard-deleted. */
const archiveVehicle = (archive: boolean): RouteDef => ['POST', `/admin/vehicles/:id/${archive ? 'archive' : 'restore'}`, async ({ req, params }) => {
  const user = await requireUser(req, 'inventory')
  const [row] = await db().query(sql`update vehicles set archived_at = ${archive ? sql`now()` : sql`null`}, updated_at = now() where id = ${params.id} returning id`)
  if (!row) throw notFound('Vehicle not found.')
  await db().query(audit(user, archive ? 'vehicle_archived' : 'vehicle_restored', 'vehicle', params.id))
  await purge('vehicles', `vehicle-${params.id}`)
  return ok(await loadVehicle(params.id))
}]

const uploadPhoto: RouteDef = ['POST', '/admin/vehicles/:id/photos', async ({ req, params }) => {
  const user = await requireUser(req, 'inventory')
  const form = await readForm(req)
  const [exists] = await db().query(sql`select 1 from vehicles where id = ${params.id}`)
  if (!exists) throw notFound('Vehicle not found.')
  const img = await readImage(form.get('file'), 'file')
  const meta = parse(z.object({
    alt: z.string().trim().max(200).default(''),
    width: z.coerce.number().int().min(1).max(10000).optional(),
    height: z.coerce.number().int().min(1).max(10000).optional(),
  }), Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string')))
  const pathname = `${pathPrefix()}vehicles/${params.id}/${randomUUID()}.${extensionOf(img.type)}`
  await storage().put(pathname, img.bytes, img.type)
  try {
    await db().transaction([
      sql`insert into vehicle_photos (vehicle_id, pathname, alt, width, height, position)
        values (${params.id}, ${pathname}, ${meta.alt}, ${meta.width ?? null}, ${meta.height ?? null},
          (select coalesce(max(position), -1) + 1 from vehicle_photos where vehicle_id = ${params.id}))`,
      audit(user, 'photo_added', 'vehicle', params.id),
    ])
  } catch (e) {
    await storage().del([pathname]).catch((err) => log.error('orphan cleanup failed', err))
    throw e
  }
  await purge('vehicles', `vehicle-${params.id}`)
  return ok(await loadVehicle(params.id), { status: 201 })
}]

const updatePhoto: RouteDef = ['PATCH', '/admin/vehicles/:id/photos/:photoId', async ({ req, params }) => {
  const user = await requireUser(req, 'inventory')
  const body = parse(z.object({ alt: z.string().trim().max(200) }), await readJson(req))
  const [row] = await db().query(sql`update vehicle_photos set alt = ${body.alt} where id = ${parse(uuid, params.photoId)} and vehicle_id = ${params.id} returning id`)
  if (!row) throw notFound('Photo not found.')
  await db().query(audit(user, 'photo_updated', 'vehicle', params.id))
  await purge('vehicles', `vehicle-${params.id}`)
  return ok(await loadVehicle(params.id))
}]

const orderPhotos: RouteDef = ['PUT', '/admin/vehicles/:id/photos/order', async ({ req, params }) => {
  const user = await requireUser(req, 'inventory')
  const { ids } = parse(z.object({ ids: z.array(uuid).max(50) }), await readJson(req))
  await db().transaction([
    ...ids.map((id, i) => sql`update vehicle_photos set position = ${i} where id = ${id} and vehicle_id = ${params.id}`),
    audit(user, 'photos_reordered', 'vehicle', params.id),
  ])
  await purge('vehicles', `vehicle-${params.id}`)
  return ok(await loadVehicle(params.id))
}]

const deletePhoto: RouteDef = ['DELETE', '/admin/vehicles/:id/photos/:photoId', async ({ req, params }) => {
  const user = await requireUser(req, 'inventory')
  const [row] = await db().query<{ pathname: string }>(sql`delete from vehicle_photos where id = ${parse(uuid, params.photoId)} and vehicle_id = ${params.id} returning pathname`)
  if (!row) throw notFound('Photo not found.')
  await db().query(audit(user, 'photo_deleted', 'vehicle', params.id))
  // A failed delete leaves an unreferenced file; the daily cleanup removes it.
  await storage().del([row.pathname]).catch((e) => log.error('photo delete failed', e))
  await purge('vehicles', `vehicle-${params.id}`)
  return ok(await loadVehicle(params.id))
}]

// Appointments ------------------------------------------------------------------------------

const appointmentSelect = sql`select a.id, a.reference, a.service_ids, a.vehicle_make, a.vehicle_model, a.vehicle_year, a.slot_date::text as date,
  to_char(a.slot_time, 'HH24:MI') as time, a.bay, a.status, a.notes, a.assigned_to, s.name as assigned_name, a.created_at, a.updated_at,
  c.id as customer_id, c.name as customer_name, c.email as customer_email, c.phone as customer_phone
  from appointments a join customers c on c.id = a.customer_id left join staff s on s.id = a.assigned_to`

const listAppointments: RouteDef = ['GET', '/admin/appointments', async ({ req, url }) => {
  const user = await requireUser(req, 'appointments')
  const { page, limit } = paging(url)
  const where = [scope(user, sql`a.assigned_to`)]
  const status = url.searchParams.get('status')
  if (status === 'active') where.push(sql`a.status = any(${activeStatuses}::text[])`)
  else if (status && (appointmentStatuses as readonly string[]).includes(status)) where.push(sql`a.status = ${status}`)
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  if (from && isDate(from)) where.push(sql`a.slot_date >= ${from}::date`)
  if (to && isDate(to)) where.push(sql`a.slot_date <= ${to}::date`)
  const q = search(url)
  if (q) where.push(sql`(c.name ilike ${likeTerm(q)} or c.email ilike ${likeTerm(q)} or a.reference ilike ${likeTerm(q)} or a.vehicle_make || ' ' || a.vehicle_model ilike ${likeTerm(q)})`)
  const cond = join(where, ' and ')
  const [rows, [{ total }]] = await Promise.all([
    db().query(sql`${appointmentSelect} where ${cond} order by a.slot_date, a.slot_time, a.bay ${limit}`),
    db().query<{ total: number }>(sql`select count(*)::int as total from appointments a join customers c on c.id = a.customer_id where ${cond}`),
  ])
  return listResponse(rows, total, page)
}]

const adminAvailability: RouteDef = ['GET', '/admin/availability', async ({ req, url }) => {
  await requireUser(req, 'appointments')
  const date = url.searchParams.get('date') ?? ''
  if (!isDate(date)) throw new HttpError(422, 'invalid', 'Choose a valid date.')
  const exclude = url.searchParams.get('exclude')
  return ok(await availability(date, exclude ? parse(uuid, exclude) : undefined))
}]

const statusEmail: Partial<Record<AppointmentStatus, { subject: string; heading: string; text: string }>> = {
  confirmed: { subject: 'Your booking is confirmed', heading: 'Booking confirmed', text: 'Your workshop booking is confirmed. Please arrive at the time below; drop-off takes about ten minutes.' },
  declined: { subject: 'We could not accept your booking', heading: 'Booking not accepted', text: 'We are sorry, we cannot take your vehicle at the requested time. Please book another time or call us and we will find one together.' },
  cancelled: { subject: 'Your booking was cancelled', heading: 'Booking cancelled', text: 'Your workshop booking has been cancelled. If this is unexpected, please contact us.' },
}

const updateAppointment: RouteDef = ['PATCH', '/admin/appointments/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'appointments')
  const id = parse(uuid, params.id)
  const body = parse(z.object({
    status: z.enum(appointmentStatuses).optional(),
    date: z.string().refine(isDate, 'Choose a valid date.').optional(),
    time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    assignedTo: assignee,
    notes: z.string().trim().max(2000).optional(),
  }), await readJson(req))
  const [current] = await db().query<{ status: AppointmentStatus; date: string; time: string; reference: string; customer_id: string; email: string; name: string }>(sql`
    select a.status, a.slot_date::text as date, to_char(a.slot_time, 'HH24:MI') as time, a.reference, c.id as customer_id, c.email, c.name
    from appointments a join customers c on c.id = a.customer_id where a.id = ${id} and ${scope(user, sql`a.assigned_to`)}`)
  if (!current) throw notFound('Booking not found.')
  checkAssignee(user, body.assignedTo)
  await checkStaffExists(body.assignedTo)

  const statusChange = body.status && body.status !== current.status ? body.status : undefined
  const reschedule = (body.date && body.date !== current.date) || (body.time && body.time !== current.time)
  // Workshop staff move jobs along; confirming, declining, cancelling and rescheduling stay with administrators.
  if (isRestricted(user) && (reschedule || (statusChange && !['in_progress', 'completed'].includes(statusChange)))) throw forbidden()
  if (statusChange && !canTransition(current.status, statusChange)) throw conflict(`A ${current.status.replace('_', ' ')} booking cannot become ${statusChange.replace('_', ' ')}.`)

  if (reschedule) {
    if (!['pending', 'confirmed'].includes(current.status)) throw conflict('Only pending or confirmed bookings can be rescheduled.')
    const date = body.date ?? current.date
    const time = body.time ?? current.time
    const settings = await getWorkshop()
    const problem = dateProblem(settings, date)
    if (problem) throw new HttpError(422, 'invalid', problem, { date: problem })
    if (!slotsFor(settings, date).includes(time)) throw new HttpError(422, 'invalid', 'Choose one of the workshop times.', { time: 'Choose one of the workshop times.' })
    try {
      const [moved] = await db().query(sql`
        update appointments set slot_date = ${date}::date, slot_time = ${time}::time, bay = free.bay, updated_at = now()
        from (select n as bay from generate_series(1, ${settings.capacity}::int) n
          where not exists (select 1 from appointments x where x.slot_date = ${date}::date and x.slot_time = ${time}::time and x.bay = n
            and x.status = any(${activeStatuses}::text[]) and x.id <> ${id})
          order by n limit 1) free
        where appointments.id = ${id} returning appointments.id`)
      if (!moved) throw conflict('That time is fully booked. Choose another time.')
    } catch (e) {
      if (pgCode(e) === '23505') throw conflict('That time was just booked by someone else. Choose another time.')
      throw e
    }
  }

  const sets = setFields({ ...body, status: statusChange }, { status: sql`status`, assignedTo: sql`assigned_to`, notes: sql`notes` })
  if (sets.length) {
    // A status change applies only if nobody changed the status since we read it (one confirms while another declines).
    const [row] = await db().query(sql`update appointments set ${join(sets)}, updated_at = now() where id = ${id} ${statusChange ? sql`and status = ${current.status}` : sql``} returning id`)
    if (!row) throw conflict('Someone else just changed this booking. Reload it and try again.')
  }
  await db().query(audit(user, 'appointment_updated', 'appointment', id, {
    ...(statusChange && { status: [current.status, statusChange] }),
    ...(reschedule && { from: `${current.date} ${current.time}`, to: `${body.date ?? current.date} ${body.time ?? current.time}` }),
    ...(body.assignedTo !== undefined && { assignedTo: body.assignedTo }),
  }))

  const date = body.date ?? current.date
  const time = body.time ?? current.time
  const message = reschedule
    ? { subject: 'Your booking has a new time', heading: 'Booking rescheduled', text: 'We have moved your workshop booking to the time below. If it does not suit you, call us and we will find another.' }
    : statusChange && statusEmail[statusChange]
  if (message) {
    await notify([{ kind: `booking_${reschedule ? 'rescheduled' : statusChange}`, audience: 'customer', to: current.email, customerId: current.customer_id, email: email({
      subject: `${message.subject} (${current.reference})`, heading: message.heading,
      intro: [`Hello ${current.name},`, message.text], rows: [['Reference', current.reference], ['Time', longDate(date, time)]],
    }) }])
  }
  const [row] = await db().query(sql`${appointmentSelect} where a.id = ${id}`)
  return ok(row)
}]

// Inquiries ---------------------------------------------------------------------------------

const listInquiries: RouteDef = ['GET', '/admin/inquiries', async ({ req, url }) => {
  const user = await requireUser(req, 'crm')
  const { page, limit } = paging(url)
  const where = [scope(user, sql`i.assigned_to`)]
  const status = url.searchParams.get('status')
  if (status && values(inquiryStatuses).includes(status as never)) where.push(sql`i.status = ${status}`)
  const q = search(url)
  if (q) where.push(sql`(c.name ilike ${likeTerm(q)} or c.email ilike ${likeTerm(q)} or i.reference ilike ${likeTerm(q)} or i.subject ilike ${likeTerm(q)})`)
  const cond = join(where, ' and ')
  const [rows, [{ total }]] = await Promise.all([
    db().query(sql`select i.id, i.reference, i.topic, i.subject, i.message, i.vehicle_id, i.preferred_date::text as preferred_date, i.status, i.assigned_to,
        s.name as assigned_name, i.created_at, c.id as customer_id, c.name as customer_name, c.email as customer_email, c.phone as customer_phone
      from inquiries i join customers c on c.id = i.customer_id left join staff s on s.id = i.assigned_to
      where ${cond} order by i.created_at desc ${limit}`),
    db().query<{ total: number }>(sql`select count(*)::int as total from inquiries i join customers c on c.id = i.customer_id where ${cond}`),
  ])
  return listResponse(rows, total, page)
}]

const updateInquiry: RouteDef = ['PATCH', '/admin/inquiries/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'crm')
  const id = parse(uuid, params.id)
  const body = parse(z.object({ status: z.enum(values(inquiryStatuses)).optional(), assignedTo: assignee }), await readJson(req))
  checkAssignee(user, body.assignedTo)
  await checkStaffExists(body.assignedTo)
  const sets = setFields(body, { status: sql`status`, assignedTo: sql`assigned_to` })
  if (!sets.length) throw new HttpError(422, 'invalid', 'Nothing to change.')
  const [row] = await db().query(sql`update inquiries set ${join(sets)}, updated_at = now() where id = ${id} and ${scope(user, sql`assigned_to`)} returning id, status, assigned_to`)
  if (!row) throw notFound('Inquiry not found.')
  await db().query(audit(user, 'inquiry_updated', 'inquiry', id, body))
  return ok(row)
}]

// Custom builds and quotes ------------------------------------------------------------------

const buildSelect = sql`select r.id, r.reference, r.categories, r.vehicle_make, r.vehicle_model, r.vehicle_year, r.budget, r.description,
  r.target_date::text as target_date, r.consultation, r.status, r.assigned_to, s.name as assigned_name, r.created_at, r.updated_at,
  c.id as customer_id, c.name as customer_name, c.email as customer_email, c.phone as customer_phone,
  (select count(*)::int from customization_images i where i.request_id = r.id) as image_count
  from customization_requests r join customers c on c.id = r.customer_id left join staff s on s.id = r.assigned_to`

const listBuilds: RouteDef = ['GET', '/admin/customizations', async ({ req, url }) => {
  const user = await requireUser(req, 'customizations')
  const { page, limit } = paging(url)
  const where = [scope(user, sql`r.assigned_to`)]
  const status = url.searchParams.get('status')
  if (status === 'open') where.push(sql`r.status not in ('completed', 'cancelled')`)
  else if (status && values(customizationStatuses).includes(status as never)) where.push(sql`r.status = ${status}`)
  const q = search(url)
  if (q) where.push(sql`(c.name ilike ${likeTerm(q)} or c.email ilike ${likeTerm(q)} or r.reference ilike ${likeTerm(q)} or r.vehicle_make || ' ' || r.vehicle_model ilike ${likeTerm(q)})`)
  const cond = join(where, ' and ')
  const [rows, [{ total }]] = await Promise.all([
    db().query(sql`${buildSelect} where ${cond} order by r.created_at desc ${limit}`),
    db().query<{ total: number }>(sql`select count(*)::int as total from customization_requests r join customers c on c.id = r.customer_id where ${cond}`),
  ])
  return listResponse(rows, total, page)
}]

async function loadBuild(user: StaffUser, id: string) {
  const [row] = await db().query(sql`${buildSelect} where r.id = ${id} and ${scope(user, sql`r.assigned_to`)}`)
  if (!row) throw notFound('Request not found.')
  const [images, quotes] = await Promise.all([
    db().query<{ pathname: string }>(sql`select id, pathname, content_type, size_bytes from customization_images where request_id = ${id} order by created_at`),
    db().query(sql`select id, reference, items, total, valid_until::text as valid_until, status, notes, created_at, sent_at from quotes where customization_id = ${id} order by created_at desc`),
  ])
  return { ...row, images: images.map((i) => ({ ...i, url: `/api/media/${i.pathname}` })), quotes }
}

const getBuild: RouteDef = ['GET', '/admin/customizations/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'customizations')
  return ok(await loadBuild(user, parse(uuid, params.id)))
}]

const updateBuild: RouteDef = ['PATCH', '/admin/customizations/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'customizations')
  const id = parse(uuid, params.id)
  const body = parse(z.object({ status: z.enum(values(customizationStatuses)).optional(), assignedTo: assignee }), await readJson(req))
  checkAssignee(user, body.assignedTo)
  await checkStaffExists(body.assignedTo)
  const sets = setFields(body, { status: sql`status`, assignedTo: sql`assigned_to` })
  if (!sets.length) throw new HttpError(422, 'invalid', 'Nothing to change.')
  const [row] = await db().query(sql`update customization_requests set ${join(sets)}, updated_at = now() where id = ${id} and ${scope(user, sql`assigned_to`)} returning id`)
  if (!row) throw notFound('Request not found.')
  await db().query(audit(user, 'customization_updated', 'customization', id, body))
  return ok(await loadBuild(user, id))
}]

const quoteItems = z.array(z.object({ label: z.string().trim().min(1).max(200), amount: z.number().int().min(0).max(10_000_000) })).min(1, 'Add at least one line.').max(30)
const quoteInput = z.object({ items: quoteItems, validUntil: z.string().refine(isDate, 'Use a valid date.').nullable().optional(), notes: z.string().trim().max(2000).default('') })
const totalOf = (items: { amount: number }[]) => items.reduce((sum, i) => sum + i.amount, 0)

const createQuote: RouteDef = ['POST', '/admin/customizations/:id/quotes', async ({ req, params }) => {
  const user = await requireUser(req, 'quotes')
  const id = parse(uuid, params.id)
  const body = parse(quoteInput, await readJson(req))
  const [build] = await db().query<{ customer_id: string }>(sql`select customer_id from customization_requests where id = ${id} and ${scope(user, sql`assigned_to`)}`)
  if (!build) throw notFound('Request not found.')
  const quoteId = randomUUID()
  await db().transaction([
    sql`insert into quotes (id, reference, customer_id, customization_id, items, total, valid_until, notes, created_by)
      values (${quoteId}, ${newReference('Q')}, ${build.customer_id}, ${id}, ${jsonb(body.items)}, ${totalOf(body.items)}, ${body.validUntil ?? null}::date, ${body.notes}, ${user.id})`,
    audit(user, 'quote_created', 'quote', quoteId, { total: totalOf(body.items) }),
  ])
  return ok(await loadBuild(user, id), { status: 201 })
}]

const quoteTransitions: Record<string, string[]> = { draft: ['sent', 'withdrawn'], sent: ['accepted', 'declined', 'withdrawn'], accepted: [], declined: [], withdrawn: [] }

const updateQuote: RouteDef = ['PATCH', '/admin/quotes/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'quotes')
  const id = parse(uuid, params.id)
  const body = parse(quoteInput.partial().extend({ status: z.enum(['sent', 'accepted', 'declined', 'withdrawn']).optional() }), await readJson(req))
  const [q] = await db().query<{ status: string; reference: string; customization_id: string | null; customer_id: string; items: { label: string; amount: number }[]; total: number; valid_until: string | null; email: string; name: string }>(sql`
    select q.status, q.reference, q.customization_id, q.customer_id, q.items, q.total, q.valid_until::text as valid_until, c.email, c.name
    from quotes q join customers c on c.id = q.customer_id
    left join customization_requests r on r.id = q.customization_id
    where q.id = ${id} and ${scope(user, sql`r.assigned_to`)}`)
  if (!q) throw notFound('Quote not found.')
  const editing = body.items !== undefined || body.validUntil !== undefined || body.notes !== undefined
  if (editing && q.status !== 'draft') throw conflict('Only draft quotes can be edited. Withdraw it and write a new one.')
  if (body.status && !quoteTransitions[q.status].includes(body.status)) throw conflict(`A ${q.status} quote cannot be marked ${body.status}.`)
  const items = body.items ?? q.items
  const statements: Sql[] = [sql`update quotes set items = ${jsonb(items)}, total = ${totalOf(items)}, valid_until = ${body.validUntil === undefined ? q.valid_until : body.validUntil}::date,
    notes = coalesce(${body.notes ?? null}, notes), status = ${body.status ?? q.status}, sent_at = ${body.status === 'sent' ? sql`now()` : sql`sent_at`}, updated_at = now() where id = ${id}`]
  // Sending a quote moves the request and the lead forward, unless staff already moved them further.
  if (body.status === 'sent' && q.customization_id) statements.push(sql`update customization_requests set status = 'quoted', updated_at = now() where id = ${q.customization_id} and status in ('new', 'reviewing')`)
  if (body.status === 'sent') statements.push(sql`update customers set lead_status = 'quotation_sent', updated_at = now() where id = ${q.customer_id} and lead_status in ('new', 'contacted', 'qualified')`)
  if (body.status === 'accepted' && q.customization_id) statements.push(sql`update customization_requests set status = 'approved', updated_at = now() where id = ${q.customization_id} and status in ('new', 'reviewing', 'quoted')`)
  statements.push(audit(user, 'quote_updated', 'quote', id, { ...(body.status && { status: [q.status, body.status] }), ...(body.items && { total: totalOf(items) }) }))
  await db().transaction(statements)
  if (body.status === 'sent') {
    await notify([{ kind: 'quote_sent', audience: 'customer', to: q.email, customerId: q.customer_id, email: email({
      subject: `Your quote from Carbon Customs (${q.reference})`, heading: 'Your quote',
      intro: [`Hello ${q.name},`, 'Here is the written quote for your project. Reply to this email or call us to go ahead or to change anything. Work only starts once you approve it.'],
      rows: [...items.map((i) => [i.label, `$${i.amount.toLocaleString('en-US')}`] as [string, string]), ['Total', `$${totalOf(items).toLocaleString('en-US')}`],
        ['Valid until', body.validUntil ?? q.valid_until ?? '']],
    }) }])
  }
  return ok({ id, status: body.status ?? q.status })
}]

// Customers (CRM) ---------------------------------------------------------------------------

const listCustomers: RouteDef = ['GET', '/admin/customers', async ({ req, url }) => {
  const user = await requireUser(req, 'crm')
  const { page, limit } = paging(url)
  const where = [scope(user, sql`c.assigned_to`)]
  const status = url.searchParams.get('status')
  if (status && values(leadStatuses).includes(status as never)) where.push(sql`c.lead_status = ${status}`)
  const assigned = url.searchParams.get('assigned')
  if (assigned === 'me') where.push(sql`c.assigned_to = ${user.id}`)
  if (assigned === 'none') where.push(sql`c.assigned_to is null`)
  const q = search(url)
  if (q) where.push(sql`(c.name ilike ${likeTerm(q)} or c.email ilike ${likeTerm(q)} or c.phone ilike ${likeTerm(q)})`)
  const cond = join(where, ' and ')
  const [rows, [{ total }]] = await Promise.all([
    db().query(sql`select c.id, c.name, c.email, c.phone, c.lead_status, c.source, c.assigned_to, s.name as assigned_name, c.created_at, c.last_contact_at
      from customers c left join staff s on s.id = c.assigned_to where ${cond} order by c.last_contact_at desc ${limit}`),
    db().query<{ total: number }>(sql`select count(*)::int as total from customers c where ${cond}`),
  ])
  return listResponse(rows, total, page)
}]

async function loadCustomer(user: StaffUser, id: string) {
  const [customer] = await db().query(sql`select c.id, c.name, c.email, c.phone, c.lead_status, c.source, c.assigned_to, s.name as assigned_name, c.created_at, c.last_contact_at
    from customers c left join staff s on s.id = c.assigned_to where c.id = ${id} and ${scope(user, sql`c.assigned_to`)}`)
  if (!customer) throw notFound('Customer not found.')
  const [inquiries, appointments, builds, quotes, notes, messages] = await Promise.all([
    db().query(sql`select id, reference, topic, subject, message, status, created_at from inquiries where customer_id = ${id} order by created_at desc`),
    db().query(sql`select id, reference, service_ids, vehicle_make, vehicle_model, slot_date::text as date, to_char(slot_time, 'HH24:MI') as time, status, created_at from appointments where customer_id = ${id} order by created_at desc`),
    db().query(sql`select id, reference, categories, vehicle_make, vehicle_model, budget, status, created_at from customization_requests where customer_id = ${id} order by created_at desc`),
    db().query(sql`select id, reference, total, status, created_at, sent_at from quotes where customer_id = ${id} order by created_at desc`),
    db().query(sql`select n.id, n.body, n.created_at, s.name as staff_name from customer_notes n left join staff s on s.id = n.staff_id where n.customer_id = ${id} order by n.created_at desc`),
    db().query(sql`select id, kind, subject, status, created_at, sent_at from notifications where customer_id = ${id} order by created_at desc`),
  ])
  return { ...customer, inquiries, appointments, customizations: builds, quotes, notes, messages }
}

const getCustomer: RouteDef = ['GET', '/admin/customers/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'crm')
  return ok(await loadCustomer(user, parse(uuid, params.id)))
}]

const updateCustomer: RouteDef = ['PATCH', '/admin/customers/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'crm')
  const id = parse(uuid, params.id)
  const body = parse(z.object({
    leadStatus: z.enum(values(leadStatuses)).optional(),
    assignedTo: assignee,
    name: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().max(30).nullable().optional(),
  }), await readJson(req))
  checkAssignee(user, body.assignedTo)
  await checkStaffExists(body.assignedTo)
  const sets = setFields(body, { leadStatus: sql`lead_status`, assignedTo: sql`assigned_to`, name: sql`name`, phone: sql`phone` })
  if (!sets.length) throw new HttpError(422, 'invalid', 'Nothing to change.')
  const [row] = await db().query(sql`update customers set ${join(sets)}, updated_at = now() where id = ${id} and ${scope(user, sql`assigned_to`)} returning id`)
  if (!row) throw notFound('Customer not found.')
  // Field names only: the audit log never stores customer details.
  await db().query(audit(user, 'customer_updated', 'customer', id, { fields: Object.keys(body), ...(body.leadStatus && { leadStatus: body.leadStatus }) }))
  return ok(await loadCustomer(user, id))
}]

const addNote: RouteDef = ['POST', '/admin/customers/:id/notes', async ({ req, params }) => {
  const user = await requireUser(req, 'crm')
  const id = parse(uuid, params.id)
  const { body } = parse(z.object({ body: z.string().trim().min(1, 'Write a note.').max(4000) }), await readJson(req))
  const [row] = await db().query(sql`insert into customer_notes (customer_id, staff_id, body) select ${id}::uuid, ${user.id}::uuid, ${body}::text
    where exists (select 1 from customers c where c.id = ${id} and ${scope(user, sql`c.assigned_to`)}) returning id`)
  if (!row) throw notFound('Customer not found.')
  await db().query(sql`update customers set last_contact_at = now() where id = ${id}`)
  return ok(await loadCustomer(user, id), { status: 201 })
}]

/** Erases a customer and everything they sent (privacy requests). Super administrators only; cannot be undone. */
const eraseCustomer: RouteDef = ['DELETE', '/admin/customers/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'staff')
  const id = parse(uuid, params.id)
  const files = await db().query<{ pathname: string }>(sql`select i.pathname from customization_images i join customization_requests r on r.id = i.request_id where r.customer_id = ${id}`)
  const [gone] = (await db().transaction([
    sql`delete from quotes where customer_id = ${id}`,
    sql`delete from customization_requests where customer_id = ${id}`,
    sql`delete from appointments where customer_id = ${id}`,
    sql`delete from inquiries where customer_id = ${id}`,
    sql`delete from customers where id = ${id} returning id`,
    audit(user, 'customer_erased', 'customer', id),
  ])).slice(4, 5)
  if (!gone?.length) throw notFound('Customer not found.')
  await storage().del(files.map((f) => f.pathname)).catch((e) => log.error('erase: file delete failed', e))
  return new Response(null, { status: 204 })
}]

// Staff -------------------------------------------------------------------------------------


const directory: RouteDef = ['GET', '/admin/staff/directory', async ({ req }) => {
  await requireUser(req, 'overview')
  return ok(await db().query(sql`select id, name, role from staff where active order by name`))
}]

const listStaff: RouteDef = ['GET', '/admin/staff', async ({ req }) => {
  await requireUser(req, 'staff')
  return ok(await db().query(sql`select id, email, name, role, active, last_login_at, created_at, password_hash is not null as has_password,
    coalesce(locked_until > now(), false) as locked from staff order by active desc, name`))
}]

const inviteEmail = (name: string, link: string) => email({
  subject: 'Your Carbon Customs admin account', heading: 'Welcome to the team',
  intro: [`Hello ${name},`, 'An administrator created an account for you. Choose a password to sign in. The link works once and expires in 72 hours.'],
  action: { label: 'Choose a password', url: siteUrl(link) },
})

const createStaff: RouteDef = ['POST', '/admin/staff', async ({ req }) => {
  const user = await requireUser(req, 'staff')
  const body = parse(z.object({ name: z.string().trim().min(1).max(100), email: z.string().trim().toLowerCase().max(254).regex(EMAIL, 'Enter a valid email.'), role: z.enum(roles) }), await readJson(req))
  let created: { id: string } | undefined
  try {
    ;[created] = await db().query<{ id: string }>(sql`insert into staff (email, name, role) values (${body.email}, ${body.name}, ${body.role}) returning id`)
  } catch (e) {
    if (pgCode(e) === '23505') throw conflict('A staff account with that email already exists.')
    throw e
  }
  const link = await passwordLink(created!.id, 'invite', 72)
  await db().query(audit(user, 'staff_invited', 'staff', created!.id, { role: body.role }))
  await notify([{ kind: 'staff_invite', audience: 'staff', to: body.email, email: inviteEmail(body.name, link) }])
  // Returned once so the inviter can pass it on while email is not configured.
  return ok({ id: created!.id, invitePath: link, emailSent: emailEnabled() }, { status: 201 })
}]

const updateStaff: RouteDef = ['PATCH', '/admin/staff/:id', async ({ req, params }) => {
  const user = await requireUser(req, 'staff')
  const id = parse(uuid, params.id)
  const body = parse(z.object({ name: z.string().trim().min(1).max(100).optional(), role: z.enum(roles).optional(), active: z.boolean().optional() }), await readJson(req))
  if (id === user.id && (body.role !== undefined || body.active !== undefined)) throw conflict('You cannot change your own role or deactivate yourself.')
  const [target] = await db().query<{ role: string; active: boolean }>(sql`select role, active from staff where id = ${id}`)
  if (!target) throw notFound('Staff member not found.')
  const losingSuper = target.role === 'super_admin' && target.active && (body.active === false || (body.role && body.role !== 'super_admin'))
  const sets = setFields(body, { name: sql`name`, role: sql`role`, active: sql`active` })
  if (!sets.length) throw new HttpError(422, 'invalid', 'Nothing to change.')
  if (losingSuper) {
    // One statement that locks the other super administrators' rows: if two of them demote each other at once,
    // the second waits for the first, then finds nobody left and changes nothing.
    const [row] = await db().query(sql`
      with others as (select id from staff where role = 'super_admin' and active and id <> ${id} for update)
      update staff set ${join(sets)}, updated_at = now() where id = ${id} and exists (select 1 from others) returning id`)
    if (!row) throw conflict('There must always be at least one active super administrator.')
  }
  await db().transaction([
    ...(losingSuper ? [] : [sql`update staff set ${join(sets)}, updated_at = now() where id = ${id}`]),
    // A role change or deactivation ends existing sessions, so new permissions apply at once.
    ...(body.role !== undefined || body.active === false ? [sql`delete from sessions where staff_id = ${id}`] : []),
    audit(user, 'staff_updated', 'staff', id, body),
  ])
  return ok({ id, ...body })
}]

const resetLink: RouteDef = ['POST', '/admin/staff/:id/reset-link', async ({ req, params }) => {
  const user = await requireUser(req, 'staff')
  const id = parse(uuid, params.id)
  const [s] = await db().query<{ active: boolean }>(sql`select active from staff where id = ${id}`)
  if (!s?.active) throw notFound('Active staff member not found.')
  const link = await passwordLink(id, 'reset', 24)
  await db().query(audit(user, 'reset_link_created', 'staff', id))
  return ok({ resetPath: link, expiresInHours: 24 }, { status: 201 })
}]

// Content, services and settings ------------------------------------------------------------

const getAllContent: RouteDef = ['GET', '/admin/content', async ({ req }) => {
  await requireUser(req, 'content')
  const [faq, announcement, workshop] = await Promise.all([getContent('faq'), getContent('announcement'), getWorkshop()])
  return ok({ faq, announcement, workshop })
}]

const putContent: RouteDef = ['PUT', '/admin/content/:key', async ({ req, params }) => {
  const key = params.key as ContentKey
  if (!(key in contentSchemas)) throw notFound()
  const user = await requireUser(req, key === 'workshop' ? 'settings' : 'content')
  const value = parse(contentSchemas[key], await readJson(req))
  await db().transaction([
    sql`insert into site_content (key, value, updated_by) values (${key}, ${jsonb(value)}, ${user.id})
      on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now()`,
    audit(user, 'content_updated', 'content', key),
  ])
  await purge('content')
  return ok(value)
}]

const serviceInput = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum(['service', 'performance', 'styling']),
  summary: z.string().trim().min(1).max(600),
  benefits: z.array(z.string().trim().min(1).max(120)).max(8),
  includes: z.array(z.string().trim().min(1).max(120)).max(8),
  appliesTo: z.array(z.enum(['car', 'motorcycle'])).min(1),
  active: z.boolean(),
  position: z.number().int().min(0).max(1000),
})

const adminServices: RouteDef = ['GET', '/admin/services', async ({ req }) => {
  await requireUser(req, 'content')
  return ok(await db().query(sql`select ${serviceColumns} from services order by position, name`))
}]

const saveService = (create: boolean): RouteDef => [create ? 'POST' : 'PUT', create ? '/admin/services' : '/admin/services/:id', async ({ req, params }: Ctx) => {
  const user = await requireUser(req, 'content')
  const s = parse(serviceInput, await readJson(req))
  const id = create ? slugify(s.name) : params.id
  const values = sql`${s.name}, ${s.category}, ${s.summary}, ${s.benefits}::text[], ${s.includes}::text[], ${s.appliesTo}::text[], ${s.active}, ${s.position}`
  try {
    const [row] = await db().query(create
      ? sql`insert into services (id, name, category, summary, benefits, includes, applies_to, active, position) values (${id}, ${values}) returning id`
      : sql`update services set (name, category, summary, benefits, includes, applies_to, active, position) = (${values}), updated_at = now() where id = ${id} returning id`)
    if (!row) throw notFound('Service not found.')
  } catch (e) {
    if (pgCode(e) === '23505') throw conflict('A service with that name already exists.')
    throw e
  }
  await db().query(audit(user, create ? 'service_created' : 'service_updated', 'service', id))
  await purge('services')
  const [row] = await db().query(sql`select ${serviceColumns} from services where id = ${id}`)
  return ok(row, { status: create ? 201 : 200 })
}]

// Audit log and notifications ---------------------------------------------------------------

const auditLog: RouteDef = ['GET', '/admin/audit', async ({ req, url }) => {
  await requireUser(req, 'audit')
  const { page, limit } = paging(url)
  const [rows, [{ total }]] = await Promise.all([
    db().query(sql`select l.id, l.action, l.entity_type, l.entity_id, l.details, l.created_at, s.name as staff_name from audit_log l left join staff s on s.id = l.staff_id order by l.created_at desc ${limit}`),
    db().query<{ total: number }>(sql`select count(*)::int as total from audit_log`),
  ])
  return listResponse(rows, total, page)
}]

/** Metadata only: bodies can hold one-time password links, which no one should read from here. */
const listNotifications: RouteDef = ['GET', '/admin/notifications', async ({ req, url }) => {
  await requireUser(req, 'notifications')
  const { page, limit } = paging(url)
  const status = url.searchParams.get('status')
  const cond = status && ['pending', 'sent', 'failed', 'skipped'].includes(status) ? sql`status = ${status}` : sql`true`
  const [rows, [{ total }]] = await Promise.all([
    db().query(sql`select id, kind, audience, recipient, subject, status, attempts, last_error, created_at, sent_at from notifications where ${cond} order by created_at desc ${limit}`),
    db().query<{ total: number }>(sql`select count(*)::int as total from notifications where ${cond}`),
  ])
  return ok(rows, { meta: { total, page, pageSize: PAGE_SIZE, emailEnabled: emailEnabled() } })
}]

const retryNotification: RouteDef = ['POST', '/admin/notifications/:id/retry', async ({ req, params }) => {
  const user = await requireUser(req, 'notifications')
  const id = parse(uuid, params.id)
  if (!emailEnabled()) throw conflict('Email sending is not configured yet. Add RESEND_API_KEY and EMAIL_FROM first.')
  const [row] = await db().query(sql`update notifications set status = 'pending', attempts = 0 where id = ${id} and status in ('failed', 'pending') returning id`)
  if (!row) throw notFound('Nothing to retry.')
  await db().query(audit(user, 'notification_retried', 'notification', id))
  return ok(await deliver([id]))
}]

export const adminRoutes: RouteDef[] = [
  overview,
  adminVehicles, createVehicle, adminVehicle, updateVehicle, archiveVehicle(true), archiveVehicle(false),
  uploadPhoto, orderPhotos, updatePhoto, deletePhoto,
  listAppointments, adminAvailability, updateAppointment,
  listInquiries, updateInquiry,
  listBuilds, getBuild, updateBuild, createQuote, updateQuote,
  listCustomers, getCustomer, updateCustomer, addNote, eraseCustomer,
  directory, listStaff, createStaff, updateStaff, resetLink,
  getAllContent, putContent, adminServices, saveService(true), saveService(false),
  auditLog, listNotifications, retryNotification,
]
