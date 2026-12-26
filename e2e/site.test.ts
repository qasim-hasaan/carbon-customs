// Browser tests against the production build. Run with: npm run test:e2e
// Uses an installed browser: Edge by default, or set E2E_CHANNEL=chrome.
import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { crc32, deflateSync } from 'node:zlib'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium, type Browser, type BrowserContext, type Locator, type Page } from 'playwright-core'
import { preview, type PreviewServer } from 'vite'
import { devAdmin } from '../server/local.ts'
import { sampleVehicles } from '../src/data/vehicles.ts'

const routes = ['/', '/showroom', `/showroom/${sampleVehicles[0].id}`, '/configurator', '/services', '/workshop', '/about', '/team', '/contact', '/book', '/custom-build', '/faq', '/policies', '/privacy', '/terms', '/credits', '/no-such-page']

let server: PreviewServer
let browser: Browser
let base: string
// Every context a test opens, closed after it: a test that fails midway must not leave a page running (a 3D page left
// rendering starves every test after it).
const contexts = new Set<BrowserContext>()

before(async () => {
  // A fresh in-memory database for every run (see localApi in vite.config.ts).
  process.env.LOCAL_DB_DIR = 'memory://'
  process.env.QUIET_LOGS = '1'
  server = await preview({ preview: { port: 4390 }, logLevel: 'error' })
  base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge' })
})
afterEach(async () => {
  await Promise.all([...contexts].map((c) => c.close()))
  contexts.clear()
})
after(async () => {
  await browser?.close()
  await server?.close()
})

/** Waits for a locator to match exactly n elements (results arrive from the API). */
async function waitForCount(locator: Locator, n: number) {
  for (let i = 0; i < 50 && (await locator.count()) !== n; i++) await new Promise((r) => setTimeout(r, 100))
  assert.equal(await locator.count(), n)
}

/**
 * Resizes the viewport and waits for a rendered frame: right after the resize, Chrome can still apply the previous
 * width's media queries, and for up to a few hundred ms keeps vw-based font sizes at the old width. A probe sized in
 * vw says when viewport units have caught up.
 */
async function resize(page: Page, width: number, height = 900) {
  await page.evaluate(() => {
    if (document.getElementById('vw-probe')) return
    const probe = Object.assign(document.createElement('i'), { id: 'vw-probe' })
    probe.style.cssText = 'position:fixed;font-size:10vw;visibility:hidden'
    document.body.append(probe)
  })
  await page.setViewportSize({ width, height })
  await page.waitForFunction((w) => parseFloat(getComputedStyle(document.getElementById('vw-probe')!).fontSize) === w / 10, width)
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
}

/** Opens a page with reduced motion (so nothing is mid-animation) and fails the test on page errors or broken requests. */
async function open(path: string, width = 1440, prepare?: (p: Page) => Promise<unknown>) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  contexts.add(context)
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
      await resize(page, width)
      const { overflow, detail } = await page.evaluate(() => {
        const root = document.documentElement
        const overflow = root.scrollWidth - root.clientWidth
        if (overflow <= 0) return { overflow, detail: '' }
        // Name the innermost elements that stick out, so a failure says what to fix.
        const wide = [...document.body.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > root.clientWidth + 0.5)
        const innermost = wide.filter((e) => !wide.some((o) => o !== e && e.contains(o))).slice(0, 3)
        return { overflow, detail: innermost.map((e) => { const r = e.getBoundingClientRect(); return `<${e.tagName.toLowerCase()} class="${String(e.getAttribute('class')).slice(0, 60)}"> "${(e.textContent ?? '').trim().slice(0, 40)}" x ${Math.round(r.left)}-${Math.round(r.right)}, font ${getComputedStyle(e).fontSize}` }).join('; ') + ` | fonts ${document.fonts.status}` }
      })
      assert.ok(overflow <= 0, `horizontal overflow of ${overflow}px at ${width}px: ${detail}`)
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

test('services: a #service link opens its row', async () => {
  const { page } = await open('/services#ecu-tuning')
  await page.locator('details#ecu-tuning[open]').waitFor({ timeout: 5000 })
  // Same page, new hash: the footer links services too.
  await page.locator('footer a[href="/services#wrap-ppf"]').click()
  await page.locator('details#wrap-ppf[open]').waitFor({ timeout: 5000 })
  await page.waitForFunction(() => {
    const top = document.getElementById('wrap-ppf')!.getBoundingClientRect().top
    return top > -5 && top < innerHeight / 2
  }, undefined, { timeout: 5000 })
  await page.context().close()
})

