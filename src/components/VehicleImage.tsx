import { Bike, Car } from 'lucide-react'
import { VEHICLE_PHOTO_SIZE } from '../config/images'
import { vehicleTitle } from '../lib/format'
import type { Vehicle } from '../types'
import { SmartImage } from './SmartImage'

/** Vehicle photo, or a clearly marked placeholder while no verified photo exists. */
export function VehicleImage({ vehicle, className = '', eager = false }: { vehicle: Vehicle; className?: string; eager?: boolean }) {
  const title = vehicleTitle(vehicle)
  if (vehicle.image) {
    return <SmartImage src={vehicle.image} alt={`${title}, representative photo`} {...VEHICLE_PHOTO_SIZE} loading={eager ? 'eager' : 'lazy'} className={`object-cover ${className}`} />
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
