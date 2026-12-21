/**
 * Every image path or URL used by the site. Replace entries here to swap
 * photography; components never hard-code image paths.
 * Files in /public/images are resized or cropped copies of the owner's originals in
 * `Carbon-Customs images/` (kept locally, untouched).
 */
import type { PhotoCredit, VehiclePhoto } from '../types'
import { paintChipNames, type PaintId } from '../lib/configurator'
import kit from './cc-images.json'
import generated from './image-sizes.json'

/** src, srcset and intrinsic size of an image written by scripts/images.mjs (see docs/image-manifest.json). */
export function responsive(name: string) {
  const s = (generated as Record<string, { widths: number[]; width: number; height: number }>)[name]
  if (!s) throw new Error(`Run scripts/images.mjs: no sizes for ${name}`)
  const url = (w: number) => `/images/${name}-${w}.webp`
  return { src: url(s.widths.find((w) => w >= 1280) ?? s.width), srcSet: s.widths.map((w) => `${url(w)} ${w}w`).join(', '), width: s.width, height: s.height }
}

export interface SiteImage {
  src: string
  srcSet?: string
  alt: string
  width: number
  height: number
  /** CSS object-position for crops tighter than the file (e.g. the 21:8 page hero); defaults to center. */
  position?: string
  /** Art-directed source for phones (max-width 767px), when the wide crop would not read there. */
  mobileSrcSet?: string
}

/**
 * Generated concept photos supplied by the owner, pre-cropped into public/images/cc; sizes and alt text come
 * from the kit's image map (cc-images.json). Page banners: the 21:8 crop from 768px up, its 16:9 crop on phones.
 */
function cc(name: keyof typeof kit): SiteImage {
  const e = kit[name]
  if (!('wideSrcSet' in e)) return { src: e.src, srcSet: e.srcSet, alt: e.alt, width: e.width, height: e.height }
  return { src: e.src.replace('-1280.webp', '-wide-1638.webp'), srcSet: e.wideSrcSet, mobileSrcSet: e.srcSet, alt: e.alt, width: 1638, height: 624 }
}

export const credit = (title: string, author: string, license: string, licenseUrl: string, sourceUrl: string): PhotoCredit => ({ title, author, license, licenseUrl, sourceUrl })

/**
 * Renders of the 3D model (hero, paint swatches, posters) keep their file names when re-rendered, and /images is
 * cached for a day and served stale for a week after, so their URLs carry this version: bump it with every re-render.
 */
const RENDERS = '3'
/** src and srcSet of a render saved as `<base>-<width>.webp`. */
const renders = (base: string, widths: number[], src: number) => ({
  src: `${base}-${src}.webp?v=${RENDERS}`,
  srcSet: widths.map((w) => `${base}-${w}.webp?v=${RENDERS} ${w}w`).join(', '),
})

/**
 * The hero car's lit headlights alone (same render, transparent elsewhere) and where they sit on it, in percent.
 * Files are named, and listed in srcSet, by the width of the car they belong to, so they share its `sizes`.
 */
export const heroLights = {
  ...renders('/images/studio/hero-car-lights', [1000, 1600, 2400, 3200], 1600),
  rect: { left: 51.301, top: 32.926, width: 45.088, height: 32.975 },
}