test('headlines do not repeat themselves', async () => {
  const seen = new Map<string, string>()
  for (const path of routes) {
    const { page } = await open(path)
    await page.waitForLoadState('networkidle')
    for (const level of ['h1', 'h2'] as const) {
      for (const raw of await page.locator(`main ${level}`).allInnerTexts()) {
        const text = raw.replace(/\s+/g, ' ').trim()
        assert.doesNotMatch(text, /\bvision\b|one roof|one building|premium|curated/i, `${path} ${level}: ${text}`)
        if (/obsession/i.test(text)) assert.ok(path === '/' && level === 'h1', `"${text}" is a ${level} on ${path}; only the home h1 says obsession`)
        if (level !== 'h2') continue
        const key = text.toLowerCase()
        assert.ok(!seen.has(key), `"${text}" on ${path} repeats ${seen.get(key)}`)
        seen.set(key, path)
      }
    }
    await page.context().close()
  }
})

test('book: each service line ends in one period', async () => {
  const { page } = await open('/book')
  await page.getByRole('group', { name: /What do you need/ }).waitFor()
  assert.doesNotMatch(await page.locator('main').innerText(), /[^.]\.\.(?!\.)/)
  await page.context().close()
})

test('credits: every external photo names its author, source and license', async () => {
  const { page } = await open('/credits')
  for (const id of ['vehicles']) {
    const items = page.locator(`#${id} li`)
    await items.first().waitFor()
    for (const li of await items.all()) {
      const text = (await li.innerText()).replace(/\s+/g, ' ')
      assert.match(text, / by \S.*, (CC|Public domain)/, text)
      assert.ok(await li.locator('a[href^="https://"]').count() >= 1, `no source link: ${text}`)
    }
  }
  await page.context().close()
})

test('pages carry no photo captions or credit lines', async () => {
  // Credits live on /credits; the legal pages may name photos when they explain the site.
  const banned = [/Representative photo/i, /Illustrative/i, /Photo: /, /Concept render/i, /Concept profiles/i, /not the concept facility/i]
  for (const path of routes.filter((p) => !['/credits', '/privacy', '/terms', '/policies'].includes(p))) {
    const { page } = await open(path)
    await page.waitForLoadState('networkidle')
    const text = await page.evaluate(() => document.body.innerText)
    for (const re of banned) assert.doesNotMatch(text, re, `${path} still says ${re}`)
    await page.context().close()
  }
})

