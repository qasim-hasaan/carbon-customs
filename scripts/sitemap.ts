// Writes public/sitemap.xml and public/robots.txt from the routes and vehicle data. Runs before every build.
import { writeFileSync } from 'node:fs'
import { siteConfig } from '../src/config/site.ts'
import { sampleVehicles } from '../src/data/vehicles.ts'

const pages = ['/', '/showroom', '/configurator', '/workshop', '/services', '/about', '/team', '/contact', '/faq', '/policies', '/privacy', '/terms', '/credits', ...sampleVehicles.map((v) => `/showroom/${v.id}`)]
const urls = pages.map((p) => `  <url><loc>${siteConfig.siteUrl}${p}</loc></url>`).join('\n')
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${siteConfig.siteUrl}/sitemap.xml\n`)
console.log(`sitemap: ${pages.length} URLs`)
