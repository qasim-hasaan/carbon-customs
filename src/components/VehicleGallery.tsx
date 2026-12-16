import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { vehicleTitle } from '../lib/format'
import type { Vehicle } from '../types'
import { VehicleImage } from './VehicleImage'

const btn = 'grid size-11 place-items-center border border-line-strong bg-bg/80 text-fg transition-colors hover:border-accent hover:text-accent'

/** Main photo with thumbnails, arrow buttons, arrow keys and a full-screen view (native <dialog>). */
export function VehicleGallery({ vehicle }: { vehicle: Vehicle }) {
  const photos = vehicle.photos ?? []
  const [i, setI] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const count = photos.length
  const go = (d: number) => setI((n) => (n + d + count) % count)
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
  }
  const photo = photos[i]
  const title = vehicleTitle(vehicle)

  if (count === 0) return <VehicleImage vehicle={vehicle} eager className="aspect-[16/10] w-full border border-line" />

  return (
    <figure aria-roledescription="gallery" aria-label={`${title} photos`} onKeyDown={onKey}>
      <div className="group relative overflow-hidden border border-line">
        <div key={i} className="swap-in">
          <VehicleImage vehicle={vehicle} index={i} eager={i === 0} sizes="(min-width: 1024px) 60vw, 100vw" className="aspect-[16/10] w-full" />
        </div>
        <button type="button" onClick={() => dialog.current?.showModal()} aria-label="View photos full screen" className={`${btn} absolute right-3 top-3`}>
          <Expand className="size-4" aria-hidden />
        </button>
        {count > 1 && (
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={btn}><ChevronLeft className="size-5" aria-hidden /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className={btn}><ChevronRight className="size-5" aria-hidden /></button>
          </div>
        )}
      </div>
      {count > 1 && (
        <div className="mt-3 flex items-start gap-3">
        <ul className="grid flex-1 grid-cols-4 gap-3 sm:grid-cols-5">
          {photos.map((p, n) => (
            <li key={p.src}>
              <button type="button" onClick={() => setI(n)} aria-label={`Show photo ${n + 1}: ${p.view}`} aria-current={n === i ? 'true' : undefined}
                className={`block w-full overflow-hidden border transition-[border-color,opacity] ${n === i ? 'border-accent' : 'border-line opacity-60 hover:opacity-100'}`}>
                <img src={p.srcSet ? p.srcSet.split(' ')[0] : p.src} alt="" width={640} height={400} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
        {/* The counter sits beside the thumbnails, not on the photo. */}
        <p className="min-w-10 pt-1 text-right text-xs text-muted tabular-nums" aria-live="polite">{i + 1} / {count}</p>
        </div>
      )}
      {photo.credit && (
        <figcaption className="mt-3 text-xs leading-relaxed text-muted">
          Representative photo of the model, not the listed vehicle.{' '}
          <a href={photo.credit.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-fg">{photo.credit.title}</a>
          {' '}by {photo.credit.author},{' '}
          <a href={photo.credit.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-fg">{photo.credit.license}</a>
          , via Wikimedia Commons. Cropped and color-graded.
        </figcaption>
      )}

      <dialog ref={dialog} aria-label={`${title} photos, full screen`} onKeyDown={onKey}
        className="m-0 size-full max-h-none max-w-none bg-bg/95 p-0 text-fg backdrop:bg-bg/90">
        <div className="flex size-full flex-col p-4 md:p-8">
          <div className="flex items-center justify-between gap-4">
            <p className="font-display text-xl font-semibold uppercase">{title} <span className="ml-2 text-sm text-muted tabular-nums">{i + 1} / {count}</span></p>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close full screen" className={btn} autoFocus><X className="size-5" aria-hidden /></button>
          </div>
          <div className="relative mt-4 flex min-h-0 flex-1 items-center justify-center">
            <img key={i} src={photo.src} srcSet={photo.srcSet || undefined} sizes="100vw" alt={`${title}, ${photo.view}`} width={1280} height={800} className="swap-in max-h-full w-auto max-w-full object-contain" />
            {count > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${btn} absolute left-0`}><ChevronLeft className="size-5" aria-hidden /></button>
                <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${btn} absolute right-0`}><ChevronRight className="size-5" aria-hidden /></button>
              </>
            )}
          </div>
        </div>
      </dialog>
    </figure>
  )
}