test('navigation moves focus to the new page and updates the title', async () => {
  const { page } = await open('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Showroom' }).click()
  await page.waitForFunction(() => document.title.startsWith('Vehicle Inventory'))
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

test('menu fits one screen without scrolling, with full-size links, and closes with Escape', async () => {
  const { page } = await open('/', 390)
  await page.getByRole('button', { name: 'Open menu' }).click()
  const nav = page.getByRole('navigation', { name: 'Mobile' })
  for (const [w, h] of [[360, 640], [740, 360], [1024, 600], [1440, 900]]) {
    await resize(page, w, h)
    const dialog = page.getByRole('dialog', { name: 'Site menu' })
    assert.ok(await dialog.evaluate((d) => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth), `menu scrolls at ${w}x${h}`)
    for (const link of await nav.getByRole('link').all()) {
      const box = (await link.boundingBox())!
      assert.ok(box.y >= 0 && box.y + box.height <= h && box.x + box.width <= w, `${await link.textContent()} is off screen at ${w}x${h}`)
      assert.ok(box.height >= 44, `${await link.textContent()} is a small target at ${w}x${h}`)
    }
  }
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Open menu' }).waitFor()
  await page.context().close()
})

test('the homepage paint studio fits one frame with the side and top views, the finish choices and the studio link', async () => {
  const { page } = await open('/')
  // The vehicles above load from the API and push this section down: measure only once they are in.
  await page.getByRole('region', { name: 'Featured vehicles' }).waitFor()
  const studio = page.getByRole('region', { name: /Choose the finish/ })
  // The chips are decorative (alt=""), so the only images are the two views.
  const views = studio.getByRole('img')
  const studioLink = studio.getByRole('link', { name: 'Open in the 3D studio' })
  const choices = studio.getByRole('group', { name: 'Finish' }).getByRole('button')
  assert.deepEqual(await choices.allTextContents(), ['Factory', 'Verde 27', 'Alpine Arc', 'Nero Filo', 'Riviera'])
  await page.evaluate(() => document.fonts.ready)

  for (const [w, h] of [[1851, 935], [1366, 768], [1024, 600], [740, 360], [390, 844], [360, 640]]) {
    await resize(page, w, h)
    await studio.evaluate((section) => {
      const headerHeight = document.querySelector('header')!.getBoundingClientRect().height
      window.scrollBy(0, section.getBoundingClientRect().top - headerHeight)
    })
    assert.equal(await views.count(), 2)
    await views.evaluateAll((imgs: HTMLImageElement[]) => Promise.all(imgs.map((img) => img.decode())))
    const sectionBox = (await studio.boundingBox())!
    assert.ok(sectionBox.y + sectionBox.height <= h + 1, `studio is taller than the frame at ${w}x${h}`)
    const [side, top] = await Promise.all((await views.all()).map(async (v) => (await v.boundingBox())!))
    const link = (await studioLink.boundingBox())!
    // Side view first: left of the top view, or above it when stacked. Phones keep one width (one scale);
    // desktop runs the side view larger on the left.
    const [sideWidth, topWidth] = await views.evaluateAll((imgs: HTMLImageElement[]) => imgs.map((img) => img.offsetWidth))
    const desktop = w >= 1024 && h > 500 && w > h
    assert.ok(side.x + side.width <= top.x + 1 || side.y + side.height <= top.y + 1, `the side view is not first at ${w}x${h}`)
    assert.ok(desktop ? sideWidth > topWidth : Math.abs(topWidth - sideWidth) <= 1, `views are not laid out as designed at ${w}x${h}`)
    assert.ok(Math.max(top.y + top.height, side.y + side.height) <= link.y, `a view overlaps the studio link at ${w}x${h}`)
    for (const control of [...await views.all(), ...await choices.all(), studioLink]) {
      const box = (await control.boundingBox())!
      assert.ok(box.x >= 0 && box.x + box.width <= w && box.y >= 0 && box.y + box.height <= h, `studio control is off screen at ${w}x${h}`)
    }
  }

  const link = async () => Object.fromEntries(new URL((await studioLink.getAttribute('href'))!, base).searchParams)
  assert.deepEqual([(await link()).livery, (await link()).paint], ['none', 'red'])
  // A livery swaps both views together, and the studio link carries it with its paint and trim; Factory goes back.
  await studio.getByRole('button', { name: 'Verde 27' }).click()
  await studio.getByRole('img', { name: /from the side, Verde 27 livery/ }).waitFor()
  await studio.getByRole('img', { name: /from above, Verde 27 livery/ }).waitFor()
  assert.equal(await studio.getByRole('button', { name: 'Verde 27' }).getAttribute('aria-pressed'), 'true')
  assert.deepEqual((({ livery, paint, coat, wheels, interior }) => [livery, paint, coat, wheels, interior])(await link()), ['verde-27', 'green', 'gloss', 'bronze', 'tan'])
  await studio.getByRole('button', { name: 'Factory' }).click()
  await studio.getByRole('img', { name: /from the side, Racing Red/ }).waitFor()
  assert.deepEqual([(await link()).livery, (await link()).paint], ['none', 'red'])
  await page.context().close()
})

test('showroom filters, empty state and reset', async () => {
  const { page } = await open('/showroom')
  const cards = page.locator('main article')
  // Every vehicle is in the grid (the sample fits one page), and the heading stays on one line.
  await waitForCount(cards, sampleVehicles.length)
  for (const w of [1440, 1024, 768, 390, 320]) {
    await resize(page, w)
    assert.equal(await page.locator('h1').evaluate((h) => h.getClientRects().length === 1 && h.scrollWidth <= h.clientWidth + 1 && h.getBoundingClientRect().height < parseFloat(getComputedStyle(h).fontSize) * 1.5), true, `The collection wraps or overflows at ${w}px`)
  }
  await resize(page, 1440)
  await page.getByRole('button', { name: 'SUVs' }).click()
  await page.getByLabel('Make').selectOption('Porsche')
  await waitForCount(cards, 1)
  assert.match(page.url(), /type=suv&make=Porsche/)
  await page.getByLabel('Search').fill('tractor')
  await page.getByRole('heading', { name: 'No vehicles match' }).waitFor()
  await page.getByRole('button', { name: 'Reset filters' }).click()
  await waitForCount(cards, sampleVehicles.length)
  // Back from a vehicle returns to the same place in the list.
  await cards.last().scrollIntoViewIfNeeded()
  const y = await page.evaluate(() => scrollY)
  assert.ok(y > 300)
  await cards.last().click()
  await page.waitForURL(/\/showroom\/.+/)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.goBack()
  await waitForCount(cards, sampleVehicles.length)
  await page.waitForFunction((y) => Math.abs(scrollY - y) < 3, y)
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
  // The breadcrumb names the showroom tab it links to.
  await page.goto(`${page.url().replace(/\/showroom\/.*/, '')}/showroom/hyundai-ioniq-5-n-2025`)
  await page.getByRole('link', { name: 'Hatchbacks', exact: true }).waitFor()
  await page.context().close()
})

test('contact form: validation, prefill and a stored inquiry', async () => {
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
  await page.getByRole('heading', { name: 'Message received' }).waitFor()
  await page.getByText(/INQ-[A-Z0-9]{8}/).waitFor()
  await page.context().close()
})

test('configurator: options update the URL, the 3D model loads and the build reaches the request form', async () => {
  const { page, problems } = await open('/configurator', 390)
  // A livery brings its paint in the same step; a plain paint takes the livery off again.
  await page.locator('label').filter({ hasText: 'Verde 27' }).click()
  await page.waitForFunction(() => new URLSearchParams(location.search).get('livery') === 'verde-27' && new URLSearchParams(location.search).get('paint') === 'green')
  await page.getByTitle('Deep Blue').click()
  await page.waitForFunction(() => location.search.includes('paint=blue') && !location.search.includes('livery'))
  await page.getByRole('button', { name: 'Reset view' }).waitFor({ timeout: 30000 })
  // Vehicle controls: toggles report their state, the horn sounds while held, reset leaves the build alone, and none
  // of them moves the camera.
  const controls = page.getByRole('group', { name: 'Vehicle controls' })
  const pressed = (name: string) => controls.getByRole('button', { name, exact: true }).getAttribute('aria-pressed')
  const states = async () => [await pressed('Headlights'), await pressed('Doors'), await pressed('Bonnet')]
  assert.deepEqual(await states(), ['false', 'false', 'false'])
  // The canvas alone: the buttons over it change look on hover and focus.
  const view = () => page.locator('canvas').screenshot({ mask: [page.locator('canvas ~ *')] })
  const before = await view()
  for (const name of ['Headlights', 'Doors', 'Bonnet']) await controls.getByRole('button', { name, exact: true }).click()
  assert.deepEqual(await states(), ['true', 'true', 'true'])
  await controls.getByRole('button', { name: /^Horn/ }).focus()
  await page.keyboard.down(' ')
  await page.keyboard.up(' ')
  await page.getByRole('button', { name: 'Reset vehicle controls' }).click()
  assert.deepEqual(await states(), ['false', 'false', 'false'])
  // Reduced motion: parts snap and the camera never moved, so the view is back to exactly where it started.
  assert.ok(before.equals(await view()))
  assert.ok(new URL(page.url()).searchParams.get('paint') === 'blue')
  // The car stays in view while options are changed.
  await page.evaluate(() => scrollTo(0, 400))
  assert.ok((await page.locator('canvas').boundingBox())!.y >= -1)
  // Back to the top, where the tabs sit below the sticky preview instead of under it.
  await page.evaluate(() => scrollTo(0, 0))
  await page.getByRole('button', { name: /Summary/ }).click()
  await page.getByRole('link', { name: 'Ask about this build' }).click()
  await page.getByText(/Custom build: .*Deep Blue/).waitFor()
  assert.deepEqual(problems, [])
  await page.context().close()
})

test('configurator: a failed 3D view keeps the still, says why, and Retry brings the model back', async () => {
  const model = /\.glb$/
  const { page, problems } = await open('/configurator', 1440, (p) => p.route(model, (r) => r.abort()))
  const stage = page.getByRole('region', { name: '3D preview' })
  const still = stage.locator('picture img')
  const cameraButton = page.getByRole('button', { name: 'Front 3/4' })
  await stage.getByRole('button', { name: /Explore in 3D/ }).click()
  await stage.getByText('The 3D model could not be downloaded.').waitFor({ timeout: 30000 })
  assert.ok(await still.isVisible())
  assert.ok(await cameraButton.isDisabled(), 'camera views are off while there is no model')
  // A build other than the still's is flagged.
  await page.getByTitle('Deep Blue').click()
  await stage.getByText(/Reference view/).waitFor()
  await stage.getByText('Deep Blue, metallic').waitFor()
  await page.unroute(model)
  await stage.getByRole('button', { name: 'Retry' }).click()
  await stage.getByRole('button', { name: 'Reset view' }).waitFor({ timeout: 30000 })
  assert.ok(await cameraButton.isEnabled())
  assert.equal(await stage.getByText(/Reference view/).count(), 0)
  // The graphics driver drops the context: the still comes back with a Retry, which builds a fresh viewer.
  await stage.locator('canvas').evaluate((c) => (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await stage.getByText(/graphics card reset/).waitFor()
  await stage.getByRole('button', { name: 'Retry' }).click()
  await stage.getByRole('button', { name: 'Reset view' }).waitFor({ timeout: 30000 })
  // The aborted download is logged by the browser; nothing else may be.
  assert.deepEqual(problems.filter((p) => !/net::ERR_FAILED/.test(p)), [])
  await page.context().close()

  // No WebGL at all: a reason, no Retry, and no 3D-only controls.
  const noGl = await open('/configurator', 390, (p) => p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : get.call(this, type as '2d', ...(rest as []))
    } as typeof get
  }))
  const noGlStage = noGl.page.getByRole('region', { name: '3D preview' })
  await noGlStage.getByRole('button', { name: /Explore in 3D/ }).click()
  await noGlStage.getByText(/WebGL turned off/).waitFor()
  assert.equal(await noGlStage.getByRole('button', { name: 'Retry' }).count(), 0)
  assert.ok(await noGl.page.getByRole('button', { name: 'Front 3/4' }).isDisabled())
  assert.ok(await noGlStage.locator('picture img').isVisible())
  assert.deepEqual(noGl.problems, [])
  await noGl.page.context().close()
})

