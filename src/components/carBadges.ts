/**
 * The model's badges are plain yellow: no artwork and no usable UVs. The prancing horse is taken from the model
 * itself (the chrome horse on the tail, projected flat) and drawn into one texture atlas with the badge layouts;
 * each badge piece then gets flat UVs into its cell. Faces and boxes are in the car's own frame (x right of the car,
 * y up, z towards the tail) unless they come from `carRig`, which works in the `main` node's frame.
 */
import * as THREE from 'three'
import { carRig, pieces, inside } from './carRig'

const W = 1024
const H = 256
const YELLOW = '#f5c518'
type Rect = readonly [number, number, number, number] // x, y, width, height in atlas pixels
// Cells: the bonnet badge (portrait, 3:5), the fender shield, the round wheel cap; the last cell stays plain yellow
// for the yellow parts that are not badges (the rev counter face).
const CELLS = { bonnet: [51, 0, 154, 256], shield: [256, 0, 256, 256], cap: [512, 0, 256, 256] } satisfies Record<string, Rect>
const PLAIN: [number, number] = [0.875, 0.5]

const v = new THREE.Vector3()

/** Triangles of the tail's chrome horse, flattened to (u right, v up) as seen from behind the car. */
function horseOutline(main: THREE.Object3D) {
  const chrome = main.getObjectByName('chrome') as THREE.Mesh | undefined
  if (!chrome) return null
  const { faceRoot, boxes } = pieces(chrome.geometry)
  const shifted = new THREE.Box3()
  const keep = new Set([...boxes].filter(([, b]) => inside(shifted.copy(b).translate(chrome.position), carRig.horse.box)).map(([r]) => r))
  const pos = chrome.geometry.attributes.position, index = chrome.geometry.index!
  const pts: number[] = []
  for (let f = 0; f < faceRoot.length; f++) {
    if (!keep.has(faceRoot[f])) continue
    // Seen from behind (looking along -x of `main`), right is +y and up is +z.
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, index.getX(f * 3 + k)); pts.push(v.y, v.z) }
  }
  return pts.length ? pts : null
}

function drawHorse(g: CanvasRenderingContext2D, pts: number[], [x, y, w, h]: Rect) {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
  for (let i = 0; i < pts.length; i += 2) { u0 = Math.min(u0, pts[i]); u1 = Math.max(u1, pts[i]); v0 = Math.min(v0, pts[i + 1]); v1 = Math.max(v1, pts[i + 1]) }
  const s = Math.min(w / (u1 - u0), h / (v1 - v0))
  const ox = x + (w - (u1 - u0) * s) / 2, oy = y + (h - (v1 - v0) * s) / 2
  g.beginPath()
  const at = (i: number, k: number) => [ox + (pts[i + k * 2] - u0) * s, oy + (v1 - pts[i + k * 2 + 1]) * s] as const
  for (let i = 0; i < pts.length; i += 6) {
    const [a, b, c] = [at(i, 0), at(i, 1), at(i, 2)]
    // The horse is a closed relief: its back faces land on its front faces wound the other way, so every triangle is
    // given the same winding, or the two would cancel out under the nonzero rule.
    const [p, q] = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0 ? [c, b] : [b, c]
    g.moveTo(...a)
    g.lineTo(...p)
    g.lineTo(...q)
    g.closePath()
  }
  // One path for every triangle, so the seams between them never show.
  g.fillStyle = '#0d0d0d'
  g.fill('nonzero')
}

function atlas(horse: number[] | null) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = YELLOW
  g.fillRect(0, 0, W, H)
  for (const [x, y, w, h] of [CELLS.bonnet, CELLS.shield]) {
    // The Italian tricolore across the top of the badge.
    const band = h * 0.13
    ;['#009246', '#f1f2f1', '#ce2b37'].forEach((color, i) => { g.fillStyle = color; g.fillRect(x + (w / 3) * i, y, w / 3 + 0.5, band) })
    if (horse) drawHorse(g, horse, [x + w * 0.12, y + band + h * 0.07, w * 0.76, h - band - h * 0.15])
  }
  const [x, y, w, h] = CELLS.cap
  if (horse) drawHorse(g, horse, [x + w * 0.2, y + h * 0.17, w * 0.6, h * 0.66])
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/**
 * Writes UVs for the faces in `faces` (vertex indices, three per face) so their extent along `right` and `up`
 * fills `rect`. Positions are taken through `toCar` (mesh to car frame).
 */
