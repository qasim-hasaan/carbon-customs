import { z } from 'zod'
import type { Vehicle, VehicleListItem, VehiclePhoto } from '../src/types/index.ts'
import { sql } from './sql.ts'

/** Uploaded photos come back in one subquery per row (no N+1), ordered by position. */
const photosColumn = sql`coalesce((
  select json_agg(json_build_object('id', p.id, 'pathname', p.pathname, 'alt', p.alt, 'width', p.width, 'height', p.height) order by p.position, p.created_at)
  from vehicle_photos p where p.vehicle_id = v.id), '[]') as photos`

/** List payloads leave out description and features, the largest fields. */
export const listColumns = sql`v.id, v.make, v.model, v.trim, v.year, v.category, v.segment, v.condition, v.mileage_km, v.price, v.negotiable,
  v.availability, v.featured, v.engine, v.power_hp, v.torque_nm, v.transmission, v.drivetrain, v.fuel, v.body_style, v.exterior_color,
  v.interior_color, v.acceleration, v.archived_at, ${photosColumn}`
export const fullColumns = sql`${listColumns}, v.description, v.features`

interface PhotoRow { id: string; pathname: string; alt: string; width: number | null; height: number | null }
export type VehicleRow = Record<string, unknown> & { photos: PhotoRow[] }

export const mediaUrl = (pathname: string) => `/api/media/${pathname}`

const photo = (p: PhotoRow): VehiclePhoto => ({ id: p.id, src: mediaUrl(p.pathname), srcSet: '', view: p.alt, width: p.width ?? undefined, height: p.height ?? undefined })

export function toVehicle(r: VehicleRow): VehicleListItem
export function toVehicle(r: VehicleRow, full: true): Vehicle
export function toVehicle(r: VehicleRow, full = false): VehicleListItem | Vehicle {
  const item: VehicleListItem = {
    id: r.id as string,
    make: r.make as string,
    model: r.model as string,
    trim: (r.trim as string | null) ?? undefined,
    year: r.year as number,
    category: r.category as Vehicle['category'],
    segment: r.segment as Vehicle['segment'],
    condition: r.condition as Vehicle['condition'],
    mileageKm: r.mileage_km as number,
    pricing: { price: r.price as number, negotiable: r.negotiable as boolean },
    availability: r.availability as Vehicle['availability'],
    featured: r.featured as boolean,
    specs: {
      engine: r.engine as string,
      powerHp: r.power_hp as number,
      torqueNm: r.torque_nm as number,
      transmission: r.transmission as string,
      drivetrain: r.drivetrain as string,
      fuel: r.fuel as Vehicle['specs']['fuel'],
      bodyStyle: r.body_style as string,
      exteriorColor: r.exterior_color as string,
      interiorColor: (r.interior_color as string | null) ?? undefined,
      acceleration: r.acceleration == null ? undefined : Number(r.acceleration),
    },
    // Uploaded photos replace the bundled ones; the site falls back to config/images.ts when this is empty.
    photos: r.photos.length ? r.photos.map(photo) : undefined,
    archived: r.archived_at != null,
  }
  return full ? { ...item, description: r.description as string, features: r.features as string[] } : item
}

const text = (max: number) => z.string().trim().min(1, 'Required.').max(max, `Keep it under ${max} characters.`)
const optionalText = (max: number) => z.string().trim().max(max).nullish().transform((s) => s || null)

/** Everything an admin can set on a vehicle. Unknown keys are dropped, so ids or timestamps cannot be injected. */
export const vehicleInput = z.object({
  make: text(60),
  model: text(60),
  trim: optionalText(80),
  year: z.coerce.number().int().min(1900).max(2100),
  category: z.enum(['car', 'motorcycle']),
  segment: z.enum(['sports', 'hatchback', 'sedan', 'suv', 'truck', 'motorcycle']),
  condition: z.enum(['new', 'used']),
  mileageKm: z.coerce.number().int().min(0).max(2_000_000),
  price: z.coerce.number().int().min(0).max(100_000_000),
  negotiable: z.boolean(),
  availability: z.enum(['available', 'reserved', 'sold', 'incoming']),
  featured: z.boolean(),
  engine: text(120),
  powerHp: z.coerce.number().int().min(0).max(5000),
  torqueNm: z.coerce.number().int().min(0).max(10000),
  transmission: text(120),
  drivetrain: text(120),
  fuel: z.enum(['Gasoline', 'Diesel', 'Hybrid', 'Electric']),
  bodyStyle: text(60),
  exteriorColor: text(80),
  interiorColor: optionalText(120),
  acceleration: z.union([z.coerce.number().min(1).max(30), z.null()]).optional().transform((n) => n ?? null),
  description: text(4000),
  features: z.array(z.string().trim().min(1).max(120)).max(30),
})
export type VehicleInput = z.infer<typeof vehicleInput>

/** URL id from make, model, trim and year, e.g. 'porsche-911-carrera-4-gts-2023'. */
export const slugify = (s: string) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)
