// Writes public/robots.txt before every build. The sitemap itself is served live by the API
// (/sitemap.xml is rewritten to the API), so vehicles added in the admin appear without a rebuild.
import { rmSync, writeFileSync } from 'node:fs'
import { siteConfig } from '../src/config/site.ts'

rmSync('public/sitemap.xml', { force: true })
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${siteConfig.siteUrl}/sitemap.xml\n`)
console.log('robots.txt written')