test('with motion: smooth scroll reveals sections, the assembly advances and reverses and films play, all without errors', async () => {
  // Every other test runs with reduced motion; this one runs the GSAP/Lenis path a visitor normally gets.
  const { page, problems } = await open('/', 1440, (p) => p.context().addInitScript(() => sessionStorage.setItem('cc-intro-seen', '1')))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await page.locator('h1').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('motion')))
  await page.mouse.move(700, 450)
  const scrollTo = async (selector: string) => {
    const y = await page.locator(selector).evaluate((e) => e.getBoundingClientRect().top + scrollY)
    for (let i = 0; i < 60 && Math.abs(y - (await page.evaluate(() => scrollY))) > 40; i++) {
      await page.mouse.wheel(0, Math.sign(y - (await page.evaluate(() => scrollY))) * 600)
      await page.waitForTimeout(80)
    }
  }
  const chapter = page.locator('.cc-machine')
  const pin = chapter.locator('.cc-pin')
  await scrollTo('#layers-title')
  await page.waitForSelector('.cc-machine:is([data-view="live"],[data-view="still"])', { timeout: 60000 })
  // Let the wheel's smooth scroll come to rest first (Lenis keeps easing below a pixel), or it undoes an instant jump.
  await page.waitForFunction(() => !document.documentElement.classList.contains('lenis-scrolling'))
  const seek = async (p: number) => {
    await chapter.evaluate((el, progress) => {
      const h = el.querySelector<HTMLElement>('.cc-pin')!.offsetHeight
      window.scrollTo(0, scrollY + el.getBoundingClientRect().top + progress * (el.getBoundingClientRect().height - h))
    }, p)
    await page.waitForFunction((progress) => Math.abs(Number(document.querySelector<HTMLElement>('.cc-pin')?.dataset.progress) - progress) < .008, p)
  }
  for (const [p, name] of [[.02,'Fitment'],[.28,'Wheels & Brakes'],[.48,'Carbon Trim'],[.67,'Paint & Finish'],[.99,'Your Build'],[.67,'Paint & Finish'],[.28,'Wheels & Brakes'],[.01,'Fitment']] as const) {
    await seek(p)
    await chapter.getByRole('heading', { name: new RegExp(name) }).waitFor()
    const rect = (await pin.boundingBox())!
    assert.ok(Math.abs(rect.y) < 2 && Math.abs(rect.height - page.viewportSize()!.height) < 2)
  }
  await page.getByRole('tab', { name: 'Wheels & Brakes' }).click()
  await chapter.getByRole('heading', { name: /Wheels & Brakes/ }).waitFor()
  await page.keyboard.press('End')
  await chapter.getByRole('link', { name: /Build yours/ }).waitFor()
  // End scrolls smoothly to the last stage's focus; let it land before moving on.
  await page.waitForFunction(() => Math.abs(Number(document.querySelector<HTMLElement>('.cc-pin')?.dataset.progress) - .98) < .008)
  // A new finish is painted over the old one, then the old pair leaves.
  await scrollTo('#studio-title')
  const studio = page.getByRole('region', { name: /Choose the finish/ })
  await studio.getByRole('button', { name: 'Verde 27' }).click()
  await studio.locator('.finish-old').first().waitFor({ state: 'attached' })
  await studio.locator('.finish-old').first().waitFor({ state: 'detached' })
  await studio.getByRole('img', { name: /from the side, Verde 27 livery/ }).waitFor()
  assert.equal(await studio.locator('.finish-view img').count(), 2)
  await scrollTo('#inside-title')
  await page.waitForFunction(() => [...document.querySelectorAll('[aria-labelledby="inside-title"] [data-reveal]')].some((e) => e.hasAttribute('data-in')))
  await scrollTo('[aria-label="In the bays"]')
  await page.waitForFunction(() => [...document.querySelectorAll('video')].some((v) => !v.paused))
  // No visible control: the frame itself pauses the film (WCAG 2.2.2).
  const film = page.locator('[aria-label="In the bays"] li').first()
  await film.getByRole('button', { name: /^Pause film/ }).click()
  await film.getByRole('button', { name: /^Play film/ }).waitFor()
  assert.equal(await film.locator('video').evaluate((v: HTMLVideoElement) => v.paused), true)
  assert.deepEqual(problems, [])
  await page.context().close()
})

