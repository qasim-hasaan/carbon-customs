// Splits the headlight art into the opening titles' light layers (public/images/intro/). Usage: node scripts/intro-layers.mjs
// scripts/intro-headlight.png is the left lamp of the owner's design, enlarged 4x with its edges tightened, on pure black.
// Every layer is light on black, the same 2:1 frame and alignment, and is added over the page with `mix-blend-mode:
// screen`, so there is no edge to see. The right lamp is the left one mirrored.
import sharp from 'sharp'

const OUT = 'public/images/intro'
const widths = [1280, 1920, 2880]
const [W, H] = [2880, 1440]
/** The art's box in the frame, and the art's own drawing units (all shapes below are in them). */
const BOX = { left: Math.round(W * 0.0828), top: Math.round(H * 0.2927), width: 840, height: 600 }
const UNITS = [1400, 1000]

/** The LED outline: loose shapes around it, narrowed to the bright pixels inside. */
const LED = [
  '235,228 330,258 430,296 530,322 1190,503 1208,552 1120,534 330,322 243,264',
  '248,298 342,333 402,548 470,603 1015,698 1100,648 1272,688 1288,744 1120,728 1030,764 400,634 338,592',
  '1172,546 1212,550 1266,656 1235,666',
]
/** The projector lenses: center and radius. */
const LENSES = [[522, 478, 84], [915, 547, 74]]

const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${BOX.width}" height="${BOX.height}" viewBox="0 0 ${UNITS.join(' ')}">${body}</svg>`)
const raw = (input) => sharp(input).resize(BOX.width, BOX.height).flatten({ background: '#000' }).removeAlpha().raw().toBuffer()
const art = await raw('scripts/intro-headlight.png')
const ledArea = await raw(svg(LED.map((p) => `<polygon points="${p}" fill="#fff"/>`).join('')))
const lensArea = await raw(svg(`<defs><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#f7faff"/><stop offset=".78" stop-color="#b4c4d6"/><stop offset="1" stop-color="#4a5866"/></radialGradient></defs>${LENSES.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g)"/>`).join('')}`))

/** How far each pixel belongs to the LEDs, 0 to 1. */
const led = Float32Array.from({ length: BOX.width * BOX.height }, (_, i) => {
  const lum = Math.min(art[i * 3], art[i * 3 + 1], art[i * 3 + 2]) / 255
  return (ledArea[i * 3] / 255) * Math.min(1, Math.max(0, (lum - 0.45) / 0.35))
})
const layer = (value) => {
  const px = Buffer.alloc(art.length)
  for (let i = 0; i < art.length; i++) px[i] = Math.min(255, Math.round(value(art[i], led[Math.floor(i / 3)], i)))
  return px
}

/** Places the lamp on the left, its mirror on the right, and optionally adds its own bloom. */
async function frame(px, bloom = []) {
  const lamp = sharp(px, { raw: { width: BOX.width, height: BOX.height, channels: 3 } })
  const [left, right] = await Promise.all([lamp.clone().png().toBuffer(), lamp.clone().flop().png().toBuffer()])
  const pair = await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } })
    .composite([{ input: left, left: BOX.left, top: BOX.top }, { input: right, left: W - BOX.left - BOX.width, top: BOX.top }]).png().toBuffer()
  const halos = await Promise.all(bloom.map(([sigma, gain]) => sharp(pair).blur(sigma).linear(gain, 0).png().toBuffer()))
  return { pair, halos: halos.map((input) => ({ input, blend: 'screen' })) }
}
async function save(name, px, bloom) {
  const { pair, halos } = await frame(px, bloom)
  const png = await sharp(pair).composite(halos).png().toBuffer()
  for (const w of widths) await sharp(png).resize(w).webp({ quality: 90, smartSubsample: true }).toFile(`${OUT}/headlights-${name}-${w}.webp`)
}

await save('off', layer((c, on) => c * (0.42 * (1 - on) + 0.13 * on)))
await save('led', layer((c, on) => c * on), [[14, 0.75], [50, 0.5]])
const lit = layer((c, on, i) => lensArea[i])
await save('projectors', lit)
// What the lamp's own light brings out of the housing.
await save('reflections', layer((c, on) => c * 0.8 * (1 - on)))
const { halos } = await frame(lit, [[26, 1.5], [90, 1.6]])
await sharp(halos[0].input).composite(halos.slice(1)).png().toBuffer().then((b) => sharp(b).resize(1280).webp({ quality: 86 }).toFile(`${OUT}/headlights-glow-1280.webp`))
