// Applies db/migrations/*.sql in order, then the one-time seed. Run by scripts/migrate.ts during
// `npm run build`, and by the local dev server and tests against their in-process database.
import { readdirSync, readFileSync } from 'node:fs'
import { faqGroups } from '../src/content/faq.ts'
import { workshopServices } from '../src/data/services.ts'
import { sampleVehicles } from '../src/data/vehicles.ts'
import { defaultWorkshop } from '../src/lib/booking.ts'
import { db, dbSchema, pgCode, type Db } from './db.ts'
import { jsonb, Sql, sql } from './sql.ts'

const dir = new URL('../db/migrations/', import.meta.url)

/** Splits a migration file on semicolons that end a line (no statement in our files has one inside). */
const statements = (text: string) =>
  text.split(/;\s*$/m).map((s) => s.trim()).filter((s) => s.replace(/--.*$/gm, '').trim()).map((s) => new Sql([s], []))

export async function migrate(d: Db = db(), say: (msg: string) => void = console.log) {
  const schema = dbSchema()
  if (schema) await d.query(new Sql([`create schema if not exists ${schema}`], []))
  await d.query(sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`)
  const applied = new Set((await d.query<{ name: string }>(sql`select name from schema_migrations`)).map((r) => r.name))

  const steps = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
    .map((name) => ({ name, run: () => statements(readFileSync(new URL(name, dir), 'utf8')) }))
  steps.push({ name: 'seed-v1', run: seedStatements })

  for (const step of steps) {
    if (applied.has(step.name)) continue
    try {
      // Recording the step first means a second build migrating at the same moment fails on the
      // primary key and backs off, instead of running the DDL twice.
      await d.transaction([sql`insert into schema_migrations (name) values (${step.name})`, ...step.run()])
      say(`migrate: applied ${step.name}`)
    } catch (e) {
      if (pgCode(e) === '23505') say(`migrate: ${step.name} applied by another process`)
      else throw e
    }
  }
}

/**
 * Starting content: the sample showroom (labelled as sample on the site), the twelve services,
 * FAQ and opening hours. No customer data is ever seeded.
 */
function seedStatements(): Sql[] {
  const vehicles = sampleVehicles.map((v, i) => sql`
    insert into vehicles (id, make, model, trim, year, category, segment, mileage_km, price, negotiable, availability, featured,
      engine, power_hp, torque_nm, transmission, drivetrain, fuel, body_style, exterior_color, interior_color, acceleration,
      description, features, created_at)
    values (${v.id}, ${v.make}, ${v.model}, ${v.trim ?? null}, ${v.year}, ${v.category}, ${v.segment}, ${v.mileageKm}, ${v.pricing.price},
      ${v.pricing.negotiable}, ${v.availability}, ${v.featured}, ${v.specs.engine}, ${v.specs.powerHp}, ${v.specs.torqueNm},
      ${v.specs.transmission}, ${v.specs.drivetrain}, ${v.specs.fuel}, ${v.specs.bodyStyle}, ${v.specs.exteriorColor},
      ${v.specs.interiorColor ?? null}, ${v.specs.acceleration ?? null}, ${v.description}, ${v.features}::text[],
      now() - make_interval(mins => ${i}::int))
    on conflict (id) do nothing`)
  const services = workshopServices.map((s, i) => sql`
    insert into services (id, name, category, summary, benefits, includes, applies_to, position)
    values (${s.id}, ${s.name}, ${s.category}, ${s.summary}, ${s.benefits}::text[], ${s.includes}::text[], ${s.appliesTo}::text[], ${i})
    on conflict (id) do nothing`)
  const content = [
    ['faq', faqGroups],
    ['announcement', { active: false, text: '', linkLabel: '', linkTo: '' }],
    ['workshop', defaultWorkshop],
  ].map(([key, value]) => sql`insert into site_content (key, value) values (${key}, ${jsonb(value)}) on conflict (key) do nothing`)
  return [...vehicles, ...services, ...content]
}
