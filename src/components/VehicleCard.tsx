import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { formatDistance, formatPrice } from '../lib/format'
import type { VehicleListItem } from '../types'
import { AvailabilityBadge } from './AvailabilityBadge'
import { VehicleImage } from './VehicleImage'

/**
 * Photo-led listing. The heading is the link and covers the whole card, so there is one target with a
 * meaningful name. On devices that hover, the second photo slides in.
 */
export function VehicleCard({ vehicle: v, index, sizes = '(min-width: 1280px) 30vw, (min-width: 640px) 50vw, 100vw' }: { vehicle: VehicleListItem; index?: number; sizes?: string }) {
  const second = (v.photos?.length ?? 0) > 1
  return (
    <article className="group relative flex flex-col has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-accent">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
        <VehicleImage vehicle={v} sizes={sizes} className={`size-full transition-[scale,opacity] duration-[900ms] ease-[var(--ease)] group-hover:scale-[1.04] ${second ? 'pointer-fine:group-hover:opacity-0' : ''} ${v.availability === 'sold' ? 'opacity-60 grayscale' : ''}`} />
        {second && (
          <div aria-hidden className="absolute inset-0 hidden opacity-0 transition-opacity duration-[700ms] ease-[var(--ease)] pointer-fine:block pointer-fine:group-hover:opacity-100">
            <VehicleImage vehicle={v} index={1} sizes={sizes} className="size-full scale-[1.04]" />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-4 border-b border-line py-3">
        <p className="label text-muted">{index !== undefined && <span className="mr-3 text-accent">{String(index + 1).padStart(2, '0')}</span>}{v.year} · {v.make}</p>
        <AvailabilityBadge status={v.availability} />
      </div>
      <div className="flex items-start justify-between gap-4 pt-4">
        <h3 className="display text-[2.125rem] leading-[0.9]">
          <Link to={`/showroom/${v.id}`} className="outline-none after:absolute after:inset-0">
            <span className="sr-only">{v.year} {v.make} </span>{v.model}{v.trim && <span className="block pt-1 font-display text-lg font-semibold tracking-[0.02em] text-muted">{v.trim}</span>}
          </Link>
        </h3>
        <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-[translate,color] duration-300 ease-[var(--ease)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden />
      </div>
      <div className="mt-auto flex items-end justify-between gap-4 pt-5">
        <dl className="mono flex gap-5 text-xs text-muted">
          <div><dt className="sr-only">Power</dt><dd>{v.specs.powerHp} hp</dd></div>
          {v.specs.acceleration && <div><dt className="sr-only">0–62 mph</dt><dd>{v.specs.acceleration.toFixed(1)} s</dd></div>}
          <div><dt className="sr-only">Mileage</dt><dd>{formatDistance(v.mileageKm)}</dd></div>
        </dl>
        <p className="font-display text-2xl font-semibold leading-none tabular-nums">{formatPrice(v.pricing.price)}</p>
      </div>
    </article>
  )
}
