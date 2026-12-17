/**
 * Business details and display settings for the Carbon Customs concept site.
 * Carbon Customs is a fictional business: every name, number, address and
 * figure below is invented for demonstration. The phone number uses the
 * reserved 555-01xx range and the email the reserved .example domain, so
 * neither reaches a real person.
 */
export const siteConfig = {
  name: 'Carbon Customs',
  /** Public address used for canonical links, Open Graph and the sitemap. Change when a real domain goes live. */
  siteUrl: 'https://carbon-customs-iota.vercel.app',
  tagline: 'Premium vehicles, performance engineering and custom builds for cars and motorcycles.',
  /** Shown site-wide so the concept is never mistaken for a trading business. */
  conceptNotice: 'Carbon Customs is a fictional concept business. Vehicles, people, prices and policies on this site are for demonstration only.',
  /** Under every form: the forms work, but the business does not exist. */
  formNotice: 'Carbon Customs is a concept business: what you send is stored for the site\'s operator to read, but no real sale, booking or work follows.',
  established: 2011,
  contact: {
    phone: '(480) 555-0142',
    phoneHref: 'tel:+14805550142',
    email: 'hello@carboncustoms.example',
    supportEmail: 'service@carboncustoms.example',
    addressLine1: '2400 Carbon Works Drive',
    addressLine2: 'Tempe, AZ 85281',
  },
  hours: [
    { days: 'Monday – Friday', time: '8 AM – 6 PM' },
    { days: 'Saturday', time: '9 AM – 4 PM' },
    { days: 'Sunday', time: 'Closed' },
  ],
  support: 'Workshop customers get a named service advisor and progress updates by text or email. Roadside questions outside opening hours go to the service inbox and are answered the next working day.',
  /** Concept handles only: shown as labels, never linked, because the matching real accounts may belong to someone else. */
  social: [
    { network: 'instagram', label: 'Instagram', handle: '@carboncustoms.concept' },
    { network: 'facebook', label: 'Facebook', handle: 'Carbon Customs Concept' },
    { network: 'youtube', label: 'YouTube', handle: '@CarbonCustomsConcept' },
    { network: 'tiktok', label: 'TikTok', handle: '@carboncustoms.concept' },
  ] as const,
  /** Map shows the general demonstration area (Tempe, Arizona), not a real Carbon Customs site. */
  mapEmbedUrl: 'https://www.google.com/maps?q=Tempe,+Arizona&z=12&output=embed',
  locale: 'en-US',
  /** ISO 4217 code used for all prices. */
  currency: 'USD',
  /** Vehicle data is stored in km; 'mi' converts for display. */
  distanceUnit: 'mi' as 'km' | 'mi',
} as const

export const yearsInBusiness = new Date().getFullYear() - siteConfig.established

/** Fictional headline figures, kept consistent with the company story in content/company.ts. */
export const companyStats = [
  { value: `${yearsInBusiness}`, label: 'Years in business', note: `Founded in ${siteConfig.established}` },
  { value: '18,500+', label: 'Vehicles serviced', note: 'Cars and motorcycles' },
  { value: '1,250+', label: 'Custom projects', note: 'Styling, performance and protection' },
  { value: '4.9 / 5', label: 'Average customer rating', note: 'Post-service survey' },
]

export const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/showroom', label: 'Showroom' },
  { to: '/configurator', label: 'Customization Studio', short: 'Studio' },
  { to: '/services', label: 'Services' },
  { to: '/workshop', label: 'Workshop' },
  { to: '/about', label: 'About' },
  { to: '/team', label: 'Team' },
  { to: '/contact', label: 'Contact' },
] as const

/** Secondary pages, linked from the footer. */
export const legalLinks = [
  { to: '/faq', label: 'FAQ' },
  { to: '/policies', label: 'Policies' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/credits', label: 'Image credits' },
] as const
