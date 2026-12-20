import type { VehicleListItem, VehicleSegment } from '../types/index.ts'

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
  { value: 'hatchback', label: 'Hatchbacks' },
  { value: 'sedan', label: 'Sedans' },
  { value: 'suv', label: 'SUVs' },
  { value: 'truck', label: 'Trucks' },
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

/** Reads a query from URL params (the server filters, sorts and pages with it: see server/routes/public.ts), falling back to defaults for unknown values. */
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

/** Similar vehicles for a detail page: same segment first, then closest in price. */
export function similarVehicles<T extends VehicleListItem>(all: T[], v: VehicleListItem, count = 3): T[] {
  return all
    .filter((x) => x.id !== v.id && x.availability !== 'sold')
    .sort((a, b) => Number(b.segment === v.segment) - Number(a.segment === v.segment) || Math.abs(a.pricing.price - v.pricing.price) - Math.abs(b.pricing.price - v.pricing.price))
    .slice(0, count)
}
