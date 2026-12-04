/**
 * Every image path or URL used by the site. Replace entries here to swap
 * photography; components never hard-code image paths.
 * Files in /public/images are resized copies of the two original PNGs in the
 * project root (originals are kept untouched).
 */
export interface SiteImage {
  src: string
  srcSet?: string
  alt: string
  width: number
  height: number
}

export const images = {
  showroomInterior: {
    src: '/images/showroom-1672.webp',
    srcSet: '/images/showroom-960.webp 960w, /images/showroom-1672.webp 1672w',
    alt: 'Carbon Customs showroom floor with sports cars, SUVs and a motorcycle, workshop bays visible on the right',
    width: 1672,
    height: 941,
  },
  facilityExterior: {
    src: '/images/facility-1672.webp',
    srcSet: '/images/facility-960.webp 960w, /images/facility-1672.webp 1672w',
    alt: 'Exterior of the Carbon Customs building with glass showroom front and open workshop bays',
    width: 1672,
    height: 941,
  },
  workshopBays: {
    src: '/images/workshop-bays.webp',
    alt: 'Technicians working on cars in the Carbon Customs workshop, one vehicle raised on a lift',
    width: 672,
    height: 500,
  },
} satisfies Record<string, SiteImage>

/**
 * Vehicle photos keyed by vehicle id. No verified photos yet: missing entries
 * render a clearly marked placeholder. Example:
 *   'cc-001': '/images/vehicles/cc-001.webp',
 */
export const vehicleImages: Record<string, string | undefined> = {}
