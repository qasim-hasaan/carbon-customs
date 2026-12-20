/**
 * Moving parts and lights of the studio car, cut out of the model at load time (the GLB itself is untouched).
 * The model merges every panel of one material into one mesh, but each panel is its own connected piece, so a door
 * is "every piece that lies wholly inside the door's box". Boxes, hinges and axes are in the frame of the model's
 * `main` node, in metres: x runs nose (-) to tail (+), y driver side (-, the car is left-hand drive) to passenger
 * side (+), z up.
 */
import * as THREE from 'three'
import type { CarPart } from '../lib/configurator'

type Range = readonly [number, number]
interface Box { x: Range; y: Range; z: Range }
/** Pieces wholly inside `box` (and in none of `except`), from the named meshes or from all of them. */
interface Pick { box: Box; meshes?: readonly string[]; except?: readonly Box[] }
/** `window`: pieces that ride with the part only while it is shut (see the doors). */
interface PartRig { pick: readonly Pick[]; window?: readonly Pick[]; hinge: THREE.Vector3Tuple; axis: THREE.Vector3Tuple; angle: number; open: number; close: number }

const side = (sign: 1 | -1, inner: number, outer: number): Range => (sign < 0 ? [-outer, -inner] : [inner, outer])
/** A door: skin, mirror, handles, door card, armrest and trim. The air vent at the end of the dashboard stays put. */
const door = (sign: 1 | -1): PartRig => ({
  pick: [{ box: { x: [-0.76, 0.6], y: side(sign, 0.62, 1.16), z: [-0.5, 0.3] }, except: [{ x: [-0.62, -0.44], y: side(sign, 0.6, 0.76), z: [0.0, 0.16] }] }],
  // The seal around the side window. The model has no side glass, so on an open door the seal's front edge would
  // stand up like a wire: it drops out of sight as the door leaves the frame, as the real car's frameless glass drops.
  window: [{ meshes: ['interior_dark'], box: { x: [-0.7, 0.46], y: side(sign, 0.6, 0.84), z: [0.13, 0.47] } }],
  hinge: [-0.7, sign * 0.86, 0],
  // Forward-hinged, swinging out; tilted a few degrees so the door rises a little as it opens.
  axis: [0.06, 0, sign * 1],
  angle: 62,
  open: 1.0,
  close: 0.85,
})

interface Rig {
  root: string
  /** Each control can move several parts (the doors open together). */
  parts: Record<CarPart, readonly PartRig[]>
  lights: { lens: Pick; drl: Pick; housing: Pick; cover: Pick; lamps: readonly THREE.Vector3Tuple[] }
  /** The chrome horse on the tail: its outline is the artwork for the yellow badges. */
  horse: Pick
  badges: { bonnet: Box; shields: readonly [Box, Box] }
}

/** Ferrari 458 Spider (the three.js example model, published as a 458 Italia; it has no roof). */
export const carRig: Rig = {
  root: 'main',
  parts: {
    doors: [door(-1), door(1)],
    // Front lid over the luggage space (the engine sits behind the seats), hinged at the windshield; the badge rides on it.
    bonnet: [{
      pick: [
        { meshes: ['body'], box: { x: [-2.2, -0.8], y: [-0.9, 0.9], z: [-0.2, 0.25] } },
        { meshes: ['yellow_trim', 'chrome'], box: { x: [-2.16, -2.0], y: [-0.05, 0.05], z: [-0.15, -0.05] } },
      ],
      hinge: [-0.88, 0, 0.165],
      axis: [0, 1, 0],
      angle: 48,
      open: 1.1,
      close: 1.0,
    }],
  },
  lights: {
    /** The clear covers over the headlights, part of the model's single (tinted) glass mesh. */
    cover: { meshes: ['glass'], box: { x: [-2.15, -1.35], y: [-0.98, 0.98], z: [-0.35, 0.25] } },
    /** Projector lenses: the main beam. */
    lens: { meshes: ['lights'], box: { x: [-2.2, -1.4], y: [-0.9, 0.9], z: [-0.3, 0.2] } },
    /** The row of LED dots along each headlight: daytime running lights. The amber side markers stay as they are. */
    drl: { meshes: ['leds'], box: { x: [-1.85, -1.45], y: [-0.85, 0.85], z: [-0.1, 0.15] } },
    /** Grey housing behind the lens: a faint glow from the lamps inside. */
    housing: { meshes: ['plastic_gray'], box: { x: [-2.1, -1.4], y: [-0.9, 0.9], z: [-0.2, 0.2] } },
    /** Lamp centres (for the pools of light on the floor ahead of the car). */
    lamps: [[-1.86, -0.67, -0.07], [-1.86, 0.67, -0.07]],
  },
  horse: { meshes: ['chrome'], box: { x: [2.1, 2.3], y: [-0.06, 0.06], z: [0.05, 0.25] } },
  badges: {
    bonnet: { x: [-2.14, -2.05], y: [-0.04, 0.03], z: [-0.12, -0.06] },
    shields: [{ x: [-0.86, -0.74], y: [-0.97, -0.87], z: [0, 0.12] }, { x: [-0.86, -0.74], y: [0.87, 0.97], z: [0, 0.12] }],
  },
}

