import type { Vehicle } from '../types/index.ts'

/**
 * Showroom inventory for the Carbon Customs concept site. The listings are
 * fictional (prices, mileage and history are invented) but the specifications
 * match the real model and year. Replace with a database via services/vehicleService.ts.
 * Mileage is stored in km and shown in siteConfig.distanceUnit.
 */
export const sampleVehicles: Vehicle[] = [
  {
    id: 'porsche-911-carrera-4-gts-cabriolet-2023', make: 'Porsche', model: '911', trim: 'Carrera 4 GTS Cabriolet', year: 2023, category: 'car', segment: 'sports',
    mileageKm: 6200, pricing: { price: 168900, negotiable: false }, availability: 'available', featured: true,
    specs: { engine: '3.0L twin-turbo flat-six', powerHp: 473, torqueNm: 570, transmission: '8-speed PDK', drivetrain: 'All-wheel drive', fuel: 'Gasoline', bodyStyle: 'Cabriolet', exteriorColor: 'Crayon', interiorColor: 'Bordeaux Red leather with Race-Tex', acceleration: 3.6 },
    description: 'One owner, Crayon paint and a Bordeaux Red roof. Rear-axle steering, the sports exhaust and Sport Chrono. Serviced here since new, with the rest of the factory warranty to run.',
    features: ['Sport Chrono package', 'Rear-axle steering', 'PASM sport suspension (10 mm lower)', 'Sports exhaust system', 'Adaptive sport seats Plus', 'Bose surround sound'],
  },
  {
    id: 'ferrari-488-gtb-2019', make: 'Ferrari', model: '488', trim: 'GTB', year: 2019, category: 'car', segment: 'sports',
    mileageKm: 14800, pricing: { price: 239900, negotiable: true }, availability: 'reserved', featured: false,
    specs: { engine: '3.9L twin-turbo V8', powerHp: 661, torqueNm: 760, transmission: '7-speed F1 dual-clutch', drivetrain: 'Rear-wheel drive', fuel: 'Gasoline', bodyStyle: 'Coupe', exteriorColor: 'Rosso Corsa', interiorColor: 'Nero leather', acceleration: 3.0 },
    description: 'A late 488 GTB with carbon racing seats, the carbon driver zone and a nose lifter. Major service just done here, belts and fluids included. Reserved for now; ask us about similar cars.',
    features: ['Carbon-fiber racing seats', 'Carbon-fiber driver zone with LEDs', 'Suspension lifter', 'Scuderia Ferrari shields', 'Front and rear parking cameras'],
  },
  {
    id: 'lamborghini-huracan-evo-2021', make: 'Lamborghini', model: 'Huracán', trim: 'EVO', year: 2021, category: 'car', segment: 'sports',
    mileageKm: 9600, pricing: { price: 274500, negotiable: false }, availability: 'available', featured: true,
    specs: { engine: '5.2L naturally aspirated V10', powerHp: 631, torqueNm: 600, transmission: '7-speed LDF dual-clutch', drivetrain: 'All-wheel drive', fuel: 'Gasoline', bodyStyle: 'Coupe', exteriorColor: 'Arancio Xanto', interiorColor: 'Nero Ade with orange stitching', acceleration: 2.9 },
    description: 'All-wheel-drive Huracán EVO with rear-wheel steering and a nose lifter. Our studio wrapped the whole front in clear protection film.',
    features: ['Lamborghini Dinamica Veicolo Integrata', 'Rear-wheel steering', 'Front axle lift system', 'Sensonum premium audio', 'Front-end paint protection film'],
  },
  {
    id: 'mclaren-720s-2020', make: 'McLaren', model: '720S', trim: 'Performance', year: 2020, category: 'car', segment: 'sports',
    mileageKm: 11300, pricing: { price: 284900, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 710, torqueNm: 770, transmission: '7-speed SSG dual-clutch', drivetrain: 'Rear-wheel drive', fuel: 'Gasoline', bodyStyle: 'Coupe', exteriorColor: 'Azores Orange', interiorColor: 'Carbon Black Alcantara', acceleration: 2.9 },
    description: 'A 720S Performance with the carbon exterior packs and Bowers & Wilkins sound. New tires and a full annual service before it went on sale.',
    features: ['Carbon-fiber exterior upgrade packs', 'Proactive Chassis Control II', 'Vehicle lift', 'Bowers & Wilkins 12-speaker audio', 'Folding driver display'],
  },
  {
    id: 'mercedes-amg-g63-2022', make: 'Mercedes-AMG', model: 'G 63', year: 2022, category: 'car', segment: 'suv',
    mileageKm: 21400, pricing: { price: 184900, negotiable: true }, availability: 'available', featured: true,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 577, torqueNm: 850, transmission: '9-speed AMG Speedshift TCT', drivetrain: '4MATIC all-wheel drive', fuel: 'Gasoline', bodyStyle: 'SUV', exteriorColor: 'Obsidian Black', interiorColor: 'Black Nappa leather', acceleration: 4.5 },
    description: 'Blacked-out G 63 on 22-inch forged wheels, with Burmester sound. Ceramic-coated by our studio and kept in a garage since.',
    features: ['AMG Night Package', '22-inch AMG forged wheels', 'Burmester surround sound', 'Heated and ventilated seats', 'Three locking differentials'],
  },
  {
    id: 'porsche-cayenne-turbo-gt-2023', make: 'Porsche', model: 'Cayenne', trim: 'Turbo GT', year: 2023, category: 'car', segment: 'suv',
    mileageKm: 8100, pricing: { price: 196500, negotiable: false }, availability: 'available', featured: false,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 631, torqueNm: 850, transmission: '8-speed Tiptronic S', drivetrain: 'All-wheel drive', fuel: 'Gasoline', bodyStyle: 'Coupe SUV', exteriorColor: 'Arctic Grey', interiorColor: 'Black Race-Tex with Neodyme accents', acceleration: 3.3 },
    description: 'Cayenne Turbo GT with a titanium exhaust, carbon-ceramic brakes and a carbon roof. One owner, low miles, still under factory warranty.',
    features: ['Titanium sports exhaust', 'Porsche Ceramic Composite Brakes', 'Carbon-fiber roof', 'Rear-axle steering', '22-inch GT Design wheels'],
  },
  {
    id: 'bmw-x5-m-competition-2022', make: 'BMW', model: 'X5 M', trim: 'Competition', year: 2022, category: 'car', segment: 'suv',
    mileageKm: 27900, pricing: { price: 102900, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '4.4L twin-turbo V8', powerHp: 617, torqueNm: 750, transmission: '8-speed M Steptronic', drivetrain: 'M xDrive all-wheel drive', fuel: 'Gasoline', bodyStyle: 'SUV', exteriorColor: 'Donington Grey Metallic', interiorColor: 'Black Merino leather', acceleration: 3.8 },
    description: 'X5 M Competition with the Executive package and Bowers & Wilkins sound. Room for the family, pace for the weekend.',
    features: ['M Drive Professional', 'Bowers & Wilkins Diamond audio', 'Executive package', 'M carbon engine cover', 'Panoramic sky lounge roof'],
  },
  {
    id: 'lamborghini-urus-2022', make: 'Lamborghini', model: 'Urus', year: 2022, category: 'car', segment: 'suv',
    mileageKm: 15300, pricing: { price: 229900, negotiable: false }, availability: 'available', featured: false,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 641, torqueNm: 850, transmission: '8-speed automatic', drivetrain: 'All-wheel drive', fuel: 'Gasoline', bodyStyle: 'SUV', exteriorColor: 'Giallo Auge', interiorColor: 'Nero Ade leather', acceleration: 3.6 },
    description: 'Urus on 23-inch wheels with carbon-ceramic brakes and Bang & Olufsen sound. Just serviced, on new tires.',
    features: ['Carbon-ceramic brakes', '23-inch Taigete wheels', 'Bang & Olufsen 3D audio', 'Panoramic roof', 'Night vision'],
  },
  {
    id: 'bmw-m5-competition-2021', make: 'BMW', model: 'M5', trim: 'Competition', year: 2021, category: 'car', segment: 'sedan',
    mileageKm: 33800, pricing: { price: 88900, negotiable: false }, availability: 'sold', featured: false,
    specs: { engine: '4.4L twin-turbo V8', powerHp: 617, torqueNm: 750, transmission: '8-speed M Steptronic', drivetrain: 'M xDrive all-wheel drive', fuel: 'Gasoline', bodyStyle: 'Sedan', exteriorColor: 'Tanzanite Blue II Metallic', interiorColor: 'Black Merino leather', acceleration: 3.3 },
    description: 'Late M5 Competition with carbon-ceramic brakes. Sold; ask us to find you another.',
    features: ['M carbon-ceramic brakes', 'M Driver\'s Package', 'Bowers & Wilkins audio', 'Soft-close doors'],
  },
  {
    id: 'mercedes-amg-e63-s-2021', make: 'Mercedes-AMG', model: 'E 63 S', trim: '4MATIC+', year: 2021, category: 'car', segment: 'sedan',
    mileageKm: 29100, pricing: { price: 82500, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 603, torqueNm: 850, transmission: '9-speed AMG Speedshift MCT', drivetrain: '4MATIC+ all-wheel drive', fuel: 'Gasoline', bodyStyle: 'Sedan', exteriorColor: 'Obsidian Black Metallic', interiorColor: 'Black Nappa leather', acceleration: 3.4 },
    description: 'Facelifted E 63 S with the AMG Driver\'s Package and carbon trim. Full service history and fresh brakes.',
    features: ['AMG Driver\'s Package', 'AMG Performance exhaust', 'Carbon-fiber interior trim', 'Burmester audio', 'Drift Mode'],
  },
  {
    id: 'audi-rs7-sportback-2022', make: 'Audi', model: 'RS 7', trim: 'Sportback', year: 2022, category: 'car', segment: 'sedan',
    mileageKm: 18700, pricing: { price: 114900, negotiable: false }, availability: 'available', featured: false,
    specs: { engine: '4.0L twin-turbo V8 mild hybrid', powerHp: 591, torqueNm: 800, transmission: '8-speed Tiptronic', drivetrain: 'quattro all-wheel drive', fuel: 'Gasoline', bodyStyle: 'Sportback', exteriorColor: 'Tango Red Metallic', interiorColor: 'Black Valcona leather', acceleration: 3.6 },
    description: 'RS 7 with black exterior trim, Dynamic Plus and ceramic brakes, plus a valved exhaust fitted by our performance team.',
    features: ['Dynamic Plus package', 'Carbon-ceramic brakes', 'Black Optic package', 'Bang & Olufsen 3D audio', 'Carbon Customs valved exhaust'],
  },
  {
    id: 'ducati-panigale-v4-s-2025', make: 'Ducati', model: 'Panigale V4', trim: 'S', year: 2025, category: 'motorcycle', segment: 'motorcycle',
    mileageKm: 1800, pricing: { price: 36900, negotiable: false }, availability: 'available', featured: false,
    specs: { engine: '1,103 cc Desmosedici Stradale V4', powerHp: 214, torqueNm: 121, transmission: '6-speed with Ducati Quick Shift 2.0', drivetrain: 'Chain', fuel: 'Gasoline', bodyStyle: 'Superbike', exteriorColor: 'Ducati Red' },
    description: 'The latest Panigale V4 S with Öhlins semi-active suspension, forged wheels and race-bred electronics. Garage-kept, under 1,200 miles.',
    features: ['Öhlins semi-active suspension', 'Forged aluminum wheels', 'Ducati Quick Shift 2.0', 'Race eCBS braking', 'Lithium-ion battery'],
  },
  {
    id: 'bmw-s1000rr-2023', make: 'BMW', model: 'S 1000 RR', trim: 'M Package', year: 2023, category: 'motorcycle', segment: 'motorcycle',
    mileageKm: 1900, pricing: { price: 26900, negotiable: false }, availability: 'incoming', featured: false,
    specs: { engine: '999 cc inline-four with ShiftCam', powerHp: 205, torqueNm: 113, transmission: '6-speed with Shift Assistant Pro', drivetrain: 'Chain', fuel: 'Gasoline', bodyStyle: 'Superbike', exteriorColor: 'Light White / M Motorsport' },
    description: 'S 1000 RR with the M Package: carbon wheels, sport seat and extra riding modes. Arriving soon; get in touch to reserve it.',
    features: ['M carbon wheels', 'M lightweight battery', 'Riding Modes Pro', 'M Sport seat', 'Shift Assistant Pro'],
  },
]
