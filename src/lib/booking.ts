/** Workshop booking rules, shared by the API (enforcement) and the site (display). Pure functions only. */

export const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
export type Weekday = (typeof weekdays)[number]
export const weekdayNames: Record<Weekday, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' }
/** Display order, Monday first. */
export const weekOrder: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export interface DayHours { open: string; close: string }

export interface WorkshopSettings {
  /** IANA zone of the workshop; dates and times in bookings are local to it. */
  timezone: string
  /** Bays: how many vehicles can be dropped off in the same slot. */
  capacity: number
  slotMinutes: number
  /** Earliest bookable day, counted from today. */
  leadDays: number
  /** Latest bookable day, counted from today. */
  horizonDays: number
  hours: Record<Weekday, DayHours | null>
  /** Holidays and other closures, YYYY-MM-DD. */
  closedDates: string[]
}

const weekday = { open: '08:00', close: '18:00' }
export const defaultWorkshop: WorkshopSettings = {
  timezone: 'America/Phoenix',
  capacity: 3,
  slotMinutes: 60,
  leadDays: 1,
  horizonDays: 60,
  hours: { mon: weekday, tue: weekday, wed: weekday, thu: weekday, fri: weekday, sat: { open: '09:00', close: '16:00' }, sun: null },
  closedDates: [],
}

/** Today's date (YYYY-MM-DD) in the given time zone. */
export const todayIn = (timezone: string, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

/** Date arithmetic on YYYY-MM-DD strings, at UTC noon so DST never shifts the day. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T12:00:00Z`).getTime()) && new Date(`${s}T12:00:00Z`).toISOString().startsWith(s)
export const weekdayOf = (date: string): Weekday => weekdays[new Date(`${date}T12:00:00Z`).getUTCDay()]

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Drop-off times offered on a date: every slot that ends by closing time. */
export function slotsFor(s: WorkshopSettings, date: string): string[] {
  const hours = s.hours[weekdayOf(date)]
  if (!hours || s.closedDates.includes(date)) return []
  const out: string[] = []
  for (let m = toMinutes(hours.open); m + s.slotMinutes <= toMinutes(hours.close); m += s.slotMinutes) out.push(toTime(m))
  return out
}

export function bookingWindow(s: WorkshopSettings, now = new Date()) {
  const today = todayIn(s.timezone, now)
  return { first: addDays(today, s.leadDays), last: addDays(today, s.horizonDays) }
}

/** Why a date cannot be booked, or undefined if it can. */
export function dateProblem(s: WorkshopSettings, date: string, now = new Date()): string | undefined {
  if (!isDate(date)) return 'Choose a valid date.'
  const { first, last } = bookingWindow(s, now)
  if (date < first) return s.leadDays === 1 ? 'Bookings start from tomorrow.' : `Bookings start ${s.leadDays} days from today.`
  if (date > last) return `Bookings open up to ${s.horizonDays} days ahead.`
  if (slotsFor(s, date).length === 0) return 'The workshop is closed that day. Choose another date.'
}

export const appointmentStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'declined'] as const
export type AppointmentStatus = (typeof appointmentStatuses)[number]
/** Statuses that hold a bay. Must match the partial unique index in db/migrations/001_init.sql. */
export const activeStatuses: readonly AppointmentStatus[] = ['pending', 'confirmed', 'in_progress']

export const appointmentTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ['confirmed', 'declined', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['completed'],
  completed: [],
  cancelled: [],
  declined: [],
}
export const canTransition = (from: AppointmentStatus, to: AppointmentStatus) => appointmentTransitions[from].includes(to)

/** '08:00' → '8 AM', '13:30' → '1:30 PM'. */
export function formatTime(t: string): string {
  const h = Number(t.slice(0, 2))
  const m = t.slice(3, 5)
  const suffix = h < 12 ? 'AM' : 'PM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}${m === '00' ? '' : `:${m}`} ${suffix}`
}

/** Opening hours as display rows, grouping consecutive days with the same times ('Monday – Friday'). */
export function formatHours(hours: Record<Weekday, DayHours | null>): { days: string; time: string }[] {
  const key = (d: Weekday) => (hours[d] ? `${hours[d]!.open}-${hours[d]!.close}` : 'closed')
  const rows: { from: Weekday; to: Weekday; key: string }[] = []
  for (const d of weekOrder) {
    const last = rows.at(-1)
    if (last && last.key === key(d)) last.to = d
    else rows.push({ from: d, to: d, key: key(d) })
  }
  return rows.map((r) => ({
    days: r.from === r.to ? weekdayNames[r.from] : `${weekdayNames[r.from]} – ${weekdayNames[r.to]}`,
    time: hours[r.from] ? `${formatTime(hours[r.from]!.open)} – ${formatTime(hours[r.from]!.close)}` : 'Closed',
  }))
}
