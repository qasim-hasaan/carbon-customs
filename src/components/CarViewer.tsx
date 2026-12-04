import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { carModel } from '../config/images'
import { cameraViews, type Build, type CameraView } from '../lib/configurator'

interface Scene {
  paint: THREE.MeshPhysicalMaterial
  rims: THREE.MeshStandardMaterial
  leather: THREE.MeshStandardMaterial
  goTo: (v: CameraView) => void
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function buildScene(canvas: HTMLCanvasElement, host: HTMLElement, onStatus: (s: 'ready' | 'error') => void): Scene & { dispose: () => void } {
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
  const rims = new THREE.MeshStandardMaterial({ color: '#c2c5ca', metalness: 1, roughness: 0.35 })
  const leather = new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: 0.7 })
  // The model's pale cabin plastics and arch liners look out of place, so darken them.
  const cabinTrim = new THREE.MeshStandardMaterial({ color: '#2a2a2d', roughness: 0.6 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.25, roughness: 0, transmission: 1 })

  const draco = new DRACOLoader().setDecoderPath(carModel.dracoPath)
  const loader = new GLTFLoader().setDRACOLoader(draco)
  loader.load(carModel.src, (gltf) => {
    const car = gltf.scene.children[0]
    car.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      if (o.name === 'body') o.material = paint
      // GLTFLoader de-duplicates repeated names (wheel, wheel_1, ...), hence startsWith.
      else if (o.name.startsWith('rim_') || o.name.startsWith('wheel')) o.material = rims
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
    onStatus('ready')
  }, undefined, () => onStatus('error'))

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

  return {
    paint, rims, leather,
    goTo: (v) => {
      controls.autoRotate = false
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
      scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose() })
      renderer.dispose()
    },
  }
}

/** Interactive 3D preview of a build. Drag to orbit, scroll or pinch to zoom. */
export function CarViewer({ build, view }: { build: Build; view: CameraView }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'no-webgl'>(() =>
    document.createElement('canvas').getContext('webgl2') ? 'loading' : 'no-webgl')

  const noWebgl = status === 'no-webgl'
  useEffect(() => {
    if (noWebgl) return
    const s = buildScene(canvas.current!, host.current!, setStatus)
    scene.current = s
    return () => { scene.current = null; s.dispose() }
  }, [noWebgl])

  useEffect(() => {
    const s = scene.current
    if (!s) return
    s.paint.color.set(build.paint.color)
    s.rims.color.set(build.wheels.color)
    s.leather.color.set(build.interior.color)
  }, [build])

  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    scene.current?.goTo(view)
  }, [view])

  const message = { loading: 'Loading 3D model…', error: 'The 3D model could not be loaded. Please refresh the page.', 'no-webgl': '3D preview needs WebGL, which this browser has turned off.', ready: null }[status]

  return (
    <div ref={host} className="relative size-full">
      <canvas ref={canvas} className="block size-full cursor-grab touch-none active:cursor-grabbing" role="img"
        aria-label={`3D preview: ${carModel.name} in ${build.paint.label} with ${build.wheels.label} wheels and ${build.interior.label} interior`} />
      {message && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted" role="status">{message}</p>}
    </div>
  )
}
