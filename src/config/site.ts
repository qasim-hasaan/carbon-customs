/**
 * Business details and display settings. Everything in [brackets] is a
 * placeholder: replace it with real information before launch.
 */
export const siteConfig = {
  name: 'Carbon Customs',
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
  /** Map embed URL for the Contact page; null shows a placeholder. */
  mapEmbedUrl: null as string | null,
  locale: 'en-US',
  /** ISO 4217 code used for all prices. */
  currency: 'USD',
  /** Vehicle data is stored in km; 'mi' converts for display. */
  distanceUnit: 'km' as 'km' | 'mi',
} as const

export const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/showroom', label: 'Showroom' },
  { to: '/workshop', label: 'Workshop' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const