test('opening titles: play once per session over an inert page, and skip or drop out cleanly', async () => {
  const visit = async (prepare?: (p: Page) => Promise<unknown>) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
    contexts.add(context)
    const page = await context.newPage()
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()))
    await prepare?.(page)
    await page.goto(base)
    return { page, problems, titles: page.locator('.intro-curtain') }
  }
  const inert = (page: Page) => page.evaluate(() => document.getElementById('root')!.inert)

  // Played to the end. The page beneath takes no focus and no scrolling until the titles are gone.
  const full = await visit()
  await full.titles.waitFor()
  assert.equal(await inert(full.page), true)
  await full.page.mouse.move(700, 450)
  await full.page.mouse.wheel(0, 600)
  await full.titles.waitFor({ state: 'detached', timeout: 6000 })
  assert.equal(await inert(full.page), false)
  assert.equal(await full.page.evaluate(() => scrollY), 0)
  await full.page.mouse.wheel(0, 600)
  await full.page.waitForFunction(() => scrollY > 100)
  // Leaving and coming back does not replay it.
  await full.page.evaluate(() => scrollTo(0, 0))
  await full.page.getByRole('navigation').getByRole('link', { name: 'Showroom' }).first().click()
  await full.page.waitForURL('**/showroom')
  await full.page.goBack()
  await full.page.locator('#hero-title').waitFor()
  assert.equal(await full.titles.count(), 0)
  assert.deepEqual(full.problems, [])

  const skipped = await visit()
  await skipped.titles.waitFor()
  await skipped.page.keyboard.press('Escape')
  await skipped.titles.waitFor({ state: 'detached', timeout: 1000 })
  assert.equal(await inert(skipped.page), false)

  // A missing layer drops the titles rather than playing them half-lit.
  const broken = await visit((p) => p.route(/images\/intro/, (r) => r.abort()))
  await broken.page.locator('#hero-title').waitFor()
  await broken.titles.waitFor({ state: 'detached', timeout: 1500 })
  assert.equal(await inert(broken.page), false)
})

