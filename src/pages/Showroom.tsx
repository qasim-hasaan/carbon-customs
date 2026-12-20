import { ArrowRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router'
import { VehicleImage } from '../components/VehicleImage'
import { Seo } from '../components/Seo'
import { LoadError, Loading } from '../components/StatusMessage'
import { VehicleCard } from '../components/VehicleCard'
import { images } from '../config/images'
import { useAsync, useDebounced } from '../hooks/useAsync'
import { availabilityLabel, formatDistance, formatPrice } from '../lib/format'
import { parseVehicleQuery, segmentOptions, sortOptions } from '../lib/vehicleQuery'
import { getFeaturedVehicles, getMakes, searchVehicles } from '../services/vehicleService'

type Param = 'type' | 'make' | 'q' | 'sort' | 'available' | 'page'

export default function Showroom() {
  const [params, setParams] = useSearchParams()
  const query = parseVehicleQuery(params)
  // Filtering, sorting and paging run on the server; typing a search waits for a pause before asking.
  const settled = useDebounced(params.toString(), 250)
  const { data, loading, error } = useAsync(() => searchVehicles(new URLSearchParams(settled)), [settled], { keepPrevious: true })
  const makes = useAsync(getMakes, [])
  const featured = useAsync(getFeaturedVehicles, [])
  // The most exclusive featured car still for sale.
  const spotlight = featured.data?.filter((v) => v.availability === 'available').sort((a, b) => b.pricing.price - a.pricing.price)[0]
  // On phones the filter fields fold away behind one button; the category tabs stay visible.
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtered = params.size > 0
  // The spotlight car already sits above the grid, so the grid leaves it out.
  const results = (data?.items ?? []).filter((v) => filtered || v.id !== spotlight?.id)
  const total = data?.total ?? 0
  const pages = data ? Math.ceil(data.total / data.pageSize) : 1
  const page = data?.page ?? 1

  // Default values are removed from the URL to keep links clean. Reads the live URL, not the
  // render-time params, so quick successive changes (clear search, then sort) don't undo each other.
  const update = (key: Param, value: string, isDefault: boolean) => {
    const next = new URLSearchParams(window.location.search)
    if (isDefault) next.delete(key)
    else next.set(key, value)
    // A new filter starts again from the first page.
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const reset = () => setParams({}, { replace: true })
  const segmentName = segmentOptions.find((o) => o.value === query.segment)!.label.toLowerCase()

  return (
    <>
      <Seo title="Vehicle Inventory" description="Browse sports cars, hot hatches, pickup trucks, SUVs, sedans and motorcycles at Carbon Customs, from a Mazda MX-5 to a McLaren 720S." image={images.areaShowroom.src} />
      <section className="border-b border-line">
        <div className="container-page grid gap-8 pb-10 pt-8 md:pt-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="label mb-6 flex items-center gap-3 text-muted"><span className="size-1.5 bg-accent" aria-hidden />Showroom{data && <> · {data.total} {data.total === 1 ? 'vehicle' : 'vehicles'}</>}</p>
            <h1 className="display text-[clamp(4rem,13vw,13rem)]">The collection<span className="text-accent">.</span></h1>
          </div>
          <p className="max-w-md leading-relaxed text-muted md:text-lg lg:col-span-4">Sports cars, hot hatches, trucks, SUVs, sedans and motorcycles, each inspected on 120 points before it goes on sale.</p>
        </div>
        {/* Holds the spotlight's space while featured vehicles load, so the filters and grid do not jump down. */}
        {featured.loading && !filtered && (
          <div aria-hidden className="container-page grid gap-6 pb-12 lg:grid-cols-12 lg:gap-10">
            <div className="aspect-[16/9] bg-surface lg:col-span-8" />
            <div className="h-[16.8rem] md:h-[14.5rem] lg:hidden" />
          </div>
        )}
        {spotlight && !filtered && (
          <div className="container-page grid gap-6 pb-12 lg:grid-cols-12 lg:items-end lg:gap-10">
            <Link to={`/showroom/${spotlight.id}`} className="group block overflow-hidden bg-surface lg:col-span-8" tabIndex={-1} aria-hidden>
              <VehicleImage vehicle={spotlight} eager sizes="(min-width: 1024px) 64vw, 100vw" className="aspect-[16/9] w-full transition-[scale] duration-[1.4s] ease-[var(--ease)] group-hover:scale-[1.03]" />
            </Link>
            <div className="lg:col-span-4">
              <p className="label text-accent">Spotlight · {availabilityLabel[spotlight.availability]}</p>
              <h2 className="display mt-4 text-[clamp(2.75rem,4.6vw,4.5rem)]"><Link to={`/showroom/${spotlight.id}`} className="hover:text-accent">{spotlight.year} {spotlight.make} {spotlight.model}</Link></h2>
              <dl className="mono mt-6 grid grid-cols-3 border-y border-line py-3 text-sm">
                <div><dt className="label text-muted">Power</dt><dd className="mt-1">{spotlight.specs.powerHp} hp</dd></div>
                <div><dt className="label text-muted">0–62 mph</dt><dd className="mt-1">{spotlight.specs.acceleration ? `${spotlight.specs.acceleration.toFixed(1)} s` : '—'}</dd></div>
                <div><dt className="label text-muted">Mileage</dt><dd className="mt-1">{formatDistance(spotlight.mileageKm)}</dd></div>
              </dl>
              <div className="mt-6 flex items-center justify-between gap-4">
                <p className="display text-4xl tabular-nums">{formatPrice(spotlight.pricing.price)}</p>
                <Link to={`/showroom/${spotlight.id}`} className="btn btn-secondary">View<span className="sr-only"> the {spotlight.make} {spotlight.model}</span> <ArrowRight className="size-4" aria-hidden /></Link>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="container-page pb-16 md:pb-24">
        <div className="sticky top-0 z-30 -mx-5 grid grid-cols-[minmax(0,1fr)] gap-4 border-b border-line bg-bg px-5 py-4 md:-mx-10 md:px-10">
          <div className="flex items-center justify-between gap-4">
          <div role="group" aria-label="Vehicle category" className="flex min-w-0 overflow-x-auto [scrollbar-width:none]">
            <div className="inline-flex border border-line">
              {segmentOptions.map((c) => (
                <button key={c.value} type="button" aria-pressed={query.segment === c.value} onClick={() => update('type', c.value, c.value === 'all')}
                  className={`min-h-11 whitespace-nowrap px-3 font-display text-sm font-semibold uppercase tracking-[0.08em] transition-colors duration-300 sm:px-5 sm:text-base ${query.segment === c.value ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
            <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="showroom-filters" className="label inline-flex min-h-11 shrink-0 items-center gap-2 text-fg md:hidden">
              <SlidersHorizontal className="size-4" aria-hidden /> Filters
            </button>
          </div>
          <div id="showroom-filters" className={`grid-cols-2 items-end gap-4 md:grid lg:grid-cols-[1.4fr_1fr_1fr_auto] ${filtersOpen ? 'grid' : 'hidden'}`}>
            <div className="max-lg:col-span-2">
              <label htmlFor="vehicle-search" className="label mb-1.5 block text-muted">Search</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
                <input id="vehicle-search" type="search" value={query.search} onChange={(e) => update('q', e.target.value, e.target.value === '')} placeholder="Model, year or color" className="field pl-9" />
              </div>
            </div>
            <div>
              <label htmlFor="vehicle-make" className="label mb-1.5 block text-muted">Make</label>
              <select id="vehicle-make" value={query.make} onChange={(e) => update('make', e.target.value, e.target.value === '')} className="field">
                <option value="">All makes</option>
                {makes.data?.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="vehicle-sort" className="label mb-1.5 block text-muted">Sort by</label>
              <select id="vehicle-sort" value={query.sort} onChange={(e) => update('sort', e.target.value, e.target.value === 'recommended')} className="field">
                {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-muted hover:text-fg max-lg:col-span-2">
              <input type="checkbox" checked={query.availableOnly} onChange={(e) => update('available', '1', !e.target.checked)} className="size-5 accent-[var(--color-accent)]" />
              Hide sold
            </label>
          </div>
        </div>

        {error ? <LoadError /> : !data ? <Loading label="Loading vehicles" /> : (
          <>
            <h2 className="sr-only">Vehicles</h2>
            <div className="label flex items-center justify-between py-6 text-muted">
              <p aria-live="polite">{total} {total === 1 ? 'vehicle' : 'vehicles'}{pages > 1 && ` · page ${page} of ${pages}`}</p>
              {filtered && (
                <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-1.5 hover:text-fg">
                  <X className="size-4" aria-hidden /> Clear filters
                </button>
              )}
            </div>
            {results.length > 0 ? (
              // Re-keyed on filters and sort so the grid re-staggers in; typing a search does not replay it.
              <ul key={`${query.segment}-${query.make}-${query.sort}-${page}`} aria-busy={loading} className={`grid gap-x-6 gap-y-14 transition-opacity duration-300 sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
                {results.map((v, i) => (
                  <li key={v.id} data-reveal="up" style={{ '--i': i % 3 } as CSSProperties} className="flex [&>*]:flex-1"><VehicleCard vehicle={v} index={(page - 1) * data.pageSize + i} /></li>
                ))}
              </ul>
            ) : loading ? <Loading label="Loading vehicles" /> : (
              <div className="border border-dashed border-line-strong px-6 py-20 text-center">
                <h2 className="text-3xl">No vehicles match</h2>
                <p className="mx-auto mt-3 max-w-md text-muted">
                  {query.search ? <>Nothing matches “{query.search}”{query.segment !== 'all' && ` in ${segmentName}`}. </> : null}
                  Try a different make or model, or clear the filters to see everything.
                </p>
                <button type="button" onClick={reset} className="btn btn-primary mt-8">Reset filters</button>
              </div>
            )}
            {pages > 1 && (
              <nav aria-label="Pages" className="mt-10 flex items-center justify-between border-t border-line pt-6 text-sm">
                <button type="button" disabled={page <= 1} onClick={() => { update('page', String(page - 1), page - 1 === 1); scrollTo({ top: 0 }) }} className="btn btn-secondary disabled:opacity-40"><ChevronLeft className="size-4" aria-hidden /> Previous</button>
                <span className="text-muted">Page {page} of {pages}</span>
                <button type="button" disabled={page >= pages} onClick={() => { update('page', String(page + 1), false); scrollTo({ top: 0 }) }} className="btn btn-secondary disabled:opacity-40">Next <ChevronRight className="size-4" aria-hidden /></button>
              </nav>
            )}
          </>
        )}
      </section>
    </>
  )
}
