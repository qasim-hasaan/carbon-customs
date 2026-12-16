import { Fragment, useState } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { appointmentStatuses, canTransition, formatTime, type AppointmentStatus } from '../../lib/booking'
import { appointmentStatusLabels } from '../../lib/requests'
import { getWorkshopServices } from '../../services/workshopService'
import { fmtDay, get, send, type Appointment } from '../api'
import { td, useAction, useList, useParam, useSession } from '../lib'
import { AdminPage, AssignSelect, Badge, ErrorNote, Filters, FilterSelect, ListView, SearchBox, Table } from '../ui'

const statusFilter = [{ value: 'active', label: 'Pending, confirmed, in progress' }, { value: 'all', label: 'All' }, ...appointmentStatuses.map((s) => ({ value: s, label: appointmentStatusLabels[s] }))]
const actionLabels: Record<AppointmentStatus, string> = { pending: 'Pending', confirmed: 'Confirm', in_progress: 'Start work', completed: 'Mark completed', cancelled: 'Cancel booking', declined: 'Decline' }

export default function Appointments() {
  const [from, setFrom] = useParam('from')
  const [to, setTo] = useParam('to')
  const state = useList<Appointment>('/admin/appointments', { status: 'active' })
  const services = useAsync(getWorkshopServices, [])
  const serviceName = (id: string) => services.data?.find((s) => s.id === id)?.name ?? id
  const [open, setOpen] = useState<string>()
  return (
    <AdminPage title="Bookings">
      <Filters>
        <SearchBox placeholder="Name, email, reference or vehicle" />
        <FilterSelect name="status" label="Status" options={statusFilter} fallback="active" />
        <div><label htmlFor="from" className="mb-1.5 block text-xs text-muted">From</label><input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="field [color-scheme:dark]" /></div>
        <div><label htmlFor="to" className="mb-1.5 block text-xs text-muted">To</label><input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="field [color-scheme:dark]" /></div>
      </Filters>
      <ListView state={state} empty="No bookings match.">
        {(items) => (
          <Table head={['When', 'Customer', 'Vehicle', 'Services', 'Status', 'Assigned', '']}>
            {items.map((a) => (
              <Fragment key={a.id}>
                <tr>
                  <td className={`${td} whitespace-nowrap tabular-nums`}>{fmtDay(a.date)}<br />{formatTime(a.time)} · bay {a.bay}</td>
                  <td className={td}>{a.customer_name}<br /><span className="text-muted">{a.customer_email}{a.customer_phone && ` · ${a.customer_phone}`}</span></td>
                  <td className={td}>{a.vehicle_year} {a.vehicle_make} {a.vehicle_model}</td>
                  <td className={td}>{a.service_ids.map(serviceName).join(', ')}</td>
                  <td className={td}><Badge attention={a.status === 'pending'}>{appointmentStatusLabels[a.status as AppointmentStatus]}</Badge><br /><span className="text-xs text-muted">{a.reference}</span></td>
                  <td className={td}>{a.assigned_name ?? <span className="text-muted">Unassigned</span>}</td>
                  <td className={td}><button type="button" aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? undefined : a.id)} className="link-line min-h-11 text-accent">{open === a.id ? 'Close' : 'Manage'}<span className="sr-only"> booking {a.reference}</span></button></td>
                </tr>
                {open === a.id && <tr><td colSpan={7} className="bg-surface px-3 py-5"><Manage a={a} onChanged={state.reload} /></td></tr>}
              </Fragment>
            ))}
          </Table>
        )}
      </ListView>
    </AdminPage>
  )
}

function Manage({ a, onChanged }: { a: Appointment; onChanged: () => void }) {
  const { user } = useSession()
  const restricted = user!.role === 'workshop'
  const status = a.status as AppointmentStatus
  const { run, busy, error } = useAction()
  const [date, setDate] = useState(a.date)
  const [time, setTime] = useState(a.time)
  const [notes, setNotes] = useState(a.notes)
  const slots = useAsync(() => (date ? get<{ slots: { time: string; remaining: number }[]; message?: string }>(`/admin/availability?date=${date}&exclude=${a.id}`) : Promise.resolve(undefined)), [date])
  const patch = (body: Record<string, unknown>) => run(async () => { await send('PATCH', `/admin/appointments/${a.id}`, body); onChanged() })
  const next = appointmentStatuses.filter((s) => canTransition(status, s) && (!restricted || s === 'in_progress' || s === 'completed'))
  const canMove = !restricted && (status === 'pending' || status === 'confirmed')
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div>
        <p className="text-sm font-medium">Status</p>
        <p className="mt-1 text-xs text-muted">Customers are emailed when a booking is confirmed, declined, cancelled or moved.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {next.length ? next.map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => patch({ status: s })} className={`btn ${s === 'confirmed' || s === 'in_progress' || s === 'completed' ? 'btn-primary' : 'btn-secondary'} disabled:opacity-60`}>{actionLabels[s]}</button>
          )) : <p className="text-sm text-muted">No further status changes.</p>}
        </div>
        <label htmlFor={`assign-${a.id}`} className="mb-1.5 mt-5 block text-sm">Assigned to</label>
        <AssignSelect id={`assign-${a.id}`} value={a.assigned_to} onChange={(v) => patch({ assignedTo: v })} disabled={busy} />
      </div>
      {canMove && (
        <div>
          <p className="text-sm font-medium">Reschedule</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div><label htmlFor={`date-${a.id}`} className="mb-1.5 block text-xs text-muted">Date</label><input id={`date-${a.id}`} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field [color-scheme:dark]" /></div>
            <div>
              <label htmlFor={`time-${a.id}`} className="mb-1.5 block text-xs text-muted">Time</label>
              <select id={`time-${a.id}`} value={time} onChange={(e) => setTime(e.target.value)} className="field">
                {slots.data?.slots.map((s) => <option key={s.time} value={s.time} disabled={s.remaining === 0}>{formatTime(s.time)} ({s.remaining} free)</option>)}
                {!slots.data?.slots.some((s) => s.time === time) && <option value={time}>{formatTime(time)}</option>}
              </select>
            </div>
          </div>
          {slots.data?.message && <p className="mt-2 text-xs text-danger">{slots.data.message}</p>}
          <button type="button" disabled={busy || (date === a.date && time === a.time)} onClick={() => patch({ date, time })} className="btn btn-secondary mt-3 disabled:opacity-60">Move booking</button>
        </div>
      )}
      <div>
        <label htmlFor={`notes-${a.id}`} className="font-sans text-sm font-medium">Notes</label>
        <textarea id={`notes-${a.id}`} rows={4} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} className="field mt-3 resize-y" />
        <button type="button" disabled={busy || notes === a.notes} onClick={() => patch({ notes })} className="btn btn-secondary mt-3 disabled:opacity-60">Save notes</button>
      </div>
      {error && <div className="lg:col-span-3"><ErrorNote error={error} /></div>}
    </div>
  )
}
