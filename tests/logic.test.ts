// Run with: npm test (Node strips TypeScript types natively)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sampleVehicles } from '../src/data/vehicles.ts'
import { applyVehicleQuery, parseVehicleQuery, similarVehicles } from '../src/lib/vehicleQuery.ts'
import { validateInquiry } from '../src/lib/validation.ts'
import { describeBuild, parseBuild } from '../src/lib/configurator.ts'

test('parseVehicleQuery falls back on bad params', () => {
  assert.deepEqual(parseVehicleQuery(new URLSearchParams('type=boat&sort=nope&q=bmw')), { segment: 'all', make: '', search: 'bmw', availableOnly: false, sort: 'recommended' })
})

test('filter, search and sort combine', () => {
  const q = { segment: 'all', make: '', search: '', availableOnly: false, sort: 'recommended' } as const
  const porsches = applyVehicleQuery(sampleVehicles, { ...q, make: 'Porsche', sort: 'price-desc' })
  assert.deepEqual(porsches.map((v) => v.model), ['Cayenne', '911'])
  const suvs = applyVehicleQuery(sampleVehicles, { ...q, segment: 'suv', sort: 'mileage-asc' })
  assert.equal(suvs.length, 4)
  assert.ok(suvs.every((v, i) => i === 0 || suvs[i - 1].mileageKm <= v.mileageKm))
  assert.equal(applyVehicleQuery(sampleVehicles, { ...q, segment: 'motorcycle', search: 'urus' }).length, 0)
  assert.ok(applyVehicleQuery(sampleVehicles, { ...q, availableOnly: true }).every((v) => v.availability !== 'sold'))
  const rec = applyVehicleQuery(sampleVehicles, q)
  assert.equal(rec.at(-1)!.availability, 'sold')
})

test('similarVehicles prefers the same segment and skips the vehicle itself', () => {
  const g63 = sampleVehicles.find((v) => v.model === 'G 63')!
  const sim = similarVehicles(sampleVehicles, g63)
  assert.equal(sim.length, 3)
  assert.ok(sim.every((v) => v.segment === 'suv' && v.id !== g63.id))
})

test('validateInquiry', () => {
  const ok = { name: 'Al', email: 'a@b.co', phone: '', topic: 'Book a service', subject: '', message: 'Ten chars!', preferredDate: '2030-01-07' }
  assert.deepEqual(validateInquiry(ok, '2030-01-01'), {})
  const bad = validateInquiry({ name: ' ', email: 'x@y', phone: 'abc', topic: 'Boats', subject: '', message: 'short', preferredDate: '2029-12-31' }, '2030-01-01')
  assert.deepEqual(Object.keys(bad).sort(), ['email', 'message', 'name', 'phone', 'preferredDate', 'topic'])
  // 2030-01-06 is a Sunday
  assert.match(validateInquiry({ ...ok, preferredDate: '2030-01-06' }, '2030-01-01').preferredDate!, /Sundays/)
})

test('parseBuild reads valid ids and falls back on bad ones', () => {
  const b = parseBuild(new URLSearchParams('paint=blue&wheels=nope&calipers=red&carbon=body'))
  assert.deepEqual([b.paint.id, b.wheels.id, b.interior.id, b.calipers.id, b.carbon.id, b.finish.id], ['blue', 'silver', 'black', 'red', 'body', 'polished'])
  assert.equal(describeBuild(b), 'Deep Blue paint, body color trim, polished Silver wheels, red calipers, Black Leather interior')
})
