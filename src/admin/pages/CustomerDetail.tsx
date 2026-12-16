import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAsync } from '../../hooks/useAsync'
import { formatTime } from '../../lib/booking'
import { formatPrice } from '../../lib/format'
import { appointmentStatusLabels, customizationStatuses, inquiryStatuses, labelOf, leadStatuses, quoteStatuses, sourceLabels } from '../../lib/requests'
import { fmtDateTime, fmtDay, get, send, type CustomerDetail as Detail } from '../api'
import { can, useAction, useSession } from '../lib'
import { AdminPage, AssignSelect, Badge, ErrorNote, Spinner } from '../ui'

export default function CustomerDetail() {
  const { id } = useParams()
  const { user } = useSession()
  const navigate = useNavigate()
  const customer = useAsync(() => get<Detail>(`/admin/customers/${id}`), [id], { keepPrevious: true })
  const { run, busy, error } = useAction()
  const [note, setNote] = useState('')
  if (customer.error && !customer.data) return <AdminPage title="Customer"><ErrorNote error={customer.error} /></AdminPage>
  if (!customer.data) return <AdminPage title="Customer"><Spinner /></AdminPage>
  const c = customer.data
  const patch = (body: Record<string, unknown>) => run(async () => { await send('PATCH', `/admin/customers/${c.id}`, body); customer.reload() })
  const addNote = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => { await send('POST', `/admin/customers/${c.id}/notes`, { body: note }); setNote(''); customer.reload() })
  }
  const erase = () => {
    const typed = prompt(`This permanently deletes ${c.name}, their messages, bookings, build requests, quotes and photos. It cannot be undone.\n\nType their email address to confirm:`)
    if (typed?.trim().toLowerCase() !== c.email) return
    void run(async () => { await send('DELETE', `/admin/customers/${c.id}`); navigate('/admin/customers') })
  }

  // One history, newest first, across everything the customer sent us and we sent them.
  const history = [
    ...c.inquiries.map((i) => ({ at: i.created_at, kind: 'Inquiry', title: `${i.topic}${i.subject ? `: ${i.subject}` : ''}`, ref: i.reference, status: labelOf(inquiryStatuses, i.status), body: i.message, link: '/admin/inquiries?q=' + i.reference })),
    ...c.appointments.map((a) => ({ at: a.created_at, kind: 'Booking', title: `${fmtDay(a.date)}, ${formatTime(a.time)} · ${a.vehicle_make} ${a.vehicle_model}`, ref: a.reference, status: appointmentStatusLabels[a.status as keyof typeof appointmentStatusLabels], body: '', link: `/admin/appointments?status=all&q=${a.reference}` })),
    ...c.customizations.map((b) => ({ at: b.created_at, kind: 'Custom build', title: `${b.vehicle_make} ${b.vehicle_model}`, ref: b.reference, status: labelOf(customizationStatuses, b.status), body: '', link: `/admin/custom-builds/${b.id}` })),
    ...c.quotes.map((q) => ({ at: q.created_at, kind: 'Quote', title: formatPrice(q.total), ref: q.reference, status: labelOf(quoteStatuses, q.status), body: '', link: '' })),
    ...c.messages.map((m) => ({ at: m.created_at, kind: 'Email', title: m.subject, ref: '', status: m.status, body: '', link: '' })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <AdminPage title={c.name} actions={<Link to="/admin/customers" className="btn btn-secondary">All customers</Link>}>
      <div className="grid gap-10 xl:grid-cols-[1fr_2fr]">
        <section aria-labelledby="details-heading" className="grid content-start gap-4">
          <h2 id="details-heading" className="text-2xl">Details</h2>
          <p className="text-sm"><a href={`mailto:${c.email}`} className="text-link">{c.email}</a>{c.phone && <><br />{c.phone}</>}</p>
          <p className="text-sm text-muted">First contact: {sourceLabels[c.source as keyof typeof sourceLabels] ?? c.source}, {fmtDateTime(c.created_at)}</p>
          <div>
            <label htmlFor="lead-status" className="mb-1.5 block text-sm">Lead status</label>
            <select id="lead-status" value={c.lead_status} disabled={busy} onChange={(e) => patch({ leadStatus: e.target.value })} className="field">
              {leadStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="customer-assign" className="mb-1.5 block text-sm">Assigned to</label>
            <AssignSelect id="customer-assign" value={c.assigned_to} onChange={(v) => patch({ assignedTo: v })} disabled={busy} />
          </div>
          <form onSubmit={addNote} className="mt-4 grid gap-3">
            <label htmlFor="note" className="text-sm">Add a note (staff only)</label>
            <textarea id="note" rows={3} required maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} className="field resize-y" />
            <button type="submit" disabled={busy || !note.trim()} className="btn btn-secondary justify-self-start disabled:opacity-60">Save note</button>
          </form>
          {error && <ErrorNote error={error} />}
          {c.notes.length > 0 && (
            <ul className="divide-y divide-line border-y border-line text-sm">
              {c.notes.map((n) => <li key={n.id} className="py-3"><p className="whitespace-pre-line">{n.body}</p><p className="mt-1 text-xs text-muted">{n.staff_name ?? 'Former staff'} · {fmtDateTime(n.created_at)}</p></li>)}
            </ul>
          )}
          {can(user, 'staff') && (
            <div className="mt-6 border-t border-line pt-6">
              <h3 className="font-sans text-sm font-medium normal-case tracking-normal">Privacy request</h3>
              <p className="mt-1 text-xs text-muted">Erase this customer and everything linked to them, for a deletion request.</p>
              <button type="button" disabled={busy} onClick={erase} className="btn btn-secondary mt-3 border-danger text-danger disabled:opacity-60">Erase customer</button>
            </div>
          )}
        </section>
        <section aria-labelledby="history-heading">
          <h2 id="history-heading" className="text-2xl">History</h2>
          <ol className="mt-4 divide-y divide-line border-y border-line text-sm">
            {history.map((h, i) => (
              <li key={i} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
                <span className="text-muted">{fmtDateTime(h.at)}</span>
                <div>
                  <p className="flex flex-wrap items-center gap-2"><span className="text-muted">{h.kind}</span>{h.link ? <Link to={h.link} className="link-line">{h.title}</Link> : <span>{h.title}</span>}<Badge>{h.status}</Badge>{h.ref && <span className="text-xs text-muted">{h.ref}</span>}</p>
                  {h.body && <p className="mt-1 whitespace-pre-line break-words text-muted">{h.body}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AdminPage>
  )
}
