import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Connect, type Plugin } from 'vite'

/**
 * Serves /api in `npm run dev` and `npm run preview` with the same handler Vercel runs, against an
 * in-process Postgres (PGlite) in .data/ instead of Neon, and local files instead of Vercel Blob.
 * shortcut: server code loads once per process; restart the dev server after editing server/.
 */
function localApi(): Plugin {
  let handler: Promise<Connect.SimpleHandleFunction> | undefined
  const start = () => (handler ??= (async () => {
    // Loaded at request time by Node itself (not bundled into the config), so import.meta paths in server/ stay right.
    const { startLocal, nodeAdapter } = await import(new URL('./server/local.ts', import.meta.url).href)
    const { handle } = await import(new URL('./server/app.ts', import.meta.url).href)
    await startLocal({ dataDir: process.env.LOCAL_DB_DIR ?? '.data/pglite', filesDir: '.data/files' })
    return nodeAdapter(handle)
  })())
  const api: Connect.NextHandleFunction = (req, res, next) => {
    if (req.url === '/sitemap.xml') req.url = '/api/sitemap.xml'
    if (!req.url?.startsWith('/api/')) return next()
    start().then((h) => h(req, res)).catch(next)
  }
  // The preview server sends vercel.json's headers (CSP included), so e2e tests run under the production policy.
  const rules = (JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')).headers as { source: string; headers: { key: string; value: string }[] }[])
    .map((r) => ({ pattern: new RegExp(`^${r.source}$`), headers: r.headers }))
  const headers: Connect.NextHandleFunction = (req, res, next) => {
    const path = req.url?.split('?')[0] ?? '/'
    for (const rule of rules) if (rule.pattern.test(path)) for (const h of rule.headers) res.setHeader(h.key, h.value)
    next()
  }
  return {
    name: 'local-api',
    configureServer: (server) => void server.middlewares.use(api),
    configurePreviewServer: (server) => {
      server.middlewares.use(headers)
      server.middlewares.use(api)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
})
