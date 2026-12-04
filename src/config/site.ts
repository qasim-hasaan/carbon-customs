/**
 * Business details and display settings. Everything in [brackets] is a
 * placeholder: replace it with real information before launch.
 */
export const siteConfig = {
  name: 'Carbon Customs',
  /** Public address used for canonical links, Open Graph and the sitemap. Change when the real domain goes live. */
  siteUrl: 'https://carbon-customs-iota.vercel.app',
  tagline: 'Showroom, workshop and custom builds for cars and motorcycles.',
  contact: {
    phone: '[Phone Number]',
    email: '[Email Address]',
    addressLine1: '[Street Address]',
    addressLine2: '[City, State ZIP]',
  },
  hours: [
    { days: 'Monday – Friday', time: '[Opening Hours]' },
    { days: 'Saturday', time: '[Opening Hours]' },
    { days: 'Sunday', time: '[Opening Hours]' },
  ],
  /** Social profiles, shown in the footer and on Contact only once added, e.g. { label: 'Instagram', url: 'https://…' }. */
  social: [] as { label: string; url: string }[],
  /** Map embed URL for the Contact page; null shows a placeholder. */
  mapEmbedUrl: null as string | null,
  locale: 'en-US',
  /** ISO 4217 code used for all prices. */
  currency: 'USD',
  /** Vehicle data is stored in km; 'mi' converts for display. */
  distanceUnit: 'km' as 'km' | 'mi',
} as const

/**
 * People in the team photo, left to right. x and y are the % position of each
 * person's marker on the photo. Replace the placeholders with real names and roles.
 */
export const teamMembers = [
  { name: '[Team Member 1]', role: '[Role]', x: 21.5, y: 44 },
  { name: '[Team Member 2]', role: '[Role]', x: 30.2, y: 44 },
  { name: '[Team Member 3]', role: '[Role]', x: 38.4, y: 44 },
  { name: '[Team Member 4]', role: '[Role]', x: 47.8, y: 44 },
  { name: '[Team Member 5]', role: '[Role]', x: 57.6, y: 44 },
  { name: '[Team Member 6]', role: '[Role]', x: 66.2, y: 44 },
  { name: '[Team Member 7]', role: '[Role]', x: 75.6, y: 44 },
  { name: '[Team Member 8]', role: '[Role]', x: 84, y: 44 },
]

export const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/showroom', label: 'Showroom' },
  { to: '/configurator', label: 'Configurator' },
  { to: '/workshop', label: 'Workshop' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const
