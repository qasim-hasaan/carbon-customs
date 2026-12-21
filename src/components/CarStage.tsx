import { Box } from 'lucide-react'
import { lazy, Suspense, useCallback, useState } from 'react'
import { images, paintChip } from '../config/images'
import { configGroups, configOptions, liveryById, type Backdrop, type Build, type CameraView, type CarState, type PaintId } from '../lib/configurator'
import type { ViewerStatus } from '../lib/viewerState'
import { ErrorBoundary } from './ErrorBoundary'

// three.js (about 700 KB) is only downloaded once the visitor asks for the 3D view.
const CarViewer = lazy(() => import('./CarViewer').then((m) => ({ default: m.CarViewer })))

/**
 * A still render, with the interactive 3D model on top once `live` is true. The still stays underneath until the model's
 * first frame is drawn, and comes back if the model fails, so the stage is never blank.
 */
export function CarStage({ live, onStart, build, view, onReset, backdrop, car, onCar, onStatus }: { live: boolean; onStart: () => void; build: Build; view: CameraView; onReset?: () => void; backdrop?: Backdrop; car?: CarState; onCar?: (c: CarState) => void; onStatus?: (s: ViewerStatus) => void }) {
  const poster = images.configuratorPoster
  // Each retry is a new viewer: a new canvas and graphics context.
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<ViewerStatus>()
  const report = useCallback((s: ViewerStatus) => { setStatus(s); onStatus?.(s) }, [onStatus])
  // The still shows the default build from the front; say so when the chosen build or view differs.
  const reference = status !== 'ready' && (view !== 'front' || configGroups.some((g) => build[g].id !== configOptions[g][0].id))
  return (
    <div className="relative size-full">
      <picture>
        <source media="(max-width: 767px)" srcSet={poster.mobileSrcSet} sizes="100vw" width={1080} height={1074} />
        <img src={poster.src} srcSet={poster.srcSet} sizes="(min-width: 1024px) 70vw, 100vw" alt={poster.alt} width={poster.width} height={poster.height} fetchPriority="high" className="size-full object-cover" />
      </picture>
      {/* Never let the red still pass for the chosen build: name the reference and show the selected finish. */}
      {reference && (
        <p className="label absolute left-3 top-3 flex items-center gap-2.5 border border-line-strong bg-bg/90 py-1.5 pl-2.5 pr-3 text-muted md:left-5 md:top-5">
          Reference view <span className="text-line-strong">·</span>
          <img src={liveryById(build.livery.id)?.chip ?? paintChip(build.paint.id as PaintId, build.coat.id)} alt="" width={240} height={160} className="h-3.5 w-5 border border-line-strong object-cover" />
          <span className="text-fg">{build.livery.id !== 'none' && `${build.livery.label} on `}{build.paint.label}, {build.coat.label.toLowerCase()}</span>
        </p>
      )}
      {live ? (
        <div className="absolute inset-0">
          <ErrorBoundary className="flex size-full flex-col items-center justify-center gap-5 bg-bg/90 p-6 text-center">
            <Suspense fallback={<p role="status" className="absolute inset-x-4 bottom-4 mx-auto w-56 border border-line-strong bg-bg/90 px-4 py-3 text-center text-sm text-muted md:bottom-8">Loading 3D viewer…</p>}>
              <CarViewer key={attempt} build={build} view={view} onReset={onReset} backdrop={backdrop} car={car} onCar={onCar} onStatus={report} onRetry={() => setAttempt((a) => a + 1)} />
            </Suspense>
          </ErrorBoundary>
        </div>
      ) : (
        // Below the car on the empty floor, so the button never covers what it opens.
        <div className="absolute inset-x-4 bottom-4 flex justify-center md:bottom-8">
          <button type="button" onClick={onStart} className="btn btn-primary">
            <Box className="size-4" aria-hidden /> Explore in 3D <span className="font-sans text-xs font-medium normal-case tracking-normal">· 1.7 MB</span>
          </button>
        </div>
      )}
    </div>
  )
}
