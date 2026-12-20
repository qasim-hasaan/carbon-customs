import { Box } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { images } from '../config/images'
import type { Backdrop, Build, CameraView, CarState } from '../lib/configurator'
import { ErrorBoundary } from './ErrorBoundary'

// three.js (about 700 KB) is only downloaded once the visitor asks for the 3D view.
const CarViewer = lazy(() => import('./CarViewer').then((m) => ({ default: m.CarViewer })))

/** Shows a still render first; the interactive 3D model loads only when `live` is true. */
export function CarStage({ live, onStart, build, view, onReset, backdrop, car, onCar }: { live: boolean; onStart: () => void; build: Build; view: CameraView; onReset?: () => void; backdrop?: Backdrop; car?: CarState; onCar?: (c: CarState) => void }) {
  const poster = images.configuratorPoster
  if (live) {
    return (
      <ErrorBoundary className="flex size-full flex-col items-center justify-center gap-5 p-6 text-center">
        <Suspense fallback={<p role="status" className="grid size-full place-items-center text-sm text-muted">Loading 3D viewer…</p>}>
          <CarViewer build={build} view={view} onReset={onReset} backdrop={backdrop} car={car} onCar={onCar} />
        </Suspense>
      </ErrorBoundary>
    )
  }
  return (
    <div className="relative size-full">
      <picture>
        <source media="(max-width: 767px)" srcSet={poster.mobileSrcSet} sizes="100vw" width={1080} height={1074} />
        <img src={poster.src} srcSet={poster.srcSet} sizes="(min-width: 1024px) 70vw, 100vw" alt={poster.alt} width={poster.width} height={poster.height} fetchPriority="high" className="size-full object-cover" />
      </picture>
      {/* Below the car on the empty floor, so the button never covers what it opens. */}
      <div className="absolute inset-x-4 bottom-4 flex justify-center md:bottom-8">
        <button type="button" onClick={onStart} className="btn btn-primary">
          <Box className="size-4" aria-hidden /> Explore in 3D <span className="font-sans text-xs font-medium normal-case tracking-normal">· 1.7 MB</span>
        </button>
      </div>
    </div>
  )
}
