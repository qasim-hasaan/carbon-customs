import { createHash, randomInt, timingSafeEqual } from 'node:crypto'
import { dangerouslyDeleteByTag, waitUntil } from '@vercel/functions'
import { z } from 'zod'
import { db } from './db.ts'
import { log } from './log.ts'
import { sql } from './sql.ts'

export class HttpError extends Error {
  status: number
  code: string
  fields?: Record<string, string>
  headers?: Record<string, string>
  constructor(status: number, code: string, message: string, fields?: Record<string, string>, headers?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
    this.headers = headers
  }
}

export const notFound = (what = 'Not found.') => new HttpError(404, 'not_found', what)
export const forbidden = () => new HttpError(403, 'forbidden', 'You do not have permission to do that.')
export const conflict = (message: string) => new HttpError(409, 'conflict', message)

/** Success bodies are { data, meta? }; errors are { error: { code, message, fields? } }. */
export const ok = (data: unknown, init?: ResponseInit & { meta?: Record<string, unknown> }) =>
  Response.json(init?.meta ? { data, meta: init.meta } : { data }, init)

export function errorResponse(e: unknown): Response {
  if (e instanceof HttpError) {
    return Response.json({ error: { code: e.code, message: e.message, ...(e.fields && { fields: e.fields }) } }, { status: e.status, headers: e.headers })
  }
  // Unexpected errors are logged in full on the server and never described to the client.
  log.error('unhandled error', e)
  return Response.json({ error: { code: 'server_error', message: 'Something went wrong on our side. Please try again.' } }, { status: 500 })
}

/** Validates input against a schema; failures become a 422 with a message per field. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const fields: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_'
    fields[key] ??= issue.message
  }
  throw new HttpError(422, 'invalid', 'Some details need attention.', fields)
}

const MAX_JSON_BYTES = 64 * 1024

export async function readJson(req: Request): Promise<unknown> {
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'unsupported_media_type', 'Send JSON.')
  const text = await req.text()
  if (text.length > MAX_JSON_BYTES) throw new HttpError(413, 'too_large', 'Request is too large.')
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(400, 'bad_json', 'Request body is not valid JSON.')
  }
}

/** Function request bodies are capped at 4.5 MB by Vercel; uploads stay under it. */
export const MAX_UPLOAD_BYTES = 4_400_000

export async function readForm(req: Request): Promise<FormData> {
  if (!req.headers.get('content-type')?.startsWith('multipart/form-data')) throw new HttpError(415, 'unsupported_media_type', 'Send multipart form data.')
  if (Number(req.headers.get('content-length') ?? 0) > MAX_UPLOAD_BYTES) throw new HttpError(413, 'too_large', 'Files are too large. Keep the total under 4 MB.')
  try {
    return await req.formData()
  } catch {
    throw new HttpError(400, 'bad_form', 'Could not read the upload.')
  }
}

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** Human-friendly reference shown to customers, e.g. BK-7Q4M2XKA. 32^8 values, so collisions are negligible. */
export const newReference = (prefix: string) => `${prefix}-${Array.from({ length: 8 }, () => REF_ALPHABET[randomInt(32)]).join('')}`

/** Optional Idempotency-Key header (a UUID the form generates once per submission). */
export function idempotencyKey(req: Request): string | null {
  const key = req.headers.get('idempotency-key')
  if (!key) return null
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) throw new HttpError(400, 'bad_idempotency_key', 'Idempotency-Key must be a UUID.')
  return key.toLowerCase()
}

export function clientIp(req: Request): string {
  return req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

/** Compares secrets in constant time; hashing first makes the lengths equal. */
export const sameSecret = (a: string, b: string) => timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)))

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of req.headers.get('cookie')?.split(';') ?? []) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
}

/** Fixed-window limit per client and bucket. Stores a hash of the IP, never the address. */
export async function rateLimit(req: Request, bucket: string, limit: number, windowSeconds: number) {
  const windowMs = windowSeconds * 1000
  const start = new Date(Math.floor(Date.now() / windowMs) * windowMs)
  const key = `${bucket}:${sha256(clientIp(req)).slice(0, 32)}`
  const [row] = await db().query<{ hits: number }>(sql`
    insert into rate_limits (key, window_start) values (${key}, ${start})
    on conflict (key, window_start) do update set hits = rate_limits.hits + 1
    returning hits`)
  if (row.hits > limit) {
    const retry = Math.ceil((start.getTime() + windowMs - Date.now()) / 1000)
    throw new HttpError(429, 'rate_limited', 'Too many attempts. Please wait a few minutes and try again.', undefined, { 'Retry-After': String(retry) })
  }
}

/** Public, CDN-cached response. Browsers always revalidate; the CDN keeps it until a tag is purged. */
export function cachedOk(data: unknown, tags: string[], meta?: Record<string, unknown>) {
  return ok(data, {
    meta,
    headers: {
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Vercel-CDN-Cache-Control': 'max-age=3600, stale-while-revalidate=86400',
      'Vercel-Cache-Tag': tags.join(','),
    },
  })
}

/** Purges CDN copies of public data after an admin change. Only meaningful on Vercel. */
export async function purge(...tags: string[]) {
  if (!process.env.VERCEL) return
  try {
    // Delete, not invalidate: an invalidated entry is still served once (stale-while-revalidate), so the
    // first visitor after an admin change would see the old data. Admin edits are rare, so no stampede.
    await dangerouslyDeleteByTag(tags)
  } catch (e) {
    log.error('cache purge failed', e, { tags })
  }
}

/** Keeps work running after the response is sent (Vercel waitUntil); errors are logged, never thrown. */
export function background(task: Promise<unknown>) {
  const safe = task.catch((e) => log.error('background task failed', e))
  if (process.env.VERCEL) waitUntil(safe)
}
