import { randomUUID } from 'node:crypto'
import { siteConfig } from '../src/config/site.ts'
import { db } from './db.ts'
import { background } from './http.ts'
import { log } from './log.ts'
import { sql } from './sql.ts'

export interface Email { subject: string; text: string; html: string }
interface Outgoing { kind: string; audience: 'customer' | 'staff'; to: string; email: Email; customerId?: string | null }

/** True when a sender is configured; until then notifications wait in the outbox as 'pending'. */
export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)

/**
 * Stores notifications, then tries to send them after the response. The customer's request is
 * already saved before this runs, so a mail outage never loses a booking or inquiry.
 */
export async function notify(items: Outgoing[]) {
  if (items.length === 0) return
  try {
    const ids = items.map(() => randomUUID())
    await db().transaction(items.map((n, i) => sql`
      insert into notifications (id, kind, audience, recipient, subject, body_text, body_html, customer_id)
      values (${ids[i]}, ${n.kind}, ${n.audience}, ${n.to}, ${n.email.subject}, ${n.email.text}, ${n.email.html}, ${n.customerId ?? null})`))
    background(deliver(ids))
  } catch (e) {
    log.error('could not queue notifications', e, { kinds: items.map((n) => n.kind) })
  }
}

/**
 * The daily run sends only recent messages: if email is switched on long after launch, customers must not get
 * old "we received your message" emails. Staff can still retry an older one by id from the outbox.
 */
const MAX_AGE_DAYS = 3

/** Sends pending or failed notifications through Resend. Safe to call repeatedly. */
export async function deliver(ids?: string[]) {
  if (!emailEnabled()) return { sent: 0, failed: 0 }
  const rows = await db().query<{ id: string; audience: string; recipient: string; subject: string; body_text: string; body_html: string }>(sql`
    select id, audience, recipient, subject, body_text, body_html from notifications
    where status in ('pending', 'failed') and attempts < 5
      ${ids ? sql`and id = any(${ids}::uuid[])` : sql`and created_at > now() - make_interval(days => ${MAX_AGE_DAYS}::int)`}
    order by created_at limit 50`)
  let sent = 0
  let failed = 0
  for (const n of rows) {
    // Preview and development deployments never email customers.
    if (n.audience === 'customer' && process.env.VERCEL_ENV !== 'production') {
      await db().query(sql`update notifications set status = 'skipped', last_error = 'customer email is only sent from production' where id = ${n.id}`)
      continue
    }
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': n.id },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [n.recipient], subject: n.subject, text: n.body_text, html: n.body_html }),
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) throw new Error(`Resend responded ${res.status}`)
      await db().query(sql`update notifications set status = 'sent', sent_at = now(), attempts = attempts + 1, last_error = null where id = ${n.id}`)
      sent++
    } catch (e) {
      failed++
      const message = e instanceof Error ? e.message.slice(0, 300) : 'send failed'
      await db().query(sql`update notifications set status = 'failed', attempts = attempts + 1, last_error = ${message} where id = ${n.id}`)
      log.error('notification send failed', e, { notificationId: n.id })
    }
  }
  return { sent, failed }
}

/** Who gets staff alerts: STAFF_NOTIFY_EMAIL (comma-separated) if set, else active administrators. */
export async function staffRecipients(): Promise<string[]> {
  const configured = process.env.STAFF_NOTIFY_EMAIL?.split(',').map((s) => s.trim()).filter(Boolean)
  if (configured?.length) return configured
  const rows = await db().query<{ email: string }>(sql`select email from staff where active and role in ('super_admin', 'admin')`)
  return rows.map((r) => r.email)
}

/** `customerId`: whose details the alert holds, so erasing that customer deletes it too. */
export async function notifyStaff(kind: string, email: Email, customerId?: string | null) {
  const to = await staffRecipients()
  await notify(to.map((t) => ({ kind, audience: 'staff' as const, to: t, email, customerId })))
}

// Templates ---------------------------------------------------------------------------------

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** One branded layout: dark header with the wordmark, readable light body, concept notice in the footer. */
export function email(opts: { subject: string; heading: string; intro: string[]; rows?: [string, string][]; action?: { label: string; url: string }; outro?: string }): Email {
  const rows = (opts.rows ?? []).filter(([, v]) => v)
  const html = `<!doctype html><html><body style="margin:0;background:#f2f2f0;font-family:Inter,Segoe UI,Arial,sans-serif;color:#151517">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f0;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #d9d9d6">
<tr><td style="background:#0b0b0c;padding:20px 28px;font:700 22px 'Arial Narrow',Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#f2f2f0">Carbon <span style="color:#b08d57;font-weight:500">Customs</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font:700 24px 'Arial Narrow',Arial,sans-serif;text-transform:uppercase;letter-spacing:.5px">${esc(opts.heading)}</h1>
${opts.intro.map((p) => `<p style="margin:0 0 14px;line-height:1.55;font-size:15px">${esc(p)}</p>`).join('')}
${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border-top:1px solid #e3e3e0;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:9px 12px 9px 0;border-bottom:1px solid #e3e3e0;color:#6b6c70;width:140px;vertical-align:top">${esc(k)}</td><td style="padding:9px 0;border-bottom:1px solid #e3e3e0;white-space:pre-line">${esc(v)}</td></tr>`).join('')}</table>` : ''}
${opts.action ? `<p style="margin:22px 0"><a href="${esc(opts.action.url)}" style="display:inline-block;background:#b08d57;color:#0b0b0c;padding:12px 20px;text-decoration:none;font-weight:600;text-transform:uppercase;letter-spacing:1px;font-size:13px">${esc(opts.action.label)}</a></p>` : ''}
${opts.outro ? `<p style="margin:0;line-height:1.55;font-size:15px">${esc(opts.outro)}</p>` : ''}
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e3e3e0;font-size:12px;line-height:1.5;color:#6b6c70">${esc(siteConfig.conceptNotice)}</td></tr>
</table></td></tr></table></body></html>`
  const text = [opts.heading, '', ...opts.intro, '', ...rows.map(([k, v]) => `${k}: ${v}`), opts.action ? `\n${opts.action.label}: ${opts.action.url}` : '', opts.outro ?? '', '', siteConfig.conceptNotice]
    .join('\n').replace(/\n{3,}/g, '\n\n')
  return { subject: opts.subject, text, html }
}

/** Absolute URL for links in emails, on whichever deployment sent them. */
export const siteUrl = (path: string) => `${process.env.PUBLIC_SITE_URL ?? siteConfig.siteUrl}${path}`
