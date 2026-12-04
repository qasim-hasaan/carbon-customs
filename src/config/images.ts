/**
 * Every image path or URL used by the site. Replace entries here to swap
 * photography; components never hard-code image paths.
 * Files in /public/images are resized or cropped copies of the original PNGs in
 * the project root (originals are kept untouched).
 */
import type { PhotoCredit } from '../types'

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
  // Cropped from the owner's "Automotive Experience Center" collage (captions removed).
  areaShowroom: {
    src: '/images/area-showroom.webp',
    alt: 'Carbon Customs showroom hall with sports cars lined up, a reception desk and lounge seating under the Carbon Customs sign',
    width: 920,
    height: 448,
  },
  areaService: {
    src: '/images/area-service.webp',
    alt: 'Service and repair bay with an SUV having its engine checked and a saloon raised on a two-post lift',
    width: 729,
    height: 448,
  },
  areaCustomization: {
    src: '/images/area-customization.webp',
    alt: 'Customization studio with a purple sports car in front of a wall of coloured vinyl wrap rolls',
    width: 548,
    height: 350,
  },
  areaParts: {
    src: '/images/area-parts.webp',
    alt: 'Parts warehouse aisle with shelves of alloy wheels and boxed parts',
    width: 542,
    height: 350,
  },
  areaLounge: {
    src: '/images/area-lounge.webp',
    alt: 'Customer lounge with leather sofas, plants and a large wall screen',
    width: 546,
    height: 350,
  },
  team: {
    src: '/images/team-1672.webp',
    srcSet: '/images/team-960.webp 960w, /images/team-1672.webp 1672w',
    alt: 'The Carbon Customs workshop team, eight technicians in dark uniforms standing together in the workshop',
    width: 1672,
    height: 941,
  },
} satisfies Record<string, SiteImage>

/**
 * Representative vehicle photos keyed by vehicle id: licensed photos from
 * Wikimedia Commons (checked for subject), cropped to 16:10 and given one shared
 * colour grade so the set reads as one shoot. They show the same model, not the
 * listed vehicle. Missing entries (cc-012: no suitable current-generation photo)
 * render a clearly marked placeholder.
 */
export const VEHICLE_PHOTO_SIZE = { width: 1280, height: 800 }
const vehiclePhoto = (id: string) => ({ src: `/images/vehicles/${id}.webp`, srcSet: `/images/vehicles/${id}-640.webp 640w, /images/vehicles/${id}-960.webp 960w, /images/vehicles/${id}.webp 1280w` })
export const vehicleImages: Record<string, { src: string; srcSet: string; credit: PhotoCredit } | undefined> = {
  'cc-001': { ...vehiclePhoto('cc-001'), credit: { title: 'Porsche 911, EMS 2024, Essen (P1032183)', author: 'Matti Blume', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/deed.en', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Porsche_911,_EMS_2024,_Essen_(P1032183).jpg' } },
  'cc-002': { ...vehiclePhoto('cc-002'), credit: { title: 'BMW M4 (G82) Mint Green IAA 2021 1X7A0036', author: 'Alexander Migl', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:BMW_M4_(G82)_Mint_Green_IAA_2021_1X7A0036.jpg' } },
  'cc-003': { ...vehiclePhoto('cc-003'), credit: { title: 'Mercedes-AMG G 63 W463 Black (5)', author: 'Damian B Oh', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_G_63_W463_Black_(5).jpg' } },
  'cc-004': { ...vehiclePhoto('cc-004'), credit: { title: 'Lamborghini Urus 20180306 Genf 2018', author: 'Alexander Migl', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_20180306_Genf_2018.jpg' } },
  'cc-005': { ...vehiclePhoto('cc-005'), credit: { title: 'Audi RS6 Avant C8 at IAA 2019 IMG 0194', author: 'Alexander Migl', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Audi_RS6_Avant_C8_at_IAA_2019_IMG_0194.jpg' } },
  'cc-006': { ...vehiclePhoto('cc-006'), credit: { title: 'Ford Bronco Black Diamond (2024) (53619638903)', author: 'Charles from Port Chester, New York', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ford_Bronco_Black_Diamond_(2024)_(53619638903).jpg' } },
  'cc-007': { ...vehiclePhoto('cc-007'), credit: { title: 'Porsche Taycan Turbo S (48769113873)', author: 'Rutger van der Maar from Leiden, The Netherlands', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Porsche_Taycan_Turbo_S_(48769113873).jpg' } },
  'cc-008': { ...vehiclePhoto('cc-008'), credit: { title: 'Dülmen, Auto Bertels, Toyota GR Supra -- 2021 -- 9539', author: 'Dietmar Rabich', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:D%C3%BClmen,_Auto_Bertels,_Toyota_GR_Supra_--_2021_--_9539.jpg' } },
  'cc-009': { ...vehiclePhoto('cc-009'), credit: { title: 'Ducati Panigale V4R at EICMA - left view', author: 'Earthshaker13', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ducati_Panigale_V4R_at_EICMA_-_left_view.jpg' } },
  'cc-010': { ...vehiclePhoto('cc-010'), credit: { title: 'BMW R1250', author: 'Klaas van Buiten', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:BMW_R1250.jpg' } },
  'cc-011': { ...vehiclePhoto('cc-011'), credit: { title: 'Harley Davidson (Zurich Auto show) 07', author: 'Ank Kumar', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Harley_Davidson_(Zurich_Auto_show)_07.jpg' } },
}

/**
 * 3D model for the configurator (from the three.js examples). Its original
 * Sketchfab listing is disabled, so the license is unconfirmed: confirm it,
 * or swap in a model with a known license, before public launch.
 */
export const carModel = {
  src: '/models/ferrari.glb',
  shadow: '/models/ferrari_ao.png',
  dracoPath: '/draco/',
  name: 'Ferrari 458 Italia',
  credit: '3D model by vicent091036, via the three.js examples',
}
