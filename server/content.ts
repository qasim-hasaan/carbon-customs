import { z } from 'zod'
import { faqGroups } from '../src/content/faq.ts'
import { defaultWorkshop, isDate, weekOrder, type WorkshopSettings } from '../src/lib/booking.ts'
import { db } from './db.ts'
import { sql } from './sql.ts'

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour time, e.g. 08:00.')
const dayHours = z.object({ open: time, close: time }).refine((h) => h.open < h.close, 'Closing time must be after opening time.').nullable()

const validZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** Editable site content, one schema per key. Links in the banner must be internal paths. */
export const contentSchemas = {
  faq: z.array(z.object({
    id: z.string().regex(/^[a-z0-9-]{1,40}$/),
    title: z.string().trim().min(1).max(80),
    items: z.array(z.object({ q: z.string().trim().min(3).max(300), a: z.string().trim().min(3).max(2000) })).max(30),
  })).max(10),
  announcement: z.object({
    active: z.boolean(),
    text: z.string().trim().max(200),
    linkLabel: z.string().trim().max(40),
    // A leading // would make a protocol-relative link to another site.
    linkTo: z.string().trim().max(200).regex(/^(\/(?!\/)[^\s]*)?$/, 'Use a path on this site, e.g. /services.'),
  }).refine((a) => !a.active || a.text.length > 0, { message: 'Write the banner text before turning it on.', path: ['text'] }),
  workshop: z.object({
    timezone: z.string().refine(validZone, 'Unknown time zone.'),
    capacity: z.number().int().min(1).max(20),
    slotMinutes: z.union([z.literal(30), z.literal(60), z.literal(90), z.literal(120)]),
    leadDays: z.number().int().min(1).max(30),
    horizonDays: z.number().int().min(7).max(365),
    hours: z.object(Object.fromEntries(weekOrder.map((d) => [d, dayHours])) as Record<(typeof weekOrder)[number], typeof dayHours>),
    closedDates: z.array(z.string().refine(isDate, 'Use YYYY-MM-DD.')).max(200),
  }),
}
export type ContentKey = keyof typeof contentSchemas

const defaults = {
  faq: faqGroups,
  announcement: { active: false, text: '', linkLabel: '', linkTo: '' },
  workshop: defaultWorkshop,
}

export async function getContent<K extends ContentKey>(key: K): Promise<z.infer<(typeof contentSchemas)[K]>> {
  const [row] = await db().query<{ value: unknown }>(sql`select value from site_content where key = ${key}`)
  const parsed = contentSchemas[key].safeParse(row?.value)
  return (parsed.success ? parsed.data : defaults[key]) as z.infer<(typeof contentSchemas)[K]>
}

export const getWorkshop = () => getContent('workshop') as Promise<WorkshopSettings>