export const inside = (b: THREE.Box3, r: Box) => b.min.x >= r.x[0] && b.max.x <= r.x[1] && b.min.y >= r.y[0] && b.max.y <= r.y[1] && b.min.z >= r.z[0] && b.max.z <= r.z[1]

/** Connected pieces of an indexed geometry (vertices welded by position): each face's piece, and each piece's box. */
export function pieces(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position
  const index = geo.index!
  const ids = new Map<string, number>()
  const weld = new Uint32Array(pos.count)
  for (let v = 0; v < pos.count; v++) {
    const key = `${Math.round(pos.getX(v) * 1e4)},${Math.round(pos.getY(v) * 1e4)},${Math.round(pos.getZ(v) * 1e4)}`
    let id = ids.get(key)
    if (id === undefined) ids.set(key, (id = ids.size))
    weld[v] = id
  }
  const parent = Uint32Array.from({ length: ids.size }, (_, i) => i)
  const find = (x: number) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
  const faces = index.count / 3
  for (let f = 0; f < faces; f++) {
    const a = find(weld[index.getX(f * 3)])
    for (let k = 1; k < 3; k++) { const b = find(weld[index.getX(f * 3 + k)]); if (b !== a) parent[b] = a }
  }
  const faceRoot = new Uint32Array(faces)
  const boxes = new Map<number, THREE.Box3>()
  const p = new THREE.Vector3()
  for (let f = 0; f < faces; f++) {
    const r = (faceRoot[f] = find(weld[index.getX(f * 3)]))
    let box = boxes.get(r)
    if (!box) boxes.set(r, (box = new THREE.Box3()))
    for (let k = 0; k < 3; k++) box.expandByPoint(p.fromBufferAttribute(pos, index.getX(f * 3 + k)))
  }
  return { faceRoot, boxes }
}

/**
 * Moves the pieces each group of picks selects out of the meshes under `root` into new meshes (same materials,
 * shared vertex data): one list of meshes per group, in one pass over each mesh. A piece goes to the first group
 * that picks it. Meshes must sit directly under `root` without rotation or scale, as in this model.
 */
export function cutOut(root: THREE.Object3D, groups: readonly (readonly Pick[])[]) {
  const out = groups.map(() => [] as THREE.Mesh[])
  const shifted = new THREE.Box3()
  for (const o of [...root.children]) {
    if (!(o instanceof THREE.Mesh) || !o.geometry.index) continue
    if (!groups.some((g) => g.some((p) => !p.meshes || p.meshes.includes(o.name)))) continue
    const { faceRoot, boxes } = pieces(o.geometry)
    const owner = new Map<number, number>()
    for (const [r, box] of boxes) {
      shifted.copy(box).translate(o.position)
      const g = groups.findIndex((picks) => picks.some((p) => (!p.meshes || p.meshes.includes(o.name)) && inside(shifted, p.box) && !p.except?.some((e) => inside(shifted, e))))
      if (g >= 0) owner.set(r, g)
    }
    if (!owner.size) continue
    const index = o.geometry.index
    const keep: number[] = [], take = groups.map(() => [] as number[])
    for (let f = 0; f < faceRoot.length; f++) {
      const g = owner.get(faceRoot[f])
      ;(g === undefined ? keep : take[g]).push(index.getX(f * 3), index.getX(f * 3 + 1), index.getX(f * 3 + 2))
    }
    o.geometry.setIndex(keep)
    o.geometry.computeBoundingSphere()
    take.forEach((faces, g) => {
      if (!faces.length) return
      const part = new THREE.BufferGeometry()
      for (const [name, attr] of Object.entries(o.geometry.attributes) as [string, THREE.BufferAttribute][]) part.setAttribute(name, attr)
      part.setIndex(faces)
      part.computeBoundingSphere()
      const mesh = new THREE.Mesh(part, o.material)
      mesh.name = o.name
      mesh.position.copy(o.position)
      out[g].push(mesh)
    })
  }
  return out
}
