import { Maximize, Minimize, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { carModel } from '../config/images'
import { cameraViews, describeBuild, type Build, type CameraView } from '../lib/configurator'

interface Scene {
  apply: (b: Build) => void
  goTo: (v: CameraView, spin?: boolean) => void
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const finishes = { polished: { metalness: 1, roughness: 0.15 }, satin: { metalness: 0.85, roughness: 0.42 }, matte: { metalness: 0.45, roughness: 0.8 } }

/** A small 2x2 twill weave drawn on a canvas, tiled across carbon-fiber parts. */
function carbonTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const along = (x + y) % 4 < 2
    const grad = along ? g.createLinearGradient(x * 8, 0, x * 8 + 8, 0) : g.createLinearGradient(0, y * 8, 0, y * 8 + 8)
    grad.addColorStop(0, '#0c0d0f'); grad.addColorStop(0.5, '#2c2f34'); grad.addColorStop(1, '#0c0d0f')
    g.fillStyle = grad
    g.fillRect(x * 8, y * 8, 8, 8)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(10, 10)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function buildScene(canvas: HTMLCanvasElement, host: HTMLElement, onStatus: (s: 'ready' | 'error') => void, onProgress: (pct: number) => void): Scene & { dispose: () => void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.9

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0b0b0c')
  scene.fog = new THREE.Fog('#0b0b0c', 10, 22)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100)
  camera.position.set(...cameraViews.front.pos)
  const controls = new OrbitControls(camera, canvas)
  controls.target.set(...cameraViews.front.target)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 0.5
  controls.maxDistance = 10
  controls.maxPolarAngle = Math.PI / 2 - 0.04
  controls.autoRotate = !reducedMotion()
  controls.autoRotateSpeed = 0.5
  controls.addEventListener('start', () => { controls.autoRotate = false; flight = null })

  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: '#0f0f11', roughness: 0.8, envMapIntensity: 0.3 }))
  floor.rotation.x = -Math.PI / 2
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.42, 128), new THREE.MeshBasicMaterial({ color: '#b08d57' }))
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.002
  scene.add(floor, ring)

  const paint = new THREE.MeshPhysicalMaterial({ color: '#a3121a', metalness: 1, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.03 })
  const rims = new THREE.MeshStandardMaterial({ color: '#c2c5ca', metalness: 1, roughness: 0.15 })
  const calipers = new THREE.MeshPhysicalMaterial({ color: '#e2b007', roughness: 0.35, clearcoat: 1 })
  const leather = new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: 0.7 })
  const carbon = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: carbonTexture(), metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 })
  // The model's pale cabin plastics and arch liners look out of place, so darken them.
  const cabinTrim = new THREE.MeshStandardMaterial({ color: '#2a2a2d', roughness: 0.6 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.25, roughness: 0, transmission: 1 })
  const carbonParts: THREE.Mesh[] = []

  const draco = new DRACOLoader().setDecoderPath(carModel.dracoPath)
  const loader = new GLTFLoader().setDRACOLoader(draco)
  loader.load(carModel.src, (gltf) => {
    const car = gltf.scene.children[0]
    car.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      // GLTFLoader de-duplicates repeated names (wheel, wheel_1, ...), hence startsWith.
      if (o.name === 'body') o.material = paint
      else if (o.name.startsWith('rim_') || o.name.startsWith('wheel')) o.material = rims
      else if (o.name.startsWith('brake') && o.name !== 'brakes') o.material = calipers
      else if (o.name.startsWith('carbon')) carbonParts.push(o)
      else if (o.name === 'interior_dark' || o.name === 'interior_light' || o.name === 'carpet') o.material = cabinTrim
      else if (o.name === 'glass') o.material = glass
      else if (o.name === 'leather' || o.name === 'steering_leather') o.material = leather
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
    scene.add(car)
    if (current) apply(current)
    onStatus('ready')
  }, (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100)), () => onStatus('error'))

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()

  let flight: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null
  renderer.setAnimationLoop(() => {
    if (flight) {
      camera.position.lerp(flight.pos, 0.07)
      controls.target.lerp(flight.target, 0.07)
      if (camera.position.distanceTo(flight.pos) < 0.01) flight = null
    }
    controls.update()
    renderer.render(scene, camera)
  })

  let current: Build | null = null
  const blackGloss = new THREE.MeshPhysicalMaterial({ color: '#0b0b0c', roughness: 0.2, clearcoat: 1 })
  function apply(b: Build) {
    current = b
    paint.color.set(b.paint.color)
    rims.color.set(b.wheels.color)
    Object.assign(rims, finishes[b.finish.id as keyof typeof finishes])
    calipers.color.set(b.calipers.color)
    leather.color.set(b.interior.color)
    const trim = b.carbon.id === 'carbon' ? carbon : b.carbon.id === 'black' ? blackGloss : paint
    for (const m of carbonParts) m.material = trim
  }

  return {
    apply,
    goTo: (v, spin = false) => {
      controls.autoRotate = spin && !reducedMotion()
      const pos = new THREE.Vector3(...cameraViews[v].pos)
      const target = new THREE.Vector3(...cameraViews[v].target)
      if (reducedMotion()) { camera.position.copy(pos); controls.target.copy(target) }
      else flight = { pos, target }
    },
    dispose: () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      controls.dispose()
      draco.dispose()
      pmrem.dispose()
      carbon.map?.dispose()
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
    if (first.current) { first.current = false; return }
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
      <canvas ref={canvas} className="block size-full cursor-grab touch-none active:cursor-grabbing" role="img"
        aria-label={`3D model of a ${carModel.name}: ${describeBuild(build)}. Drag to rotate, scroll or pinch to zoom.`} />
      {message && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted" role="status">{message}</p>}
      {status === 'ready' && (
        <div className="absolute right-3 top-3 flex gap-2 md:right-5 md:top-5">
          <button type="button" onClick={reset} className={toolBtn}><RotateCcw className="size-4" aria-hidden /> Reset view</button>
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
