import { fmtDateTime, send, type Notification } from '../api'
import { td, useAction, useList } from '../lib'
import { AdminPage, Badge, ErrorNote, Filters, FilterSelect, ListView, Table } from '../ui'

const statuses = [{ value: '', label: 'All' }, { value: 'pending', label: 'Waiting' }, { value: 'failed', label: 'Failed' }, { value: 'sent', label: 'Sent' }, { value: 'skipped', label: 'Not sent (preview or test)' }]

/** The email outbox. Message bodies are never shown here: invite and reset emails carry one-time links. */
export default function Notifications() {
  const state = useList<Notification>('/admin/notifications')
  const enabled = state.data?.meta?.emailEnabled
  const { run, busy, error } = useAction()
  return (
    <AdminPage title="Email outbox">
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-muted">
        Every email the site sends is queued here first, so none is lost if the email service is down. {enabled === false && 'Sending is not set up yet: emails wait here until RESEND_API_KEY and EMAIL_FROM are configured.'} Failed emails are retried daily.
      </p>
      <Filters><FilterSelect name="status" label="Status" options={statuses} /></Filters>
      {error && <ErrorNote error={error} />}
      <ListView state={state} empty="No emails match.">
        {(items) => (
          <Table head={['Queued', 'To', 'Subject', 'Status', '']}>
            {items.map((n) => (
              <tr key={n.id}>
                <td className={`${td} whitespace-nowrap`}>{fmtDateTime(n.created_at)}</td>
                <td className={td}>{n.recipient}<br /><span className="text-xs text-muted">{n.audience === 'staff' ? 'Staff' : 'Customer'}</span></td>
                <td className={td}>{n.subject}</td>
                <td className={td}><Badge attention={n.status === 'failed'}>{n.status}</Badge>{n.last_error && <><br /><span className="text-xs text-muted">{n.last_error}</span></>}{n.sent_at && <><br /><span className="text-xs text-muted">{fmtDateTime(n.sent_at)}</span></>}</td>
                <td className={td}>{(n.status === 'failed' || n.status === 'pending') && <button type="button" disabled={busy} onClick={() => run(async () => { await send('POST', `/admin/notifications/${n.id}/retry`); state.reload() })} className="link-line min-h-11 text-accent">Send now</button>}</td>
              </tr>
            ))}
          </Table>
        )}
      </ListView>
    </AdminPage>
  )
}
