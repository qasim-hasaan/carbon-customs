// Still posters of the live configurator (shown until the visitor loads the 3D model).
// Run `npm run dev` first, then: node scripts/render-poster.mjs [dev url]
// Writes public/images/configurator-poster-{960,1600,2560}.webp (16:9, desktop) and
// configurator-poster-mobile-{720,1080}.webp (the near-square phone frame).
import { chromium } from 'playwright-core'
import sharp from 'sharp'
const dev = process.argv[2] ?? 'http://localhost:5173'
const shots = [
  { name: 'configurator-poster', viewport: { width: 1920, height: 1080 }, widths: [2560, 1600, 960] },
  { name: 'configurator-poster-mobile', viewport: { width: 540, height: 1169 }, widths: [1080, 720] },
]
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] })
for (const s of shots) {
  const page = await browser.newPage({ viewport: s.viewport, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  await page.goto(`${dev}/configurator`)
  await page.getByRole('button', { name: /Explore in 3D/ }).click()
  const canvas = page.locator('canvas[aria-label^="3D model"]')
  await canvas.and(page.locator('.opacity-100')).waitFor({ timeout: 120000 })
  // The poster fills the preview before the model loads, when the camera and vehicle strips below it are not there yet.
  await page.locator('section[aria-label="3D preview"] > .swap-in').evaluateAll((els) => { for (const el of els) el.style.display = 'none' })
  await page.waitForTimeout(4000)
  // Only the canvas pixels: hide the viewer's controls that sit on top of it. At scale 2 the screenshot matches the drawing buffer.
  await canvas.evaluate((c) => { for (const el of c.parentElement.parentElement.querySelectorAll('*')) if (el !== c && !el.contains(c)) el.style.visibility = 'hidden' })
  const buf = await canvas.screenshot()
  const { width, height } = await sharp(buf).metadata()
  for (const w of s.widths.filter((w) => w <= width)) {
    await sharp(buf).resize(w).webp({ quality: 84 }).toFile(`public/images/${s.name}-${w}.webp`)
    console.log(`${s.name}-${w}.webp from ${width}x${height}`)
  }
  await page.close()
}
await browser.close()
