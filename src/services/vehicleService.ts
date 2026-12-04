import { vehicleImages } from '../config/images'
import { sampleVehicles } from '../data/vehicles'
import type { Vehicle } from '../types'

// shortcut: reads in-memory sample data; replace bodies with Supabase/API calls, keeping the signatures.
const withImage = (v: Vehicle): Vehicle => ({ ...v, image: v.image ?? vehicleImages[v.id] })

export async function getVehicles(): Promise<Vehicle[]> {
  return sampleVehicles.map(withImage)
}

export async function getVehicleById(id: string): Promise<Vehicle | null> {
  const v = sampleVehicles.find((x) => x.id === id)
  return v ? withImage(v) : null
}

export async function getFeaturedVehicles(): Promise<Vehicle[]> {
  return sampleVehicles.filter((v) => v.featured).map(withImage)
}
