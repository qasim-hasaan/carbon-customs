// Builds the wheel cursor layers from the owner's wheel render (Carbon-Customs images/Carbon-Customs-Wheel-2048.png):
//   wheel-back.webp    tire, rim, disc and hub, with the caliper painted out (spins)
//   wheel-caliper.webp the caliper alone, parts hidden by spokes filled in (stays still)
//   wheel-front.webp   tire, rim and spokes, with the windows cut out (spins, over the caliper)
// The original is only read. Run: node scripts/cursor-wheel.mjs
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const SRC = 'Carbon-Customs images/Carbon-Customs-Wheel-2048.png'
const OUT = 'public/images/cursor'
const CROP = { left: 64, top: 64, width: 1920, height: 1920 } // the wheel's own square inside the 2048 canvas
const SIZE = 128 // served size: 40px hover at 3x
const N = 960 // working size
const c = (N - 1) / 2, R = N / 2, P = N * N, DEG = Math.PI / 180

const src = await sharp(SRC).extract(CROP).resize(N, N, { kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer()
const radius = (i) => Math.hypot((i % N) - c, ((i / N) | 0) - c)
const angle = (i) => Math.atan2(c - ((i / N) | 0), (i % N) - c) / DEG
const blur = (mask, sigma) => sharp(Buffer.from(mask), { raw: { width: N, height: N, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer()
const isRed = (buf, i) => buf[i * 4 + 3] > 128 && buf[i * 4] - Math.max(buf[i * 4 + 1], buf[i * 4 + 2]) > 45 && buf[i * 4] > 80
const neighbours = (i) => { const x = i % N; return [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i >= N ? i - N : -1, i + N < P ? i + N : -1] }

/** 4-connected components of a binary mask: a label per pixel and each label's size. */
function components(mask) {
  const label = new Int32Array(P).fill(-1), sizes = []
  for (let s = 0; s < P; s++) {
    if (!mask[s] || label[s] >= 0) continue
    const id = sizes.length, stack = [s]; let n = 0; label[s] = id
    while (stack.length) { const i = stack.pop(); n++; for (const j of neighbours(i)) if (j >= 0 && mask[j] && label[j] < 0) { label[j] = id; stack.push(j) } }
    sizes.push(n)
  }
  return { label, sizes }
}

/** Bilinear, premultiplied sample of an RGBA buffer turned by deg around the centre. */
function sampleTurned(buf, x, y, deg) {
  const t = deg * DEG, dx = x - c, dy = y - c
  const sx = c + dx * Math.cos(t) - dy * Math.sin(t), sy = c + dx * Math.sin(t) + dy * Math.cos(t)
  const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0, acc = [0, 0, 0, 0]
  for (const [xx, yy, w] of [[x0, y0, (1 - fx) * (1 - fy)], [x0 + 1, y0, fx * (1 - fy)], [x0, y0 + 1, (1 - fx) * fy], [x0 + 1, y0 + 1, fx * fy]]) {
    if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue
    const i = (yy * N + xx) * 4, a = buf[i + 3] / 255
    acc[0] += buf[i] * a * w; acc[1] += buf[i + 1] * a * w; acc[2] += buf[i + 2] * a * w; acc[3] += a * w
  }
  return acc
}

// 1. Caliper silhouette: per half-degree, the radial extent of the red; gaps where spokes cover it are bridged.
const anyRed = Uint8Array.from({ length: P }, (_, i) => (isRed(src, i) ? 1 : 0))
const red = Uint8Array.from(anyRed)
{ const { label, sizes } = components(red); for (let i = 0; i < P; i++) if (red[i] && sizes[label[i]] < 60) red[i] = 0 } // reflections, not caliper
const BIN = 0.5, nb = 360 / BIN, bin = (i) => Math.floor((angle(i) + 180) / BIN) % nb
const rin = new Float32Array(nb).fill(Infinity), rout = new Float32Array(nb).fill(-Infinity)
for (let i = 0; i < P; i++) if (red[i]) { const b = bin(i), r = radius(i); rin[b] = Math.min(rin[b], r); rout[b] = Math.max(rout[b], r) }
const seen = [...rin.keys()].filter((b) => isFinite(rin[b]))
const lo = Math.min(...seen), hi = Math.max(...seen) // the caliper sits on the right, so its bins never wrap past ±180°
for (let b = lo; b <= hi; b++) if (!isFinite(rin[b])) {
  let a = b - 1, z = b + 1
  while (!isFinite(rin[a])) a--
  while (!isFinite(rin[z])) z++
  const t = (b - a) / (z - a); rin[b] = rin[a] + (rin[z] - rin[a]) * t; rout[b] = rout[a] + (rout[z] - rout[a]) * t
}
const envelope = (arr, fn, w) => Float32Array.from(arr, (_, b) => { let v = arr[b]; for (let j = Math.max(lo, b - w); j <= Math.min(hi, b + w); j++) v = fn(v, arr[j]); return v })
const rinE = envelope(rin, Math.min, 6), routE = envelope(rout, Math.max, 6)
const caliper = new Uint8Array(P)
for (let i = 0; i < P; i++) { const b = bin(i), r = radius(i); if (b >= lo && b <= hi && r >= rinE[b] && r <= routE[b]) caliper[i] = 255 }

// 2. Back layer: under the caliper (and any red speck), the same spot two spoke pairs round. The pattern repeats every 72°.
const TURN = 144
const paintOut = (await blur(caliper.map((v, i) => (v || anyRed[i] ? 255 : 0)), 5)).map((v) => (v > 8 ? 255 : 0))
const weight = await blur(paintOut, 2)
const back = Buffer.alloc(P * 4)
for (let i = 0; i < P; i++) {
  const w = weight[i] / 255, a0 = src[i * 4 + 3] / 255
  let pr = src[i * 4] * a0, pg = src[i * 4 + 1] * a0, pb = src[i * 4 + 2] * a0, pa = a0
  if (w > 0) { const s = sampleTurned(src, i % N, (i / N) | 0, TURN); pr += (s[0] - pr) * w; pg += (s[1] - pg) * w; pb += (s[2] - pb) * w; pa += (s[3] - pa) * w }
  back[i * 4] = pa ? pr / pa : 0; back[i * 4 + 1] = pa ? pg / pa : 0; back[i * 4 + 2] = pa ? pb / pa : 0; back[i * 4 + 3] = Math.round(pa * 255)
}
let leftover = 0
for (let i = 0; i < P; i++) if (isRed(back, i)) leftover++
if (leftover > 200) throw new Error(`${leftover} red pixels left in the back layer: the turned source overlaps the caliper`)

// 3. Windows: flood from the see-through gaps across disc-grey pixels; spoke walls (dark) and faces (bright) stop it.
const inWheel = (i) => radius(i) < 0.8 * R
const discLike = (i) => {
  if (back[i * 4 + 3] < 128) return true
  const r = back[i * 4], g = back[i * 4 + 1], b = back[i * 4 + 2], l = (r + g + b) / 3, mx = Math.max(r, g, b)
  return l >= 88 && l <= 200 && (mx - Math.min(r, g, b)) / mx < 0.18
}
const win = new Uint8Array(P), queue = []
for (let i = 0; i < P; i++) if (back[i * 4 + 3] < 128 && radius(i) > 0.3 * R && inWheel(i)) { win[i] = 1; queue.push(i) }
while (queue.length) for (const j of neighbours(queue.pop())) if (j >= 0 && !win[j] && inWheel(j) && discLike(j)) { win[j] = 1; queue.push(j) }
{ const holes = win.map((v, i) => (!v && inWheel(i) ? 1 : 0)), { label, sizes } = components(holes); for (let i = 0; i < P; i++) if (holes[i] && sizes[label[i]] < 900) win[i] = 1 } // drilled holes
const sym = new Uint8Array(P) // keep what at least three of the five sectors agree on
for (let i = 0; i < P; i++) {
  let n = 0
  for (let k = 0; k < 5; k++) {
    const t = k * 72 * DEG, dx = (i % N) - c, dy = ((i / N) | 0) - c
    const x = Math.round(c + dx * Math.cos(t) - dy * Math.sin(t)), y = Math.round(c + dx * Math.sin(t) + dy * Math.cos(t))
    if (x >= 0 && y >= 0 && x < N && y < N && win[y * N + x]) n++
  }
  sym[i] = n >= 3 ? 255 : 0
}
const windows = await blur(sym, 1.2)

// 4. Front layer and caliper layer.
const front = Buffer.from(back)
for (let i = 0; i < P; i++) front[i * 4 + 3] = Math.round(back[i * 4 + 3] * (1 - windows[i] / 255))
const redOnly = Buffer.alloc(P * 4)
for (let i = 0; i < P; i++) if (red[i]) { redOnly.set(src.subarray(i * 4, i * 4 + 3), i * 4); redOnly[i * 4 + 3] = 255 }
const redNear = await sharp(redOnly, { raw: { width: N, height: N, channels: 4 } }).blur(8).raw().toBuffer()
const edge = await blur(caliper, 0.8)
const cal = Buffer.alloc(P * 4)
for (let i = 0; i < P; i++) {
  if (!edge[i]) continue
  if (red[i]) cal.set(src.subarray(i * 4, i * 4 + 3), i * 4)
  else { const a = redNear[i * 4 + 3] / 255 || 1; for (let k = 0; k < 3; k++) cal[i * 4 + k] = Math.min(255, (redNear[i * 4 + k] / a) * 0.82) } // a touch darker: in the spokes' shadow
  cal[i * 4 + 3] = edge[i]
}

const write = (name, rgba) => sharp(rgba, { raw: { width: N, height: N, channels: 4 } }).resize(SIZE, SIZE, { kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 100, effort: 6 }).toFile(`${OUT}/${name}.webp`)
await mkdir(OUT, { recursive: true })
for (const [name, rgba] of [['wheel-back', back], ['wheel-caliper', cal], ['wheel-front', front]]) console.log(name, (await write(name, rgba)).size, 'bytes')
