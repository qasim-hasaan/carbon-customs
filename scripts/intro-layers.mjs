// Turns the passes from scripts/render-intro.py into the opening titles' layers (public/images/intro/).
// Usage: node scripts/intro-layers.mjs <folder with off|led|beam|spill.png> [out folder]
// Every layer is light on black, the same size and alignment, and is added over the page with `mix-blend-mode: screen`,
// so there is no edge to see. The one rendered lamp is mirrored into the pair.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const [dir, out = 'public/images/intro'] = process.argv.slice(2)
const widths = [1280, 1920, 2880]
mkdirSync(out, { recursive: true })
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/** A pass as 8-bit RGB: left half mirrored onto the right, faded to pure black before every edge. */
async function pass(name) {
  const gain = name === 'beam' ? 1.12 : 1 // the projector's core to clean white
  const { data, info: { width: W, height: H } } = await sharp(join(dir, `${name}.png`)).removeAlpha().toColourspace('srgb').raw({ depth: 'uchar' }).toBuffer({ resolveWithObject: true })
  for (let y = 0; y < H; y++) {
    const v = y / H, fy = smooth(0, 0.08, v) * (1 - smooth(0.78, 0.86, v))
    for (let x = 0; x < W / 2; x++) {
      // Black between the two lamps, so they never join into a car's face. The metal around the lamp (spill) is only hinted at: it fades out in an ellipse around it.
      const f = fy * smooth(0, 0.03, x / W) * (1 - smooth(0.425, 0.49, x / W)) * (name === 'spill' ? 1 - smooth(0.45, 1, Math.hypot((x / W - 0.26) / 0.25, (v - 0.48) / 0.36)) : 1), l = (y * W + x) * 3, r = (y * W + W - 1 - x) * 3
      for (let c = 0; c < 3; c++) data[l + c] = data[r + c] = Math.min(255, Math.round(data[l + c] * f * gain))
    }
  }
  return { data, W, H }
}

const save = async (name, img) => {
  const { width } = await img.clone().metadata()
  const png = await img.png().toBuffer()
  for (const w of widths.filter((w) => w <= width)) await sharp(png).resize(w).webp({ quality: 92, smartSubsample: true }).toFile(join(out, `${name}-${w}.webp`))
}
const image = ({ data, W, H }) => sharp(data, { raw: { width: W, height: H, channels: 3 } })

for (const [from, to] of [['off', 'headlights-off'], ['beam', 'headlights-projectors'], ['spill', 'headlights-reflections']]) await save(to, image(await pass(from)))

// The running lights carry their own small bloom, so it wakes with them.
const leds = await image(await pass('led')).png().toBuffer()
const { width: W } = await sharp(leds).metadata()
await save('headlights-led', sharp(await sharp(leds).composite([{ input: await sharp(leds).blur(W * 0.008).linear(0.9, 0).png().toBuffer(), blend: 'screen' }]).png().toBuffer()))

// Bloom: the lit lamps scattered in the lens, a tight halo plus a wide faint one. All blur, so one small size does.
const beam = await pass('beam')
const base = await image(beam).resize(1280).png().toBuffer()
const blurred = (sigma, gain) => sharp(base).blur(sigma).linear(gain, 0).png().toBuffer()
const wide = await blurred(60, 1.9)
await sharp(await blurred(11, 0.8)).composite([{ input: wide, blend: 'screen' }]).webp({ quality: 82 }).toFile(join(out, 'headlights-glow-1280.webp'))
