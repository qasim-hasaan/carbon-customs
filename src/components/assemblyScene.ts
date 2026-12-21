/** Independent, scroll-sampled copy of the Studio car. Nothing here changes the shared GLB or viewer. */
import * as T from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { carModel } from '../config/images'
import { carRig, cutOut } from './carRig'
import { makeCalipers, studioEnvironment } from './carMaterials'
import { paintBadges } from './carBadges'

type XYZ = T.Vector3Tuple
const smooth = (a: number, b: number, p: number) => T.MathUtils.smoothstep(p, a, b)
const steel = (color: number, metalness = 0.6, roughness = 0.34) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })

// The GLB is a presentation shell. These diagrammatic rails and coilovers locate its real wheel centers.
// They retract from the illustration as the exterior replaces the construction lines.
function chassis(hubs: T.Vector3[]) {
  const rails: T.BufferGeometry[] = [],
    rods: T.BufferGeometry[] = [],
    springs: T.BufferGeometry[] = []
  const beam = (a: XYZ, b: XYZ, w = 0.072, h = 0.09) => {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b)
    const box = new T.BoxGeometry(w, h, u.distanceTo(v))
    box.lookAt(v.clone().sub(u))
    box.translate(...u.lerp(v, 0.5).toArray())
    rails.push(box)
  }
  for (const s of [-1, 1]) {
    const chain: XYZ[] = [
      [s * 0.39, 0.35, -1.98],
      [s * 0.46, 0.37, -1.15],
      [s * 0.73, 0.2, -0.62],
      [s * 0.73, 0.2, 0.57],
      [s * 0.46, 0.39, 1.46],
      [s * 0.45, 0.38, 2],
    ]
    chain.slice(1).forEach((b, i) => beam(chain[i], b))
    beam([s * 0.69, 0.21, -0.61], [-s * 0.69, 0.21, 0.56], 0.05, 0.04)
    beam([s * 0.23, 0.27, -1.25], [s * 0.23, 0.27, 1.46])
    beam([s * 0.72, 0.23, -0.63], [s * 0.62, 0.71, -0.72])
    beam([s * 0.72, 0.23, 0.56], [s * 0.64, 0.73, 0.55])
  }
  for (const [x, y, z] of [
    [0.54, 0.35, -1.98],
    [0.46, 0.37, -1.15],
    [0.73, 0.2, -0.62],
    [0.73, 0.2, 0.57],
    [0.46, 0.39, 1.46],
    [0.52, 0.38, 2],
    [0.62, 0.71, -0.72],
    [0.64, 0.73, 0.55],
  ]) {
    beam([-x, y, z], [x, y, z])
  }
  for (const { x, y, z } of hubs) {
    for (const s of [-1, 1]) beam([x * 0.53, y - 0.07, z + s * 0.22], [x * 0.91, y - 0.05, z], 0.044, 0.044)
    const center = x * 0.79
    rods.push(new T.CylinderGeometry(0.039, 0.045, 0.39, 14).translate(center, y + 0.13, z))
    for (const dy of [0.01, 0.3])
      rods.push(new T.CylinderGeometry(0.088, 0.088, 0.027, 24).translate(center, y + dy, z))
    const path = Array.from(
      { length: 121 },
      (_, i) =>
        new T.Vector3(
          center + 0.069 * Math.sin((i * Math.PI) / 10),
          y + 0.025 + i * 0.0022,
          z + 0.069 * Math.cos((i * Math.PI) / 10),
        ),
    )
    springs.push(new T.TubeGeometry(new T.CatmullRomCurve3(path), 120, 0.012, 6))
  }
  return [rails, rods, springs].map((list, i) => {
    const merged = mergeGeometries(list)
    list.forEach((g) => g.dispose())
    return new T.Mesh(merged, steel([0x919fad, 0xccd8e1, 0xe3312b][i]))
  })
}

