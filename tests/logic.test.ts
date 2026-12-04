// Run with: npm test (Node strips TypeScript types natively)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sampleVehicles } from '../src/data/vehicles.ts'
import { applyVehicleQuery, parseVehicleQuery } from '../src/lib/vehicleQuery.ts'
import { validateInquiry } from '../src/lib/validation.ts'
import { describeBuild, parseBuild } from '../src/lib/configurator.ts'

test('parseVehicleQuery falls back on bad params', () => {
  assert.deepEqual(parseVehicleQuery(new URLSearchParams('type=boat&sort=nope&q=bmw')), { category: 'all', search: 'bmw', sort: 'recommended' })
})

test('filter, search and sort combine', () => {
  const r = applyVehicleQuery(sampleVehicles, { category: 'car', search: 'porsche', sort: 'price-desc' })
  assert.deepEqual(r.map((v) => v.id), ['cc-001', 'cc-007'])
  const bikes = applyVehicleQuery(sampleVehicles, { category: 'motorcycle', search: '', sort: 'mileage-asc' })
  assert.equal(bikes.length, 4)
  assert.ok(bikes.every((v, i) => i === 0 || bikes[i - 1].mileageKm <= v.mileageKm))
  assert.equal(applyVehicleQuery(sampleVehicles, { category: 'motorcycle', search: 'urus', sort: 'recommended' }).length, 0)
})

test('validateInquiry', () => {
  const ok = { name: 'Al', email: 'a@b.co', phone: '', subject: 'Hello', message: 'Ten chars!' }
  assert.deepEqual(validateInquiry(ok), {})
  const bad = validateInquiry({ name: ' ', email: 'x@y', phone: 'abc', subject: '', message: 'short' })
  assert.deepEqual(Object.keys(bad).sort(), ['email', 'message', 'name', 'phone', 'subject'])
})

test('parseBuild reads valid ids and falls back on bad ones', () => {
  const b = parseBuild(new URLSearchParams('paint=blue&wheels=nope'))
  assert.deepEqual([b.paint.id, b.wheels.id, b.interior.id], ['blue', 'silver', 'black'])
  assert.equal(describeBuild(b), 'Deep Blue paint, Silver wheels, Black Leather interior')
})
