export type VehicleCategory = 'car' | 'motorcycle'
export type VehicleSegment = 'sports' | 'hatchback' | 'sedan' | 'suv' | 'truck' | 'motorcycle'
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
  condition?: 'new' | 'used'
  /** Uploaded photos from the API, else config/images.ts (filled in by vehicleService); the first is the cover. */
  photos?: VehiclePhoto[]
  /** Hidden from the public site (admin only). */
  archived?: boolean
}

/** What list endpoints return: everything except the long text fields. */
export type VehicleListItem = Omit<Vehicle, 'description' | 'features'>

export interface VehiclePhoto {
  /** Set for photos uploaded through the admin. */
  id?: string
  src: string
  /** Empty for uploaded photos (one size). */
  srcSet: string
  /** What the photo shows, e.g. 'front three-quarter view'. */
  view: string
  /** Licensed stock photos only; photos uploaded by staff are our own. */
  credit?: PhotoCredit
  width?: number
  height?: number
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
  summary: string
  benefits: string[]
  includes: string[]
  appliesTo: VehicleCategory[]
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

/** A workshop booking request as the visitor submits it. Date and time are workshop local time. */
export interface BookingRequest {
  serviceIds: string[]
  vehicle: { make: string; model: string; year?: number }
  /** YYYY-MM-DD */
  date: string
  /** HH:MM */
  time: string
  name: string
  email: string
  phone?: string
  notes?: string
}

/** A custom build or performance upgrade request (reference photos are sent alongside). */
export interface CustomizationRequest {
  categories: string[]
  vehicle: { make: string; model: string; year?: number }
  budget: string
  description: string
  /** Preferred completion date, YYYY-MM-DD. */
  targetDate?: string
  consultation: boolean
  name: string
  email: string
  phone?: string
}
