// Browser tests against the production build. Run with: npm run test:e2e
// Uses an installed browser: Edge by default, or set E2E_CHANNEL=chrome.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium, type Browser, type Page } from 'playwright-core'
import { preview, type PreviewServer } from 'vite'
import { sampleVehicles } from '../src/data/vehicles.ts'

const routes = ['/', '/showroom', `/showroom/${sampleVehicles[0].id}`, '/configurator', '/services', '/workshop', '/about', '/team', '/contact', '/faq', '/policies', '/privacy', '/terms', '/credits', '/no-such-page']

let server: PreviewServer
let browser: Browser
let base: string

before(async () => {
  server = await preview({ preview: { port: 4390 }, logLevel: 'error' })
  base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge' })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

/** Opens a page with reduced motion (so nothing is mid-animation) and fails the test on page errors or broken requests. */
async function open(path: string, width = 1440, prepare?: (p: Page) => Promise<unknown>) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`))
  // The third-party map is not under test and would make runs depend on the network.
  await page.route(/google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>map</title>' }))
  await prepare?.(page)
  await page.goto(base + path)
  await page.locator('h1').waitFor()
  return { page, problems }
}

for (const path of routes) {
  test(`${path} renders cleanly at every width and passes axe`, async () => {
    const { page, problems } = await open(path)
    assert.equal(await page.locator('h1').count(), 1)
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      assert.ok(overflow <= 0, `horizontal overflow of ${overflow}px at ${width}px`)
      if (width !== 390 && width !== 1440) continue
      const { violations } = await new AxeBuilder({ page }).exclude('iframe').options({ rules: { 'target-size': { enabled: true } } }).analyze()
      assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), [], `axe at ${width}px`)
    }
    assert.deepEqual(problems, [])
    await page.context().close()
  })
}

test('every internal link and #anchor resolves', async () => {
  const { page } = await open('/')
  const links = new Set<string>()
  for (const path of routes) {
    await page.goto(base + path, { waitUntil: 'networkidle' })
    for (const href of await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))) links.add(href)
  }
  for (const href of links) {
    await page.goto(base + href)
    await page.locator('h1').waitFor()
    assert.notEqual(await page.locator('h1').textContent(), 'Page not found', href)
    const id = href.split('#')[1]
    if (id) await page.locator(`[id="${id}"]`).waitFor({ state: 'attached', timeout: 3000 })
  }
  await page.context().close()
})

test('deep links scroll to their section on lazy pages', async () => {
  for (const path of ['/team#lucia-moreno', '/policies#service-warranty', '/faq#custom', '/services#ecu-tuning']) {
    const { page } = await open(path)
    await page.waitForFunction((id) => {
      const top = document.getElementById(id)!.getBoundingClientRect().top
      return scrollY > 0 && top > -5 && top < innerHeight / 2
    }, path.split('#')[1], { timeout: 5000 })
    await page.context().close()
  }
})

test('navigation moves focus to the new page and updates the title', async () => {
  const { page } = await open('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Workshop' }).click()
  await page.waitForFunction(() => document.title.startsWith('Workshop'))
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'main')
  await page.context().close()
})

test('a page chunk that fails to load keeps the site usable', async () => {
  const { page } = await open('/', 1440, (p) => p.route(/assets\/Faq-/, (r) => r.abort()))
  const footer = page.getByRole('contentinfo')
  await footer.getByRole('link', { name: 'FAQ' }).click()
  await page.getByRole('button', { name: 'Reload the page' }).waitFor()
  await footer.getByRole('link', { name: 'Policies', exact: true }).click()
  await page.getByRole('heading', { level: 1, name: 'Business policies' }).waitFor()
  await page.context().close()
})

test('mobile menu opens, closes with Escape and stays reachable on short screens', async () => {
  const { page } = await open('/', 390)
  await page.setViewportSize({ width: 740, height: 360 })
  await page.getByRole('button', { name: 'Open menu' }).click()
  const nav = page.getByRole('navigation', { name: 'Mobile' })
  await nav.getByRole('link', { name: 'Book a visit' }).scrollIntoViewIfNeeded()
  const box = await nav.getByRole('link', { name: 'Book a visit' }).boundingBox()
  assert.ok(box && box.y + box.height <= 360, 'last menu item can be scrolled into view')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Open menu' }).waitFor()
  await page.context().close()
})

test('showroom filters, empty state and reset', async () => {
  const { page } = await open('/showroom')
  const cards = page.locator('main article')
  assert.equal(await cards.count(), sampleVehicles.length)
  await page.getByRole('button', { name: 'SUVs' }).click()
  await page.getByLabel('Make').selectOption('Porsche')
  assert.equal(await cards.count(), 1)
  assert.match(page.url(), /type=suv&make=Porsche/)
  await page.getByLabel('Search').fill('tractor')
  await page.getByRole('heading', { name: 'No vehicles match' }).waitFor()
  await page.getByRole('button', { name: 'Reset filters' }).click()
  assert.equal(await cards.count(), sampleVehicles.length)
  await cards.first().click()
  await page.getByRole('link', { name: 'Book a viewing' }).waitFor()
  await page.context().close()
})

test('gallery: next, keyboard and full screen', async () => {
  const { page } = await open(`/showroom/${sampleVehicles[0].id}`)
  await page.getByRole('button', { name: 'Next photo' }).click()
  await page.getByText('2 / 3').first().waitFor()
  await page.keyboard.press('ArrowRight')
  await page.getByText('3 / 3').first().waitFor()
  await page.getByRole('button', { name: 'View photos full screen' }).click()
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.context().close()
})

test('contact form: validation, prefill and demo result', async () => {
  const { page } = await open('/contact')
  await page.getByRole('button', { name: 'Send message' }).click()
  await page.getByText('Please enter your full name.').waitFor()
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'contact-name')
  await page.getByLabel('Full name').fill('Sam Example')
  await page.getByLabel('Email').fill('sam@example.com')
  await page.getByLabel('Message').fill('I would like to see a car.')
  // "Book a visit" on the contact page itself picks the category and keeps what was typed.
  await page.getByRole('banner').getByRole('link', { name: 'Book a visit' }).click()
  await page.waitForFunction(() => (document.getElementById('contact-topic') as HTMLSelectElement).value === 'Book a viewing')
  assert.equal(await page.getByLabel('Full name').inputValue(), 'Sam Example')
  await page.getByRole('button', { name: 'Send message' }).click()
  await page.getByRole('heading', { name: 'Demo mode: message not sent' }).waitFor()
  await page.context().close()
})

test('configurator: options update the URL, the 3D model loads and the build reaches the contact form', async () => {
  const { page, problems } = await open('/configurator', 390)
  await page.getByText('Deep Blue').click()
  await page.waitForFunction(() => location.search.includes('paint=blue'))
  await page.getByRole('button', { name: 'Reset view' }).waitFor({ timeout: 30000 })
  // The car stays in view while options are changed.
  await page.evaluate(() => scrollTo(0, 400))
  assert.ok((await page.locator('canvas').boundingBox())!.y >= -1)
  await page.getByRole('button', { name: /Summary/ }).click()
  await page.getByRole('link', { name: 'Ask about this build' }).click()
  await page.getByText(/Custom build: .*Deep Blue/).waitFor()
  assert.deepEqual(problems, [])
  await page.context().close()
})
