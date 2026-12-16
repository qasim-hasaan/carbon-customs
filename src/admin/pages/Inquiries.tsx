import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { inquiryStatuses, labelOf } from '../../lib/requests'
import { fmtDateTime, send, type Inquiry } from '../api'
import { td, useAction, useList } from '../lib'
import { AdminPage, AssignSelect, Badge, ErrorNote, Filters, FilterSelect, ListView, SearchBox, Table } from '../ui'

export default function Inquiries() {
  const state = useList<Inquiry>('/admin/inquiries')
  const [open, setOpen] = useState<string>()
  return (
    <AdminPage title="Inquiries">
      <Filters>
        <SearchBox placeholder="Name, email, reference or subject" />
        <FilterSelect name="status" label="Status" options={[{ value: '', label: 'All' }, ...inquiryStatuses]} />
      </Filters>
      <ListView state={state} empty="No inquiries match.">
        {(items) => (
          <Table head={['Received', 'From', 'Inquiry', 'Status', 'Assigned', '']}>
            {items.map((i) => (
              <Fragment key={i.id}>
                <tr>
                  <td className={`${td} whitespace-nowrap`}>{fmtDateTime(i.created_at)}<br /><span className="text-xs text-muted">{i.reference}</span></td>
                  <td className={td}><Link to={`/admin/customers/${i.customer_id}`} className="link-line">{i.customer_name}</Link><br /><span className="text-muted">{i.customer_email}{i.customer_phone && ` · ${i.customer_phone}`}</span></td>
                  <td className={td}>{i.topic}{i.subject && <><br /><span className="text-muted">{i.subject}</span></>}</td>
                  <td className={td}><Badge attention={i.status === 'new'}>{labelOf(inquiryStatuses, i.status)}</Badge></td>
                  <td className={td}>{i.assigned_name ?? <span className="text-muted">Unassigned</span>}</td>
                  <td className={td}><button type="button" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? undefined : i.id)} className="link-line min-h-11 text-accent">{open === i.id ? 'Close' : 'Open'}<span className="sr-only"> inquiry {i.reference}</span></button></td>
                </tr>
                {open === i.id && <tr><td colSpan={6} className="bg-surface px-3 py-5"><Manage i={i} onChanged={state.reload} /></td></tr>}
              </Fragment>
            ))}
          </Table>
        )}
      </ListView>
    </AdminPage>
  )
}

function Manage({ i, onChanged }: { i: Inquiry; onChanged: () => void }) {
  const { run, busy, error } = useAction()
  const patch = (body: Record<string, unknown>) => run(async () => { await send('PATCH', `/admin/inquiries/${i.id}`, body); onChanged() })
  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div>
        <p className="whitespace-pre-line break-words leading-relaxed">{i.message}</p>
        <p className="mt-3 text-sm text-muted">
          {i.vehicle_id && <>Vehicle: <Link to={`/showroom/${i.vehicle_id}`} className="text-link">{i.vehicle_id}</Link>. </>}
          {i.preferred_date && <>Preferred date: {i.preferred_date}. </>}
          Reply to <a href={`mailto:${i.customer_email}?subject=${encodeURIComponent(`Re: ${i.topic} (${i.reference})`)}`} className="text-link">{i.customer_email}</a>.
        </p>
      </div>
      <div className="grid content-start gap-4">
        <div>
          <label htmlFor={`status-${i.id}`} className="mb-1.5 block text-sm">Status</label>
          <select id={`status-${i.id}`} value={i.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })} className="field">
            {inquiryStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`assign-${i.id}`} className="mb-1.5 block text-sm">Assigned to</label>
          <AssignSelect id={`assign-${i.id}`} value={i.assigned_to} onChange={(v) => patch({ assignedTo: v })} disabled={busy} />
        </div>
        {error && <ErrorNote error={error} />}
      </div>
    </div>
  )
}
