/** The three.js scene behind CarViewer: studio, car materials, camera moves. Loaded only with the 3D viewer. */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { carModel } from '../config/images'
import { backdrops, cameraViews, paintFinishes, type Backdrop, type Build, type CameraView, type CarPart } from '../lib/configurator'
import { carbonWeave, floorFade, lensGlow, lightPool, makeCalipers, studioEnvironment, triplanar } from './carMaterials'
import { paintBadges } from './carBadges'
import { carRig, cutOut } from './carRig'

export interface Scene {
  apply: (b: Build) => void
  goTo: (v: CameraView, spin?: boolean) => void
  setBackdrop: (b: Backdrop) => void
  /** Scripted camera: glide toward this position and target (scroll-driven chapters). */
  fly: (pos: THREE.Vector3Tuple, target: THREE.Vector3Tuple, speed?: number) => void
  /** Turns the car and the stage dial, in radians. */
  spin: (angle: number) => void
  /** Headlights and daytime running lights on or off, with a short electronic fade. */
  setLights: (on: boolean) => void
  /** Opens or closes the doors or the bonnet (with `parts`). The camera stays where the visitor left it. */
  setPart: (part: CarPart, open: boolean) => void
  /** Stops the idle turn, so the view stays exactly where it is until the visitor moves it. */
  holdCamera: () => void
}

export interface SceneOptions {
  /** The car alone on a transparent background (renders the homepage cut-outs). */
  alpha?: boolean
  /** Camera driven by code only: no orbit controls, no auto-rotate, no opening flight. */
  scripted?: boolean
  /** The built studio set: dial rings on the floor, light blades and an overhead softbox. */
  stage?: boolean
  /** Cut out the doors and bonnet so they can open (the configurator; the homepage chapter has no use for them). */
  parts?: boolean
}

/**
 * A precision-instrument set built from primitives: a dial of 120 ticks with a red index ring
 * around the turntable, five vertical light blades on an arc behind the car and a long softbox
 * overhead. All emissive, so they read in the paint and in the mirror floor without extra lights.
 */
function buildStage() {
  const stage = new THREE.Group()
  const line = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false, side: THREE.DoubleSide })
  const flat = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0.004) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return m }

  const dial = new THREE.Group()
  dial.add(flat(new THREE.RingGeometry(3.05, 3.075, 160), line('#ee3f3f')))
  dial.add(flat(new THREE.RingGeometry(3.55, 3.56, 160), line('#e9e7e2', 0.35)))
  dial.add(flat(new THREE.RingGeometry(4.6, 4.605, 160), line('#e9e7e2', 0.12)))
  const tick = new THREE.PlaneGeometry(0.012, 1)
  const ticks = new THREE.InstancedMesh(tick, line('#e9e7e2', 0.5), 120)
  const m = new THREE.Matrix4()
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2
    const len = i % 10 === 0 ? 0.32 : i % 5 === 0 ? 0.2 : 0.1
    const r = 3.6 + len / 2
    m.compose(new THREE.Vector3(Math.sin(a) * r, 0.004, Math.cos(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, a)), new THREE.Vector3(1, len, 1))
    ticks.setMatrixAt(i, m)
  }
  dial.add(ticks)
  stage.add(dial)

  const blade = new THREE.BoxGeometry(0.035, 3.4, 0.035)
  const bladeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(2.2), toneMapped: false })
  for (let i = 0; i < 5; i++) {
    // Behind the car as seen from the front views (the nose points to -z).
    const a = (i - 2) * 0.32
    const b = new THREE.Mesh(blade, bladeMat)
    b.position.set(Math.sin(a) * 7.5, 1.7, Math.cos(a) * 7.5)
    stage.add(b)
  }
  const softbox = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.6), toneMapped: false, side: THREE.DoubleSide }))
  softbox.rotation.x = Math.PI / 2
  softbox.position.y = 4.2
  stage.add(softbox)
  return { stage, dial }
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const BG = backdrops[0].bg
const finishes = { polished: { metalness: 1, roughness: 0.12 }, satin: { metalness: 0.9, roughness: 0.38 }, matte: { metalness: 0.6, roughness: 0.75 } }

