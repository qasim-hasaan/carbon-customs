import { Maximize, Minimize, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { carModel } from '../config/images'
import { cameraViews, describeBuild, type Build, type CameraView } from '../lib/configurator'
import { carbonWeave, floorFade, makeCalipers, studioEnvironment, triplanar } from './carMaterials'

interface Scene {
  apply: (b: Build) => void
  goTo: (v: CameraView, spin?: boolean) => void
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const BG = '#0b0b0c'
const finishes = { polished: { metalness: 1, roughness: 0.12 }, satin: { metalness: 0.9, roughness: 0.38 }, matte: { metalness: 0.6, roughness: 0.75 } }

function buildScene(canvas: HTMLCanvasElement, host: HTMLElement, onStatus: (s: 'ready' | 'error') => void, onProgress: (pct: number) => void): Scene & { dispose: () => void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  const dpr = Math.min(window.devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  // Khronos PBR Neutral keeps paint colors true to the swatches (ACES shifts reds and yellows).
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.1

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(BG)
  scene.environment = studioEnvironment(renderer)

  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 0.5
  controls.maxDistance = 10
  controls.maxPolarAngle = Math.PI / 2 - 0.04
  controls.autoRotate = !reducedMotion()
  controls.autoRotateSpeed = 0.5
  controls.addEventListener('start', () => { controls.autoRotate = false; flight = null })
  // Opening shot: the camera glides in from a wide, high angle once the model is ready.
  const front = cameraViews.front
  camera.position.set(...front.pos).multiplyScalar(reducedMotion() ? 1 : 1.7).setY(reducedMotion() ? front.pos[1] : 4.2)
  controls.target.set(...front.target)

  // Polished showroom floor: a mirror under a dark, partly transparent layer that fades into the page.
  const mirror = new Reflector(new THREE.CircleGeometry(14, 64), { color: 0x8a8a8a, clipBias: 0.003 })
  mirror.rotation.x = -Math.PI / 2
  const fade = floorFade(BG)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, toneMapped: false }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.001
  scene.add(mirror, floor)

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

  const draco = new DRACOLoader().setDecoderPath(carModel.dracoPath)
  const loader = new GLTFLoader().setDRACOLoader(draco)
  loader.load(carModel.src, (gltf) => {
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
    // Baked contact shadow shipped with the model, sized as in the three.js example.
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4),
      new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(carModel.shadow), blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.003
    shadow.renderOrder = 2
    car.add(shadow)
    scene.add(car, ...makeCalipers(car, calipers))
    if (current) apply(current, true)
    if (!reducedMotion()) flight = { pos: new THREE.Vector3(...front.pos), target: new THREE.Vector3(...front.target), speed: 1.6 }
    onStatus('ready')
  }, (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100)), () => onStatus('error'))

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
  // Colors ease to their new value, so each change is visible as it happens.
  const fades: [THREE.Color, THREE.Color][] = []
  let last = 0
  renderer.setAnimationLoop((t) => {
    const dt = Math.min((t - last) / 1000, 0.1)
    last = t
    if (!onScreen) return
    const k = 1 - Math.exp(-dt * 6)
    for (const [c, target] of fades) c.lerp(target, k)
    if (flight) {
      const f = 1 - Math.exp(-dt * 4 * flight.speed)
      camera.position.lerp(flight.pos, f)
      controls.target.lerp(flight.target, f)
      if (camera.position.distanceTo(flight.pos) < 0.01) flight = null
    }
    controls.update(dt)
    renderer.render(scene, camera)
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
    fadeTo(rims.color, b.wheels.color, now)
    Object.assign(rims, finishes[b.finish.id as keyof typeof finishes])
    fadeTo(calipers.color, b.calipers.color, now)
    fadeTo(leather.color, b.interior.color, now)
    const trim = b.carbon.id === 'carbon' ? carbon : b.carbon.id === 'black' ? blackGloss : paint
    for (const m of carbonParts) m.material = trim
  }

  return {
    apply: (b) => apply(b),
    goTo: (v, spin = false) => {
      controls.autoRotate = spin && !reducedMotion()
      const pos = new THREE.Vector3(...cameraViews[v].pos)
      const target = new THREE.Vector3(...cameraViews[v].target)
      if (reducedMotion()) { camera.position.copy(pos); controls.target.copy(target) }
      else flight = { pos, target, speed: 1 }
    },
    dispose: () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      io.disconnect()
      controls.dispose()
      draco.dispose()
      scene.environment?.dispose()
      for (const t of [weave.map, weave.height, leatherGrain, fade]) t.dispose()
      mirror.dispose()
      scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose() })
      renderer.dispose()
    },
  }
}

const toolBtn = 'inline-flex min-h-11 items-center gap-2 border border-line-strong bg-bg/80 px-3 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent'

/** Interactive 3D car. Drag or swipe to orbit, scroll or pinch to zoom; reset and full-screen buttons included. */
export function CarViewer({ build, view, onReset }: { build: Build; view: CameraView; onReset?: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'no-webgl'>(() =>
    document.createElement('canvas').getContext('webgl2') ? 'loading' : 'no-webgl')
  const [progress, setProgress] = useState(0)
  const [full, setFull] = useState(false)

  const noWebgl = status === 'no-webgl'
  useEffect(() => {
    if (noWebgl) return
    const s = buildScene(canvas.current!, host.current!, setStatus, setProgress)
    scene.current = s
    return () => { scene.current = null; s.dispose() }
  }, [noWebgl])

  useEffect(() => { scene.current?.apply(build) }, [build])

  const first = useRef(true)
  useEffect(() => {
    // The scene opens on the front view, so the first run only moves the camera if a step asked for another one.
    if (first.current) { first.current = false; if (view === 'front') return }
    scene.current?.goTo(view)
  }, [view])

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === host.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : host.current?.requestFullscreen())
  const reset = () => { scene.current?.goTo('front', true); onReset?.() }

  const message = { loading: `Loading 3D model… ${progress}%`, error: 'The 3D model could not be loaded. Please refresh the page.', 'no-webgl': '3D preview needs WebGL, which this browser has turned off.', ready: null }[status]

  return (
    <div ref={host} className="relative size-full bg-bg">
      <canvas ref={canvas} className={`block size-full cursor-grab touch-none transition-opacity duration-700 active:cursor-grabbing ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`} role="img"
        aria-label={`3D model of a ${carModel.name}: ${describeBuild(build)}. Drag to rotate, scroll or pinch to zoom.`} />
      {message && (
        <div className="absolute inset-0 grid place-items-center p-6" role="status">
          <div className="w-48 text-center text-sm text-muted">
            {message}
            {status === 'loading' && <div className="mt-3 h-px bg-line" aria-hidden><div className="h-px bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} /></div>}
          </div>
        </div>
      )}
      {status === 'ready' && (
        <div className="absolute right-3 top-3 flex gap-2 md:right-5 md:top-5">
          <button type="button" onClick={reset} className={toolBtn}><RotateCcw className="size-4" aria-hidden /> <span className="max-sm:sr-only">Reset view</span></button>
          {document.fullscreenEnabled && (
            <button type="button" onClick={toggleFull} aria-pressed={full} className={toolBtn}>
              {full ? <Minimize className="size-4" aria-hidden /> : <Maximize className="size-4" aria-hidden />}
              <span className="max-sm:sr-only">{full ? 'Exit full screen' : 'Full screen'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