function rig(scene: T.Scene, car: T.Object3D) {
  const main = car.getObjectByName(carRig.root)!
  const paint = new T.MeshPhysicalMaterial({
    color: 0xc30b16,
    metalness: 0.43,
    roughness: 0.26,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  })
  const alloys = steel(0xcdd4dc, 0.92, 0.21),
    tires = steel(0x1a1b1f, 0.02, 0.84)
  const rotor = steel(0x999da2, 0.81),
    inner = steel(0x292e34, 0.13, 0.56)
  const trim = steel(0x30353b, 0.55, 0.25),
    leather = steel(0x1f2025, 0.06, 0.54)
  const glass = new T.MeshPhysicalMaterial({
    color: 0x708798,
    roughness: 0.045,
    metalness: 0.24,
    transparent: true,
    opacity: 0.39,
    depthWrite: false,
  })
  const lens = new T.MeshStandardMaterial({ color: 0xc4d0d9, emissive: 0xe0efff, emissiveIntensity: 1.4 })
  car.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const n = o.name
    if (n === 'body') o.material = paint
    else if (/^(rim_|wheel)/.test(n)) o.material = alloys
    else if (n.startsWith('tire')) o.material = tires
    else if (n.startsWith('brake')) o.material = rotor
    else if (/^(interior_|carpet)/.test(n)) o.material = inner
    else if (n.includes('carbon')) o.material = trim
    else if (n.includes('leather')) o.material = leather
    else if (n === 'glass') o.material = glass
    else if (n === 'lights') o.material = lens
  })
  paintBadges(car, main, new T.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1 }))
  const wheels = ['fl', 'fr', 'rl', 'rr'].map((id) => car.getObjectByName('wheel_' + id)!)
  const calipers = makeCalipers(car, steel(0xffb908, 0.22))
  const [frame, struts, coils] = chassis(wheels.map((w) => w.position))
  // One contour drawing, taken before separating the panels. No dense triangle wireframe.
  const body = main.getObjectByName('body') as T.Mesh
  const ink = new T.LineBasicMaterial({ color: 0x9fdfff, transparent: true, depthWrite: false, toneMapped: false })
  const draft = new T.LineSegments(new T.EdgesGeometry(body.geometry, 24), ink)
  draft.applyMatrix4(body.matrixWorld)
  scene.add(draft)
  const nodes: Array<(p: number) => void> = []
  // Re-parent at rest with world transforms intact. Every frame is a pure function of scroll.
  function part(name: string, objects: T.Object3D[], from: XYZ, start: number, end: number, schematic = false) {
    if (!objects.length) return
    const root = new T.Group()
    root.name = name
    scene.add(root)
    for (const o of objects) root.attach(o)
    const materials = new Map<T.Material, T.Material>()
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      if (!materials.has(o.material)) materials.set(o.material, o.material.clone())
      o.material = materials.get(o.material)
    })
    const offset = new T.Vector3(...from)
    nodes.push((p) => {
      const fade =
        smooth(start, start + Math.min(0.038, (end - start) * 0.45), p) *
        (schematic ? 1 - smooth(0.58, 0.69, p) : 1)
      root.visible = fade > 0
      root.position.copy(offset).multiplyScalar(1 - smooth(start, end, p))
      for (const [base, m] of materials) {
        m.opacity = base.opacity * fade
        m.transparent = base.transparent || fade < 1
        m.depthWrite = base.depthWrite && fade > 0.48
      }
    })
  }
  part('Space frame', [frame], [0, 0.35, 0], 0.035, 0.154, true)
  part('Dampers', [struts], [0, 0.5, 0], 0.115, 0.215, true)
  part('Coils', [coils], [0, 0.62, 0], 0.151, 0.239, true)
  for (const [i, w] of wheels.entries()) {
    const s = Math.sign(w.position.x),
      delay = 0.012 * i
    const brakes = w.children.filter((c) => c.name.startsWith('brake'))
    const tires = w.children.filter((c) => c.name.startsWith('tire'))
    const cal = calipers.find((c) => new T.Vector3().setFromMatrixPosition(c.matrix).distanceTo(w.position) < 0.25)
    part('Disc ' + i, brakes, [s * 0.68, 0, 0], 0.174 + delay, 0.266 + delay)
    if (cal) part('Caliper ' + i, [cal], [s * 0.42, 0.48, 0], 0.204 + delay, 0.28 + delay)
    part('Alloy ' + i, [w], [s * 0.85, 0.14, 0], 0.236 + delay, 0.333 + delay)
    part('Tire ' + i, tires, [s * 0.88, 0.14, 0], 0.255 + delay, 0.338 + delay)
  }
  // Separate connected components, never slice a painted surface through its triangles.
  const { doors, bonnet } = carRig.parts
  const { cover, drl, housing, lens: projector } = carRig.lights
  const [lamps, left, right, hood, nose, tail, deck, port, starboard] = cutOut(main, [
    [cover, drl, housing, projector],
    ...doors.map((r) => [...r.pick, ...(r.window || [])]),
    [...bonnet[0].pick],
    [{ box: { x: [-2.4, -1.21], y: [-1, 1], z: [-0.6, 0.3] } }],
    [{ box: { x: [1.68, 2.4], y: [-1, 1], z: [-0.6, 0.35] } }],
    [{ meshes: ['body', 'interior_dark'], box: { x: [0.53, 2.2], y: [-0.79, 0.79], z: [0.15, 0.55] } }],
    [{ meshes: ['body'], box: { x: [-1.55, 2.05], y: [-1, -0.48], z: [-0.55, 0.4] } }],
    [{ meshes: ['body'], box: { x: [-1.55, 2.05], y: [0.48, 1], z: [-0.55, 0.4] } }],
  ])
  for (const list of [lamps, left, right, hood, nose, tail, deck, port, starboard])
    if (list.length) main.add(...list)
  const get = (...names: string[]) => names.map((n) => main.children.find((o) => o.name === n)!).filter(Boolean)
  part('Tub', get('interior_dark', 'carpet', 'metal'), [0, 0.5, 0], 0.346, 0.458)
  part('Cabin', get('leather', 'trim', 'interior_light', 'plastic_gray', 'blue'), [0, 0.8, 0], 0.386, 0.517)
  part(
    'Carbon',
    [...get('carbon_fibre_trim', 'carbon_fibre'), car.getObjectByName('steering_wheel')!],
    [0, 0.89, -0.08],
    0.436,
    0.559,
  )
  part('Left flanks', port, [-0.8, 0.27, 0], 0.513, 0.661)
  part('Right flanks', starboard, [0.8, 0.27, 0], 0.526, 0.671)
  part('Rear bumper', tail, [0, 0.26, 0.88], 0.54, 0.684)
  part('Nose', nose, [0, 0.18, -0.85], 0.555, 0.705)
  part('Rear deck', deck, [0, 1.04, 0.18], 0.571, 0.736)
  part('Left door', left, [-1.12, 0.48, 0], 0.588, 0.774)
  part('Right door', right, [1.12, 0.48, 0], 0.598, 0.792)
  part('Bonnet', hood, [0, 1.22, -0.12], 0.612, 0.819)
  part('Windshield surround', get('body', 'yellow_trim'), [0, 0.83, 0], 0.64, 0.804)
  part('Optics', lamps, [0, 0.5, -0.4], 0.775, 0.884)
  part('Glass and finish', [main], [0, 0.58, 0], 0.807, 0.919)
  const mat = document.createElement('canvas')
  mat.width = mat.height = 128
  const ctx = mat.getContext('2d')!
  const shade = ctx.createRadialGradient(64, 64, 3, 64, 64, 64)
  shade.addColorStop(0, '#000')
  shade.addColorStop(0.65, '#000d')
  shade.addColorStop(1, '#0000')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 128, 128)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.62, 5.2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(mat),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      color: 0x000000,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  scene.add(shadow)
  return (p: number) => {
    nodes.forEach((update) => update(p))
    shadow.material.opacity = smooth(0.23, 0.85, p) * 0.8
    ink.opacity = smooth(0, 0.064, p) * (0.57 - 0.36 * smooth(0.14, 0.38, p)) * (1 - smooth(0.62, 0.8, p))
    draft.visible = ink.opacity > 0
  }
}

