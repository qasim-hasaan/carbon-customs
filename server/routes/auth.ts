import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { audit, createSession, currentUser, endSession, hashPassword, newToken, passwordRules, requireUser, timingDummy, validPassword, verifyPassword } from '../auth.ts'
import { db } from '../db.ts'
import { conflict, HttpError, notFound, ok, parse, rateLimit, readJson, sha256 } from '../http.ts'
import { email, notify, siteUrl } from '../notify.ts'
import { sql } from '../sql.ts'
import type { RouteDef, StaffUser } from '../types.ts'

const emailField = z.string().trim().toLowerCase().min(3).max(254)
const password = z.string().refine(validPassword, passwordRules)

/** One-time link to choose a password. The token sits in the #fragment, so it never reaches server logs or Referer headers. */
export async function passwordLink(staffId: string, purpose: 'invite' | 'reset', hours: number) {
  const token = newToken()
  await db().query(sql`insert into password_tokens (token_hash, staff_id, purpose, expires_at) values (${sha256(token)}, ${staffId}, ${purpose}, now() + make_interval(hours => ${hours}::int))`)
  return `/admin/set-password#token=${token}`
}

const sameSecret = (a: string, b: string) => timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)))

/**
 * First super-administrator. Needs ADMIN_SETUP_TOKEN and works only while there are no staff
 * accounts. Creates the account without a password and returns a one-time link to set one.
 */
const setup: RouteDef = ['POST', '/auth/setup', async ({ req }) => {
  await rateLimit(req, 'setup', 5, 3600)
  const expected = process.env.ADMIN_SETUP_TOKEN
  if (!expected) throw notFound('Setup is not enabled.')
  const body = parse(z.object({ token: z.string().max(200), name: z.string().trim().min(1).max(100), email: emailField }), await readJson(req))
  if (!sameSecret(body.token, expected)) throw new HttpError(403, 'forbidden', 'The setup code is not correct.')
  const [created] = await db().query<{ id: string }>(sql`
    insert into staff (email, name, role) select ${body.email}::text, ${body.name}::text, 'super_admin'
    where not exists (select 1 from staff) returning id`)
  if (!created) throw conflict('Setup has already been completed. Sign in instead.')
  const link = await passwordLink(created.id, 'invite', 72)
  await db().query(audit({ id: created.id } as StaffUser, 'setup', 'staff', created.id, { role: 'super_admin' }))
  return ok({ setPasswordPath: link, expiresInHours: 72 }, { status: 201 })
}]

const LOCK_AFTER = 5
const LOCK_MINUTES = 15
const badLogin = () => new HttpError(401, 'invalid_credentials', 'Email or password is incorrect, or the account is locked for a few minutes after repeated failures.')

const login: RouteDef = ['POST', '/auth/login', async ({ req }) => {
  await rateLimit(req, 'login', 10, 900)
  const body = parse(z.object({ email: emailField, password: z.string().min(1).max(200) }), await readJson(req))
  const [s] = await db().query<{ id: string; email: string; name: string; role: StaffUser['role']; password_hash: string | null; active: boolean; locked: boolean }>(sql`
    select id, email, name, role, password_hash, active, coalesce(locked_until > now(), false) as locked from staff where email = ${body.email}`)
  // Always run one password check, so response time does not reveal whether the email exists.
  const valid = s?.password_hash && s.active && !s.locked ? await verifyPassword(body.password, s.password_hash) : (await verifyPassword(body.password, await timingDummy()), false)
  if (!valid || !s) {
    if (s) {
      await db().transaction([
        sql`update staff set
          locked_until = case when locked_until > now() then locked_until
            when failed_logins + 1 >= ${LOCK_AFTER} then now() + make_interval(mins => ${LOCK_MINUTES}::int) else locked_until end,
          failed_logins = case when failed_logins + 1 >= ${LOCK_AFTER} then 0 else failed_logins + 1 end
          where id = ${s.id}`,
        audit(s, 'login_failed', 'staff', s.id),
      ])
    }
    throw badLogin()
  }
  const cookie = await createSession(req, s.id)
  await db().transaction([
    sql`update staff set failed_logins = 0, locked_until = null, last_login_at = now() where id = ${s.id}`,
    audit(s, 'login', 'staff', s.id),
  ])
  return ok({ id: s.id, email: s.email, name: s.name, role: s.role }, { headers: { 'Set-Cookie': cookie } })
}]

