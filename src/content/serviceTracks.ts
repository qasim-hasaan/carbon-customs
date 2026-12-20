import type { ServiceCategory } from '../types'

/**
 * The three disciplines that group the workshop services; `anchor` is the section id on /services and must differ
 * from every service id. `photo` is the serviceImages key shown beside the discipline's list until a row is opened.
 */
export const serviceTracks: { id: ServiceCategory; anchor: string; title: string; text: string; photo: string }[] = [
  { id: 'service', anchor: 'service-and-repair', title: 'Service and repair', photo: 'maintenance',
    text: 'Servicing, diagnostics, wheels and tires, done to factory standards for cars and motorcycles.' },
  { id: 'performance', anchor: 'performance-engineering', title: 'Performance engineering', photo: 'ecu-tuning',
    text: 'Power, sound and grip, planned together and proven on the dyno.' },
  { id: 'styling', anchor: 'styling-and-protection', title: 'Styling and protection', photo: 'wrap-ppf',
    text: 'Aero, carbon fiber, wraps, film and ceramic coatings, finished in a dust-free studio.' },
]
