/**
 * Lighting and surface detail for the 3D car. Imported only by CarViewer, so it
 * stays in the lazy three.js chunk.
 */
import * as THREE from 'three'
// The owner's livery sampling function, as supplied with public/liveries (projection cc458-local-1).
import ccLiveryGlsl from './cc458.glsl?raw'

/**
 * A dark photo studio built from emissive panels: one long overhead softbox and
 * strip lights on the sides, which draw the clean highlight lines seen in car
 * photography. Rendered once into an environment map.
 */
export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene()
  const room = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(0.03), side: THREE.BackSide }))
  room.position.y = 7.9
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(0.09) }))
  floor.rotation.x = -Math.PI / 2
  env.add(room, floor)
  const panel = (w: number, h: number, intensity: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(intensity), side: THREE.DoubleSide }))
    m.position.set(...pos)
    m.lookAt(0, 0.6, 0)
    env.add(m)
  }
  panel(7, 13, 4, [0, 9, 0]) // overhead softbox along the car
  panel(16, 0.6, 10, [11, 2.4, 0]) // side strips
  panel(16, 0.6, 10, [-11, 2.4, 0])
  panel(16, 0.3, 6, [11, 5, 0])
  panel(16, 0.3, 6, [-11, 5, 0])
  panel(10, 4, 1.2, [12, 1.6, 4]) // broad side fills
  panel(10, 4, 1.2, [-12, 1.6, -4])
  panel(8, 3, 2.5, [0, 3, -12]) // front and rear fill
  panel(8, 3, 1.8, [0, 3, 12])
  const pmrem = new THREE.PMREMGenerator(renderer)
  const texture = pmrem.fromScene(env, 0.015).texture
  pmrem.dispose()
  env.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose() } })
  return texture
}

/** 2x2 twill carbon weave: color in `map`, tow height (for bump) in `height`. 16 tows per tile. */
export function carbonWeave(size = 1024) {
  const map = document.createElement('canvas')
  const height = document.createElement('canvas')
  map.width = map.height = height.width = height.height = size
  const g = map.getContext('2d')!
  const h = height.getContext('2d')!
  const n = 16
  const s = size / n
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const warp = (x + y) % 4 < 2
    // Each tow is a flattened cylinder: lit across its width, with fine fibers along it.
    const across = warp ? g.createLinearGradient(x * s, 0, x * s + s, 0) : g.createLinearGradient(0, y * s, 0, y * s + s)
    const hi = warp ? '#3b3f46' : '#23262b'
    across.addColorStop(0, '#08090a'); across.addColorStop(0.5, hi); across.addColorStop(1, '#08090a')
    g.fillStyle = across
    g.fillRect(x * s, y * s, s, s)
    const bump = warp ? h.createLinearGradient(x * s, 0, x * s + s, 0) : h.createLinearGradient(0, y * s, 0, y * s + s)
    bump.addColorStop(0, '#000'); bump.addColorStop(0.5, '#fff'); bump.addColorStop(1, '#000')
    h.fillStyle = bump
    h.fillRect(x * s, y * s, s, s)
    g.fillStyle = 'rgb(255 255 255 / 0.05)'
    for (let f = 0; f < 10; f++) {
      const o = Math.random() * s
      if (warp) g.fillRect(x * s + o, y * s, 1, s)
      else g.fillRect(x * s, y * s + o, s, 1)
    }
  }
  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  return { map: tex(map, true), height: tex(height, false) }
}

interface TriplanarOptions {
  /** Color texture, multiplied into the material color. */
  map?: THREE.Texture
  /** Height texture (red channel) used as a bump map under the clearcoat. */
  height?: THREE.Texture
  /** Texture tiles per meter. */
  scale: number
  /** Height of the bump in meters. */
  depth?: number
  /** Metallic flakes: random micro-normals in cells of this size (meters). */
  flakes?: number
  /**
   * Livery graphic (the owner's three-view atlas, sampled by cc458.glsl from body-local positions), laid over the paint
   * color before lighting. Swap `value` to change it; a transparent pixel when there is none.
   */
  livery?: { value: THREE.Texture }
}

/** One transparent pixel: the livery uniform's value when no graphic is shown. */
export const noLivery = () => {
  const t = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  t.needsUpdate = true
  return t
}

/**
 * The model ships without usable UVs, so textures are projected along the three
 * object axes and blended by the surface normal (triplanar mapping). Bumps bend
 * only the base layer; the clearcoat keeps the smooth normal, like lacquer.
 */
