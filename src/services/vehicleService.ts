import { vehiclePhotos } from '../config/images'
import { sampleVehicles } from '../data/vehicles'
import type { Vehicle } from '../types'

// shortcut: reads in-memory data; replace bodies with database/API calls, keeping the signatures.
const withPhotos = (v: Vehicle): Vehicle => (v.photos ? v : { ...v, photos: vehiclePhotos[v.id] })

export async function getVehicles(): Promise<Vehicle[]> {
  return sampleVehicles.map(withPhotos)
}

export async function getVehicleById(id: string): Promise<Vehicle | null> {
  const v = sampleVehicles.find((x) => x.id === id)
  return v ? withPhotos(v) : null
}

export async function getFeaturedVehicles(): Promise<Vehicle[]> {
  return sampleVehicles.filter((v) => v.featured).map(withPhotos)
}

/** Makes in stock, for the showroom filter. */
export async function getMakes(): Promise<string[]> {
  return [...new Set(sampleVehicles.map((v) => v.make))].sort()
}
