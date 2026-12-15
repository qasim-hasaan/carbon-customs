import type { ServiceCategory } from '../types'

/** The three disciplines that group the workshop services; `anchor` is the section id on /services and must differ from every service id. */
export const serviceTracks: { id: ServiceCategory; anchor: string; title: string; text: string }[] = [
  { id: 'service', anchor: 'service-and-repair', title: 'Service and repair',
    text: 'Manufacturer-level servicing, diagnostics, wheels and tires for cars and motorcycles.' },
  { id: 'performance', anchor: 'performance-engineering', title: 'Performance engineering',
    text: 'Upgrades planned with data and validated on our dyno: calibration, exhaust, suspension and brakes that work together.' },
  { id: 'styling', anchor: 'styling-and-protection', title: 'Styling and protection',
    text: 'Aero, carbon fiber, wraps, paint protection film and ceramic coatings, finished in our dust-controlled studio.' },
]