export function triplanar<M extends THREE.MeshStandardMaterial>(material: M, o: TriplanarOptions): M {
  // Flake strength (0 to 1) stays adjustable after compiling: solid and matte paints turn it off.
  const flakeAmount = { value: 1 }
  material.userData.flakeAmount = flakeAmount
  material.onBeforeCompile = (shader) => {
    shader.uniforms.triMap = { value: o.map ?? null }
    shader.uniforms.triHeight = { value: o.height ?? null }
    shader.uniforms.triScale = { value: o.scale }
    shader.uniforms.triDepth = { value: o.depth ?? 0 }
    shader.uniforms.triFlakes = { value: o.flakes ? 1 / o.flakes : 0 }
    shader.uniforms.triFlakeAmount = flakeAmount
    if (o.livery) shader.uniforms.ccGraphic = o.livery
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTriPos = position;\nvTriNormal = normal;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTriPos;
varying vec3 vTriNormal;
uniform sampler2D triMap;
uniform sampler2D triHeight;
uniform float triScale;
uniform float triDepth;
uniform float triFlakes;
uniform float triFlakeAmount;
vec4 triSample(sampler2D t) {
  vec3 w = pow(abs(normalize(vTriNormal)), vec3(4.0));
  w /= w.x + w.y + w.z;
  vec3 p = vTriPos * triScale;
  return texture2D(t, p.yz) * w.x + texture2D(t, p.zx) * w.y + texture2D(t, p.xy) * w.z;
}
vec3 triHash(vec3 p) {
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yxz + 19.19);
  return fract((p.xxy + p.yxx) * p.zyx);
}
// Mikkelsen's surface-gradient bump; height in meters, so the tilt is physical.
vec3 triBump(vec3 pos, vec3 n, vec2 dH, float face) {
  vec3 sx = dFdx(pos), sy = dFdy(pos);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * face;
  return normalize(abs(det) * n - sign(det) * (dH.x * r1 + dH.y * r2));
}
${o.livery ? ccLiveryGlsl : ''}`)
      .replace('#include <map_fragment>', (o.map ? 'diffuseColor *= triSample(triMap);' : '#include <map_fragment>') + (o.livery ? '\ndiffuseColor.rgb = ccLivery(diffuseColor.rgb, vTriPos);' : ''))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${o.height ? 'float triH = triSample(triHeight).r * triDepth;\nnormal = triBump(-vViewPosition, normal, vec2(dFdx(triH), dFdy(triH)), faceDirection);' : ''}
${o.flakes ? `// Random tilt per flake (any frame will do), faded out once flakes get smaller than a pixel to avoid grain.
vec3 triCell = vTriPos * triFlakes;
normal = normalize(normal + (triHash(floor(triCell)) - 0.5) * 0.22 * triFlakeAmount * clamp(1.0 - length(fwidth(triCell)), 0.0, 1.0));` : ''}`)
  }
  // Separate shader programs per option set.
  material.customProgramCacheKey = () => `tri:${!!o.map}:${!!o.height}:${!!o.flakes}:${!!o.livery}`
  return material
}

/** Radial floor: a soft pool of light under the car that fades into the page background. */
export function floorFade(bg: string, pool: readonly [string, string] = ['rgb(30 30 33 / 0.86)', 'rgb(18 18 20 / 0.92)']) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256)
  grad.addColorStop(0, pool[0])
  grad.addColorStop(0.35, pool[1])
  grad.addColorStop(1, bg)
  g.fillStyle = grad
  g.fillRect(0, 0, 512, 512)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/**
 * Emissive map for a projector lens, seen face on: a hot white centre, a warm falloff and a faint cool rim, as a lit
 * projector reads from the front (rather than a flat white disc).
 */
export function lensGlow() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, 128, 128)
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.3, '#fffaf2')
  grad.addColorStop(0.55, '#b9b2a8')
  grad.addColorStop(0.8, '#3a4352')
  grad.addColorStop(0.92, '#56708f')
  grad.addColorStop(1, '#101215')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/**
 * Soft pool of headlight on the floor ahead of a lamp: an ellipse twice as long as it is wide, fading to nothing at
 * every edge. The floor is unlit, so light has to be painted onto it.
 */
export function lightPool() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const g = c.getContext('2d')!
  g.setTransform(1, 0, 0, 2, 0, 0) // a circle in this space is an ellipse twice as long as it is wide
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgb(255 255 255 / 1)')
  grad.addColorStop(0.45, 'rgb(255 255 255 / 0.45)')
  grad.addColorStop(1, 'rgb(255 255 255 / 0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

/**
 * The model has brake discs but no calipers, so the caliper color had nowhere to
 * show. Adds one caliper per disc, on its upper rear edge, in world space.
 */
export function makeCalipers(car: THREE.Object3D, material: THREE.Material) {
  car.updateMatrixWorld(true)
  const out: THREE.Mesh[] = []
  car.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.name.startsWith('brake') || o.name === 'brakes') return
    o.geometry.computeBoundingBox()
    const box = o.geometry.boundingBox!
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld)
    // The thinnest side of the disc's box is its axle.
    const local = size.x <= size.y && size.x <= size.z ? new THREE.Vector3(1, 0, 0) : size.y <= size.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1)
    const axis = local.transformDirection(o.matrixWorld)
    const outer = Math.max(size.x, size.y, size.z) / 2 + 0.012
    const half = THREE.MathUtils.degToRad(30)
    const shape = new THREE.Shape()
    shape.absarc(0, 0, outer, -half, half, false)
    shape.absarc(0, 0, outer - 0.075, half, -half, true)
    const depth = 0.07
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3, curveSegments: 24 })
    geo.translate(0, 0, -depth / 2)
    // Up and towards the back of the car (+z), within the disc's plane.
    const dir = new THREE.Vector3(0, 1, 1.1).projectOnPlane(axis).normalize()
    const caliper = new THREE.Mesh(geo, material)
    caliper.matrix.makeBasis(dir, new THREE.Vector3().crossVectors(axis, dir), axis).setPosition(center)
    caliper.matrixAutoUpdate = false
    out.push(caliper)
  })
  return out
}
