// Renders the configurator car on a transparent background (homepage hero, paint swatches in public/images/studio/).
// Run `npm run dev` first, then: node scripts/render-studio.mjs <outBase> "<build query>" [widths JSON] [dev url]
// e.g. node scripts/render-studio.mjs public/images/studio/paint-red "paint=red&coat=metallic&view=side" "[1400,800]"
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
const [outBase, query = '', widths = '[2000,1000]', dev = 'http://localhost:5173'] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] })
// Scale 2: a 9600x4800 drawing buffer, so the car's bounding box covers 3200px and more.
// Reduced motion: the scene settles at once (camera in place, headlights fully on) instead of animating, which at this size runs only a few frames a second.
const page = await browser.newPage({ viewport: { width: 4800, height: 2400 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
page.on('pageerror', (e) => console.log('pageerror', e.message))
await page.goto(`${dev}/scripts/render-studio.html?${query}`)
await page.waitForFunction(() => window.READY, null, { timeout: 180000 })
// Widths wider than the car's bounding box on the 4800px canvas are skipped (no upscaling).
for (const [w, h, url] of await page.evaluate((w) => window.SNAP(w), JSON.parse(widths))) {
  writeFileSync(`${outBase}-${w}.webp`, Buffer.from(url.split(',')[1], 'base64'))
  console.log(`${outBase}-${w}.webp`, w, 'x', h)
}
await browser.close()
