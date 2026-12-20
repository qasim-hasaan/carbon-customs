import { Maximize, Minimize, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { carModel } from '../config/images'
import { backdrops, carParts, describeBuild, type Backdrop, type Build, type CameraView, type CarPart, type CarState } from '../lib/configurator'
import { buildScene, type Scene } from './carScene'
import { VehicleControls } from './VehicleControls'

const toolBtn = 'inline-flex min-h-11 items-center gap-2 border border-line-strong bg-bg/80 px-3 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent'

/**
 * Interactive 3D car. Drag or swipe to orbit, scroll or pinch to zoom; reset and full-screen buttons included.
 * With `car` and `onCar`, the headlights, doors and bonnet follow it, and a column of vehicle controls sits on its side
 * (inside the viewer, so they stay in full screen). They never move the camera.
 */
export function CarViewer({ build, view, onReset, backdrop = backdrops[0], car, onCar }: { build: Build; view: CameraView; onReset?: () => void; backdrop?: Backdrop; car?: CarState; onCar?: (c: CarState) => void }) {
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
    const s = buildScene(canvas.current!, host.current!, setStatus, setProgress, { parts: !!car })
    scene.current = s
    return () => { scene.current = null; s.dispose() }
    // Only whether there are controls matters here, not their state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noWebgl])

  useEffect(() => { scene.current?.apply(build) }, [build])
  useEffect(() => { scene.current?.setBackdrop(backdrop) }, [backdrop, noWebgl])
  // Only what changed is passed on, so each part moves only when its own control changes.
  const was = useRef<CarState | null>(null)
  useEffect(() => {
    const s = scene.current
    if (!s || !car) return
    // After the first sync, every change is the visitor pressing a control: the camera holds still from then on.
    if (was.current) s.holdCamera()
    if (was.current?.headlights !== car.headlights) s.setLights(car.headlights)
    for (const p of Object.keys(carParts) as CarPart[]) if ((was.current?.[p] ?? false) !== car[p]) s.setPart(p, car[p])
    was.current = car
  }, [car, noWebgl])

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
    <div ref={host} data-lenis-prevent data-native-cursor className="relative size-full transition-colors duration-700" style={{ background: backdrop.bg }}>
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
      {status === 'ready' && car && onCar && <VehicleControls car={car} onChange={onCar} />}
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