test('wheel cursor: follows the mouse, keeps turning, lets clicks through and gives way to fields', async () => {
  const { page, problems } = await open('/contact')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const wheel = page.locator('.wheel-cursor')
  const spin = () => wheel.evaluate((e) => parseFloat((e as HTMLElement).style.getPropertyValue('--spin')))
  const heading = (await page.locator('h1').boundingBox())!
  const [x, y] = [Math.round(heading.x + 20), Math.round(heading.y + 10)]
  // The wheel mounts once motion is allowed; its listeners attach just after its images load.
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('.wheel-cursor img')].filter((i) => i.complete).length === 3)
  await page.waitForTimeout(100)
  await page.mouse.move(x - 5, y)
  await page.mouse.move(x, y)
  await page.waitForFunction(() => document.documentElement.classList.contains('has-wheel-cursor'))
  assert.equal(await wheel.evaluate((e) => (e as HTMLElement).style.transform), `translate3d(${x}px, ${y}px, 0px)`)
  const a = await spin()
  await page.waitForTimeout(400)
  assert.notEqual(await spin(), a, 'turns while the mouse is still')
  assert.equal(await wheel.locator('img').nth(1).evaluate((e) => getComputedStyle(e).rotate), 'none', 'the caliper stays still')
  assert.equal(await page.evaluate(([px, py]) => !!document.elementFromPoint(px, py)?.closest('.wheel-cursor'), [x, y]), false, 'never the click target')
  const field = (await page.locator('#contact-name').boundingBox())!
  await page.mouse.move(field.x + 20, field.y + field.height / 2)
  await page.waitForFunction(() => !document.documentElement.classList.contains('has-wheel-cursor'))
  assert.equal(await wheel.evaluate((e) => e.hasAttribute('data-visible')), false)
  const link = (await page.getByRole('navigation').getByRole('link', { name: 'Showroom' }).first().boundingBox())!
  await page.mouse.move(link.x + link.width / 2, link.y + link.height / 2)
  await page.waitForFunction(() => document.querySelector('.wheel-cursor')!.hasAttribute('data-hover'))
  assert.deepEqual(problems, [])
  await page.context().close()
})

