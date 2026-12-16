import { timingSafeEqual } from 'node:crypto'
import { db } from '../db.ts'
import { HttpError, ok, sha256 } from '../http.ts'
import { log } from '../log.ts'
import { deliver } from '../notify.ts'
import { sql } from '../sql.ts'
import { pathPrefix, storage } from '../storage.ts'
import type { RouteDef } from '../types.ts'

/** Files older than this with no database row are leftovers from failed uploads. */
const ORPHAN_AGE_MS = 24 * 3600 * 1000

export async function dailyMaintenance() {
  const [sessions, tokens, limits] = await db().transaction([
    sql`delete from sessions where expires_at < now() returning 1`,
    sql`delete from password_tokens where expires_at < now() - interval '7 days' returning 1`,
    sql`delete from rate_limits where window_start < now() - interval '1 day' returning 1`,
  ])
  const email = await deliver()

  let orphans = 0
  try {
    const known = new Set((await db().query<{ pathname: string }>(sql`
      select pathname from vehicle_photos union all select pathname from customization_images`)).map((r) => r.pathname))
    const prefix = pathPrefix()
    const stale = (await storage().list(prefix))
      // Without a prefix (production), skip files that belong to preview deployments.
      .filter((b) => (prefix || /^(vehicles|customer)\//.test(b.pathname)) && !known.has(b.pathname) && Date.now() - b.uploadedAt.getTime() > ORPHAN_AGE_MS)
      .map((b) => b.pathname)
    await storage().del(stale)
    orphans = stale.length
  } catch (e) {
    log.error('orphan sweep failed', e)
  }
  const summary = { sessions: sessions.length, tokens: tokens.length, rateLimits: limits.length, ...email, orphans }
  log.info('daily maintenance', summary)
  return summary
}

/** Vercel Cron calls this daily with `Authorization: Bearer $CRON_SECRET`. Without the secret it refuses to run. */
const daily: RouteDef = ['GET', '/cron/daily', async ({ req }) => {
  const secret = process.env.CRON_SECRET
  const given = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  if (!secret || !timingSafeEqual(Buffer.from(sha256(given)), Buffer.from(sha256(secret)))) throw new HttpError(401, 'unauthenticated', 'Not allowed.')
  return ok(await dailyMaintenance())
}]

export const maintenanceRoutes: RouteDef[] = [daily]
