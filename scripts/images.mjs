// Image pipeline: `node scripts/images.mjs [filter]`.
// Reads scripts/image-sources.json, downloads each Wikimedia Commons original once into
// .cache/images (gitignored), crops it to the entry's aspect around its focal point and writes
// WebP widths into public/images, never wider than the crop (no upscaling). Then it writes
// src/config/image-sizes.json (widths the site builds srcset from) and docs/image-manifest.json
// (source, author, license, dimensions, crop, usage for every image).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cache = join(root, '.cache/images')
const UA = { 'User-Agent': 'CarbonCustomsImagePipeline/1.0 (static site build)' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const filter = process.argv[2]

const { defaults, images } = JSON.parse(readFileSync(join(root, 'scripts/image-sources.json'), 'utf8'))
mkdirSync(cache, { recursive: true })

async function get(url, as = 'json', tries = 6) {
  for (let t = 0; t < tries; t++) {
    const r = await fetch(url, { headers: UA })
    if (r.ok) return as === 'json' ? r.json() : Buffer.from(await r.arrayBuffer())
    if (r.status !== 429 && r.status < 500) throw new Error(`${r.status} ${url}`)
    await sleep(20000 * (t + 1))
  }
  throw new Error(`gave up on ${url}`)
}

const metaFile = join(cache, 'meta.json')
const meta = existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, 'utf8')) : {}
async function commons(title) {
  if (meta[title]) return meta[title]
  const q = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size|extmetadata', titles: title })
  const page = Object.values((await get('https://commons.wikimedia.org/w/api.php?' + q)).query.pages)[0]
  const i = page.imageinfo?.[0]
  if (!i) throw new Error(`not on Commons: ${title}`)
  const m = i.extmetadata ?? {}
  const text = (s) => (s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  meta[title] = { url: i.url, page: i.descriptionurl, width: i.width, height: i.height, author: text(m.Artist?.value), license: text(m.LicenseShortName?.value), licenseUrl: m.LicenseUrl?.value ?? '' }
  writeFileSync(metaFile, JSON.stringify(meta, null, 1))
  await sleep(1000)
  return meta[title]
}

/** Originals wider than 3840 come as Commons' 3840px thumbnail: no output is wider. */
const thumb = (u, w) => u.replace('/commons/', '/commons/thumb/') + `/${w}px-` + u.split('/').pop()
async function download({ url, width }) {
  const u = url.split('?')[0]
  if (width > 3840) return get(thumb(u, 3840), 'buf')
  // Full-size files are throttled hard; fall back to the largest standard thumbnail (recorded as "downloaded" in the manifest).
  try { return await get(u, 'buf', 2) } catch { return get(thumb(u, [1920, 1280, 960].find((w) => w < width)), 'buf') }
}

/** Largest window of the given aspect, shrunk by zoom, centered on the focal point and kept inside the image. */
export function cropBox(W, H, aspect, [fx, fy] = [0.5, 0.5], zoom = 1) {
  let w = W / H > aspect ? H * aspect : W
  w /= zoom
  const h = w / aspect
  const clamp = (v, max) => Math.round(Math.min(Math.max(v, 0), max))
  return { left: clamp(fx * W - w / 2, W - w), top: clamp(fy * H - h / 2, H - h), width: Math.round(w), height: Math.round(h) }
}

const sizes = {}
const manifest = []
for (const e of images) {
  const o = { ...defaults[e.kind], ...e }
  const [aw, ah] = o.aspect.split(':').map(Number)
  const info = await commons(o.source)
  const file = join(cache, o.source.replace(/^File:/, '').replace(/[^\w.-]+/g, '_'))
  if (!existsSync(file)) { console.log('download', o.source); writeFileSync(file, await download(info)); await sleep(2000) }
  if (filter && !o.out.includes(filter)) { const prev = JSON.parse(readFileSync(join(root, 'src/config/image-sizes.json'), 'utf8'))[o.out]; if (prev) sizes[o.out] = prev; continue }

  const src = sharp(file, { limitInputPixels: false }).rotate()
  const { width: W, height: H } = await sharp(await src.clone().toBuffer()).metadata()
  const box = cropBox(W, H, aw / ah, o.focus, o.zoom)
  const widths = o.widths.filter((w) => w <= box.width)
  if (widths.at(-1) < o.widths.at(-1) && box.width - widths.at(-1) > 200) widths.push(box.width - (box.width % 2))
  if (!widths.length) throw new Error(`${o.out}: crop ${box.width}px is narrower than every width`)

  const cropped = await src.extract(box).modulate({ saturation: o.saturation ?? 0.95 }).toBuffer()
  const outBase = join(root, 'public/images', o.out)
  mkdirSync(dirname(outBase), { recursive: true })
  let bytes = 0
  for (const w of widths) {
    const out = await sharp(cropped).resize(w, Math.round(w * ah / aw)).sharpen({ sigma: 0.5 }).webp({ quality: o.quality, effort: 6 }).toFile(`${outBase}-${w}.webp`)
    bytes += out.size
  }
  sizes[o.out] = { widths, width: widths.at(-1), height: Math.round(widths.at(-1) * ah / aw) }
  manifest.push({ file: `/images/${o.out}-{w}.webp`, widths, aspect: o.aspect, focus: o.focus ?? [0.5, 0.5], zoom: o.zoom ?? 1, usage: o.usage, source: info.page, original: `${info.width}x${info.height}`, downloaded: `${W}x${H}`, crop: box, author: info.author, license: info.license, licenseUrl: info.licenseUrl })
  console.log(`${o.out.padEnd(46)} ${W}x${H} -> crop ${box.width}x${box.height} -> ${widths.join('/')} (${(bytes / 1024) | 0} KB)`)
}

writeFileSync(join(root, 'src/config/image-sizes.json'), JSON.stringify(sizes, null, 1) + '\n')
if (!filter) writeFileSync(join(root, 'docs/image-manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