function clear(root: T.Object3D) {
  const assets = new Set<T.BufferGeometry | T.Material | T.Texture>()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.Line)) return
    assets.add(o.geometry)
    for (const m of [o.material].flat()) {
      assets.add(m)
      for (const v of Object.values(m)) if (v instanceof T.Texture) assets.add(v)
    }
  })
  assets.forEach((a) => a.dispose())
}

/** One lazy renderer. No orbit controls, global ticker or wheel interception. */
export function mountAssembly(canvas: HTMLCanvasElement, ready: () => void, failed: () => void) {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-3, 3, 2, -2, 0.1, 50)
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.13
  const draco = new DRACOLoader().setDecoderPath(carModel.dracoPath).setWorkerLimit(2)
  let sample: ReturnType<typeof rig> | undefined
  let disposed = false,
    last = -1,
    width = 0,
    height = 0,
    progress = 0
  function draw(p: number) {
    progress = p
    if (!sample || disposed) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (width === w && height === h && last === p) return
    if (width !== w || height !== h) {
      width = w
      height = h
      const ratio = Math.min(devicePixelRatio, 1.75, 1800 / w, 1200 / h)
      renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false)
    }
    last = p
    sample(p)
    const settle = smooth(0.73, 0.985, p)
    const yaw = 1.43 - 0.48 * smooth(0.04, 0.37, p) + 0.37 * smooth(0.38, 0.59, p) - 0.32 * settle
    const pitch = 0.81 - 0.31 * smooth(0.06, 0.35, p) + 0.12 * smooth(0.4, 0.58, p) - 0.37 * settle
    const target = 0.56 + 0.26 * smooth(0.34, 0.58, p) - 0.26 * settle
    camera.position.set(
      -10 * Math.sin(yaw) * Math.cos(pitch),
      target + 10 * Math.sin(pitch),
      -10 * Math.cos(yaw) * Math.cos(pitch),
    )
    camera.lookAt(0, target, 0)
    const span = 5.67 + 0.33 * smooth(0.14, 0.25, p) + 0.91 * smooth(0.42, 0.55, p) - 1.68 * settle
    const tall = 4.25 - 0.42 * smooth(0.1, 0.35, p) + 0.55 * smooth(0.43, 0.58, p) - 1.54 * settle
    const half = Math.max(span / 2, (tall * w) / h / 2)
    camera.right = half
    camera.left = -half
    camera.top = (half * h) / w
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  const ro = new ResizeObserver(() => draw(progress))
  ro.observe(canvas)
  function stop() {
    if (disposed) return
    disposed = true
    ro.disconnect()
    canvas.removeEventListener('webglcontextlost', fail)
    draco.dispose()
    scene.environment?.dispose()
    clear(scene)
    renderer.dispose()
  }
  function fail() {
    if (disposed) return
    stop()
    failed()
  }
  canvas.addEventListener('webglcontextlost', fail)
  new GLTFLoader()
    .setDRACOLoader(draco)
    .loadAsync(carModel.src)
    .then(({ scene: source }) => {
      if (disposed) {
        clear(source)
        return
      }
      scene.environment = studioEnvironment(renderer)
      const fill = new T.HemisphereLight(0xf1f7ff, 0x8590a0, 0.64)
      const key = new T.DirectionalLight(0xfff7e9, 1.25)
      key.position.set(-2, 6, -4)
      scene.add(source, fill, key)
      sample = rig(scene, source.children[0])
      draw(progress)
      if (!disposed) ready()
    })
    .catch(fail)
  return { draw, stop }
}
