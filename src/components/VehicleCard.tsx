import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { formatDistance, formatPrice, segmentLabel, vehicleTitle } from '../lib/format'
import type { Vehicle } from '../types'
import { AvailabilityBadge } from './AvailabilityBadge'
import { VehicleImage } from './VehicleImage'

export function VehicleCard({ vehicle: v }: { vehicle: Vehicle }) {
  const sold = v.availability === 'sold'
  return (
    <article className="group relative flex flex-col border border-line bg-surface transition-[border-color,translate] duration-500 ease-[var(--ease)] hover:-translate-y-1 hover:border-line-strong">
      <div className="relative aspect-[16/10] overflow-hidden">
        <VehicleImage vehicle={v} className={`size-full transition-[scale,filter] duration-700 ease-[var(--ease)] group-hover:scale-[1.04] group-hover:brightness-110 ${sold ? 'opacity-60' : ''}`} />
        {(v.photos?.length ?? 0) > 1 && (
          <span className="absolute bottom-3 left-3 border border-line bg-bg/85 px-2 py-1 text-[0.6875rem] font-medium text-muted">{v.photos!.length} photos</span>
        )}
        <span className="absolute right-3 top-3 border border-line bg-bg/85 px-2 py-1 text-[0.6875rem] font-medium text-fg">
          {segmentLabel[v.segment]}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{v.make}</p>
            <h3 className="mt-0.5 text-2xl">{v.model}{v.trim && <span className="text-muted"> {v.trim}</span>}</h3>
          </div>
          <AvailabilityBadge status={v.availability} />
        </div>
        <dl className="mt-5 grid grid-cols-3 border-y border-line py-3 text-sm">
          <div><dt className="text-xs text-muted">Year</dt><dd className="mt-0.5">{v.year}</dd></div>
          <div><dt className="text-xs text-muted">Mileage</dt><dd className="mt-0.5">{formatDistance(v.mileageKm)}</dd></div>
          <div><dt className="text-xs text-muted">Power</dt><dd className="mt-0.5">{v.specs.powerHp} hp</dd></div>
        </dl>
        <div className="mt-auto flex items-end justify-between pt-5">
          <p className="font-display text-[1.75rem] font-semibold leading-none">{formatPrice(v.pricing.price)}</p>
          <Link
            to={`/showroom/${v.id}`}
            aria-label={`View details: ${vehicleTitle(v)}`}
            className="inline-flex items-center gap-1.5 font-display text-base font-semibold uppercase tracking-[0.06em] text-accent after:absolute after:inset-0 hover:text-accent-hover"
          >
            View details
            <ArrowRight className="size-4 transition-transform duration-500 ease-[var(--ease)] group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  )
}
