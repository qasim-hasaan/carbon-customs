import { ArrowRight, CalendarCheck, ChevronRight, ClipboardCheck, MessageSquare, ShieldCheck } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { AvailabilityBadge } from '../components/AvailabilityBadge'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { LoadError, Loading } from '../components/StatusMessage'
import { VehicleCard } from '../components/VehicleCard'
import { VehicleGallery } from '../components/VehicleGallery'
import { siteConfig } from '../config/site'
import { useAsync } from '../hooks/useAsync'
import { formatDistance, formatPrice, segmentLabel, vehicleTitle } from '../lib/format'
import { segmentOptions, similarVehicles } from '../lib/vehicleQuery'
import { getVehicleById, getVehicles } from '../services/vehicleService'
import type { Vehicle } from '../types'

const assurances = [
  { icon: ClipboardCheck, text: '120-point inspection and road test' },
  { icon: ShieldCheck, text: 'Warranty included, extendable to 36 months' },
  { icon: CalendarCheck, text: '7-day / 250-mile return window' },
]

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
        <h1 className="text-5xl md:text-6xl">Vehicle not found</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">This listing may have been removed, or the link is incorrect. Browse the current showroom instead.</p>
        <Link to="/showroom" className="btn btn-primary mt-8">Back to showroom</Link>
      </section>
    )
  }

  const title = vehicleTitle(v)
  const inquire = (topic: string) => `/contact?${new URLSearchParams({ topic, subject: `${topic}: ${title}`, vehicle: v.id })}`
  const others = all.data ?? []
  const similar = similarVehicles(others, v)
  const moreOfMake = others.some((x) => x.make === v.make && x.id !== v.id)
  // Breadcrumb only: Product or Offer data would present a fictional listing to search engines as real stock.
  const crumbs = [['Home', '/'], ['Showroom', '/showroom'], [title, `/showroom/${v.id}`]]
  const breadcrumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: siteConfig.siteUrl + path })) }

  return (
    <>
      <Seo title={title} description={`${title}: ${v.specs.engine}, ${v.specs.powerHp} hp, ${formatDistance(v.mileageKm)}, ${v.specs.exteriorColor}. ${formatPrice(v.pricing.price)} at Carbon Customs.`} image={v.photos?.[0]?.src} />
      <script type="application/ld+json">{JSON.stringify(breadcrumbs)}</script>
      <nav aria-label="Breadcrumb" className="container-page pt-6">
        <ol className="label flex flex-wrap items-center gap-1 text-muted">
          <li><Link to="/" className="inline-flex min-h-11 items-center hover:text-fg">Home</Link></li>
          <li aria-hidden><ChevronRight className="size-3.5" /></li>
          <li><Link to="/showroom" className="inline-flex min-h-11 items-center hover:text-fg">Showroom</Link></li>
          <li aria-hidden><ChevronRight className="size-3.5" /></li>
          <li><Link to={`/showroom?type=${v.segment}`} className="inline-flex min-h-11 items-center hover:text-fg">{segmentOptions.find((o) => o.value === v.segment)?.label}</Link></li>
          <li aria-hidden className="max-sm:hidden"><ChevronRight className="size-3.5" /></li>
          <li aria-current="page" className="text-fg max-sm:hidden">{title}</li>
        </ol>
      </nav>

      {/* Launch header: the model name at full size, the essentials beside it. */}
      <header className="container-page grid gap-6 pb-10 pt-4 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-9">
          <p className="label flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
            <span>{v.year} · {v.make}</span><span>{segmentLabel[v.segment]}</span><AvailabilityBadge status={v.availability} />
          </p>
          <h1 className="display mt-5 text-[clamp(3.75rem,11vw,11rem)]">
            <span className="sr-only">{v.year} {v.make} </span>{v.model}
            {v.trim && <span className="mt-3 block font-display text-[clamp(1.5rem,2.6vw,2.5rem)] font-semibold leading-none tracking-[0.02em] text-muted">{v.trim}</span>}
          </h1>
        </div>
        <dl className="mono grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 text-sm lg:col-span-3">
          <div><dt className="label text-muted">Power</dt><dd className="mt-1">{v.specs.powerHp} hp</dd></div>
          <div><dt className="label text-muted">0–62 mph</dt><dd className="mt-1">{v.specs.acceleration ? `${v.specs.acceleration} s` : '—'}</dd></div>
          <div><dt className="label text-muted">Mileage</dt><dd className="mt-1">{formatDistance(v.mileageKm)}</dd></div>
          <div><dt className="label text-muted">Drive</dt><dd className="mt-1">{v.specs.drivetrain}</dd></div>
        </dl>
      </header>

      <section className="container-page grid items-start gap-10 pb-20 lg:grid-cols-12" aria-label="Photos and price">
        <div className="lg:col-span-8"><VehicleGallery vehicle={v} /></div>
        <div className="lg:sticky lg:top-24 lg:col-span-4">
          <p className="label text-muted">Price</p>
          <p className="display mt-2 text-6xl tabular-nums">{formatPrice(v.pricing.price)}</p>
          <p className="mt-2 text-sm text-muted">{v.pricing.negotiable ? 'Open to offers · ' : ''}Financing and trade-ins available</p>
          <dl className="mt-8 border-t border-line text-sm">
            {[
              ['Engine', v.specs.engine],
              ['Transmission', v.specs.transmission],
              ['Exterior', v.specs.exteriorColor],
              ['Condition', v.condition && (v.condition === 'new' ? 'New' : 'Pre-owned')],
            ].filter(([, val]) => val).map(([k, val]) => (
              <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-line py-3"><dt className="label pt-0.5 text-muted">{k}</dt><dd>{val}</dd></div>
            ))}
          </dl>
          {v.availability === 'sold' ? (
            <Link to={inquire('Vehicle inquiry')} className="btn btn-primary mt-8 w-full">Find me a similar vehicle</Link>
          ) : (
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Link to={inquire('Book a viewing')} className="btn btn-primary"><CalendarCheck className="size-4" aria-hidden /> Book a viewing</Link>
              <Link to={inquire('Vehicle inquiry')} className="btn btn-secondary"><MessageSquare className="size-4" aria-hidden /> Ask a question</Link>
            </div>
          )}
          <ul className="mt-8 space-y-3 text-sm text-muted">
            {assurances.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-3"><Icon className="size-4 shrink-0 text-accent" aria-hidden />{text}</li>)}
          </ul>
          <p className="mt-4 text-xs text-muted">See the <Link to="/policies#vehicle-warranty" className="text-link">warranty and return policies</Link>.</p>
        </div>
      </section>

      <section className="theme-paper">
        <div className="container-page section grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5" data-reveal="up">
            <p className="label text-accent">Overview</p>
            <h2 className="display mt-4 text-[clamp(2.75rem,5vw,4.75rem)]">About this {v.category === 'motorcycle' ? 'motorcycle' : 'car'}</h2>
            <p className="mt-6 text-lg leading-relaxed text-muted">{v.description}</p>
            <h3 className="label mt-12 text-fg">Highlights</h3>
            <ul className="mt-4 border-t border-line-strong">
              {v.features.map((f, i) => (
                <li key={f} className="flex gap-4 border-b border-line py-3 text-sm"><span className="label pt-0.5 text-accent">{String(i + 1).padStart(2, '0')}</span>{f}</li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6 lg:col-start-7" data-reveal="up" style={{ '--i': 1 } as CSSProperties}>
            <p className="label text-accent">Technical data</p>
            <h2 className="display mt-4 text-[clamp(2.75rem,5vw,4.75rem)]">Specifications</h2>
            <SpecList v={v} />
          </div>
        </div>
      </section>
      {similar.length > 0 && (
        <section className="section border-t border-line">
          <div className="container-page">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <SectionHeading title="Also on the floor" />
              {moreOfMake
                ? <Link to={`/showroom?${new URLSearchParams({ make: v.make })}`} className="btn btn-secondary self-start md:self-auto">All {v.make} vehicles <ArrowRight className="size-4" aria-hidden /></Link>
                : <Link to="/showroom" className="btn btn-secondary self-start md:self-auto">View all vehicles <ArrowRight className="size-4" aria-hidden /></Link>}
            </div>
            <ul className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((r, i) => <li key={r.id} data-reveal="up" style={{ '--i': i } as CSSProperties} className={`flex [&>*]:flex-1 ${i === 2 ? 'sm:max-lg:hidden' : ''}`}><VehicleCard vehicle={r} /></li>)}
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
    ['Year', String(v.year)],
    ['Category', segmentLabel[v.segment]],
    ['Body style', s.bodyStyle],
    ['Engine', s.engine],
    ['Power', `${s.powerHp} hp`],
    ['Torque', `${Math.round(s.torqueNm * 0.7376)} lb-ft (${s.torqueNm} Nm)`],
    ['Transmission', s.transmission],
    [v.category === 'car' ? 'Drivetrain' : 'Final drive', s.drivetrain],
    ['Fuel', s.fuel],
    ['0–62 mph (0–100 km/h)', s.acceleration ? `${s.acceleration} s` : undefined],
    ['Exterior color', s.exteriorColor],
    ['Interior', s.interiorColor],
    ['Mileage', formatDistance(v.mileageKm)],
  ]
  return (
    <dl className="mt-8 border-t border-line-strong text-sm">
      {rows.filter(([, val]) => val).map(([k, val]) => (
        <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-line py-3 sm:grid-cols-[12rem_1fr]">
          <dt className="label pt-0.5 text-muted">{k}</dt><dd className="mono">{val}</dd>
        </div>
      ))}
    </dl>
  )
}
