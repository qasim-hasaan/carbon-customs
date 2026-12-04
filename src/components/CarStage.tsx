import { Box } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { carModel, images } from '../config/images'
import type { Build, CameraView } from '../lib/configurator'

// three.js (about 700 KB) is only downloaded once the visitor asks for the 3D view.
const CarViewer = lazy(() => import('./CarViewer').then((m) => ({ default: m.CarViewer })))

/** Shows a still render first; the interactive 3D model loads only when `live` is true. */
export function CarStage({ live, onStart, build, view, onReset }: { live: boolean; onStart: () => void; build: Build; view: CameraView; onReset?: () => void }) {
  const poster = images.configuratorPoster
  if (live) {
    return (
      <Suspense fallback={<p role="status" className="grid size-full place-items-center text-sm text-muted">Loading 3D viewer…</p>}>
        <CarViewer build={build} view={view} onReset={onReset} />
      </Suspense>
    )
  }
  return (
    <div className="relative size-full">
      <img src={poster.src} srcSet={poster.srcSet} sizes="(min-width: 1024px) 70vw, 100vw" alt={poster.alt} width={poster.width} height={poster.height} fetchPriority="high" className="size-full object-cover" />
      <div className="absolute inset-0 grid place-items-center bg-bg/20">
        <button type="button" onClick={onStart} className="btn btn-primary shadow-[0_0_0_8px_rgb(11_11_12/0.5)]">
          <Box className="size-4" aria-hidden /> Explore in 3D
        </button>
      </div>
      <p className="absolute inset-x-3 bottom-3 text-center text-[0.6875rem] text-muted">Still render · {carModel.name} · 3D model loads on demand (1.7 MB)</p>
    </div>
  )
}
