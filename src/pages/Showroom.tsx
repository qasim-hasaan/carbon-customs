import { Search, X } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useSearchParams } from 'react-router'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { LoadError, Loading } from '../components/StatusMessage'
import { VehicleCard } from '../components/VehicleCard'
import { images } from '../config/images'
import { useAsync } from '../hooks/useAsync'
import { applyVehicleQuery, parseVehicleQuery, sortOptions, type CategoryFilter } from '../lib/vehicleQuery'
import { getVehicles } from '../services/vehicleService'

const categories: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'All Vehicles' },
  { value: 'car', label: 'Cars' },
  { value: 'motorcycle', label: 'Motorcycles' },
]

export default function Showroom() {
  const [params, setParams] = useSearchParams()
  const query = parseVehicleQuery(params)
  const { data, loading, error } = useAsync(getVehicles, [])
  const results = data ? applyVehicleQuery(data, query) : []

  // Default values are removed from the URL to keep links clean. Reads the live URL, not the
  // render-time params, so quick successive changes (clear search, then sort) don't undo each other.
  const update = (key: 'type' | 'q' | 'sort', value: string, isDefault: boolean) => {
    const next = new URLSearchParams(window.location.search)
    if (isDefault) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const reset = () => setParams({}, { replace: true })
  const filtered = params.size > 0

  return (
    <>
      <Seo title="Showroom" description="Browse cars and motorcycles at Carbon Customs. Search by make, model or year, filter by type and sort by price, year or mileage." image={images.areaShowroom.src} />
      <PageHero eyebrow="Showroom" title="Cars and motorcycles" image={images.areaShowroom}>
        <p>Browse vehicles on the floor and arriving soon. Every listing is checked in our workshop before sale.</p>
      </PageHero>

      <section className="container-page py-10 md:py-14">
        <div className="flex flex-col gap-4 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div role="group" aria-label="Vehicle type" className="inline-flex self-start border border-line">
            {categories.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={query.category === c.value}
                onClick={() => update('type', c.value, c.value === 'all')}
                className={`min-h-11 px-4 font-display text-base font-semibold uppercase tracking-[0.05em] transition-colors duration-300 sm:px-5 ${
                  query.category === c.value ? 'bg-fg text-bg' : 'text-muted hover:text-fg'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="sm:w-72">
              <label htmlFor="vehicle-search" className="mb-1.5 block text-xs text-muted">Search</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
                <input
                  id="vehicle-search"
                  type="search"
                  value={query.search}
                  onChange={(e) => update('q', e.target.value, e.target.value === '')}
                  placeholder="Make, model or year"
                  className="field pl-9"
                />
              </div>
            </div>
            <div className="sm:w-56">
              <label htmlFor="vehicle-sort" className="mb-1.5 block text-xs text-muted">Sort by</label>
              <select id="vehicle-sort" value={query.sort} onChange={(e) => update('sort', e.target.value, e.target.value === 'recommended')} className="field">
                {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {loading ? <Loading label="Loading vehicles" /> : error ? <LoadError /> : (
          <>
            <h2 className="sr-only">Vehicles</h2>
            <div className="flex items-center justify-between py-6 text-sm text-muted">
              <p aria-live="polite">{results.length} {results.length === 1 ? 'vehicle' : 'vehicles'}</p>
              {filtered && (
                <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-1.5 hover:text-fg">
                  <X className="size-4" aria-hidden /> Clear filters
                </button>
              )}
            </div>
            {results.length > 0 ? (
              // Re-keyed on category and sort so the grid re-staggers in; typing a search does not replay it.
              <ul key={`${query.category}-${query.sort}`} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((v, i) => (
                  <li key={v.id} data-reveal="up" style={{ '--i': i % 3 } as CSSProperties} className="flex [&>*]:flex-1"><VehicleCard vehicle={v} /></li>
                ))}
              </ul>
            ) : (
              <div className="border border-dashed border-line-strong px-6 py-20 text-center">
                <h2 className="text-3xl">No vehicles match</h2>
                <p className="mx-auto mt-3 max-w-md text-muted">
                  {query.search ? <>Nothing matches “{query.search}”{query.category !== 'all' && ` in ${query.category === 'car' ? 'cars' : 'motorcycles'}`}. </> : null}
                  Try a different make or model, or clear the filters to see everything.
                </p>
                <button type="button" onClick={reset} className="btn btn-primary mt-8">Reset filters</button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  )
}
