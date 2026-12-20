import { Maximize, Minimize, RotateCcw, RotateCw } from 'lucide-react'
import { useEffect, useReducer, useRef, useState } from 'react'
import { carModel } from '../config/images'
import { backdrops, carParts, describeBuild, type Backdrop, type Build, type CameraView, type CarPart, type CarState } from '../lib/configurator'
import { nextViewerStatus, viewerFailed, viewerProblems, type ViewerStatus } from '../lib/viewerState'
import { buildScene, type Scene } from './carScene'
import { VehicleControls } from './VehicleControls'

// No download progress for this long counts as a failed load.
export const LOAD_STALL_MS = 25_000

const toolBtn = 'inline-flex min-h-11 items-center gap-2 border border-line-strong bg-bg/80 px-3 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent'

/**
 * Interactive 3D car. Drag or swipe to orbit, scroll or pinch to zoom; reset and full-screen buttons included.
 * With `car` and `onCar`, the headlights, doors and bonnet follow it, and a column of vehicle controls sits on its side
 * (inside the viewer, so they stay in full screen). They never move the camera.
 * It is transparent until the first frame of the car is drawn, so the poster behind it shows while it loads or after it fails.
 */
export function CarViewer({ build, view, onReset, backdrop = backdrops[0], car, onCar, onStatus, onRetry }: { build: Build; view: CameraView; onReset?: () => void; backdrop?: Backdrop; car?: CarState; onCar?: (c: CarState) => void; onStatus?: (s: ViewerStatus) => void; onRetry?: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene | null>(null)
  const [status, send] = useReducer(nextViewerStatus, null, (): ViewerStatus =>
    document.createElement('canvas').getContext('webgl2') ? 'loading' : 'no-webgl')
  const [progress, setProgress] = useState(0)
  const [full, setFull] = useState(false)

  // Any download progress counts as activity, with or without a known size; only silence times out.
  const lastActivity = useRef(0)
  const onProgress = (pct: number | null) => {
    lastActivity.current = performance.now()
    if (pct !== null) setProgress(pct)
  }
  // A failed viewer frees its scene at once; Retry mounts a new one.
  const failed = viewerFailed(status)
  useEffect(() => {
    if (failed) return
    const s = buildScene(canvas.current!, host.current!, send, onProgress, { parts: !!car })
    scene.current = s
    return () => { scene.current = null; s.dispose() }
    // Only whether there are controls matters here, not their state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed])
  useEffect(() => { onStatus?.(status) }, [status, onStatus])
  useEffect(() => {
    if (status !== 'loading') return
    lastActivity.current = performance.now()
    const t = setInterval(() => { if (performance.now() - lastActivity.current > LOAD_STALL_MS) send('timeout') }, 1000)
    return () => clearInterval(t)
  }, [status])

  useEffect(() => { scene.current?.apply(build) }, [build, failed])
  useEffect(() => { scene.current?.setBackdrop(backdrop) }, [backdrop, failed])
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
  }, [car, failed])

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

  const problem = failed ? viewerProblems[status as keyof typeof viewerProblems] : null

  return (
    <div ref={host} data-lenis-prevent data-native-cursor className="relative size-full transition-colors duration-700" style={{ background: status === 'ready' ? backdrop.bg : 'transparent' }}>
      <canvas ref={canvas} className={`block size-full cursor-grab touch-none transition-opacity duration-700 active:cursor-grabbing ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`} role="img" aria-hidden={status !== 'ready'}
        aria-label={`3D model of a ${carModel.name}: ${describeBuild(build)}. Drag to rotate, scroll or pinch to zoom.`} />
      {/* On the empty floor below the car, over the poster, where the Explore button was. */}
      <div className="absolute inset-x-4 bottom-4 flex justify-center md:bottom-8" role="status">
        {status === 'loading' && (
          <div className="w-56 border border-line-strong bg-bg/90 px-4 py-3 text-center text-sm text-muted">
            Loading 3D model… {progress}%
            <div className="mt-2 h-px bg-line" aria-hidden><div className="h-px bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
        {problem && (
          <div className="flex max-w-md flex-wrap items-center justify-center gap-x-4 gap-y-2 border border-line-strong bg-bg/90 px-4 py-3 text-sm">
            <p><span className="text-fg">{problem.reason}</span> <span className="text-muted">The still render stays, and every option still works.</span></p>
            {problem.retry && onRetry && <button type="button" onClick={onRetry} className={toolBtn}><RotateCw className="size-4" aria-hidden /> Retry</button>}
          </div>
        )}
      </div>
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
