import { randomBytes, scrypt as scryptCallback, timingSafeEqual, type ScryptOptions } from 'node:crypto'
import { db } from './db.ts'
import { HttpError, readCookie, sha256 } from './http.ts'
import { sql, type Sql } from './sql.ts'
import type { Role, StaffUser } from './types.ts'

// Passwords ---------------------------------------------------------------------------------

// OWASP Password Storage Cheat Sheet minimum for scrypt: N=2^17 (128 MiB), r=8, p=1.
const N = 2 ** 17
const R = 8
const P = 1
const KEYLEN = 64

const scrypt = (password: string, salt: Buffer, keylen: number, opts: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scryptCallback(password, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))))

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scrypt(password.normalize('NFKC'), salt, KEYLEN, { N, r: R, p: P, maxmem: 256 * 1024 * 1024 })
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64url')}$${key.toString('base64url')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, hash] = stored.split('$')
  if (alg !== 'scrypt' || !hash) return false
  const expected = Buffer.from(hash, 'base64url')
  const key = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64url'), expected.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: 256 * 1024 * 1024 })
  return timingSafeEqual(key, expected)
}

/** Verified when the email is unknown, so a login takes as long whether or not the account exists. */
let dummyHash: Promise<string> | undefined
export const timingDummy = () => (dummyHash ??= hashPassword('timing-equalizer-not-a-password'))

export const passwordRules = 'Use at least 12 characters.'
export const validPassword = (p: string) => p.length >= 12 && p.length <= 200

// Sessions ----------------------------------------------------------------------------------

export const SESSION_HOURS = 12
const isSecure = (req: Request) => new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https'
// __Host- cookies must be Secure, path=/ and host-only, so a subdomain cannot set or read them.
const cookieName = (req: Request) => (isSecure(req) ? '__Host-cc_session' : 'cc_session')

export const newToken = () => randomBytes(32).toString('base64url')

export function sessionCookie(req: Request, token: string, maxAgeSeconds: number) {
  return `${cookieName(req)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${isSecure(req) ? '; Secure' : ''}`
}

/** Stores only a hash of the session token: a database leak does not hand out live sessions. */
export async function createSession(req: Request, staffId: string): Promise<string> {
  const token = newToken()
  await db().query(sql`insert into sessions (token_hash, staff_id, expires_at) values (${sha256(token)}, ${staffId}, now() + make_interval(hours => ${SESSION_HOURS}::int))`)
  return sessionCookie(req, token, SESSION_HOURS * 3600)
}

export async function endSession(req: Request) {
  const token = readCookie(req, cookieName(req))
  if (token) await db().query(sql`delete from sessions where token_hash = ${sha256(token)}`)
  return sessionCookie(req, '', 0)
}

export async function currentUser(req: Request): Promise<StaffUser | undefined> {
  const token = readCookie(req, cookieName(req))
  if (!token || token.length > 100) return
  const [user] = await db().query<StaffUser>(sql`
    select s.id, s.email, s.name, s.role from sessions x join staff s on s.id = x.staff_id
    where x.token_hash = ${sha256(token)} and x.expires_at > now() and s.active`)
  return user
}

// Authorization -----------------------------------------------------------------------------

/** Which roles may use each area. Checked on the server for every request; the admin UI only hides links. */
export const permissions = {
  overview: ['super_admin', 'admin', 'sales', 'workshop'],
  inventory: ['super_admin', 'admin'],
  content: ['super_admin', 'admin'],
  settings: ['super_admin', 'admin'],
  crm: ['super_admin', 'admin', 'sales'],
  appointments: ['super_admin', 'admin', 'workshop'],
  customizations: ['super_admin', 'admin', 'sales', 'workshop'],
  quotes: ['super_admin', 'admin', 'sales'],
  notifications: ['super_admin', 'admin'],
  staff: ['super_admin'],
  audit: ['super_admin'],
} as const satisfies Record<string, readonly Role[]>
export type Permission = keyof typeof permissions

export const allows = (role: Role, p: Permission) => (permissions[p] as readonly Role[]).includes(role)

export async function requireUser(req: Request, permission: Permission): Promise<StaffUser> {
  const user = await currentUser(req)
  if (!user) throw new HttpError(401, 'unauthenticated', 'Please sign in.')
  if (!allows(user.role, permission)) throw new HttpError(403, 'forbidden', 'You do not have permission to do that.')
  return user
}

/** Sales and workshop staff see records assigned to them, plus unassigned ones they can pick up. */
export const isRestricted = (u: StaffUser) => u.role === 'sales' || u.role === 'workshop'
export const scope = (u: StaffUser, column: Sql) => (isRestricted(u) ? sql`(${column} = ${u.id} or ${column} is null)` : sql`true`)

/** Restricted roles may only assign a record to themselves (or leave it unassigned). */
export function checkAssignee(u: StaffUser, assignee: string | null | undefined) {
  if (assignee !== undefined && isRestricted(u) && assignee !== null && assignee !== u.id) {
    throw new HttpError(403, 'forbidden', 'You can only assign records to yourself.')
  }
}

export const audit = (user: StaffUser | undefined, action: string, entityType: string, entityId?: string | null, details: Record<string, unknown> = {}) =>
  sql`insert into audit_log (staff_id, action, entity_type, entity_id, details) values (${user?.id ?? null}, ${action}, ${entityType}, ${entityId ?? null}, ${JSON.stringify(details)}::jsonb)`
