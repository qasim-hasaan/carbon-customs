// Run with: npm test (Node strips TypeScript types natively)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sampleVehicles } from '../src/data/vehicles.ts'
import { parseVehicleQuery, segmentOptions, similarVehicles } from '../src/lib/vehicleQuery.ts'
import { validateInquiry } from '../src/lib/validation.ts'
import { defaultWorkshop } from '../src/lib/booking.ts'
import { chooseLivery, configGroups, configOptions, describeBuild, liveries, liveryById, paintChipNames, parseBuild } from '../src/lib/configurator.ts'
import { existsSync } from 'node:fs'
import { nextViewerStatus, viewerFailed, type ViewerEvent, type ViewerStatus } from '../src/lib/viewerState.ts'

test('parseVehicleQuery falls back on bad params', () => {
  assert.deepEqual(parseVehicleQuery(new URLSearchParams('type=boat&sort=nope&q=bmw')), { segment: 'all', make: '', search: 'bmw', availableOnly: false, sort: 'recommended' })
})

test('every sample vehicle is a different model, and every showroom section has one', () => {
  assert.equal(new Set(sampleVehicles.map((v) => v.id)).size, sampleVehicles.length)
  const models = sampleVehicles.map((v) => `${v.make} ${v.model}`)
  assert.equal(new Set(models).size, models.length, 'no model is listed twice')
  for (const o of segmentOptions.filter((o) => o.value !== 'all')) assert.ok(sampleVehicles.some((v) => v.segment === o.value), `${o.label} has a vehicle`)
  assert.ok(['hatchback', 'truck'].every((s) => segmentOptions.some((o) => o.value === s)), 'hatchbacks and trucks have their own section')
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
  // 2030-01-06 is a Sunday: closed by default, open once the workshop's hours say so.
  assert.match(validateInquiry({ ...ok, preferredDate: '2030-01-06' }, '2030-01-01').preferredDate!, /closed/)
  const sundays = { ...defaultWorkshop, hours: { ...defaultWorkshop.hours, sun: { open: '10:00', close: '14:00' } } }
  assert.equal(validateInquiry({ ...ok, preferredDate: '2030-01-06' }, '2030-01-01', sundays).preferredDate, undefined)
  assert.match(validateInquiry({ ...ok, preferredDate: '2030-01-08' }, '2030-01-01', { ...defaultWorkshop, closedDates: ['2030-01-08'] }).preferredDate!, /closed/)
  // A day that does not exist is refused, not rolled into March.
  assert.match(validateInquiry({ ...ok, preferredDate: '2030-02-30' }, '2030-01-01').preferredDate!, /valid date/)
})

test('parseBuild reads valid ids and falls back on bad ones', () => {
  const b = parseBuild(new URLSearchParams('paint=blue&wheels=nope&calipers=red&carbon=body'))
  assert.deepEqual([b.paint.id, b.wheels.id, b.interior.id, b.calipers.id, b.carbon.id, b.finish.id], ['blue', 'silver', 'black', 'red', 'body', 'polished'])
  assert.equal(describeBuild(b), 'Deep Blue metallic paint, body color trim, polished Silver wheels, red calipers, Black Leather interior')
})

test('the homepage finish links open the studio on exactly the build of their renders', () => {
  for (const id of ['none', ...liveries.homepage]) {
    const l = liveryById(id) ?? liveries.default
    const b = parseBuild(chooseLivery(new URLSearchParams(), id))
    assert.equal(b.livery.id, id)
    assert.deepEqual(configGroups.filter((g) => g !== 'livery').map((g) => b[g].id), configGroups.filter((g) => g !== 'livery').map((g) => ({ ...l.apply, ...l.suggestedTrim } as Record<string, string>)[g]), id)
  }
  // The factory link is the default build: Racing Red, no graphic.
  assert.deepEqual(parseBuild(chooseLivery(new URLSearchParams(), 'none')), parseBuild(new URLSearchParams()))
})

