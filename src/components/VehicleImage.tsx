import { Bike, Car } from 'lucide-react'
import { VEHICLE_PHOTO_SIZE } from '../config/images'
import { vehicleTitle } from '../lib/format'
import type { VehicleListItem } from '../types'
import { SmartImage } from './SmartImage'

/** One of a vehicle's photos (the cover by default), or a clearly marked placeholder when it has none. */
// Default sizes match the showroom card grid; the detail page passes its own.
export function VehicleImage({ vehicle, index = 0, className = '', eager = false, sizes = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw' }: { vehicle: VehicleListItem; index?: number; className?: string; eager?: boolean; sizes?: string }) {
  const title = vehicleTitle(vehicle)
  const photo = vehicle.photos?.[index]
  if (photo) {
    return <SmartImage src={photo.src} srcSet={photo.srcSet || undefined} sizes={sizes} alt={photo.credit ? `${title}, ${photo.view} (representative photo of the model)` : `${title}, ${photo.view}`} {...VEHICLE_PHOTO_SIZE} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} className={`object-cover ${className}`} />
  }
  const Icon = vehicle.category === 'motorcycle' ? Bike : Car
  return (
    <div role="img" aria-label={`Photo placeholder for ${title}`} className={`placeholder-hatch relative flex items-center justify-center ${className}`}>
      <Icon className="size-14 text-line-strong" strokeWidth={1.25} aria-hidden />
      <span className="absolute bottom-3 left-3 border border-line bg-bg/80 px-2 py-1 text-[0.6875rem] font-medium text-muted">
        Photo placeholder
      </span>
    </div>
  )
}
