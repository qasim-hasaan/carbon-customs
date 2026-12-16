// Admin API calls and the shapes they return (see server/routes/admin.ts).
import type { Role } from '../lib/permissions'
import { api, ApiError, toPage, type Page } from '../services/api'

export interface StaffUser { id: string; email: string; name: string; role: Role }

/** Called when the session has expired, so the admin can show the sign-in form. */
let onExpired = () => {}
export const setOnExpired = (fn: () => void) => void (onExpired = fn)

/** api() for signed-in calls: a 401 means the session ended. */
export async function call<T>(path: string, init?: Parameters<typeof api>[1]) {
  try {
    return await api<T>(path, init)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && !path.startsWith('/auth/')) onExpired()
    throw e
  }
}
export const get = async <T,>(path: string) => (await call<T>(path)).data
export const list = async <T,>(path: string): Promise<Page<T>> => toPage(await call<T[]>(path))
export const send = async <T,>(method: string, path: string, json?: unknown) => (await call<T>(path, { method, json })).data

export interface Customerish { customer_id: string; customer_name: string; customer_email: string; customer_phone: string | null }
export interface Assigned { assigned_to: string | null; assigned_name: string | null }

export interface Appointment extends Customerish, Assigned {
  id: string; reference: string; service_ids: string[]; vehicle_make: string; vehicle_model: string; vehicle_year: number | null
  date: string; time: string; bay: number; status: string; notes: string; created_at: string
}
export interface Inquiry extends Customerish, Assigned {
  id: string; reference: string; topic: string; subject: string; message: string; vehicle_id: string | null; preferred_date: string | null; status: string; created_at: string
}
export interface Quote { id: string; reference: string; items: { label: string; amount: number }[]; total: number; valid_until: string | null; status: string; notes: string; created_at: string; sent_at: string | null }
export interface Build extends Customerish, Assigned {
  id: string; reference: string; categories: string[]; vehicle_make: string; vehicle_model: string; vehicle_year: number | null; budget: string
  description: string; target_date: string | null; consultation: boolean; status: string; created_at: string; image_count: number
  images?: { id: string; url: string; content_type: string; size_bytes: number }[]; quotes?: Quote[]
}
export interface Customer extends Assigned {
  id: string; name: string; email: string; phone: string | null; lead_status: string; source: string; created_at: string; last_contact_at: string
}
export interface CustomerDetail extends Customer {
  inquiries: { id: string; reference: string; topic: string; subject: string; message: string; status: string; created_at: string }[]
  appointments: { id: string; reference: string; vehicle_make: string; vehicle_model: string; date: string; time: string; status: string; created_at: string }[]
  customizations: { id: string; reference: string; categories: string[]; vehicle_make: string; vehicle_model: string; budget: string; status: string; created_at: string }[]
  quotes: { id: string; reference: string; total: number; status: string; created_at: string }[]
  notes: { id: string; body: string; created_at: string; staff_name: string | null }[]
  messages: { id: string; kind: string; subject: string; status: string; created_at: string }[]
}
export interface Staff { id: string; email: string; name: string; role: Role; active: boolean; last_login_at: string | null; created_at: string; has_password: boolean; locked: boolean }
export interface Notification { id: string; kind: string; audience: string; recipient: string; subject: string; status: string; attempts: number; last_error: string | null; created_at: string; sent_at: string | null }
export interface AuditEntry { id: string; action: string; entity_type: string; entity_id: string | null; details: Record<string, unknown> | null; created_at: string; staff_name: string | null }

export const fmtDateTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '')
export const fmtDay = (date: string | null | undefined) => (date ? new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '')
