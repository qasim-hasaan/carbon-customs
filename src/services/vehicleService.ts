import { vehicleImages } from '../config/images'
import { sampleVehicles } from '../data/vehicles'
import type { Vehicle } from '../types'

// shortcut: reads in-memory sample data; replace bodies with Supabase/API calls, keeping the signatures.
const withImage = (v: Vehicle): Vehicle => {
  const photo = vehicleImages[v.id]
  return photo && !v.image ? { ...v, image: photo.src, imageSrcSet: photo.srcSet, imageCredit: photo.credit } : v
}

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
