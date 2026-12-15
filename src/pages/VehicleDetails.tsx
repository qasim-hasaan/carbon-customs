import { CalendarCheck, Check, ChevronRight, ClipboardCheck, MessageSquare, ShieldCheck } from 'lucide-react'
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
import { similarVehicles } from '../lib/vehicleQuery'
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
      <nav aria-label="Breadcrumb" className="container-page pt-8">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
          <li><Link to="/" className="inline-flex min-h-11 items-center hover:text-fg">Home</Link></li>
          <li aria-hidden><ChevronRight className="size-4" /></li>
          <li><Link to="/showroom" className="inline-flex min-h-11 items-center hover:text-fg">Showroom</Link></li>
          <li aria-hidden><ChevronRight className="size-4" /></li>
          <li><Link to={`/showroom?type=${v.segment}`} className="inline-flex min-h-11 items-center hover:text-fg">{segmentLabel[v.segment]}s</Link></li>
          <li aria-hidden className="max-sm:hidden"><ChevronRight className="size-4" /></li>
          <li aria-current="page" className="text-fg max-sm:hidden">{title}</li>
        </ol>
      </nav>
      <section className="container-page grid items-start gap-10 pb-16 pt-4 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        <VehicleGallery vehicle={v} />
        <div className="lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted">{segmentLabel[v.segment]} · {v.year}</p>
            <AvailabilityBadge status={v.availability} />
          </div>
          <h1 className="mt-3 text-5xl md:text-6xl">{v.make} {v.model}{v.trim && <span className="text-muted"> {v.trim}</span>}</h1>
          <p className="mt-6 font-display text-4xl font-semibold">{formatPrice(v.pricing.price)}</p>
          <p className="mt-1 text-sm text-muted">{v.pricing.negotiable ? 'Open to offers · ' : ''}Financing and trade-ins available</p>
          <dl className="mt-8 grid grid-cols-2 gap-px border border-line bg-line text-sm">
            {[
              ['Mileage', formatDistance(v.mileageKm)],
              ['Power', `${v.specs.powerHp} hp`],
              ['Engine', v.specs.engine],
              ['Transmission', v.specs.transmission],
            ].map(([k, val]) => (
              <div key={k} className="bg-bg p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1">{val}</dd></div>
            ))}
          </dl>
          {v.availability === 'sold' ? (
            <Link to={inquire('Vehicle inquiry')} className="btn btn-primary mt-8 w-full">Find me a similar vehicle</Link>
          ) : (
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Link to={inquire('Book a viewing')} className="btn btn-primary"><CalendarCheck className="size-4" aria-hidden /> Book a viewing</Link>
              <Link to={inquire('Vehicle inquiry')} className="btn btn-secondary"><MessageSquare className="size-4" aria-hidden /> Ask a question</Link>
            </div>
          )}
          <ul className="mt-8 space-y-3 border-t border-line pt-6 text-sm text-muted">
            {assurances.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-3"><Icon className="size-4 shrink-0 text-accent" aria-hidden />{text}</li>)}
          </ul>
          <p className="mt-4 text-xs text-muted">See the <Link to="/policies#vehicle-warranty" className="text-link">warranty and return policies</Link>.</p>
        </div>
      </section>
      <section className="border-t border-line bg-surface/40">
        <div className="container-page section grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="text-3xl md:text-4xl">About this {v.category === 'motorcycle' ? 'motorcycle' : 'car'}</h2>
            <p className="mt-6 leading-relaxed text-muted">{v.description}</p>
            <h3 className="mt-12 text-2xl">Highlights</h3>
            <ul className="mt-4 space-y-3">
              {v.features.map((f) => (
                <li key={f} className="flex gap-3 border-b border-line pb-3 text-sm"><Check className="size-4 shrink-0 translate-y-0.5 text-accent" aria-hidden />{f}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-3xl md:text-4xl">Specifications</h2>
            <SpecList v={v} />
          </div>
        </div>
      </section>
      {similar.length > 0 && (
        <section className="section border-t border-line">
          <div className="container-page">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <SectionHeading title="You might also like" />
              {moreOfMake
                ? <Link to={`/showroom?${new URLSearchParams({ make: v.make })}`} className="btn btn-secondary self-start md:self-auto">All {v.make} vehicles</Link>
                : <Link to="/showroom" className="btn btn-secondary self-start md:self-auto">View all vehicles</Link>}
            </div>
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
    <dl className="mt-6 text-sm">
      {rows.filter(([, val]) => val).map(([k, val]) => (
        <div key={k} className="grid grid-cols-[9rem_1fr] sm:grid-cols-[11rem_1fr] gap-4 border-b border-line py-3">
          <dt className="text-muted">{k}</dt><dd>{val}</dd>
        </div>
      ))}
    </dl>
  )
}