test('a livery sets its paint and coat, keeps chosen trim, and never outlives a plain paint', () => {
  const next = chooseLivery(new URLSearchParams('paint=blue&wheels=gold&calipers=black'), 'vector-08')
  assert.deepEqual(['livery', 'paint', 'coat', 'wheels', 'calipers', 'finish'].map((k) => next.get(k)), ['vector-08', 'silver', 'metallic', 'gold', 'black', 'satin'])
  // Changing the livery again keeps the customer's trim but replaces what the first livery set (satin finish, black cabin).
  const again = chooseLivery(next, 'verde-27')
  assert.deepEqual(['wheels', 'calipers', 'finish', 'interior'].map((k) => again.get(k)), ['gold', 'black', 'satin', 'tan'])
  assert.equal(chooseLivery(chooseLivery(new URLSearchParams(), 'verde-27'), 'vector-08').get('wheels'), 'black')
  // No livery takes the graphic off and keeps the paint.
  assert.deepEqual([...['livery', 'paint'].map((k) => chooseLivery(next, 'none').get(k))], ['none', 'silver'])
  // A link's livery wins over a stray paint; unknown liveries and old links keep their plain paint.
  assert.equal(parseBuild(new URLSearchParams('livery=riviera&paint=red')).paint.id, 'blue')
  assert.deepEqual(['livery', 'paint'].map((k) => parseBuild(new URLSearchParams('livery=nope&paint=chalk'))[k as 'paint'].id), ['none', 'chalk'])
  assert.equal(parseBuild(new URLSearchParams('paint=green')).paint.id, 'green')
  assert.equal(describeBuild(parseBuild(next)), 'Vector 08 livery, Silver Metallic metallic paint, exposed carbon fiber trim, satin Gold wheels, black calipers, Black Leather interior')
})

test('every livery in the manifest has valid studio ids and its files', () => {
  for (const id of liveries.studio) {
    const l = liveryById(id)!
    assert.ok(configOptions.paint.some((o) => o.id === l.apply.paint) && configOptions.coat.some((o) => o.id === l.apply.coat), id)
    for (const [g, v] of Object.entries(l.suggestedTrim)) assert.ok(configOptions[g as 'wheels'].some((o) => o.id === v), `${id} ${g}`)
    for (const f of [l.decal, l.decalMobile, l.chip, l.thumbnail]) assert.ok(existsSync(`public${f}`), f)
  }
  for (const id of liveries.homepage) for (const v of Object.values(liveryById(id)!.home!)) for (const f of [v.src, v.mobile]) assert.ok(existsSync(`public${f}`), f)
  for (const v of Object.values(liveries.default.home)) for (const f of [v.src, v.mobile]) assert.ok(existsSync(`public${f}`), f)
})

test('every paint has a chip in every finish', () => {
  for (const p of configOptions.paint) for (const c of configOptions.coat) assert.ok(existsSync(`public/images/paint-chips/${paintChipNames[p.id]}-${c.id}.webp`), `${p.id} ${c.id}`)
})

test('3D viewer: ready only from loading, any failure is final until a retry, late events are ignored', () => {
  const run = (...events: ViewerEvent[]) => events.reduce<ViewerStatus>(nextViewerStatus, 'loading')
  assert.equal(run('ready'), 'ready')
  assert.equal(run('ready', 'lost'), 'lost')
  assert.equal(run('ready', 'error'), 'ready', 'a late error from a superseded load does not hide a drawn model')
  assert.equal(run('timeout', 'ready'), 'timeout', 'a model arriving after the timeout stays hidden behind the poster')
  assert.equal(run('error', 'ready'), 'error')
  assert.equal(run('lost', 'ready'), 'lost')
  assert.equal(nextViewerStatus('no-webgl', 'ready'), 'no-webgl')
  assert.deepEqual((['loading', 'ready', 'error', 'timeout', 'lost', 'no-webgl'] as const).map(viewerFailed), [false, false, true, true, true, true])
})
