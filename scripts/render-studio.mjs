// Renders the configurator car on a transparent background (homepage hero, paint swatches in public/images/studio/).
// Run `npm run dev` first, then: node scripts/render-studio.mjs <outBase> "<build query>" [widths JSON] [dev url]
// e.g. node scripts/render-studio.mjs public/images/studio/paint-red "paint=red&coat=metallic&view=side" "[1400,800]"
// The hero adds `lights=glow`: it also writes <outBase>-lights-<w>.webp, the lit headlights alone (transparent
// elsewhere) at the same scale as each car width, and prints where they sit on the car (heroCar.lights in images.ts).
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
const [outBase, query = '', widths = '[2000,1000]', dev = 'http://localhost:5173'] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] })
// Scale 2: a 9600x4800 drawing buffer, so the car's bounding box covers 3200px and more.
// Reduced motion: the scene settles at once (camera in place, lights fully off or on) instead of animating, which at this size runs only a few frames a second.
const page = await browser.newPage({ viewport: { width: 4800, height: 2400 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
page.on('pageerror', (e) => console.log('pageerror', e.message))
await page.goto(`${dev}/scripts/render-studio.html?${query}`)
await page.waitForFunction(() => window.READY, null, { timeout: 180000 })
const { out, full } = await page.evaluate((w) => window.SNAP(w), JSON.parse(widths))
await browser.close()
for (const [w, h, url] of out) {
  writeFileSync(`${outBase}-${w}.webp`, Buffer.from(url.split(',')[1], 'base64'))
  console.log(`${outBase}-${w}.webp`, w, 'x', h)
}
if (full) await lights(...full)

/** Keeps the lit render only where the lamps changed (strong differences, thin edge noise dropped, grown and feathered), plus a soft bloom. */
async function lights(offUrl, onUrl) {
  const read = (url) => sharp(Buffer.from(url.split(',')[1], 'base64')).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const [{ data: off, info }, { data: on }] = await Promise.all([read(offUrl), read(onUrl)])
  const { width: W, height: H } = info
  const mono = (buf) => sharp(buf, { raw: { width: W, height: H, channels: 1 } })
  const seed = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) {
    const k = i * 4
    if (off[k + 3] > 8 && Math.abs(on[k] - off[k]) + Math.abs(on[k + 1] - off[k + 1]) + Math.abs(on[k + 2] - off[k + 2]) > 120) seed[i] = 255
  }
  // Blur then threshold at half: lines a few pixels wide (anti-aliasing between the two frames) fall away.
  const solid = await mono(seed).blur(4).threshold(128).extractChannel(0).raw().toBuffer()
  const grown = await mono(solid).blur(W * 0.006).threshold(6).extractChannel(0).raw().toBuffer()
  const mask = await mono(grown).blur(W * 0.003).extractChannel(0).raw().toBuffer()
  // Bloom: the brightest lit pixels (DRL dots, projector cores) spread into a warm halo, as lamps do on camera.
  const hot = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) {
    const k = i * 4, lum = 0.2126 * on[k] + 0.7152 * on[k + 1] + 0.0722 * on[k + 2]
    if (solid[i] && lum > 190) hot[i] = Math.min(255, (lum - 190) * 4)
  }
  const [near, far] = await Promise.all([W * 0.003, W * 0.012].map((r) => mono(hot).blur(r).extractChannel(0).raw().toBuffer()))
  let x0 = W, y0 = H, x1 = 0, y1 = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = i * 4
    const lamp = (on[k + 3] / 255) * (mask[i] / 255), glow = Math.min(1, (near[i] * 2.2 + far[i] * 3) / 255)
    const a = glow + lamp * (1 - glow)
    if (a > 0) for (const [c, v] of [[0, 255], [1, 244], [2, 228]]) on[k + c] = Math.round((v * glow + on[k + c] * lamp * (1 - glow)) / a)
    on[k + 3] = Math.round(a * 255)
    if (on[k + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  }
  if (x1 < x0) throw new Error('no lit pixels found')
  const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }
  const lit = await sharp(on, { raw: { width: W, height: H, channels: 4 } }).extract(box).png().toBuffer()
  for (const [w] of out) {
    const k = w / W, lw = Math.round(box.width * k)
    await sharp(lit).resize(lw).webp({ quality: 88, alphaQuality: 90 }).toFile(`${outBase}-lights-${w}.webp`)
    console.log(`${outBase}-lights-${w}.webp`, lw, 'px wide')
  }
  const pct = (v) => +(v * 100).toFixed(3)
  console.log('lights:', JSON.stringify({ left: pct(x0 / W), top: pct(y0 / H), width: pct(box.width / W), height: pct(box.height / H) }))
}
