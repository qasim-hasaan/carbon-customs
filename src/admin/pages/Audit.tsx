import { fmtDateTime, type AuditEntry } from '../api'
import { td, useList } from '../lib'
import { AdminPage, ListView, Table } from '../ui'

/** Who changed what. Details hold field names and status changes, never customer details or passwords. */
export default function Audit() {
  const state = useList<AuditEntry>('/admin/audit')
  return (
    <AdminPage title="Audit log">
      <ListView state={state} empty="Nothing recorded yet.">
        {(items) => (
          <Table head={['When', 'Who', 'Action', 'Record', 'Details']}>
            {items.map((a) => (
              <tr key={a.id}>
                <td className={`${td} whitespace-nowrap`}>{fmtDateTime(a.created_at)}</td>
                <td className={td}>{a.staff_name ?? 'System'}</td>
                <td className={td}>{a.action.replaceAll('_', ' ')}</td>
                <td className={td}>{a.entity_type}<br /><span className="break-all text-xs text-muted">{a.entity_id}</span></td>
                <td className={`${td} font-mono text-xs text-muted`}>{a.details && Object.keys(a.details).length ? JSON.stringify(a.details) : ''}</td>
              </tr>
            ))}
          </Table>
        )}
      </ListView>
    </AdminPage>
  )
}
