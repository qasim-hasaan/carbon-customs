import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { formatDistance, formatPrice } from '../lib/format'
import type { VehicleListItem } from '../types'
import { AvailabilityBadge } from './AvailabilityBadge'
import { VehicleImage } from './VehicleImage'

/** The heading is the link and covers the whole card, so there is one target with a meaningful name. */
export function VehicleCard({ vehicle: v }: { vehicle: VehicleListItem }) {
  return (
    <article className="group relative flex flex-col border border-line bg-surface transition-colors duration-300 hover:border-line-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-accent">
      <div className="aspect-[16/10] overflow-hidden">
        <VehicleImage vehicle={v} className={`size-full transition-[scale] duration-500 ease-[var(--ease)] group-hover:scale-[1.02] ${v.availability === 'sold' ? 'opacity-60' : ''}`} />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">{v.year} {v.make}</p>
          <AvailabilityBadge status={v.availability} />
        </div>
        <h3 className="mt-1.5 text-2xl">
          <Link to={`/showroom/${v.id}`} className="outline-none after:absolute after:inset-0">
            <span className="sr-only">{v.year} {v.make} </span>{v.model}{v.trim && <span className="text-muted"> {v.trim}</span>}
          </Link>
        </h3>
        <dl className="mt-5 flex gap-8 text-sm">
          <div><dt className="text-xs text-muted">Mileage</dt><dd className="mt-0.5 tabular-nums">{formatDistance(v.mileageKm)}</dd></div>
          <div><dt className="text-xs text-muted">Power</dt><dd className="mt-0.5 tabular-nums">{v.specs.powerHp} hp</dd></div>
          {v.specs.acceleration && <div><dt className="text-xs text-muted">0–62 mph</dt><dd className="mt-0.5 tabular-nums">{v.specs.acceleration.toFixed(1)} s</dd></div>}
        </dl>
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between border-t border-line pt-4">
            <p className="font-display text-[1.75rem] font-semibold leading-none tabular-nums">{formatPrice(v.pricing.price)}</p>
            <ArrowRight className="size-5 text-muted transition-[translate,color] duration-300 ease-[var(--ease)] group-hover:translate-x-1 group-hover:text-accent" aria-hidden />
          </div>
        </div>
      </div>
    </article>
  )
}
