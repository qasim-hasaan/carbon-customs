import { Check, ChevronRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { AvailabilityBadge } from '../components/AvailabilityBadge'
import { Seo } from '../components/Seo'
import { LoadError, Loading } from '../components/StatusMessage'
import { VehicleCard } from '../components/VehicleCard'
import { SectionHeading } from '../components/SectionHeading'
import { VehicleImage } from '../components/VehicleImage'
import { useAsync } from '../hooks/useAsync'
import { formatDistance, formatPrice, vehicleTitle } from '../lib/format'
import { getVehicleById, getVehicles } from '../services/vehicleService'
import type { Vehicle } from '../types'

export default function VehicleDetails() {
  const { id = '' } = useParams()
  const { data: v, loading, error } = useAsync(() => getVehicleById(id), [id])
  const all = useAsync(getVehicles, [])

  if (loading) return <Loading label="Loading vehicle" />
  if (error) return <LoadError />
  if (!v) {
    return (
      <section className="container-page section text-center">
        <Seo title="Vehicle not found" description="This listing may have been removed." noindex />
        <p className="eyebrow">Showroom</p>
        <h1 className="mt-4 text-5xl md:text-6xl">Vehicle not found</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">This listing may have been removed, or the link is incorrect. Browse the current showroom instead.</p>
        <Link to="/showroom" className="btn btn-primary mt-8">Back to showroom</Link>
      </section>
    )
  }

  const title = vehicleTitle(v)
  const inquire = (topic: string) => `/contact?${new URLSearchParams({ subject: `${topic}: ${title} (${v.id})`, vehicle: v.id })}`
  // Same category first, then anything else, never the current vehicle.
  const related = (all.data ?? []).filter((x) => x.id !== v.id).sort((a, b) => Number(b.category === v.category) - Number(a.category === v.category)).slice(0, 3)

  return (
    <>
      <Seo title={`${title} (Sample listing)`} description={`${v.year} ${title}: ${v.specs.powerHp} hp, ${formatDistance(v.mileageKm)}, ${v.specs.transmission}. Sample listing at Carbon Customs.`} image={v.image} />
      <nav aria-label="Breadcrumb" className="container-page pt-8">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
          <li><Link to="/" className="inline-flex min-h-11 items-center hover:text-fg">Home</Link></li>
          <li aria-hidden><ChevronRight className="size-4" /></li>
          <li><Link to="/showroom" className="inline-flex min-h-11 items-center hover:text-fg">Showroom</Link></li>
          <li aria-hidden><ChevronRight className="size-4" /></li>
          <li aria-current="page" className="text-fg">{title}</li>
        </ol>
      </nav>
      <section className="container-page grid items-start gap-10 pb-16 pt-4 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        <figure>
          <VehicleImage vehicle={v} eager sizes="(min-width: 1024px) 60vw, 100vw" className="aspect-[16/10] w-full border border-line" />
          {v.imageCredit && (
            <figcaption className="mt-2 text-xs text-muted">
              Representative photo of the model, not the listed vehicle.{' '}
              <a href={v.imageCredit.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-fg">{v.imageCredit.title}</a>
              {' '}by {v.imageCredit.author},{' '}
              <a href={v.imageCredit.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-fg">{v.imageCredit.license}</a>
              , via Wikimedia Commons. Cropped and colour-graded.
            </figcaption>
          )}
        </figure>
        <div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted">{v.category === 'car' ? 'Car' : 'Motorcycle'} · {v.year}</p>
            <AvailabilityBadge status={v.availability} />
          </div>
          <h1 className="mt-3 text-5xl md:text-6xl">{v.make} {v.model}{v.trim && <span className="text-muted"> {v.trim}</span>}</h1>
          <p className="mt-6 font-display text-4xl font-semibold">{formatPrice(v.pricing.price)}</p>
          {v.pricing.negotiable && <p className="mt-1 text-sm text-muted">Open to offers</p>}
          <dl className="mt-8 grid grid-cols-2 gap-px border border-line bg-line text-sm">
            {[
              ['Year', v.year],
              ['Mileage', formatDistance(v.mileageKm)],
              ['Power', `${v.specs.powerHp} hp`],
              ['Transmission', v.specs.transmission],
            ].map(([k, val]) => (
              <div key={k} className="bg-bg p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1">{val}</dd></div>
            ))}
          </dl>
          {v.availability === 'sold' ? (
            <Link to={inquire('Similar vehicles')} className="btn btn-primary mt-8 w-full">Ask about similar vehicles</Link>
          ) : (
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Link to={inquire('Viewing request')} className="btn btn-primary">Book a viewing</Link>
              <Link to={inquire('Question')} className="btn btn-secondary">Ask a question</Link>
            </div>
          )}
          <p className="mt-6 leading-relaxed text-muted">{v.description}</p>
        </div>
      </section>
      <section className="border-t border-line bg-surface/40">
        <div className="container-page section grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="text-3xl md:text-4xl">Specifications</h2>
            <SpecList v={v} />
          </div>
          <div>
            <h2 className="text-3xl md:text-4xl">Highlights</h2>
            <ul className="mt-6 space-y-3">
              {v.features.map((f) => (
                <li key={f} className="flex gap-3 border-b border-line pb-3 text-sm"><Check className="size-4 shrink-0 translate-y-0.5 text-accent" aria-hidden />{f}</li>
              ))}
            </ul>
            <p className="mt-8 text-xs text-muted">Sample listing for demonstration. Details are illustrative.</p>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section border-t border-line">
          <div className="container-page">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <SectionHeading eyebrow="Showroom" title="You might also like" />
              <Link to="/showroom" className="btn btn-secondary self-start md:self-auto">View all vehicles</Link>
            </div>
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r, i) => <li key={r.id} data-reveal="up" style={{ '--i': i } as CSSProperties} className="flex [&>*]:flex-1"><VehicleCard vehicle={r} /></li>)}
            </ul>
          </div>
        </section>
      )}
    </>
  )
}

function SpecList({ v }: { v: Vehicle }) {
  const s = v.specs
  const rows: [string, string | undefined][] = [
    ['Make', v.make],
    ['Model', [v.model, v.trim].filter(Boolean).join(' ')],
    ['Body style', s.bodyStyle],
    ['Engine', s.engine],
    ['Power', `${s.powerHp} hp`],
    ['Torque', `${s.torqueNm} Nm`],
    ['Transmission', s.transmission],
    [v.category === 'car' ? 'Drivetrain' : 'Final drive', s.drivetrain],
    ['Fuel', s.fuel],
    ['0–100 km/h', s.acceleration ? `${s.acceleration} s` : undefined],
    ['Exterior colour', s.exteriorColor],
    ['Interior', s.interiorColor],
    ['Mileage', formatDistance(v.mileageKm)],
  ]
  return (
    <dl className="mt-6 text-sm">
      {rows.filter(([, val]) => val).map(([k, val]) => (
        <div key={k} className="grid grid-cols-[10rem_1fr] gap-4 border-b border-line py-3">
          <dt className="text-muted">{k}</dt><dd>{val}</dd>
        </div>
      ))}
    </dl>
  )
}