test('booking: choose services and a free time; the result says it is not confirmed yet', async () => {
  const { page, problems } = await open('/book?service=maintenance', 390)
  assert.ok(await page.getByLabel(/General Maintenance/).isChecked(), 'service from the link is preselected')
  await page.getByRole('button', { name: 'Request booking' }).click()
  await page.getByText('Enter the make.').waitFor()
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'book-make')
  await page.getByLabel('Make').fill('Porsche')
  await page.getByLabel('Model').fill('911 Carrera')
  // The next weekday inside the booking window.
  const date = await page.getByLabel('Drop-off date').getAttribute('min')
  let d = new Date(`${date}T12:00:00Z`)
  while ([0, 6].includes(d.getUTCDay())) d = new Date(d.getTime() + 86400000)
  await page.getByLabel('Drop-off date').fill(d.toISOString().slice(0, 10))
  await page.getByText('9 AM', { exact: true }).click()
  assert.ok(await page.getByRole('radio', { name: '9 AM, 3 bays free' }).isChecked())
  await page.getByLabel('Full name').fill('Sam Example')
  await page.getByLabel('Email').fill('sam@example.com')
  await page.getByRole('button', { name: 'Request booking' }).click()
  await page.getByRole('heading', { name: 'Booking request received' }).waitFor()
  await page.getByText('not confirmed yet').waitFor()
  assert.deepEqual(problems, [])
  await page.context().close()
})

test('custom build: categories, a reference photo and a stored request', async () => {
  const { page, problems } = await open('/custom-build')
  await page.getByLabel('Exhaust systems').check()
  await page.getByLabel('Make').fill('BMW')
  await page.getByLabel('Model').fill('M3')
  await page.getByLabel('Budget').selectOption('15k_30k')
  await page.getByLabel('Describe the build').fill('Valved exhaust and a stage 1 tune for road use.')
  // A real PNG: the browser re-encodes it, the server checks its bytes.
  await page.locator('#cb-photos').setInputFiles({ name: 'ref.png', mimeType: 'image/png', buffer: grayPng(8, 8) })
  await page.getByRole('img', { name: 'Reference photo 1' }).waitFor()
  await page.getByLabel('Full name').fill('Rae Builder')
  await page.getByLabel('Email').fill('rae@example.com')
  await page.getByRole('button', { name: 'Send request' }).click()
  await page.getByRole('heading', { name: 'Build request received' }).waitFor()
  await page.getByText(/CB-[A-Z0-9]{8}/).waitFor()
  assert.deepEqual(problems, [])
  await page.context().close()
})