/** `alpha` renders the car alone on a transparent background (used to render the homepage hero cut-out). */
export function buildScene(canvas: HTMLCanvasElement, host: HTMLElement, onStatus: (s: 'ready' | 'error' | 'lost') => void, onProgress: (pct: number | null) => void, { alpha = false, scripted = false, stage = false, parts = false }: SceneOptions = {}): Scene & { dispose: () => void; render: () => void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, preserveDrawingBuffer: alpha })
  const dpr = Math.min(window.devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  // The cut-out renders draw a 9600px-wide buffer; a full-size glass (transmission) pass at that size fails and leaves the
  // headlight covers opaque, so it runs at half size there.
  if (alpha) renderer.transmissionResolutionScale = 0.5
  // Khronos PBR Neutral keeps paint colors true to the swatches (ACES shifts reds and yellows).
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.1

  const scene = new THREE.Scene()
  scene.background = alpha ? null : new THREE.Color(BG)
  scene.environment = studioEnvironment(renderer)

  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 0.5
  controls.maxDistance = 10
  controls.maxPolarAngle = Math.PI / 2 - 0.04
  controls.enabled = !scripted
  // OrbitControls sets touch-action: none on the canvas even when disabled, so a scroll-driven
  // scene would swallow every swipe on phones: detach its listeners and give the canvas back.
  if (scripted) controls.disconnect()
  controls.autoRotate = !reducedMotion() && !scripted
  controls.autoRotateSpeed = 0.5
  controls.addEventListener('start', () => { controls.autoRotate = false; flight = null })
  // Opening shot: the camera glides in from a wide, high angle once the model is ready.
  const front = cameraViews.front
  const still = reducedMotion() || scripted
  camera.position.set(...front.pos).multiplyScalar(still ? 1 : 1.7).setY(still ? front.pos[1] : 4.2)
  controls.target.set(...front.target)

  // Polished showroom floor: a mirror under a dark, partly transparent layer that fades into the page.
  const mirror = new Reflector(new THREE.CircleGeometry(14, 64), { color: 0x8a8a8a, clipBias: 0.003 })
  mirror.rotation.x = -Math.PI / 2
  let fade = floorFade(BG)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, toneMapped: false }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.001
  if (!alpha) scene.add(mirror, floor)
  const set = stage && !alpha ? buildStage() : null
  if (set) scene.add(set.stage)
  // The car and its generated calipers turn together, like a turntable.
  const turntable = new THREE.Group()
  scene.add(turntable)

  const weave = carbonWeave()
  const leatherGrain = new THREE.TextureLoader().load(carModel.leatherGrain, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true })
  // Clearcoated metallic paint with flakes under the lacquer.
  const paint = triplanar(new THREE.MeshPhysicalMaterial({ color: '#a3121a', metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.02 }), { scale: 1, flakes: 0.0015 })
  const rims = new THREE.MeshStandardMaterial({ color: '#c2c5ca', ...finishes.polished })
  const calipers = new THREE.MeshPhysicalMaterial({ color: '#e2b007', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 })
  const discs = new THREE.MeshStandardMaterial({ color: '#6b6e73', metalness: 1, roughness: 0.42 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.88 })
  const leather = triplanar(new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: 0.55 }), { height: leatherGrain, scale: 5, depth: 0.0003 })
  const carbon = triplanar(new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03 }), { map: weave.map, height: weave.height, scale: 1 / 0.072, depth: 0.0004 })
  const blackGloss = new THREE.MeshPhysicalMaterial({ color: BG, roughness: 0.2, clearcoat: 1 })
  // The model's pale cabin plastics and arch liners look out of place, so darken them.
  const cabinTrim = new THREE.MeshStandardMaterial({ color: '#2a2a2d', roughness: 0.6 })
  // Tinted glass: full-strength reflections, darker view through.
  const glass = new THREE.MeshPhysicalMaterial({ color: '#8e979f', metalness: 0, roughness: 0.02, transmission: 1, ior: 1.5 })
  const carbonParts: THREE.Mesh[] = []
  // Headlights: daytime running lights and the main lamps fade separately (the ignition runs one after the other).
  // The homepage chapter keeps them a touch lower than the studio.
  const peak = { lens: stage ? 2.2 : 2.8, drl: stage ? 3.2 : 4, housing: stage ? 0.05 : 0.07, pool: stage ? 0.2 : 0.28 }
  const glow: Partial<Record<'lens' | 'drl' | 'housing', THREE.MeshStandardMaterial>> = {}
  const day = { v: 0, target: 0, rate: 1, delay: 0 }
  const lamp = { v: 0, target: 0, rate: 1, delay: 0 }
  let lightsOn = false
  const poolTex = lightPool()
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: '#fff1e0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  const smooth = (v: number) => v * v * (3 - 2 * v)
  const showLights = () => {
    if (glow.lens) glow.lens.emissiveIntensity = peak.lens * smooth(lamp.v)
    if (glow.housing) glow.housing.emissiveIntensity = peak.housing * smooth(lamp.v)
    if (glow.drl) glow.drl.emissiveIntensity = peak.drl * smooth(day.v)
    poolMat.opacity = peak.pool * smooth(lamp.v)
  }
  const settleLights = () => { day.v = day.target; lamp.v = lamp.target; day.delay = lamp.delay = 0; showLights() }
  // Doors and bonnet: each part turns on its hinge toward its target, eased, and can reverse midway.
  interface Hinge { pivot: THREE.Group; window: THREE.Mesh[]; axis: THREE.Vector3; angle: number; open: number; close: number; t: number; target: number }
  const hinged: Partial<Record<CarPart, Hinge[]>> = {}
  const wanted: Partial<Record<CarPart, boolean>> = {}
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
  const turn = (p: Hinge) => {
    p.pivot.quaternion.setFromAxisAngle(p.axis, p.angle * ease(p.t))
    for (const m of p.window) m.visible = p.t < 0.02
  }
  // Clear glass over the headlights (the rest of the glass is tinted), glossy enamel for the badges.
  const coverGlass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0, roughness: 0, transmission: 1, ior: 1.5 })
  const badge = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 })
  const lensTex = lensGlow()
  let badgeTex: THREE.Texture | null = null

  let announce = false
  let disposed = false
  const draco = new DRACOLoader().setDecoderPath(carModel.dracoPath)
  const loader = new GLTFLoader().setDRACOLoader(draco)
  loader.load(carModel.src, (gltf) => {
    // Closed before the file arrived: the model is never added, so free it here.
    if (disposed) return gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose() } })
    const car = gltf.scene.children[0]
    car.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      // GLTFLoader de-duplicates repeated names (tire, tire_1, ...), hence startsWith.
      const n = o.name
      if (n === 'body') o.material = paint
      else if (n.startsWith('rim_') || n.startsWith('wheel')) o.material = rims
      else if (n.startsWith('brake')) o.material = discs
      else if (n.startsWith('tire')) o.material = rubber
      else if (n.startsWith('carbon') || n === 'steering_carbon') carbonParts.push(o)
      else if (n === 'interior_dark' || n === 'interior_light' || n === 'carpet') o.material = cabinTrim
      else if (n === 'glass') o.material = glass
      else if (n === 'leather' || n === 'steering_leather') o.material = leather
    })
    const main = car.getObjectByName(carRig.root)!
    // Before any cutting, so the bonnet badge keeps its UVs when it moves with the bonnet.
    badgeTex = paintBadges(car, main, badge)
    const names = parts ? (Object.keys(carRig.parts) as CarPart[]) : []
    const rigs = names.flatMap((name) => carRig.parts[name].map((rig) => ({ name, rig })))
    const { lens: lensPick, drl: drlPick, housing: housingPick, cover: coverPick } = carRig.lights
    const [lens, drl, housing, cover, ...moving] = cutOut(main, [[lensPick], [drlPick], [housingPick], [coverPick], ...rigs.flatMap(({ rig }) => [rig.pick, rig.window ?? []])])
    main.add(...cover)
    for (const m of cover) m.material = coverGlass
    // Own material instances, so the lights never touch the same material elsewhere on the car.
    const lit = (meshes: THREE.Mesh[], color: string, look: Partial<THREE.MeshStandardMaterial>) => {
      const m = (meshes[0].material as THREE.MeshStandardMaterial).clone()
      Object.assign(m, look)
      m.emissive.set(color)
      m.emissiveIntensity = 0
      main.add(...meshes)
      for (const x of meshes) x.material = m
      return m
    }
    // Flat UVs across each lens as seen from ahead, so its glow falls off from a hot centre to a cooler rim.
    for (const m of lens) {
      const pos = m.geometry.attributes.position, idx = m.geometry.index!
      const uv = new Float32Array(pos.count * 2)
      for (const s of [-1, 1]) {
        const used = Array.from(idx.array).filter((i) => Math.sign(pos.getY(i)) === s)
        if (!used.length) continue
        const ys = used.map((i) => pos.getY(i)), zs = used.map((i) => pos.getZ(i))
        const [y0, y1, z0, z1] = [Math.min(...ys), Math.max(...ys), Math.min(...zs), Math.max(...zs)]
        const r = Math.max(y1 - y0, z1 - z0) / 2
        for (const i of used) { uv[i * 2] = 0.5 + (pos.getY(i) - (y0 + y1) / 2) / (2 * r); uv[i * 2 + 1] = 0.5 + (pos.getZ(i) - (z0 + z1) / 2) / (2 * r) }
      }
      m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    }
    glow.lens = lit(lens, '#fff6ec', { color: new THREE.Color('#1c1e21'), roughness: 0.08, metalness: 0, emissiveMap: lensTex })
    glow.drl = lit(drl, '#f7f9ff', { color: new THREE.Color('#9a9da2'), roughness: 0.3 })
    // The reflector bowl around the lens: polished metal that picks up the studio and, faintly, the lamp.
    glow.housing = lit(housing, '#fff0dd', { color: new THREE.Color('#b8bcc2'), metalness: 1, roughness: 0.2 })
    rigs.forEach(({ name, rig }, i) => {
      const pivot = new THREE.Group()
      pivot.position.set(...rig.hinge)
      const seal = moving[i * 2 + 1]
      for (const m of [...moving[i * 2], ...seal]) {
        m.position.sub(pivot.position)
        if (m.name.startsWith('carbon')) carbonParts.push(m)
        pivot.add(m)
      }
      main.add(pivot)
      ;(hinged[name] ??= []).push({ pivot, window: seal, axis: new THREE.Vector3(...rig.axis).normalize(), angle: THREE.MathUtils.degToRad(rig.angle), open: rig.open, close: rig.close, t: wanted[name] ? 1 : 0, target: wanted[name] ? 1 : 0 })
    })
    for (const p of Object.values(hinged).flat()) turn(p)
    if (!alpha) {
      for (const [x, y] of carRig.lights.lamps) {
        // Model frame to car frame: x→z, y→x, z→y (the main node's rotation).
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.8), poolMat)
        pool.rotation.x = -Math.PI / 2
        pool.position.set(y * 0.95, 0.006, x - 1.2)
        pool.renderOrder = 3
        car.add(pool)
      }
    }
    lamp.target = day.target = lightsOn ? 1 : 0
    // The ignition: daytime lights first, then the headlights, played once the car is on screen.
    day.rate = 1 / 0.5
    lamp.rate = 1 / 0.55
    lamp.delay = 0.3
    if (still) settleLights()
    // Baked contact shadow shipped with the model, sized as in the three.js example.
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4),
      new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(carModel.shadow), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.003
    shadow.renderOrder = 2
    if (!alpha) car.add(shadow)
    turntable.add(car, ...makeCalipers(car, calipers))
    if (current) apply(current, true)
    if (!still) flight = { pos: new THREE.Vector3(...front.pos), target: new THREE.Vector3(...front.target), speed: 1.6 }
    // Reported after the first frame with the car is drawn, never on a blank canvas.
    announce = true
  }, (e) => !disposed && onProgress(e.total ? Math.round((e.loaded / e.total) * 100) : null), () => !disposed && onStatus('error'))

  // three.js stops drawing when the driver drops the context; the viewer then offers a fresh start.
  const onLost = () => onStatus('lost')
  canvas.addEventListener('webglcontextlost', onLost)

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host
    renderer.setSize(w, h, false)
    // The floor reflection is faint, so a lower resolution (with MSAA) is enough.
    mirror.getRenderTarget().setSize(Math.round(w * dpr * 0.75), Math.round(h * dpr * 0.75))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()

  // No rendering while the viewer is scrolled out of view.
  let onScreen = true
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting })
  io.observe(host)

  let flight: { pos: THREE.Vector3; target: THREE.Vector3; speed: number } | null = null
  let spinTo = 0
  // Colors ease to their new value, so each change is visible as it happens.
  const fades: [THREE.Color, THREE.Color][] = []
  let last = 0
  renderer.setAnimationLoop((t) => {
    const dt = Math.min((t - last) / 1000, 0.1)
    last = t
    if (!onScreen) return
    const k = 1 - Math.exp(-dt * 6)
    for (const [c, target] of fades) c.lerp(target, k)
    let lightsMoved = false
    for (const c of [day, lamp]) {
      if (c.delay > 0) { c.delay -= dt; continue }
      if (c.v === c.target) continue
      c.v = c.target > c.v ? Math.min(c.target, c.v + c.rate * dt) : Math.max(c.target, c.v - c.rate * dt)
      lightsMoved = true
    }
    if (lightsMoved) showLights()
    for (const p of Object.values(hinged).flat()) {
      if (p.t === p.target) continue
      const step = dt / (p.target > p.t ? p.open : p.close)
      p.t = p.target > p.t ? Math.min(p.target, p.t + step) : Math.max(p.target, p.t - step)
      turn(p)
    }
    if (flight) {
      const f = 1 - Math.exp(-dt * 4 * flight.speed)
      camera.position.lerp(flight.pos, f)
      controls.target.lerp(flight.target, f)
      if (camera.position.distanceTo(flight.pos) < 0.001 && controls.target.distanceTo(flight.target) < 0.001) flight = null
    }
    turntable.rotation.y += (spinTo - turntable.rotation.y) * (1 - Math.exp(-dt * 5))
    if (set) set.dial.rotation.y = turntable.rotation.y * 0.5
    if (scripted) camera.lookAt(controls.target)
    else controls.update(dt)
    renderer.render(scene, camera)
    if (announce) { announce = false; onStatus('ready') }
  })

  let current: Build | null = null
  const fadeTo = (c: THREE.Color, value: string, now: boolean) => {
    const target = new THREE.Color(value)
    const i = fades.findIndex(([x]) => x === c)
    if (i >= 0) fades.splice(i, 1)
    if (now || reducedMotion()) c.copy(target)
    else fades.push([c, target])
  }
  function apply(b: Build, now = false) {
    current = b
    fadeTo(paint.color, b.paint.color, now)
    const { flakes, ...coat } = paintFinishes[b.coat.id as keyof typeof paintFinishes]
    Object.assign(paint, coat)
    paint.userData.flakeAmount.value = flakes
    fadeTo(rims.color, b.wheels.color, now)
    Object.assign(rims, finishes[b.finish.id as keyof typeof finishes])
    fadeTo(calipers.color, b.calipers.color, now)
    fadeTo(leather.color, b.interior.color, now)
    const trim = b.carbon.id === 'carbon' ? carbon : b.carbon.id === 'black' ? blackGloss : paint
    for (const m of carbonParts) m.material = trim
  }

  return {
    apply: (b) => apply(b),
    render: () => renderer.render(scene, camera),
    setBackdrop: (b) => {
      if (alpha) return
      ;(scene.background as THREE.Color).set(b.bg)
      fade.dispose()
      fade = floorFade(b.bg, b.pool)
      floor.material.map = fade
      scene.environmentIntensity = b.light
      renderer.toneMappingExposure = b.exposure
    },
    goTo: (v, spin = false) => {
      controls.autoRotate = spin && !reducedMotion()
      const pos = new THREE.Vector3(...cameraViews[v].pos)
      const target = new THREE.Vector3(...cameraViews[v].target)
      if (reducedMotion()) { camera.position.copy(pos); controls.target.copy(target) }
      else flight = { pos, target, speed: 1 }
    },
    fly: (pos, target, speed = 2.5) => {
      flight = { pos: new THREE.Vector3(...pos), target: new THREE.Vector3(...target), speed }
      if (reducedMotion()) { camera.position.copy(flight.pos); controls.target.copy(flight.target); flight = null }
    },
    spin: (angle) => { spinTo = angle },
    setLights: (on) => {
      lightsOn = on
      if (!glow.lens) return // applied when the model arrives
      day.target = lamp.target = on ? 1 : 0
      day.rate = lamp.rate = 1 / 0.32
      day.delay = lamp.delay = 0
      if (reducedMotion()) settleLights()
    },
    setPart: (part, open) => {
      wanted[part] = open
      for (const p of hinged[part] ?? []) {
        p.target = open ? 1 : 0
        if (reducedMotion()) { p.t = p.target; turn(p) }
      }
    },
    holdCamera: () => { controls.autoRotate = false },
    dispose: () => {
      disposed = true
      canvas.removeEventListener('webglcontextlost', onLost)
      renderer.setAnimationLoop(null)
      ro.disconnect()
      io.disconnect()
      controls.dispose()
      draco.dispose()
      scene.environment?.dispose()
      for (const t of [weave.map, weave.height, leatherGrain, fade, poolTex, lensTex, badgeTex]) t?.dispose()
      mirror.dispose()
      // Every material drawn, plus the trim finishes not applied right now (apply swaps them in and out).
      const materials = new Set<THREE.Material>([paint, carbon, blackGloss])
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        for (const m of [o.material].flat()) materials.add(m)
      })
      for (const m of materials) {
        // Includes textures from the model file and the shadow image; disposing one twice is harmless.
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
        m.dispose()
      }
      renderer.dispose()
    },
  }
}
