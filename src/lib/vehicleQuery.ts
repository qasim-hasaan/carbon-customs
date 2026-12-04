import type { Vehicle, VehicleCategory } from '../types'

export const sortOptions = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'year-desc', label: 'Year: newest first' },
  { value: 'mileage-asc', label: 'Mileage: lowest first' },
] as const

export type SortOption = (typeof sortOptions)[number]['value']
export type CategoryFilter = 'all' | VehicleCategory

export interface VehicleQuery {
  category: CategoryFilter
  search: string
  sort: SortOption
}

/** Reads a query from URL params, falling back to defaults for unknown values. */
export function parseVehicleQuery(params: URLSearchParams): VehicleQuery {
  const type = params.get('type')
  const sort = params.get('sort')
  return {
    category: type === 'car' || type === 'motorcycle' ? type : 'all',
    search: params.get('q') ?? '',
    sort: sortOptions.some((o) => o.value === sort) ? (sort as SortOption) : 'recommended',
  }
}

const comparators: Record<Exclude<SortOption, 'recommended'>, (a: Vehicle, b: Vehicle) => number> = {
  'price-asc': (a, b) => a.pricing.price - b.pricing.price,
  'price-desc': (a, b) => b.pricing.price - a.pricing.price,
  'year-desc': (a, b) => b.year - a.year,
  'mileage-asc': (a, b) => a.mileageKm - b.mileageKm,
}

export function applyVehicleQuery(vehicles: Vehicle[], q: VehicleQuery): Vehicle[] {
  const terms = q.search.toLowerCase().split(/\s+/).filter(Boolean)
  const result = vehicles.filter((v) => {
    if (q.category !== 'all' && v.category !== q.category) return false
    const haystack = `${v.make} ${v.model} ${v.trim ?? ''} ${v.year}`.toLowerCase()
    return terms.every((t) => haystack.includes(t))
  })
  return q.sort === 'recommended' ? result : result.sort(comparators[q.sort])
}