function mapFaces(uv: Float32Array, pos: THREE.BufferAttribute, faces: number[], toCar: THREE.Matrix4, right: THREE.Vector3, up: THREE.Vector3, [x, y, w, h]: Rect) {
  let r0 = Infinity, r1 = -Infinity, u0 = Infinity, u1 = -Infinity
  const at = (i: number) => v.fromBufferAttribute(pos, i).applyMatrix4(toCar)
  for (const i of faces) { at(i); r0 = Math.min(r0, v.dot(right)); r1 = Math.max(r1, v.dot(right)); u0 = Math.min(u0, v.dot(up)); u1 = Math.max(u1, v.dot(up)) }
  for (const i of faces) {
    at(i)
    uv[i * 2] = (x + ((v.dot(right) - r0) / (r1 - r0)) * w) / W
    uv[i * 2 + 1] = 1 - (y + (1 - (v.dot(up) - u0) / (u1 - u0)) * h) / H
  }
}

function freshUv(geo: THREE.BufferGeometry) {
  const uv = new Float32Array(geo.attributes.position.count * 2)
  for (let i = 0; i < uv.length; i += 2) { uv[i] = PLAIN[0]; uv[i + 1] = PLAIN[1] }
  return uv
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)

/**
 * Gives the bonnet badge, the fender shields, the wheel caps and the steering wheel badge their artwork. Call before
 * parts are cut out, so a badge that moves with a part keeps its UVs. Returns the texture, for disposal.
 */
export function paintBadges(car: THREE.Object3D, main: THREE.Object3D, material: THREE.MeshPhysicalMaterial) {
  car.updateMatrixWorld(true)
  const toCar = (o: THREE.Object3D) => new THREE.Matrix4().copy(car.matrixWorld).invert().multiply(o.matrixWorld)
  const map = atlas(horseOutline(main))
  material.map = map
  material.needsUpdate = true
  car.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.geometry.index) return
    const n = o.name
    const geo = o.geometry as THREE.BufferGeometry
    const pos = geo.attributes.position as THREE.BufferAttribute
    const index = geo.index!
    const m = toCar(o)
    const all = () => Array.from(index.array)
    if (n === 'yellow_trim') {
      const uv = freshUv(geo)
      const { faceRoot, boxes } = pieces(geo)
      const shifted = new THREE.Box3()
      const kind = new Map<number, 'bonnet' | 'driver' | 'passenger'>()
      for (const [r, b] of boxes) {
        shifted.copy(b).translate(o.position)
        if (inside(shifted, carRig.badges.bonnet)) kind.set(r, 'bonnet')
        else if (inside(shifted, carRig.badges.shields[0])) kind.set(r, 'driver')
        else if (inside(shifted, carRig.badges.shields[1])) kind.set(r, 'passenger')
      }
      for (const k of ['bonnet', 'driver', 'passenger'] as const) {
        const faces: number[] = []
        for (let f = 0; f < faceRoot.length; f++) if (kind.get(faceRoot[f]) === k) faces.push(index.getX(f * 3), index.getX(f * 3 + 1), index.getX(f * 3 + 2))
        if (!faces.length) continue
        // Read as someone standing in front of the badge: the bonnet badge from ahead of the car, its top towards
        // the windshield; each shield from its own side. The art is never mirrored.
        if (k === 'bonnet') mapFaces(uv, pos, faces, m, X.clone().negate(), Z, CELLS.bonnet)
        else mapFaces(uv, pos, faces, m, k === 'driver' ? Z : Z.clone().negate(), Y, CELLS.shield)
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
      o.material = material
    } else if (n.startsWith('centre') || n === 'steering_centre') {
      const uv = freshUv(geo)
      const side = new THREE.Vector3().setFromMatrixPosition(m).x
      // Wheel caps from outside the car, upright; the steering wheel badge from the driver's seat.
      const right = n === 'steering_centre' ? X : side < 0 ? Z : Z.clone().negate()
      mapFaces(uv, pos, all(), m, right, Y, CELLS.cap)
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
      o.material = material
    }
  })
  return map
}
