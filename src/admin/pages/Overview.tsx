import { Link } from 'react-router'
import { useAsync } from '../../hooks/useAsync'
import { appointmentStatusLabels } from '../../lib/requests'
import { fmtDateTime, fmtDay, get } from '../api'
import { can, useSession } from '../lib'
import { AdminPage, Badge, ErrorNote, Spinner } from '../ui'

interface Overview {
  counts: Record<string, number | undefined>
  upcoming: { id: string; reference: string; date: string; time: string; status: string; vehicle_make: string; vehicle_model: string; customer_name: string }[]
  activity: { action: string; entity_type: string; entity_id: string | null; created_at: string; staff_name: string | null }[]
  emailEnabled: boolean
}

/** Figures straight from the database; nothing here is estimated or sample data. */
export default function OverviewPage() {
  const { user } = useSession()
  const { data, error } = useAsync(() => get<Overview>('/admin/overview'), [])
  if (error) return <AdminPage title="Overview"><ErrorNote error={error} /></AdminPage>
  if (!data) return <AdminPage title="Overview"><Spinner /></AdminPage>
  const c = data.counts
  const figures: [string, number | undefined, string, boolean][] = [
    ['New inquiries', c.new_inquiries, '/admin/inquiries?status=new', can(user, 'crm')],
    ['Bookings awaiting confirmation', c.pending_bookings, '/admin/appointments?status=pending', can(user, 'appointments')],
    ['Upcoming bookings', c.upcoming_bookings, '/admin/appointments', can(user, 'appointments')],
    ['Open custom builds', c.active_builds, '/admin/custom-builds', can(user, 'customizations')],
    ['Customers', c.customers, '/admin/customers', can(user, 'crm')],
    ['Vehicles listed', c.vehicles, '/admin/vehicles', can(user, 'inventory')],
    ['Available', c.available, '/admin/vehicles', can(user, 'inventory')],
    ['Sold', c.sold, '/admin/vehicles', can(user, 'inventory')],
  ]
  return (
    <AdminPage title="Overview">
      {can(user, 'notifications') && !data.emailEnabled && (
        <p className="mb-6 border border-line-strong px-4 py-3 text-sm text-muted">
          Email sending is not set up yet, so customer and staff emails wait in the <Link to="/admin/notifications" className="text-link">outbox</Link>. {c.unsent_notifications ? `${c.unsent_notifications} waiting.` : ''}
        </p>
      )}
      <ul className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">
        {figures.filter((f) => f[3]).map(([label, n, to]) => (
          <li key={label} className="border-b border-r border-line">
            <Link to={to} className="block p-4 hover:bg-surface md:p-5">
              <span className="block font-display text-4xl font-semibold tabular-nums">{n ?? 0}</span>
              <span className="mt-1 block text-sm text-muted">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-10 grid gap-10 xl:grid-cols-2">
        {can(user, 'appointments') && (
          <section aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="text-2xl">Next bookings</h2>
            {data.upcoming.length ? (
              <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
                {data.upcoming.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span><span className="tabular-nums">{fmtDay(a.date)}, {a.time}</span> · {a.customer_name} · {a.vehicle_make} {a.vehicle_model}</span>
                    <Badge attention={a.status === 'pending'}>{appointmentStatusLabels[a.status as keyof typeof appointmentStatusLabels]}</Badge>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 text-sm text-muted">No upcoming bookings.</p>}
          </section>
        )}
        {data.activity.length > 0 && (
          <section aria-labelledby="activity-heading">
            <h2 id="activity-heading" className="text-2xl">Recent activity</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
              {data.activity.map((a, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-3 py-3">
                  <span>{a.staff_name ?? 'System'} · {a.action.replaceAll('_', ' ')}</span>
                  <span className="text-muted">{fmtDateTime(a.created_at)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </AdminPage>
  )
}