export const images = {
  showroomInterior: {
    src: '/images/showroom-1672.webp',
    srcSet: '/images/showroom-960.webp 960w, /images/showroom-1672.webp 1672w',
    alt: 'Carbon Customs showroom floor with sports cars, SUVs and a motorcycle, workshop bays visible on the right',
    width: 1672,
    height: 941,
  },
  // Facility, workshop and story photos: generated concept images supplied by the owner (see cc()).
  facilityExterior: cc('tempe'),
  workshopHall: cc('hall'),
  servicesBanner: cc('polishing'),
  manifesto: cc('manifesto'),
  inspection: cc('inspection'),
  workshopDaily: cc('daily'),
  areaShowroom: cc('showroom'),
  areaService: cc('bays'),
  areaCustomization: cc('studio'),
  areaParts: cc('parts'),
  areaLounge: cc('lounge'),
  // Cut-out render of the configurator's 3D model (transparent background), so the hero headline can sit behind the car.
  // Lights off: heroLights below are the lit headlights laid over it.
  // index.html preloads the same URLs: change them together, and the CSP hash of that script in vercel.json.
  heroCar: {
    ...renders('/images/studio/hero-car', [1000, 1600, 2400, 3200], 1600),
    alt: 'Render of a red Ferrari 458 Spider with yellow brake calipers, front three-quarter view',
    width: 3200,
    height: 1375,
  },
  // Still render of the 3D configurator, shown until the visitor loads the live model.
  configuratorPoster: {
    ...renders('/images/configurator-poster', [960, 1600, 2560], 1600),
    // Phones get the viewer's own near-square frame instead of a crop of the wide one.
    mobileSrcSet: renders('/images/configurator-poster-mobile', [720, 1080], 1080).srcSet,
    alt: 'Still render of the 3D Ferrari 458 Spider model in Racing Red with yellow calipers, reflected in a dark polished studio floor',
    width: 2560,
    height: 1703,
  },
  team: {
    src: '/images/team-1672.webp',
    srcSet: '/images/team-960.webp 960w, /images/team-1672.webp 1672w',
    alt: 'The eight-person Carbon Customs team in branded uniforms on the workshop floor',
    width: 1672,
    height: 941,
  },
} satisfies Record<string, SiteImage>

/**
 * Team portraits, cropped from a copy of the owner's team photo (the people in it
 * are generated, not real staff). Keyed by the member id in content/team.ts.
 */
export const teamPortrait = (id: string, name: string): SiteImage => ({
  src: `/images/team/${id}.webp`,
  alt: `${name}, portrait in the Carbon Customs workshop`,
  width: 464,
  height: 580,
})

/**
 * Representative photos keyed by vehicle id:
 * licensed photos from Wikimedia Commons (checked for subject), cropped to 16:10 and
 * given one shared color grade so the set reads as one shoot. Vehicle photos show
 * the same model, not the listed vehicle. Full source list on the /credits page.
 * A vehicle without photos renders a clearly marked placeholder.
 */
export const VEHICLE_PHOTO_SIZE = { width: 1280, height: 800 }
const photo = (file: string, view: string, c: PhotoCredit): VehiclePhoto => {
  const { src, srcSet } = responsive(`vehicles/${file}`)
  return { src, srcSet, view, credit: c }
}

