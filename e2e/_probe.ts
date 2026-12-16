// Temporary: find the CI-only horizontal overflow on Linux. Not merged.
import { chromium } from 'playwright-core'
import { preview } from 'vite'

process.env.LOCAL_DB_DIR = 'memory://'
process.env.QUIET_LOGS = '1'
const server = await preview({ preview: { port: 4391 }, logLevel: 'error' })
const base = server.resolvedUrls!.local[0].replace(/\/$/, '')
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'chrome' })
const routes = ['/', '/showroom', '/configurator', '/services', '/workshop', '/about', '/team', '/contact', '/book', '/custom-build', '/faq', '/policies', '/privacy', '/terms', '/credits']
let hits = 0

for (let round = 0; round < 5; round++) {
  for (const path of routes) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.route(/google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '' }))
    await page.goto(base + path)
    await page.locator('h1').waitFor()
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const snap = () => page.evaluate(() => {
        const root = document.documentElement
        const overflow = root.scrollWidth - root.clientWidth
        if (overflow <= 0) return null
        const wide = [...document.body.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > root.clientWidth + 0.5)
        const inner = wide.filter((e) => !wide.some((o) => o !== e && e.contains(o))).slice(0, 3)
        const hovered = [...document.querySelectorAll(':hover')].pop()
        const desc = (e: Element) => {
          const r = e.getBoundingClientRect()
          const owner = e.closest('a, button, h1, h2, p, li') ?? e
          const o = owner.getBoundingClientRect()
          const chain = [e, e.parentElement, owner].filter(Boolean).map((x) => { const s = getComputedStyle(x!); return `${x!.tagName.toLowerCase()}{tr:${s.translate} tf:${s.transform} fs:${s.fontSize} ff:${s.fontFamily.slice(0, 18)} w:${Math.round(x!.getBoundingClientRect().width)}}` }).join(' ')
          return `<${e.tagName.toLowerCase()} ${String(e.getAttribute('class')).slice(0, 40)}> x ${r.left.toFixed(1)}-${r.right.toFixed(1)} owner <${owner.tagName.toLowerCase()} ${String(owner.getAttribute('class')).slice(0, 70)}> "${(owner.textContent ?? '').trim().slice(0, 40)}" x ${o.left.toFixed(1)}-${o.right.toFixed(1)} ${chain}`
        }
        return `${overflow}px cw ${root.clientWidth} iw ${innerWidth} fonts ${document.fonts.status} hovered <${hovered?.tagName.toLowerCase()} ${String(hovered?.getAttribute('class')).slice(0, 40)}>\n      ${inner.map(desc).join('\n      ')}`
      })
      const now = await snap()
      if (now) {
        hits++
        await page.waitForTimeout(1000)
        console.log(`HIT round ${round} ${path} @${width}: ${now}\n    after 1s: ${(await snap()) ?? 'none'}`)
      }
    }
    if (round === 0 && path === '/') console.log('widths at 1920:', await page.evaluate(() => `cw ${document.documentElement.clientWidth} iw ${innerWidth}`))
    await context.close()
  }
}
await browser.close()
await server.close()
console.log(`probe done, ${hits} overflow hits`)