const logout: RouteDef = ['POST', '/auth/logout', async ({ req }) => ok({ signedOut: true }, { headers: { 'Set-Cookie': await endSession(req) } })]

const me: RouteDef = ['GET', '/auth/me', async ({ req }) => {
  const user = await currentUser(req)
  if (!user) throw new HttpError(401, 'unauthenticated', 'Please sign in.')
  return ok(user)
}]

/** Uses an invite or reset link. Claims the token and sets the password in one statement, so a link works once. */
const resetPassword: RouteDef = ['POST', '/auth/password/reset', async ({ req }) => {
  await rateLimit(req, 'reset', 10, 3600)
  const body = parse(z.object({ token: z.string().min(10).max(100), password }), await readJson(req))
  const hash = await hashPassword(body.password)
  const [row] = await db().query<{ id: string }>(sql`
    with t as (
      update password_tokens set used_at = now()
      where token_hash = ${sha256(body.token)} and used_at is null and expires_at > now() returning staff_id
    )
    update staff set password_hash = ${hash}, failed_logins = 0, locked_until = null, updated_at = now()
    from t where staff.id = t.staff_id and staff.active returning staff.id`)
  if (!row) throw new HttpError(400, 'invalid_token', 'This link has expired or was already used. Ask an administrator for a new one.')
  await db().transaction([
    sql`update password_tokens set used_at = now() where staff_id = ${row.id} and used_at is null`,
    sql`delete from sessions where staff_id = ${row.id}`,
    audit({ id: row.id } as StaffUser, 'password_set', 'staff', row.id),
  ])
  return ok({ passwordSet: true })
}]

/** Always answers the same way, so it cannot be used to find out which emails have accounts. */
const forgotPassword: RouteDef = ['POST', '/auth/password/forgot', async ({ req }) => {
  await rateLimit(req, 'forgot', 5, 3600)
  const body = parse(z.object({ email: emailField }), await readJson(req))
  const [s] = await db().query<{ id: string; name: string }>(sql`select id, name from staff where email = ${body.email} and active and password_hash is not null`)
  if (s) {
    const link = await passwordLink(s.id, 'reset', 1)
    await notify([{ kind: 'password_reset', audience: 'staff', to: body.email, email: email({
      subject: 'Reset your Carbon Customs admin password', heading: 'Password reset',
      intro: [`Hello ${s.name},`, 'Someone asked to reset the password for your admin account. The link works once and expires in one hour.'],
      action: { label: 'Choose a new password', url: siteUrl(link) },
      outro: 'If this was not you, ignore this email: your password stays the same.',
    }) }])
  }
  return ok({ message: 'If that address belongs to a staff account, a reset link is on its way. If email is not set up yet, ask a super administrator for a reset link.' })
}]

const changePassword: RouteDef = ['POST', '/auth/password/change', async ({ req }) => {
  const user = await requireUser(req, 'overview')
  await rateLimit(req, 'change-password', 10, 3600)
  const body = parse(z.object({ current: z.string().min(1).max(200), next: password }), await readJson(req))
  const [s] = await db().query<{ password_hash: string }>(sql`select password_hash from staff where id = ${user.id}`)
  if (!s?.password_hash || !(await verifyPassword(body.current, s.password_hash))) throw new HttpError(422, 'invalid', 'Your current password is incorrect.', { current: 'Your current password is incorrect.' })
  await db().transaction([
    sql`update staff set password_hash = ${await hashPassword(body.next)}, updated_at = now() where id = ${user.id}`,
    sql`delete from sessions where staff_id = ${user.id}`,
    audit(user, 'password_changed', 'staff', user.id),
  ])
  return ok({ passwordChanged: true }, { headers: { 'Set-Cookie': await createSession(req, user.id) } })
}]

export const authRoutes: RouteDef[] = [setup, login, logout, me, resetPassword, forgotPassword, changePassword]
