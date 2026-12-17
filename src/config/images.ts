/**
 * Every image path or URL used by the site. Replace entries here to swap
 * photography; components never hard-code image paths.
 * Files in /public/images are resized or cropped copies of the original PNGs in
 * the project root (originals are kept untouched).
 */
import type { PhotoCredit, VehiclePhoto } from '../types'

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
    alt: 'Service and repair bay with an SUV having its engine checked and a sedan raised on a two-post lift',
    width: 729,
    height: 448,
  },
  areaCustomization: {
    src: '/images/area-customization.webp',
    alt: 'Customization studio with a purple sports car in front of a wall of colored vinyl wrap rolls',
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
  // Cut-out render of the configurator's 3D model (transparent background), so the hero headline can sit behind the car.
  heroCar: {
    src: '/images/studio/hero-car-2000.webp',
    srcSet: '/images/studio/hero-car-1000.webp 1000w, /images/studio/hero-car-2000.webp 2000w',
    alt: 'Render of a red Ferrari 458 Italia Spider with yellow brake calipers, front three-quarter view',
    width: 2000,
    height: 857,
  },
  // Still render of the 3D configurator, shown until the visitor loads the live model.
  configuratorPoster: {
    src: '/images/configurator-poster.webp',
    srcSet: '/images/configurator-poster-960.webp 960w, /images/configurator-poster.webp 1600w',
    alt: 'Still render of the 3D Ferrari 458 Italia model in Racing Red with yellow calipers, reflected in a dark polished studio floor',
    width: 1600,
    height: 900,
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
 * Representative photos keyed by vehicle id, and one photo per workshop service:
 * licensed photos from Wikimedia Commons (checked for subject), cropped to 16:10 and
 * given one shared color grade so the set reads as one shoot. Vehicle photos show
 * the same model, not the listed vehicle. Full source list on the /credits page.
 * A vehicle without photos renders a clearly marked placeholder.
 */
export const VEHICLE_PHOTO_SIZE = { width: 1280, height: 800 }
const credit = (title: string, author: string, license: string, licenseUrl: string, sourceUrl: string): PhotoCredit => ({ title, author, license, licenseUrl, sourceUrl })
const photo = (file: string, view: string, c: PhotoCredit): VehiclePhoto => ({
  src: `/images/vehicles/${file}.webp`,
  srcSet: `/images/vehicles/${file}-640.webp 640w, /images/vehicles/${file}-960.webp 960w, /images/vehicles/${file}.webp 1280w`,
  view,
  credit: c,
})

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
    photo('ferrari-488-gtb-2019-1', 'front three-quarter', credit('Ferrari 488 GTB at Geneva International Motor Show 2015 (Ank Kumar) 09', 'Ank kumar', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Ferrari_488_GTB_at_Geneva_International_Motor_Show_2015_(Ank_Kumar)_09.jpg')),
    photo('ferrari-488-gtb-2019-2', 'rear three-quarter', credit('Ferrari 488 GTB at Geneva International Motor Show 2015 (Ank Kumar) 10', 'Ank kumar', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Ferrari_488_GTB_at_Geneva_International_Motor_Show_2015_(Ank_Kumar)_10.jpg')),
    photo('ferrari-488-gtb-2019-3', 'side profile', credit('Ferrari 488 GTB at Geneva International Motor Show 2015 (Ank Kumar, Infosys) 04', 'Ank Kumar', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Ferrari_488_GTB_at_Geneva_International_Motor_Show_2015_(Ank_Kumar,_Infosys)_04.jpg')),
  ],
  'lamborghini-huracan-evo-2021': [
    photo('lamborghini-huracan-evo-2021-1', 'front three-quarter', credit('GIMS 2019, Le Grand-Saconnex (GIMS0760)', 'Matti Blume', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:GIMS_2019,_Le_Grand-Saconnex_(GIMS0760).jpg')),
    photo('lamborghini-huracan-evo-2021-2', 'rear three-quarter', credit('Lamborghini Huracan Evo, GIMS 2019, Le Grand-Saconnex (GIMS1011)', 'Matti Blume', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Huracan_Evo,_GIMS_2019,_Le_Grand-Saconnex_(GIMS1011).jpg')),
    photo('lamborghini-huracan-evo-2021-3', 'low front three-quarter', credit('Lamborghini Huracan Evo, GIMS 2019, Le Grand-Saconnex (GIMS1010)', 'Matti Blume', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Huracan_Evo,_GIMS_2019,_Le_Grand-Saconnex_(GIMS1010).jpg')),
  ],
  'lamborghini-urus-2022': [
    photo('lamborghini-urus-2022-1', 'side three-quarter', credit('Lamborghini Urus 20180306 Genf 2018.2', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_20180306_Genf_2018.2.jpg')),
    photo('lamborghini-urus-2022-2', 'rear three-quarter', credit('Lamborghini Urus Back Genf 2018', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_Back_Genf_2018.jpg')),
    photo('lamborghini-urus-2022-3', 'front three-quarter', credit('Lamborghini Urus 20180306 Genf 2018', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Lamborghini_Urus_20180306_Genf_2018.jpg')),
  ],
  'mclaren-720s-2020': [
    photo('mclaren-720s-2020-1', 'front three-quarter', credit('2017-03-07 Geneva Motor Show 1135', 'Norbert Aepli, Switzerland (User:Noebu)', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:2017-03-07_Geneva_Motor_Show_1135.JPG')),
    photo('mclaren-720s-2020-2', 'dihedral doors open', credit('2017-03-07 Geneva Motor Show 1144', 'Norbert Aepli, Switzerland (User:Noebu)', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:2017-03-07_Geneva_Motor_Show_1144.JPG')),
    photo('mclaren-720s-2020-3', 'cabin', credit('2017-03-07 Geneva Motor Show 1142', 'Norbert Aepli, Switzerland (User:Noebu)', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:2017-03-07_Geneva_Motor_Show_1142.JPG')),
    photo('mclaren-720s-2020-4', 'rear three-quarter', credit('2017-03-07 Geneva Motor Show 1138', 'Norbert Aepli, Switzerland (User:Noebu)', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:2017-03-07_Geneva_Motor_Show_1138.JPG')),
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
    photo('porsche-911-carrera-4-gts-cabriolet-2023-1', 'front three-quarter', credit('Porsche 992 911 Carrera 4 GTS Convertible Crayon (3)', 'Damian B Oh', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_992_911_Carrera_4_GTS_Convertible_Crayon_(3).jpg')),
    photo('porsche-911-carrera-4-gts-cabriolet-2023-2', 'rear three-quarter', credit('Porsche 992 911 Carrera 4 GTS Convertible Crayon (16)', 'Damian B Oh', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_992_911_Carrera_4_GTS_Convertible_Crayon_(16).jpg')),
    photo('porsche-911-carrera-4-gts-cabriolet-2023-3', 'front', credit('Porsche 992 911 Carrera 4 GTS Convertible Crayon (10)', 'Damian B Oh', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_992_911_Carrera_4_GTS_Convertible_Crayon_(10).jpg')),
  ],
  'porsche-cayenne-turbo-gt-2023': [
    photo('porsche-cayenne-turbo-gt-2023-1', 'front three-quarter', credit('Porsche Cayenne Turbo GT Auto Zuerich 2021 IMG 0298', 'Alexander Migl', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_Cayenne_Turbo_GT_Auto_Zuerich_2021_IMG_0298.jpg')),
    photo('porsche-cayenne-turbo-gt-2023-2', 'front three-quarter, outdoors', credit('Porsche Cayenne Turbo GT', 'MrWalkr', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Porsche_Cayenne_Turbo_GT.jpg')),
  ],
  'audi-rs7-sportback-2022': [
    photo('audi-rs7-sportback-2022-1', 'front three-quarter', credit('Audi RS7 Sportback (48781449811)', 'Rutger van der Maar from Leiden, The Netherlands', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0', 'https://commons.wikimedia.org/wiki/File:Audi_RS7_Sportback_(48781449811).jpg')),
  ],
  'ducati-panigale-v4-s-2025': [
    photo('ducati-panigale-v4-s-2025-1', 'front three-quarter', credit('Ducati Panigale V4S 2025', 'AVMOTO', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Ducati_Panigale_V4S_2025.jpg')),
  ],
  'bmw-s1000rr-2023': [
    photo('bmw-s1000rr-2023-1', 'front three-quarter', credit('BMW S 1000 RR - BMW M 1000 RR 50 Years M (22121615413)', '先従隗始', 'CC0', 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:BMW_S_1000_RR_-_BMW_M_1000_RR_50_Years_M_(22121615413).jpg')),
  ],
}

export const serviceImages: Record<string, SiteImage & { credit: PhotoCredit }> = {
  'maintenance': { src: '/images/services/maintenance.webp', srcSet: '/images/services/maintenance-640.webp 640w, /images/services/maintenance-960.webp 960w, /images/services/maintenance.webp 1280w', alt: 'Porsche sports cars raised on two-post lifts in a clean service workshop', width: 1280, height: 800, credit: credit('Two on ramps (41411586832)', 'Iain Cameron from Ellon, Scotland', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0', 'https://commons.wikimedia.org/wiki/File:Two_on_ramps_(41411586832).jpg') },
  'diagnostics': { src: '/images/services/diagnostics.webp', srcSet: '/images/services/diagnostics-640.webp 640w, /images/services/diagnostics-960.webp 960w, /images/services/diagnostics.webp 1280w', alt: 'A technician’s hands working in an open engine bay', width: 1280, height: 800, credit: credit('Mechanic repairing car engine', 'Bembety', 'CC0', 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:Mechanic_repairing_car_engine.jpg') },
  'wheels-tires': { src: '/images/services/wheels-tires.webp', srcSet: '/images/services/wheels-tires-640.webp 640w, /images/services/wheels-tires-960.webp 960w, /images/services/wheels-tires.webp 1280w', alt: 'Black multi-spoke wheel, performance tire and gold brake caliper on a green Mercedes-AMG GT R', width: 1280, height: 800, credit: credit('The tire wheel of Mercedes-AMG GT R (C190)', 'Tokumeigakarinoaoshima', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:The_tire_wheel_of_Mercedes-AMG_GT_R_(C190).jpg') },
  'motorcycle': { src: '/images/services/motorcycle.webp', srcSet: '/images/services/motorcycle-640.webp 640w, /images/services/motorcycle-960.webp 960w, /images/services/motorcycle.webp 1280w', alt: 'Swingarm, chain and rear wheel of a BMW S 1000 RR superbike', width: 1280, height: 800, credit: credit('BMW S1000RR NEC Birmingham 2009 (8)', 'Ajamal', 'Public domain', '', 'https://commons.wikimedia.org/wiki/File:BMW_S1000RR_NEC_Birmingham_2009_(8).JPG') },
  'performance': { src: '/images/services/performance.webp', srcSet: '/images/services/performance-640.webp 640w, /images/services/performance-960.webp 960w, /images/services/performance.webp 1280w', alt: 'A heavily modified AMC V8 race engine with tall velocity stacks', width: 1280, height: 800, credit: credit('1973 AMC Gremlin X highly modified dragstrip AMC powered race car at AMO 2024 show 10of12', 'Christopher Ziemnowicz (CZmarlin)', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'https://commons.wikimedia.org/wiki/File:1973_AMC_Gremlin_X_highly_modified_dragstrip_AMC_powered_race_car_at_AMO_2024_show_10of12.jpg') },
  'ecu-tuning': { src: '/images/services/ecu-tuning.webp', srcSet: '/images/services/ecu-tuning-640.webp 640w, /images/services/ecu-tuning-960.webp 960w, /images/services/ecu-tuning.webp 1280w', alt: 'A car strapped down on a chassis dynamometer in a test cell', width: 1280, height: 800, credit: credit('005 Chassis dynamometer car testing in car factory - Opel Factory in Gliwice, Poland - Rollenprüfstand', 'Marek Ślusarczyk (Tupungato) Photo portfolio', 'CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0', 'https://commons.wikimedia.org/wiki/File:005_Chassis_dynamometer_car_testing_in_car_factory_-_Opel_Factory_in_Gliwice,_Poland_-_Rollenpr%C3%BCfstand.jpg') },
  'exhaust': { src: '/images/services/exhaust.webp', srcSet: '/images/services/exhaust-640.webp 640w, /images/services/exhaust-960.webp 960w, /images/services/exhaust.webp 1280w', alt: 'Rear of a silver Bentley Continental Supersports with twin exhaust outlets', width: 1280, height: 800, credit: credit('2017 Bentley Continental Supersports in Extreme Silver, rear left', 'Mr.choppers', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'https://commons.wikimedia.org/wiki/File:2017_Bentley_Continental_Supersports_in_Extreme_Silver,_rear_left.jpg') },
  'suspension-brakes': { src: '/images/services/suspension-brakes.webp', srcSet: '/images/services/suspension-brakes-640.webp 640w, /images/services/suspension-brakes-960.webp 960w, /images/services/suspension-brakes.webp 1280w', alt: 'Drilled brake disc, yellow caliper and coilover on a car raised for work', width: 1280, height: 800, credit: credit('PCCB Wiki 9949', 'User:Edgy01 (Dan Lindsay)', 'CC0', 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:PCCB_Wiki_9949.jpg') },
  'exterior': { src: '/images/services/exterior.webp', srcSet: '/images/services/exterior-640.webp 640w, /images/services/exterior-960.webp 960w, /images/services/exterior.webp 1280w', alt: 'A white wide-body Porsche 911 with a large rear wing at a car show', width: 1280, height: 800, credit: credit('Porsche 911 Carrera 2 \'RWB\' (964, 1993) (55672142777)', 'Charles', 'CC0', 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', 'https://commons.wikimedia.org/wiki/File:Porsche_911_Carrera_2_%27RWB%27_(964,_1993)_(55672142777).jpg') },
  'carbon-fiber': { src: '/images/services/carbon-fiber.webp', srcSet: '/images/services/carbon-fiber-640.webp 640w, /images/services/carbon-fiber-960.webp 960w, /images/services/carbon-fiber.webp 1280w', alt: 'McLaren 720S GT3X with exposed black carbon-fiber bodywork', width: 1280, height: 800, credit: credit('McLaren 720S GT3X', 'Calreyn88', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:McLaren_720S_GT3X.jpg') },
  'wrap-ppf': { src: '/images/services/wrap-ppf.webp', srcSet: '/images/services/wrap-ppf-640.webp 640w, /images/services/wrap-ppf-960.webp 960w, /images/services/wrap-ppf.webp 1280w', alt: 'A BMW Z4 wrapped in a matte kiwi-green finish', width: 1280, height: 800, credit: credit('Osaka Auto Messe 2017 (132) - BMW Z4 (E89) which All Car Create RIAN wrapped and painted Kiwi Green', 'Tokumeigakarinoaoshima', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Osaka_Auto_Messe_2017_(132)_-_BMW_Z4_(E89)_which_All_Car_Create_RIAN_wrapped_and_painted_Kiwi_Green.jpg') },
  'detailing': { src: '/images/services/detailing.webp', srcSet: '/images/services/detailing-640.webp 640w, /images/services/detailing-960.webp 960w, /images/services/detailing.webp 1280w', alt: 'A car covered in foam being pre-washed with a pressure washer', width: 1280, height: 800, credit: credit('Mobile Wash partner washing a car', 'Juanacosta84', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mobile_Wash_partner_washing_a_car.jpg') },
}
// </generated-photos>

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
  name: 'Ferrari 458 Italia',
  credit: '3D model by vicent091036, via the three.js examples',
}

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
    src: `/images/studio/paint-${b.paint}-1400.webp`,
    srcSet: `/images/studio/paint-${b.paint}-800.webp 800w, /images/studio/paint-${b.paint}-1400.webp 1400w`,
    width: 1400,
    height: 444,
  },
}))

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
