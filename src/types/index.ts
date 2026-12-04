export type VehicleCategory = 'car' | 'motorcycle'
export type Availability = 'available' | 'reserved' | 'sold' | 'incoming'

export interface VehicleSpecifications {
  engine: string
  powerHp: number
  torqueNm: number
  transmission: string
  drivetrain: string
  fuel: 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric'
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
  /** Stored in kilometres. */
  mileageKm: number
  pricing: VehiclePricing
  availability: Availability
  specs: VehicleSpecifications
  description: string
  features: string[]
  featured: boolean
  image?: string
  imageSrcSet?: string
  imageCredit?: PhotoCredit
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

export type ServiceCategory = 'service' | 'custom' | 'care'

export interface WorkshopService {
  id: string
  name: string
  category: ServiceCategory
  /** Key into the UI icon map (components/ServiceIcon). */
  icon: string
  summary: string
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
  subject: string
  message: string
  vehicleId?: string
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
