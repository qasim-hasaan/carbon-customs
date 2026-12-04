/**
 * The eight people in the Carbon Customs team photo, left to right. Fictional
 * people for the concept site: names, roles and biographies are invented, and
 * the portraits are cropped from the owner's generated team image.
 * x and y are the % position of each person on the group photo.
 */
export interface TeamMember {
  id: string
  name: string
  title: string
  department: string
  bio: string
  skills: string[]
  x: number
  y: number
}

export const team: TeamMember[] = [
  { id: 'marco-vitale', name: 'Marco Vitale', title: 'Senior Automotive Technician', department: 'Workshop', x: 21.5, y: 44,
    bio: 'Marco has rebuilt more flat-six and V8 engines than he can count. He leads mechanical repairs and mentors the technicians in our main service bays.',
    skills: ['Engine and gearbox rebuilds', 'Porsche and Ferrari specialist', 'Technician training'] },
  { id: 'aiko-navarro', name: 'Aiko Navarro', title: 'Marketing & Customer Experience Manager', department: 'Customer Experience', x: 30.2, y: 44,
    bio: 'Aiko looks after the brand and every customer touchpoint, from handover days and owner events to the photo updates customers receive while work is underway.',
    skills: ['Brand and content', 'Customer journey', 'Events and community'] },
  { id: 'desmond-okafor', name: 'Desmond Okafor', title: 'Parts & Inventory Manager', department: 'Parts Warehouse', x: 38.4, y: 44,
    bio: 'Desmond runs the on-site warehouse: genuine and performance parts, wheels and tires, and the supplier network that keeps work moving on schedule.',
    skills: ['Inventory planning', 'Supplier relations', 'Wheel and tire fitment'] },
  { id: 'adrian-kessler', name: 'Adrian Kessler', title: 'Managing Director', department: 'Leadership', x: 47.8, y: 44,
    bio: 'Adrian founded Carbon Customs in 2011 as a two-bay performance workshop. He still road-tests customer builds and sets the standard for every vehicle that leaves.',
    skills: ['Business strategy', 'Performance engineering', 'Customer builds'] },
  { id: 'freya-lindqvist', name: 'Freya Lindqvist', title: 'Sales Director', department: 'Showroom', x: 57.6, y: 44,
    bio: 'Freya leads the showroom and vehicle sourcing. She matches buyers with the right car or motorcycle, and handles part-exchange and financing from first viewing to handover.',
    skills: ['Vehicle sourcing', 'Part-exchange valuation', 'Client relationships'] },
  { id: 'theo-brandt', name: 'Theo Brandt', title: 'Automotive Engineering Lead', department: 'Performance Engineering', x: 66.2, y: 44,
    bio: 'Theo leads diagnostics and performance engineering. Every ECU calibration, exhaust and suspension package is planned and validated on his dyno.',
    skills: ['ECU calibration', 'Dyno testing', 'Advanced diagnostics'] },
  { id: 'lucia-moreno', name: 'Lucía Moreno', title: 'Customization & Detailing Specialist', department: 'Customization Studio', x: 75.6, y: 44,
    bio: 'Lucía runs the studio: wraps, paint protection film, ceramic coatings and carbon-fiber fitting. Her edge work is the reason customers come back for a second car.',
    skills: ['Paint correction', 'PPF and vinyl wrap', 'Carbon-fiber fitting'] },
  { id: 'cole-harrington', name: 'Cole Harrington', title: 'Operations Manager', department: 'Operations', x: 84, y: 44,
    bio: 'Cole schedules all twelve bays and the studio, manages courtesy vehicles and makes sure every job is quality-checked before handover.',
    skills: ['Workshop scheduling', 'Quality control', 'Facility management'] },
]
