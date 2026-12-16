import { vehiclePhotos } from '../config/images'
import type { Vehicle, VehicleListItem } from '../types'
import { api, toPage, type Page } from './api'

// Listings without uploaded photos use the representative photos in config/images.ts.
const withPhotos = <T extends VehicleListItem>(v: T): T => (v.photos?.length ? v : { ...v, photos: vehiclePhotos[v.id] })

/** Server-side filter, sort and paging; takes the showroom's URL params (type, make, q, sort, available, page). */
export async function searchVehicles(params: URLSearchParams, pageSize = 24): Promise<Page<VehicleListItem>> {
  const q = new URLSearchParams(params)
  q.set('pageSize', String(pageSize))
  const page = toPage(await api<VehicleListItem[]>(`/vehicles?${q}`))
  return { ...page, items: page.items.map(withPhotos) }
}

// shortcut: one page of 100 covers the inventory; page through searchVehicles past that.
export async function getVehicles(): Promise<VehicleListItem[]> {
  return (await searchVehicles(new URLSearchParams(), 100)).items
}

export async function getVehicleById(id: string): Promise<Vehicle | null> {
  try {
    return withPhotos((await api<Vehicle>(`/vehicles/${encodeURIComponent(id)}`)).data)
  } catch (e) {
    if ((e as { status?: number }).status === 404) return null
    throw e
  }
}

export async function getFeaturedVehicles(): Promise<VehicleListItem[]> {
  return (await searchVehicles(new URLSearchParams({ featured: '1' }), 12)).items
}

/** Makes in stock, for the showroom filter. */
export async function getMakes(): Promise<string[]> {
  return (await api<string[]>('/vehicles/makes')).data
}
