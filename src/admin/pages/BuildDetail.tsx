import { Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Summary } from '../../components/Form'
import { useAsync } from '../../hooks/useAsync'
import { formatPrice } from '../../lib/format'
import { budgetOptions, customizationCategories, customizationStatuses, labelOf, quoteStatuses } from '../../lib/requests'
import { fmtDateTime, get, send, type Build, type Quote } from '../api'
import { can, useAction, useSession } from '../lib'
import { AdminPage, AssignSelect, Badge, ErrorNote, Spinner } from '../ui'

export default function BuildDetail() {
  const { id } = useParams()
  const { user } = useSession()
  const build = useAsync(() => get<Build>(`/admin/customizations/${id}`), [id], { keepPrevious: true })
  const { run, busy, error } = useAction()
  if (build.error && !build.data) return <AdminPage title="Custom build"><ErrorNote error={build.error} /></AdminPage>
  if (!build.data) return <AdminPage title="Custom build"><Spinner /></AdminPage>
  const b = build.data
  const patch = (body: Record<string, unknown>) => run(async () => { await send('PATCH', `/admin/customizations/${b.id}`, body); build.reload() })
  return (
    <AdminPage title={`Build ${b.reference}`} actions={<Link to="/admin/custom-builds" className="btn btn-secondary">All build requests</Link>}>
      <div className="grid gap-10 xl:grid-cols-[2fr_1fr]">
        <section aria-labelledby="request-heading">
          <h2 id="request-heading" className="text-2xl">Request</h2>
          <Summary rows={[
            ['Customer', `${b.customer_name} · ${b.customer_email}${b.customer_phone ? ` · ${b.customer_phone}` : ''}`],
            ['Vehicle', `${b.vehicle_year ?? ''} ${b.vehicle_make} ${b.vehicle_model}`.trim()],
            ['Work', b.categories.map((c) => labelOf(customizationCategories, c)).join(', ')],
            ['Budget', labelOf(budgetOptions, b.budget)],
            ['Target date', b.target_date ?? undefined],
            ['Consultation', b.consultation ? 'Requested' : undefined],
            ['Received', fmtDateTime(b.created_at)],
            ['Description', b.description],
          ]} />
          <p className="mt-3 text-sm"><Link to={`/admin/customers/${b.customer_id}`} className="text-link">Customer record and history</Link></p>
          {b.images && b.images.length > 0 && (
            <>
              <h3 className="mt-8 font-sans text-sm font-medium normal-case tracking-normal">Reference photos (private)</h3>
              <ul className="mt-3 flex flex-wrap gap-3">
                {b.images.map((img, i) => (
                  <li key={img.id}><a href={img.url} target="_blank" rel="noreferrer" className="block border border-line hover:border-fg"><img src={img.url} alt={`Reference photo ${i + 1} from the customer`} className="size-32 object-cover" loading="lazy" /></a></li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section aria-labelledby="manage-heading" className="grid content-start gap-4">
          <h2 id="manage-heading" className="text-2xl">Manage</h2>
          <div>
            <label htmlFor="build-status" className="mb-1.5 block text-sm">Status</label>
            <select id="build-status" value={b.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })} className="field">
              {customizationStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="build-assign" className="mb-1.5 block text-sm">Assigned to</label>
            <AssignSelect id="build-assign" value={b.assigned_to} onChange={(v) => patch({ assignedTo: v })} disabled={busy} />
          </div>
          {error && <ErrorNote error={error} />}
        </section>
      </div>
      <Quotes b={b} canQuote={can(user, 'quotes')} onChanged={build.reload} />
    </AdminPage>
  )
}

const nextQuoteStatus: Record<string, { status: string; label: string }[]> = {
  draft: [{ status: 'sent', label: 'Send to customer' }, { status: 'withdrawn', label: 'Withdraw' }],
  sent: [{ status: 'accepted', label: 'Customer accepted' }, { status: 'declined', label: 'Customer declined' }, { status: 'withdrawn', label: 'Withdraw' }],
}

function Quotes({ b, canQuote, onChanged }: { b: Build; canQuote: boolean; onChanged: () => void }) {
  const { run, busy, error } = useAction()
  const [items, setItems] = useState([{ label: '', amount: '' }])
  const [validUntil, setValidUntil] = useState('')
  const [notes, setNotes] = useState('')
  const total = items.reduce((n, i) => n + (Number(i.amount) || 0), 0)
  const create = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      await send('POST', `/admin/customizations/${b.id}/quotes`, { items: items.filter((i) => i.label.trim()).map((i) => ({ label: i.label.trim(), amount: Math.round(Number(i.amount) || 0) })), validUntil: validUntil || null, notes })
      setItems([{ label: '', amount: '' }])
      setValidUntil('')
      setNotes('')
      onChanged()
    })
  }
  const setStatus = (q: Quote, status: string) => {
    if (status === 'sent' && !confirm(`Send quote ${q.reference} for ${formatPrice(q.total)} to ${b.customer_email}? It can no longer be edited after sending.`)) return
    void run(async () => { await send('PATCH', `/admin/quotes/${q.id}`, { status }); onChanged() })
  }
  return (
    <section aria-labelledby="quotes-heading" className="mt-12 border-t border-line pt-8">
      <h2 id="quotes-heading" className="text-2xl">Quotes</h2>
      <p className="mt-2 text-sm text-muted">A quote is a written offer, never a charge. Sent quotes are locked; withdraw one and write a new version to change it.</p>
      {b.quotes?.length ? (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {b.quotes.map((q) => (
            <li key={q.id} className="grid gap-4 py-5 md:grid-cols-[1fr_auto]">
              <div>
                <p className="flex flex-wrap items-center gap-3"><span className="font-medium">{q.reference}</span><Badge attention={q.status === 'draft'}>{labelOf(quoteStatuses, q.status)}</Badge><span className="text-sm text-muted">{fmtDateTime(q.created_at)}{q.sent_at && ` · sent ${fmtDateTime(q.sent_at)}`}{q.valid_until && ` · valid until ${q.valid_until}`}</span></p>
                <table className="mt-3 text-sm"><tbody>
                  {q.items.map((it, i) => <tr key={i}><td className="py-0.5 pr-6">{it.label}</td><td className="py-0.5 text-right tabular-nums">{formatPrice(it.amount)}</td></tr>)}
                  <tr className="border-t border-line"><td className="pt-1.5 pr-6 font-medium">Total</td><td className="pt-1.5 text-right font-medium tabular-nums">{formatPrice(q.total)}</td></tr>
                </tbody></table>
                {q.notes && <p className="mt-2 text-sm text-muted">{q.notes}</p>}
              </div>
              {canQuote && (
                <div className="flex flex-wrap content-start gap-2">
                  {(nextQuoteStatus[q.status] ?? []).map((n) => <button key={n.status} type="button" disabled={busy} onClick={() => setStatus(q, n.status)} className={`btn ${n.status === 'sent' ? 'btn-primary' : 'btn-secondary'} disabled:opacity-60`}>{n.label}</button>)}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="mt-6 text-sm text-muted">No quotes yet.</p>}
      {canQuote && (
        <form onSubmit={create} className="mt-8 grid max-w-3xl gap-4">
          <h3 className="font-sans text-sm font-medium normal-case tracking-normal">New quote (saved as a draft)</h3>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-[1fr_9rem_auto] items-end gap-3">
              <div><label htmlFor={`item-${i}`} className="mb-1.5 block text-xs text-muted">Line {i + 1}</label><input id={`item-${i}`} value={it.label} required={i === 0} maxLength={200} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="Parts and labor" className="field" /></div>
              <div><label htmlFor={`amount-${i}`} className="mb-1.5 block text-xs text-muted">Amount (USD)</label><input id={`amount-${i}`} inputMode="numeric" value={it.amount} required={i === 0} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, amount: e.target.value.replace(/\D/g, '') } : x)))} className="field" /></div>
              <button type="button" disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== i))} aria-label={`Remove line ${i + 1}`} className="grid size-11 place-items-center text-muted hover:text-fg disabled:opacity-30"><Trash2 className="size-4" aria-hidden /></button>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button type="button" onClick={() => setItems([...items, { label: '', amount: '' }])} className="inline-flex min-h-11 items-center gap-2 text-sm text-accent"><Plus className="size-4" aria-hidden /> Add a line</button>
            <p className="text-sm">Total <span className="font-medium tabular-nums">{formatPrice(total)}</span></p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="valid-until" className="mb-1.5 block text-sm">Valid until (optional)</label><input id="valid-until" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="field [color-scheme:dark]" /></div>
            <div><label htmlFor="quote-notes" className="mb-1.5 block text-sm">Notes for the customer (optional)</label><input id="quote-notes" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} className="field" /></div>
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary justify-self-start disabled:opacity-60">Save draft quote</button>
          {error && <ErrorNote error={error} />}
        </form>
      )}
    </section>
  )
}