async function signIn(page: Page) {
  await page.getByLabel('Email').fill(devAdmin.email)
  await page.getByLabel('Password').fill(devAdmin.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByRole('heading', { name: 'Staff sign in' }).waitFor({ state: 'detached' })
}

async function axe(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()
  assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), [], label)
}

test('admin: visitors get the sign-in form and the API refuses them', async () => {
  const { page, problems } = await open('/admin/customers')
  await page.getByRole('heading', { name: 'Staff sign in' }).waitFor()
  await axe(page, 'sign-in page')
  const status = await page.evaluate(() => fetch('/api/admin/customers').then((r) => r.status))
  assert.equal(status, 401)
  await page.getByLabel('Email').fill(devAdmin.email)
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByText(/Email or password is incorrect/).waitFor()
  // The 401s above are expected here.
  assert.ok(problems.every((p) => p.includes('401') || p.includes('Unauthorized')), problems.join('\n'))
  await page.context().close()
})

test('admin: a price change in the inventory reaches the showroom', async () => {
  const v = sampleVehicles[1]
  const { page, problems } = await open('/admin/vehicles/' + v.id)
  await signIn(page)
  await page.getByLabel('Price (USD) *').fill('199999')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByText('Saved.', { exact: false }).waitFor()
  await page.goto(base + '/showroom/' + v.id)
  await page.getByText('$199,999').first().waitFor()
  assert.deepEqual(problems.filter((p) => !p.includes('401')), [])
  await page.context().close()
})

test('admin: the booking request can be confirmed, and every admin page passes axe', async () => {
  const { page, problems } = await open('/admin/appointments')
  // A booking of its own, through the public API, so this test does not depend on the others.
  await page.evaluate(async () => {
    for (let i = 1; i < 30; i++) {
      const date = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10)
      const { data } = await (await fetch(`/api/availability?date=${date}`)).json()
      const slot = data.slots.find((s: { remaining: number }) => s.remaining > 0)
      if (!slot) continue
      const body = { serviceIds: ['maintenance'], vehicle: { make: 'Audi', model: 'RS 6' }, date, time: slot.time, name: 'Casey Confirm', email: 'casey@example.com' }
      const res = await fetch('/api/appointments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (res.status !== 201) throw new Error(`booking failed: ${res.status}`)
      return
    }
  })
  await page.reload()
  await signIn(page)
  const row = page.getByRole('row', { name: /Casey Confirm/ })
  await row.getByRole('button', { name: /Manage/ }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await row.getByText('Confirmed').waitFor()
  await axe(page, 'bookings')
  for (const path of ['/admin', '/admin/inquiries', '/admin/custom-builds', '/admin/customers', '/admin/vehicles', '/admin/services', '/admin/content', '/admin/staff', '/admin/notifications', '/admin/audit', '/admin/account']) {
    await page.goto(base + path)
    await page.locator('main h1').waitFor()
    await page.locator('[role=status]:has-text("Loading")').waitFor({ state: 'detached' })
    for (const width of [390, 1440]) {
      await resize(page, width)
      await axe(page, `${path} at ${width}px`)
    }
  }
  // Detail screens: a customer record and a vehicle editor.
  await page.goto(base + '/admin/customers?q=casey')
  await page.getByRole('link', { name: 'Casey Confirm' }).click()
  await page.getByRole('heading', { name: 'History' }).waitFor()
  await axe(page, 'customer record')
  await page.goto(base + '/admin/vehicles/' + sampleVehicles[0].id)
  await page.getByRole('heading', { name: 'Photos' }).waitFor()
  await axe(page, 'vehicle editor')
  await page.goto(base + '/admin/notifications')
  await page.getByRole('cell', { name: /Your booking is confirmed/ }).waitFor()
  assert.deepEqual(problems.filter((p) => !p.includes('401')), [])
  await page.context().close()
})

/** A valid gray RGB PNG, built here so the test needs no fixture file. */
function grayPng(w: number, h: number) {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(8 + data.length + 4)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), 8 + data.length)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(w, 0)
  header.writeUInt32BE(h, 4)
  header[8] = 8 // bit depth
  header[9] = 2 // RGB
  const rows = Buffer.alloc((w * 3 + 1) * h, 0x80)
  for (let y = 0; y < h; y++) rows[y * (w * 3 + 1)] = 0 // filter: none
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}
