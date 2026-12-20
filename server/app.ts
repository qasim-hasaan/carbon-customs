import { db } from './db.ts'
import { errorResponse, HttpError, ok } from './http.ts'
import { sql } from './sql.ts'
import type { Ctx, RouteDef } from './types.ts'
import { publicRoutes } from './routes/public.ts'
import { authRoutes } from './routes/auth.ts'
import { adminRoutes } from './routes/admin.ts'
import { maintenanceRoutes } from './routes/maintenance.ts'

const health: RouteDef = ['GET', '/health', async () => {
  try {
    await db().query(sql`select 1`)
    return ok({ status: 'ok', database: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return ok({ status: 'degraded', database: 'unavailable' }, { status: 503 })
  }
}]

const routes = [health, ...publicRoutes, ...authRoutes, ...adminRoutes, ...maintenanceRoutes].map(([method, path, handler]) => ({
  method,
  parts: path.split('/').filter(Boolean),
  handler,
}))

function match(parts: string[], pattern: string[]): Record<string, string> | undefined {
  const params: Record<string, string> = {}
  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i]
    if (p === '*') {
      params['*'] = parts.slice(i).join('/')
      return parts.length > i ? params : undefined
    }
    if (parts[i] === undefined) return undefined
    if (p.startsWith(':')) {
      // Broken percent-encoding (e.g. %E0) is no route: a 404, not a crash.
      try {
        params[p.slice(1)] = decodeURIComponent(parts[i])
      } catch {
        return undefined
      }
    }
    else if (p !== parts[i]) return undefined
  }
  return parts.length === pattern.length ? params : undefined
}

/**
 * Browsers send Origin on every cross-origin request and on same-origin POSTs. Requiring it
 * to match blocks cross-site request forgery against cookie-authenticated endpoints.
 */
function checkOrigin(req: Request, url: URL) {
  if (req.method === 'GET' || req.method === 'HEAD') return
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? url.host
  // URL.parse returns null for an opaque Origin such as "null" (sandboxed frames), which is refused like any other.
  if (!origin || URL.parse(origin)?.host !== host) throw new HttpError(403, 'bad_origin', 'Request blocked: it did not come from this site.')
}

/** Every /api request lands here (one Vercel Function, so one warm instance serves all routes). */
export async function handle(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean)
  let res: Response
  try {
    checkOrigin(req, url)
    let allowed = false
    let found: { handler: RouteDef[2]; params: Record<string, string> } | undefined
    for (const r of routes) {
      const params = match(parts, r.parts)
      if (!params) continue
      allowed = true
      if (r.method === req.method || (req.method === 'HEAD' && r.method === 'GET')) {
        found = { handler: r.handler, params }
        break
      }
    }
    if (!found) throw allowed ? new HttpError(405, 'method_not_allowed', 'Method not allowed.') : new HttpError(404, 'not_found', 'Not found.')
    const ctx: Ctx = { req, url, params: found.params }
    res = await found.handler(ctx)
  } catch (e) {
    res = errorResponse(e)
  }
  if (!res.headers.has('Cache-Control')) res.headers.set('Cache-Control', 'no-store')
  res.headers.set('X-Content-Type-Options', 'nosniff')
  return res
}
