import type { Vehicle } from '../types'

/**
 * SAMPLE DATA: illustrative listings for development only. These are not
 * real inventory. Replace with a database via services/vehicleService.ts.
 */
export const sampleVehicles: Vehicle[] = [
  {
    id: 'cc-001', make: 'Porsche', model: '911', trim: 'Carrera S', year: 2021, category: 'car',
    mileageKm: 18400, pricing: { price: 129900, negotiable: false }, availability: 'available', featured: true,
    specs: { engine: '3.0L twin-turbo flat-six', powerHp: 443, torqueNm: 530, transmission: '8-speed PDK', drivetrain: 'Rear-wheel drive', fuel: 'Petrol', bodyStyle: 'Coupe', exteriorColor: 'GT Silver Metallic', interiorColor: 'Black leather', acceleration: 3.7 },
    description: 'A well-specified 992-generation Carrera S with sports exhaust and a clean service record. Inspected in our workshop before listing.',
    features: ['Sport Chrono package', 'Sports exhaust system', 'Adaptive sport seats', 'Front axle lift', 'Bose surround sound'],
  },
  {
    id: 'cc-002', make: 'BMW', model: 'M4', trim: 'Competition', year: 2022, category: 'car',
    mileageKm: 12100, pricing: { price: 84500, negotiable: true }, availability: 'available', featured: true,
    specs: { engine: '3.0L twin-turbo inline-six', powerHp: 503, torqueNm: 650, transmission: '8-speed M Steptronic', drivetrain: 'Rear-wheel drive', fuel: 'Petrol', bodyStyle: 'Coupe', exteriorColor: 'Brooklyn Grey', interiorColor: 'Black Merino leather', acceleration: 3.9 },
    description: 'G82 M4 Competition with carbon bucket seats and the M Drive Professional package. Low kilometres, single-owner history.',
    features: ['M Carbon bucket seats', 'M Drive Professional', 'Carbon roof', 'Harman Kardon audio', 'Head-up display'],
  },
  {
    id: 'cc-003', make: 'Mercedes-AMG', model: 'G 63', year: 2020, category: 'car',
    mileageKm: 41300, pricing: { price: 159000, negotiable: true }, availability: 'reserved', featured: false,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 577, torqueNm: 850, transmission: '9-speed AMG Speedshift', drivetrain: 'All-wheel drive', fuel: 'Petrol', bodyStyle: 'SUV', exteriorColor: 'Obsidian Black', interiorColor: 'Black Nappa leather', acceleration: 4.5 },
    description: 'AMG G 63 with Night Package and 22-inch wheels. Currently reserved; ask about similar vehicles.',
    features: ['AMG Night Package', '22-inch forged wheels', 'Burmester audio', 'Heated and ventilated seats', '360° camera'],
  },
  {
    id: 'cc-004', make: 'Lamborghini', model: 'Urus', year: 2019, category: 'car',
    mileageKm: 36800, pricing: { price: 189500, negotiable: false }, availability: 'available', featured: true,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 641, torqueNm: 850, transmission: '8-speed automatic', drivetrain: 'All-wheel drive', fuel: 'Petrol', bodyStyle: 'SUV', exteriorColor: 'Arancio Borealis', interiorColor: 'Nero Ade leather', acceleration: 3.6 },
    description: 'Urus in Arancio Borealis with carbon-ceramic brakes and full leather interior. Recently serviced, with fresh tyres.',
    features: ['Carbon-ceramic brakes', '23-inch wheels', 'Panoramic roof', 'Bang & Olufsen audio', 'Night vision'],
  },
  {
    id: 'cc-005', make: 'Audi', model: 'RS 6 Avant', year: 2021, category: 'car',
    mileageKm: 29500, pricing: { price: 109800, negotiable: false }, availability: 'sold', featured: false,
    specs: { engine: '4.0L twin-turbo V8', powerHp: 591, torqueNm: 800, transmission: '8-speed Tiptronic', drivetrain: 'quattro all-wheel drive', fuel: 'Petrol', bodyStyle: 'Wagon', exteriorColor: 'Nardo Grey', interiorColor: 'Black Valcona leather', acceleration: 3.6 },
    description: 'C8 RS 6 Avant with the Black Optic package. This vehicle has been sold.',
    features: ['Black Optic package', 'Dynamic Ride Control', 'Bang & Olufsen 3D audio', 'Matrix LED headlights'],
  },
  {
    id: 'cc-006', make: 'Ford', model: 'Bronco', trim: 'Badlands', year: 2022, category: 'car',
    mileageKm: 22000, pricing: { price: 54900, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '2.7L EcoBoost V6', powerHp: 330, torqueNm: 563, transmission: '10-speed automatic', drivetrain: 'Four-wheel drive', fuel: 'Petrol', bodyStyle: 'SUV', exteriorColor: 'Cactus Gray', interiorColor: 'Black marine-grade vinyl', acceleration: 6.6 },
    description: 'Four-door Badlands with Sasquatch package and a workshop-fitted lighting upgrade.',
    features: ['Sasquatch package', '35-inch tyres', 'Locking front and rear differentials', 'Auxiliary LED lighting'],
  },
  {
    id: 'cc-007', make: 'Porsche', model: 'Taycan', trim: '4S', year: 2021, category: 'car',
    mileageKm: 24700, pricing: { price: 86900, negotiable: false }, availability: 'incoming', featured: false,
    specs: { engine: 'Dual electric motors', powerHp: 522, torqueNm: 640, transmission: '2-speed automatic', drivetrain: 'All-wheel drive', fuel: 'Electric', bodyStyle: 'Sedan', exteriorColor: 'Volcano Grey', interiorColor: 'Black leather', acceleration: 4.0 },
    description: 'Taycan 4S with Performance Battery Plus. Arriving soon; contact us to be notified.',
    features: ['Performance Battery Plus', 'Adaptive air suspension', 'Panoramic roof', '19 kW onboard charger'],
  },
  {
    id: 'cc-008', make: 'Toyota', model: 'GR Supra', trim: '3.0', year: 2020, category: 'car',
    mileageKm: 31200, pricing: { price: 49500, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '3.0L turbo inline-six', powerHp: 335, torqueNm: 495, transmission: '8-speed automatic', drivetrain: 'Rear-wheel drive', fuel: 'Petrol', bodyStyle: 'Coupe', exteriorColor: 'Absolute Zero White', interiorColor: 'Black leather', acceleration: 4.3 },
    description: 'A5 Supra 3.0 Premium in stock form, with full service history.',
    features: ['Adaptive suspension', 'Active differential', 'JBL audio', 'Heated seats'],
  },
  {
    id: 'cc-009', make: 'Ducati', model: 'Panigale V4', trim: 'S', year: 2022, category: 'motorcycle',
    mileageKm: 4800, pricing: { price: 29900, negotiable: false }, availability: 'available', featured: true,
    specs: { engine: '1,103 cc Desmosedici Stradale V4', powerHp: 214, torqueNm: 124, transmission: '6-speed with quickshifter', drivetrain: 'Chain', fuel: 'Petrol', bodyStyle: 'Sportbike', exteriorColor: 'Black' },
    description: 'Panigale V4 S with Öhlins semi-active suspension and forged wheels. Garage-kept with low kilometres.',
    features: ['Öhlins semi-active suspension', 'Forged aluminium wheels', 'Ducati Quick Shift', 'Lithium-ion battery'],
  },
  {
    id: 'cc-010', make: 'BMW', model: 'R 1250 GS', trim: 'Adventure', year: 2021, category: 'motorcycle',
    mileageKm: 15600, pricing: { price: 21500, negotiable: true }, availability: 'available', featured: false,
    specs: { engine: '1,254 cc boxer twin', powerHp: 136, torqueNm: 143, transmission: '6-speed', drivetrain: 'Shaft', fuel: 'Petrol', bodyStyle: 'Adventure', exteriorColor: 'Triple Black' },
    description: 'Touring-ready GS Adventure with aluminium luggage and the Comfort package.',
    features: ['Aluminium panniers and top case', 'Dynamic ESA', 'Riding Modes Pro', 'Heated grips'],
  },
  {
    id: 'cc-011', make: 'Harley-Davidson', model: 'Fat Boy', trim: '114', year: 2020, category: 'motorcycle',
    mileageKm: 9900, pricing: { price: 18900, negotiable: true }, availability: 'reserved', featured: false,
    specs: { engine: '1,868 cc Milwaukee-Eight 114 V-twin', powerHp: 93, torqueNm: 155, transmission: '6-speed', drivetrain: 'Belt', fuel: 'Petrol', bodyStyle: 'Cruiser', exteriorColor: 'Vivid Black' },
    description: 'Fat Boy 114 with Stage 1 intake and exhaust, fitted in our workshop. Currently reserved.',
    features: ['Stage 1 intake and exhaust', 'Lakester wheels', 'Keyless ignition', 'LED lighting'],
  },
  {
    id: 'cc-012', make: 'Triumph', model: 'Street Triple', trim: 'RS', year: 2023, category: 'motorcycle',
    mileageKm: 2100, pricing: { price: 13400, negotiable: false }, availability: 'incoming', featured: false,
    specs: { engine: '765 cc inline triple', powerHp: 128, torqueNm: 80, transmission: '6-speed with quickshifter', drivetrain: 'Chain', fuel: 'Petrol', bodyStyle: 'Naked', exteriorColor: 'Silver Ice' },
    description: 'Nearly new Street Triple RS. Arriving soon; contact us to reserve.',
    features: ['Öhlins rear shock', 'Brembo Stylema calipers', 'Track riding mode', 'TFT display'],
  },
]
