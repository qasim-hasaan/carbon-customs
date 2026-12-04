import type { Vehicle, VehicleSegment } from '../types'

export const sortOptions = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'year-desc', label: 'Year: newest first' },
  { value: 'mileage-asc', label: 'Mileage: lowest first' },
  { value: 'power-desc', label: 'Power: highest first' },
] as const

export const segmentOptions = [
  { value: 'all', label: 'All' },
  { value: 'sports', label: 'Sports cars' },
  { value: 'suv', label: 'SUVs' },
  { value: 'sedan', label: 'Sedans' },
  { value: 'motorcycle', label: 'Motorcycles' },
] as const

export type SortOption = (typeof sortOptions)[number]['value']
export type SegmentFilter = 'all' | VehicleSegment

export interface VehicleQuery {
  segment: SegmentFilter
  /** Exact make, or '' for any. */
  make: string
  search: string
  /** Hide sold vehicles. */
  availableOnly: boolean
  sort: SortOption
}

/** Reads a query from URL params, falling back to defaults for unknown values. */
export function parseVehicleQuery(params: URLSearchParams): VehicleQuery {
  const type = params.get('type')
  const sort = params.get('sort')
  return {
    segment: segmentOptions.some((o) => o.value === type) ? (type as SegmentFilter) : 'all',
    make: params.get('make') ?? '',
    search: params.get('q') ?? '',
    availableOnly: params.get('available') === '1',
    sort: sortOptions.some((o) => o.value === sort) ? (sort as SortOption) : 'recommended',
  }
}

const comparators: Record<Exclude<SortOption, 'recommended'>, (a: Vehicle, b: Vehicle) => number> = {
  'price-asc': (a, b) => a.pricing.price - b.pricing.price,
  'price-desc': (a, b) => b.pricing.price - a.pricing.price,
  'year-desc': (a, b) => b.year - a.year,
  'mileage-asc': (a, b) => a.mileageKm - b.mileageKm,
  'power-desc': (a, b) => b.specs.powerHp - a.specs.powerHp,
}

// Recommended: featured first, then available before reserved/incoming, sold last.
const rank = { available: 0, incoming: 1, reserved: 2, sold: 3 }
const recommended = (a: Vehicle, b: Vehicle) => Number(b.featured) - Number(a.featured) || rank[a.availability] - rank[b.availability]

export function applyVehicleQuery(vehicles: Vehicle[], q: VehicleQuery): Vehicle[] {
  const terms = q.search.toLowerCase().split(/\s+/).filter(Boolean)
  return vehicles
    .filter((v) => {
      if (q.segment !== 'all' && v.segment !== q.segment) return false
      if (q.make && v.make !== q.make) return false
      if (q.availableOnly && v.availability === 'sold') return false
      const haystack = `${v.make} ${v.model} ${v.trim ?? ''} ${v.year} ${v.specs.bodyStyle} ${v.specs.exteriorColor}`.toLowerCase()
      return terms.every((t) => haystack.includes(t))
    })
    .sort(q.sort === 'recommended' ? recommended : comparators[q.sort])
}

/** Similar vehicles for a detail page: same segment first, then closest in price. */
export function similarVehicles(all: Vehicle[], v: Vehicle, count = 3): Vehicle[] {
  return all
    .filter((x) => x.id !== v.id && x.availability !== 'sold')
    .sort((a, b) => Number(b.segment === v.segment) - Number(a.segment === v.segment) || Math.abs(a.pricing.price - v.pricing.price) - Math.abs(b.pricing.price - v.pricing.price))
    .slice(0, count)
}
