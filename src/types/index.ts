export type VehicleCategory = 'car' | 'motorcycle'
export type VehicleSegment = 'sports' | 'suv' | 'sedan' | 'motorcycle'
export type Availability = 'available' | 'reserved' | 'sold' | 'incoming'

export interface VehicleSpecifications {
  engine: string
  powerHp: number
  torqueNm: number
  transmission: string
  drivetrain: string
  fuel: 'Gasoline' | 'Diesel' | 'Hybrid' | 'Electric'
  bodyStyle: string
  exteriorColor: string
  interiorColor?: string
  /** 0–100 km/h in seconds. */
  acceleration?: number
}

export interface VehiclePricing {
  /** Whole units of siteConfig.currency. */
  price: number
  negotiable: boolean
}

export interface Vehicle {
  id: string
  make: string
  model: string
  trim?: string
  year: number
  category: VehicleCategory
  segment: VehicleSegment
  /** Stored in kilometers. */
  mileageKm: number
  pricing: VehiclePricing
  availability: Availability
  specs: VehicleSpecifications
  description: string
  features: string[]
  featured: boolean
  /** Filled in by vehicleService from config/images.ts; the first photo is the cover. */
  photos?: VehiclePhoto[]
}

export interface VehiclePhoto {
  src: string
  srcSet: string
  /** What the photo shows, e.g. 'front three-quarter view'. */
  view: string
  credit: PhotoCredit
}

/** Attribution for a licensed photo (Creative Commons requires author, license and source). */
export interface PhotoCredit {
  /** Title of the original file, e.g. the Wikimedia Commons file name. */
  title: string
  author: string
  license: string
  licenseUrl: string
  sourceUrl: string
}

export type ServiceCategory = 'service' | 'performance' | 'styling'

export interface WorkshopService {
  id: string
  name: string
  category: ServiceCategory
  /** Key into the UI icon map (components/ServiceIcon). */
  icon: string
  summary: string
  benefits: string[]
  includes: string[]
  appliesTo: VehicleCategory[]
}

export interface Customer {
  id: string
  name: string
  email: string
  phone?: string
  createdAt: string
}

export interface Inquiry {
  name: string
  email: string
  phone?: string
  /** Inquiry category, e.g. 'Book a service'. */
  topic: string
  subject: string
  message: string
  vehicleId?: string
  /** Preferred appointment date, YYYY-MM-DD. */
  preferredDate?: string
}

export type AppointmentStatus = 'requested' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled'

export interface Appointment {
  id: string
  customerId: string
  vehicleDescription: string
  serviceIds: string[]
  scheduledFor: string
  status: AppointmentStatus
  notes?: string
}
