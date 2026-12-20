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
  {
    id: 'ford-f-150-raptor-r-2023', make: 'Ford', model: 'F-150', trim: 'Raptor R', year: 2023, category: 'car', segment: 'truck',
    mileageKm: 14200, pricing: { price: 104900, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '5.2L supercharged V8', powerHp: 720, torqueNm: 868, transmission: '10-speed automatic', drivetrain: 'Four-wheel drive', fuel: 'Gasoline', bodyStyle: 'Pickup (SuperCrew)', exteriorColor: 'Iconic Silver', interiorColor: 'Black leather and suede', acceleration: 3.7 },
    description: 'A desert truck with a supercharged V8, long-travel suspension and 37-inch tires. It soaks up washboard trails at speed, then rides quietly home on the highway.',
    features: ['Fox Live Valve shocks', '37-inch all-terrain tires', 'Recaro sport seats', 'Active valve exhaust', 'Trail Control', 'Spray-in bedliner'],
  },
  {
    id: 'honda-civic-type-r-2023', make: 'Honda', model: 'Civic', trim: 'Type R', year: 2023, category: 'car', segment: 'hatchback',
    mileageKm: 9800, pricing: { price: 46900, negotiable: false }, availability: 'available', featured: false,
    specs: { engine: '2.0L turbocharged inline-four', powerHp: 315, torqueNm: 420, transmission: '6-speed manual with rev matching', drivetrain: 'Front-wheel drive', fuel: 'Gasoline', bodyStyle: 'Hatchback', exteriorColor: 'Championship White', interiorColor: 'Red and black suede', acceleration: 5.4 },
    description: 'A five-door family hatch that sets lap times. Six-speed manual, a limited-slip front axle and red bucket seats. One owner, never tracked.',
    features: ['Helical limited-slip differential', 'Adaptive dampers', 'Brembo front brakes', 'Rev-matching manual gearbox', 'LogR lap and data app', 'Red suede bucket seats'],
  },
  {
    id: 'hyundai-ioniq-5-n-2025', make: 'Hyundai', model: 'Ioniq 5', trim: 'N', year: 2025, category: 'car', segment: 'hatchback',
    mileageKm: 4100, pricing: { price: 58900, negotiable: false }, availability: 'incoming', featured: false,
    specs: { engine: 'Dual electric motors, 84 kWh battery', powerHp: 641, torqueNm: 770, transmission: 'Single-speed with simulated gearshifts', drivetrain: 'All-wheel drive', fuel: 'Electric', bodyStyle: 'Hatchback', exteriorColor: 'Performance Blue', interiorColor: 'Black suede and leather', acceleration: 3.5 },
    description: 'An electric hatch that drives like a sports car, with simulated gearshifts, a drift mode and engine sound through the speakers. 641 hp on the boost button. Arriving soon; ask us to hold it.',
    features: ['N Grin Boost: 641 hp for 10 seconds', 'N e-shift simulated gearbox', 'N Drift Optimizer', 'N Active Sound+', 'Battery cooling for track days', '800-volt fast charging'],
  },
  {
    id: 'mazda-mx-5-miata-rf-2022', make: 'Mazda', model: 'MX-5 Miata', trim: 'RF Grand Touring', year: 2022, category: 'car', segment: 'sports',
    mileageKm: 21400, pricing: { price: 29900, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '2.0L inline-four', powerHp: 181, torqueNm: 205, transmission: '6-speed manual', drivetrain: 'Rear-wheel drive', fuel: 'Gasoline', bodyStyle: 'Retractable hardtop', exteriorColor: 'Soul Red Crystal', interiorColor: 'Black leather', acceleration: 6.8 },
    description: 'Small, light and rear-wheel drive, with a hardtop that folds away at the press of a button. Six-speed manual, Soul Red paint and a clean history. The most fun per dollar on the floor.',
    features: ['Power retractable hardtop', 'Limited-slip differential', 'Bose audio with headrest speakers', 'Heated leather seats', 'Adaptive LED headlights', 'Apple CarPlay and Android Auto'],
  },
  {
    id: 'ford-mustang-gt-2024', make: 'Ford', model: 'Mustang', trim: 'GT', year: 2024, category: 'car', segment: 'sports',
    mileageKm: 6800, pricing: { price: 49900, negotiable: false }, availability: 'available', featured: false,
    specs: { engine: '5.0L naturally aspirated V8', powerHp: 480, torqueNm: 563, transmission: '6-speed manual', drivetrain: 'Rear-wheel drive', fuel: 'Gasoline', bodyStyle: 'Coupe', exteriorColor: 'Vapor Blue', interiorColor: 'Black leather', acceleration: 4.5 },
    description: 'The latest Mustang GT: a 5.0 V8, a six-speed manual and an exhaust you can turn up or down. Vapor Blue, one owner, with the rest of the factory warranty to run.',
    features: ['Performance Pack', 'Active valve exhaust', 'MagneRide adaptive dampers', 'Torsen limited-slip differential', 'Brembo six-piston front brakes', '13.2-inch touchscreen'],
  },
  {
    id: 'jeep-wrangler-rubicon-4xe-2022', make: 'Jeep', model: 'Wrangler', trim: 'Rubicon 4xe', year: 2022, category: 'car', segment: 'suv',
    mileageKm: 28600, pricing: { price: 46900, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '2.0L turbo inline-four plug-in hybrid', powerHp: 375, torqueNm: 637, transmission: '8-speed automatic', drivetrain: 'Four-wheel drive', fuel: 'Hybrid', bodyStyle: 'SUV', exteriorColor: 'High Velocity', interiorColor: 'Black leather', acceleration: 6.4 },
    description: 'Doors off, roof off, and about 20 miles on battery alone. Locking axles and a front anti-roll bar that disconnects for the trail; quiet and cheap to run in town.',
    features: ['Front and rear locking differentials', 'Electronic anti-roll bar disconnect', 'Rock-Trac 4x4 system', 'Removable roof and doors', '33-inch all-terrain tires', 'Max Regen braking'],
  },
  {
    id: 'harley-davidson-cvo-road-glide-2019', make: 'Harley-Davidson', model: 'Road Glide', trim: 'CVO', year: 2019, category: 'motorcycle', segment: 'motorcycle',
    mileageKm: 14200, pricing: { price: 27900, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '1,923 cc Milwaukee-Eight 117 V-twin', powerHp: 105, torqueNm: 169, transmission: '6-speed', drivetrain: 'Belt', fuel: 'Gasoline', bodyStyle: 'Touring', exteriorColor: 'Red Pepper and Magnetic Grey' },
    description: "A long-distance tourer with a frame-mounted fairing, cruise control and hard luggage, finished in two-tone paint from Harley's custom shop. Built for crossing states, not just town.",
    features: ['Milwaukee-Eight 117 engine', 'Boom! Box GTS infotainment', 'Cruise control', 'Hard saddlebags', 'Linked Brembo brakes with ABS', 'Heated hand grips'],
  },
  {
    id: 'triumph-bonneville-t100-2019', make: 'Triumph', model: 'Bonneville', trim: 'T100', year: 2019, category: 'motorcycle', segment: 'motorcycle',
    mileageKm: 9300, pricing: { price: 8900, negotiable: false }, availability: 'available', featured: false,
    specs: { engine: '900 cc liquid-cooled parallel twin', powerHp: 55, torqueNm: 80, transmission: '5-speed', drivetrain: 'Chain', fuel: 'Gasoline', bodyStyle: 'Modern classic', exteriorColor: 'Blue and white two-tone' },
    description: 'A classic British twin with fuel injection, ABS and traction control. Light, easy to ride and a good first big bike, with spoked wheels and a two-tone tank.',
    features: ['ABS and switchable traction control', 'Ride-by-wire throttle', 'Spoked wheels', 'Twin analog clocks', 'Torque-assist clutch', 'USB charging socket'],
  },
]
