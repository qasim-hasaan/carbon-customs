import { siteConfig } from '../config/site'

const money = new Intl.NumberFormat(siteConfig.locale, {
  style: 'currency',
  currency: siteConfig.currency,
  maximumFractionDigits: 0,
})
const num = new Intl.NumberFormat(siteConfig.locale)

export const formatPrice = (amount: number) => money.format(amount)

export function formatDistance(km: number) {
  const value = siteConfig.distanceUnit === 'mi' ? Math.round(km * 0.621371) : km
  return `${num.format(value)} ${siteConfig.distanceUnit}`
}

export const availabilityLabel = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
  incoming: 'Arriving soon',
} as const

export const segmentLabel = {
  sports: 'Sports car',
  hatchback: 'Hot hatch',
  sedan: 'Performance sedan',
  suv: 'SUV',
  truck: 'Pickup truck',
  motorcycle: 'Motorcycle',
} as const

export const vehicleTitle = (v: { year: number; make: string; model: string; trim?: string }) =>
  `${v.year} ${v.make} ${v.model}${v.trim ? ` ${v.trim}` : ''}`