// <generated-photos> written by the image pipeline from Wikimedia Commons metadata; edit with care.
export const vehiclePhotos: Record<string, VehiclePhoto[] | undefined> = {
  'bmw-m5-competition-2021': [
    photo('bmw-m5-competition-2021-1', 'front three-quarter', credit('BMW M5 F90 Competition BMW Individual Tanzanite Blue Metallic', 'Ethan Llamas', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:BMW_M5_F90_Competition_BMW_Individual_Tanzanite_Blue_Metallic.jpg')),
    photo('bmw-m5-competition-2021-2', 'rear three-quarter', credit('BMW M5 F90 Competition BMW Individual Tanzanite Blue Metallic 02', 'Ethan Llamas', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:BMW_M5_F90_Competition_BMW_Individual_Tanzanite_Blue_Metallic_02.jpg')),
  ],
  'bmw-x5-m-competition-2022': [
    photo('bmw-x5-m-competition-2022-1', 'front three-quarter', credit('BMW X5M (F95) Washington DC Metro Area, USA (5)', 'OWS Photography', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:BMW_X5M_(F95)_Washington_DC_Metro_Area,_USA_(5).jpg')),
    photo('bmw-x5-m-competition-2022-2', 'rear three-quarter', credit('BMW X5M (F95) Washington DC Metro Area, USA (6)', 'OWS Photography', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:BMW_X5M_(F95)_Washington_DC_Metro_Area,_USA_(6).jpg')),
  ],
  'ferrari-488-gtb-2019': [
    photo('ferrari-488-gtb-2019-1', 'front three-quarter', credit('Ferrari 488 GTB', 'emperornie', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:Ferrari_488_GTB.jpg')),
    photo('ferrari-488-gtb-2019-2', 'rear three-quarter', credit('2017 Ferrari 488 GTB Automatic 3.9 Rear', 'Vauxford', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:2017_Ferrari_488_GTB_Automatic_3.9_Rear.jpg')),
    photo('ferrari-488-gtb-2019-3', 'on the stand', credit('Ferrari 488 GTB (17134610179)', 'emperornie', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0', 'https://commons.wikimedia.org/wiki/File:Ferrari_488_GTB_(17134610179).jpg')),
  ],
  'lamborghini-huracan-evo-2021': [
    photo('lamborghini-huracan-evo-2021-1', 'front three-quarter', credit('GIMS 2019, Le Grand-Saconnex (GIMS0760)', 'Matti Blume', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:GIMS_2019,_Le_Grand-Saconnex_(GIMS0760).jpg')),
    photo('lamborghini-huracan-evo-2021-2', 'rear three-quarter', credit('Lamborghini Huracan Evo, GIMS 2019, Le Grand-Saconnex (GIMS1011)', 'Matti Blume', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Huracan_Evo,_GIMS_2019,_Le_Grand-Saconnex_(GIMS1011).jpg')),
    photo('lamborghini-huracan-evo-2021-3', 'low front three-quarter', credit('Lamborghini Huracan Evo, GIMS 2019, Le Grand-Saconnex (GIMS1010)', 'Matti Blume', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Huracan_Evo,_GIMS_2019,_Le_Grand-Saconnex_(GIMS1010).jpg')),
  ],
  'lamborghini-urus-2022': [
    photo('lamborghini-urus-2022-3', 'front three-quarter', credit('Lamborghini Urus 20180306 Genf 2018', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_20180306_Genf_2018.jpg')),
    photo('lamborghini-urus-2022-1', 'side three-quarter', credit('Lamborghini Urus 20180306 Genf 2018.2', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_20180306_Genf_2018.2.jpg')),
    photo('lamborghini-urus-2022-2', 'rear three-quarter', credit('Lamborghini Urus Back Genf 2018', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_Back_Genf_2018.jpg')),
  ],
  'mclaren-720s-2020': [
    photo('mclaren-720s-2020-1', 'front three-quarter', credit('McLaren 720S IMG 0933', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:McLaren_720S_IMG_0933.jpg')),
    photo('mclaren-720s-2020-2', 'rear three-quarter', credit('McLaren 720S, IAA 2017, (1Y7A3406)', 'Matti Blume', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:McLaren_720S,_IAA_2017,_(1Y7A3406).jpg')),
  ],
  'mercedes-amg-e63-s-2021': [
    photo('mercedes-amg-e63-s-2021-1', 'front', credit('Mercedes-AMG E 63 S 4MATIC+ (W213)', 'Tokumeigakarinoaoshima', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_E_63_S_4MATIC%2B_(W213).jpg')),
    photo('mercedes-amg-e63-s-2021-2', 'front three-quarter', credit('Mercedes-AMG E63 S (W213) Washington DC Metro Area, USA (7)', 'OWS Photography', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_E63_S_(W213)_Washington_DC_Metro_Area,_USA_(7).jpg')),
    photo('mercedes-amg-e63-s-2021-3', 'rear three-quarter', credit('Mercedes-AMG E63 S (W213) Washington DC Metro Area, USA (3)', 'OWS Photography', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_E63_S_(W213)_Washington_DC_Metro_Area,_USA_(3).jpg')),
  ],
  'mercedes-amg-g63-2022': [
    photo('mercedes-amg-g63-2022-1', 'front', credit('Mercedes-AMG G 63 W463 Black (5)', 'Damian B Oh', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_G_63_W463_Black_(5).jpg')),
    photo('mercedes-amg-g63-2022-2', 'cabin', credit('Mercedes-AMG G 63 (W463A) interior', 'Tokumeigakarinoaoshima', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_G_63_(W463A)_interior.jpg')),
    photo('mercedes-amg-g63-2022-3', 'dashboard', credit('Mercedes-AMG G63 (W464) interior', 'Tokumeigakarinoaoshima', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mercedes-AMG_G63_(W464)_interior.jpg')),
  ],
  'porsche-911-carrera-4-gts-cabriolet-2023': [
    photo('porsche-911-carrera-4-gts-cabriolet-2023-1', 'in the showroom', credit('Innenansicht Porsche Zentrum', 'Porsche AG', 'CC BY-SA 3.0 de', 'https://creativecommons.org/licenses/by-sa/3.0/de/deed.en', 'https://commons.wikimedia.org/wiki/File:Innenansicht_Porsche_Zentrum.jpg')),
    photo('porsche-911-carrera-4-gts-cabriolet-2023-2', 'rear three-quarter', credit('Porsche 992 911 Carrera 4 GTS Convertible Crayon (16)', 'Damian B Oh', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_992_911_Carrera_4_GTS_Convertible_Crayon_(16).jpg')),
    photo('porsche-911-carrera-4-gts-cabriolet-2023-3', 'front', credit('Porsche 992 911 Carrera 4 GTS Convertible Crayon (10)', 'Damian B Oh', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_992_911_Carrera_4_GTS_Convertible_Crayon_(10).jpg')),
  ],
  'porsche-cayenne-turbo-gt-2023': [
    photo('porsche-cayenne-turbo-gt-2023-1', 'front three-quarter', credit('Porsche Cayenne Turbo GT Auto Zuerich 2021 IMG 0298', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_Cayenne_Turbo_GT_Auto_Zuerich_2021_IMG_0298.jpg')),
  ],
  'audi-rs7-sportback-2022': [
    photo('audi-rs7-sportback-2022-1', 'front three-quarter', credit('Audi RS7 C8 at IAA 2019 IMG 0307', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Audi_RS7_C8_at_IAA_2019_IMG_0307.jpg')),
  ],
  'ducati-panigale-v4-s-2025': [
    photo('ducati-panigale-v4-s-2025-1', 'front three-quarter', credit('Ducati Panigale V4S 2025', 'AVMOTO', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Ducati_Panigale_V4S_2025.jpg')),
  ],
  'bmw-s1000rr-2023': [
    photo('bmw-s1000rr-2023-1', 'front three-quarter', credit('BMW S 1000 RR - BMW M 1000 RR 50 Years M (22121615413)', '先従隗始', 'CC0', 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:BMW_S_1000_RR_-_BMW_M_1000_RR_50_Years_M_(22121615413).jpg')),
  ],
  'ford-f-150-raptor-r-2023': [
    photo('ford-f-150-raptor-r-2023-1', 'front three-quarter', credit('23 Ford F-150 Raptor R (cropped)', 'HJUdall', 'CC0', 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:23_Ford_F-150_Raptor_R_(cropped).jpg')),
  ],
  'honda-civic-type-r-2023': [
    photo('honda-civic-type-r-2023-1', 'front three-quarter', credit('HONDA CIVIC TYPE R FL5 China', 'Dinkun Chen', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:HONDA_CIVIC_TYPE_R_FL5_China.jpg')),
    photo('honda-civic-type-r-2023-2', 'rear three-quarter', credit('HONDA CIVIC TYPE R FL5 China (10)', 'Dinkun Chen', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:HONDA_CIVIC_TYPE_R_FL5_China_(10).jpg')),
  ],
  'hyundai-ioniq-5-n-2025': [
    photo('hyundai-ioniq-5-n-2025-1', 'front three-quarter', credit('Hyundai Ioniq 5 N Autofrühling Ulm IMG 9332', 'Alexander-93', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Hyundai_Ioniq_5_N_Autofr%C3%BChling_Ulm_IMG_9332.jpg')),
    photo('hyundai-ioniq-5-n-2025-2', 'rear three-quarter', credit('Hyundai Ioniq 5 N Autofrühling Ulm IMG 9351', 'Alexander-93', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Hyundai_Ioniq_5_N_Autofr%C3%BChling_Ulm_IMG_9351.jpg')),
  ],
  'mazda-mx-5-miata-rf-2022': [
    photo('mazda-mx-5-miata-rf-2022-1', 'front three-quarter', credit('Mazda MX-5 RF IMG 7340', 'Alexander-93', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mazda_MX-5_RF_IMG_7340.jpg')),
    photo('mazda-mx-5-miata-rf-2022-2', 'rear three-quarter', credit('Mazda MX-5 RF IMG 7344', 'Alexander-93', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mazda_MX-5_RF_IMG_7344.jpg')),
  ],
  'ford-mustang-gt-2024': [
    photo('ford-mustang-gt-2024-1', 'front three-quarter', credit('2024 Ford Mustang GT 5.0 v8', 'Fercavanha', 'CC0', 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:2024_Ford_Mustang_GT_5.0_v8.jpg')),
  ],
  'jeep-wrangler-rubicon-4xe-2022': [
    photo('jeep-wrangler-rubicon-4xe-2022-1', 'front three-quarter', credit('Jeep Wrangler Rubicon (JL) 4xe 1X7A0285', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Jeep_Wrangler_Rubicon_(JL)_4xe_1X7A0285.jpg')),
    photo('jeep-wrangler-rubicon-4xe-2022-2', 'rear three-quarter', credit('Jeep Wrangler Rubicon (JL) 4xe 1X7A0287', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Jeep_Wrangler_Rubicon_(JL)_4xe_1X7A0287.jpg')),
  ],
  'harley-davidson-cvo-road-glide-2019': [
    photo('harley-davidson-cvo-road-glide-2019-1', 'side', credit('2019 Harley-Davidson CVO Road Glide in Red Pepper & Magnetic Grey With Black Hole', 'Lightburst', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:2019_Harley-Davidson_CVO_Road_Glide_in_Red_Pepper_%26_Magnetic_Grey_With_Black_Hole.jpg')),
  ],
  'triumph-bonneville-t100-2019': [
    photo('triumph-bonneville-t100-2019-1', 'side', credit('Triumph Bonneville T100 in Munich', 'AuHaidhausen', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:Triumph_Bonneville_T100_in_Munich.jpg')),
  ],
}

// </generated-photos>

/** One photo per workshop service, keyed by service id (generated concept images, see cc()). */
export const serviceImages: Record<string, SiteImage> = Object.fromEntries(
  (Object.keys(kit) as (keyof typeof kit)[]).filter((k) => kit[k].frame === 'service').map((k) => [k, cc(k)]),
)

/**
 * 3D model for the configurator (from the three.js examples). Its original
 * Sketchfab listing is disabled, so the license is unconfirmed: confirm it,
 * or swap in a model with a known license, before public launch.
 */
export const carModel = {
  src: '/models/ferrari.glb',
  shadow: '/models/ferrari_ao.png',
  // Height map from Leather White by Rob Tuytel, Poly Haven (CC0), resized to 1024 px.
  leatherGrain: '/models/leather-grain.webp',
  dracoPath: '/draco/',
  // The model has no roof, so it is the open-top Spider; its author published it as a 458 Italia.
  name: 'Ferrari 458 Spider',
  credit: '3D model by vicent091036, via the three.js examples',
}

/**
 * Paint chip for a color in a finish: a 240×160 photo-like preview from the owner's studio kit, for the option button only.
 * The 3D paint always comes from the option's own color, never from the chip.
 */
export const paintChip = (paint: PaintId, coat: string) => `/images/paint-chips/${paintChipNames[paint]}-${coat}.webp`

/**
 * Profile renders of the configurator model in real paint and finish combinations
 * (same materials as the live 3D viewer), for the homepage paint explorer.
 * `build` is the configurator query that reproduces each one.
 */
export const paintRenders = [
  { paint: 'red', coat: 'metallic', calipers: 'yellow', carbon: 'carbon', wheels: 'silver' },
  { paint: 'obsidian', coat: 'gloss', calipers: 'red', carbon: 'carbon', wheels: 'silver' },
  { paint: 'chalk', coat: 'satin', calipers: 'black', carbon: 'black', wheels: 'black' },
  { paint: 'silver', coat: 'metallic', calipers: 'blue', carbon: 'carbon', wheels: 'silver' },
  { paint: 'gunmetal', coat: 'matte', calipers: 'bronze', carbon: 'black', wheels: 'silver' },
  { paint: 'yellow', coat: 'gloss', calipers: 'black', carbon: 'carbon', wheels: 'silver' },
  { paint: 'blue', coat: 'metallic', calipers: 'red', carbon: 'carbon', wheels: 'silver' },
  { paint: 'green', coat: 'satin', calipers: 'bronze', carbon: 'body', wheels: 'silver' },
].map((b) => ({
  build: b,
  image: {
    ...renders(`/images/studio/paint-${b.paint}`, [800, 1600, 2400], 1600),
    width: 2400,
    height: 762,
  },
}))

/** The first paint render's build seen from straight above, nose to the right, at the same scale as its profile
 * (render-studio.mjs with view=top&pos=0.001,11,0). Shown beside the profile on the homepage. */
export const topRender = { ...renders('/images/studio/top-red', [800, 1600, 2400], 1600), width: 2400, height: 1270 }

/**
 * Short silent films (Mixkit free stock, Mixkit License), 720p, self-hosted in public/videos with a poster
 * frame. Subjects checked frame by frame. Shown on the homepage and listed on /credits.
 */
export interface Film { src: string; poster: string; alt: string; caption: string; credit: PhotoCredit }
const mixkit = (title: string, id: number): PhotoCredit => ({ title, author: 'Mixkit', license: 'Mixkit License', licenseUrl: 'https://mixkit.co/license/#videoFree', sourceUrl: `https://mixkit.co/free-stock-video/${title.toLowerCase().replace(/ /g, '-')}-${id}/` })
export const films = {
  studio: { src: '/videos/studio-458.mp4', poster: '/videos/studio-458.webp', alt: 'A red Ferrari 458 turning slowly under a long softbox in a dark studio with red light strips', caption: 'Studio light', credit: mixkit('Red luxury sports car with a spotlight', 35576) },
  polish: { src: '/videos/paint-polish.mp4', poster: '/videos/paint-polish.webp', alt: 'Gloved hand running a dual-action polisher with a red pad over dark gray paint', caption: 'Paint correction', credit: mixkit('Close up of a mechanic polishing a car', 47829) },
  ceramic: { src: '/videos/ceramic-coat.mp4', poster: '/videos/ceramic-coat.webp', alt: 'Technician wiping ceramic coating onto a gray panel with an applicator block', caption: 'Ceramic coating', credit: mixkit('Technician carefully shining a polished car', 47831) },
  engine: { src: '/videos/engine-bay.mp4', poster: '/videos/engine-bay.webp', alt: 'Slow pan across a red car’s engine bay, cam cover and coil packs', caption: 'Engine bay', credit: mixkit('Closeup of sports car engine', 65) },
} satisfies Record<string, Film>

/** Wheel cursor layers (WheelCursor), cut from the owner's wheel render by scripts/cursor-wheel.mjs: the caliper stays still between the spinning back and front. */
export const wheelCursor = {
  back: '/images/cursor/wheel-back.webp',
  caliper: '/images/cursor/wheel-caliper.webp',
  front: '/images/cursor/wheel-front.webp',
}

// Chapter 03. Still studies rendered from the same assembly for reduced motion and non-WebGL browsers.
export const assemblyStills = ['frame','stance','carbon','surface','complete'].map(id => '/images/assembly/'+id+'.webp')
