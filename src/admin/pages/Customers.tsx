import { Link } from 'react-router'
import { labelOf, leadStatuses, sourceLabels } from '../../lib/requests'
import { fmtDateTime, type Customer } from '../api'
import { td, useList } from '../lib'
import { AdminPage, Badge, Filters, FilterSelect, ListView, SearchBox, Table } from '../ui'

export default function Customers() {
  const state = useList<Customer>('/admin/customers')
  return (
    <AdminPage title="Customers">
      <p className="-mt-2 mb-6 text-sm text-muted">One record per email address, created from inquiries, bookings and build requests.</p>
      <Filters>
        <SearchBox placeholder="Name, email or phone" />
        <FilterSelect name="status" label="Lead status" options={[{ value: '', label: 'All' }, ...leadStatuses]} />
        <FilterSelect name="assigned" label="Assigned" options={[{ value: '', label: 'Anyone' }, { value: 'me', label: 'Me' }, { value: 'none', label: 'Unassigned' }]} />
      </Filters>
      <ListView state={state} empty="No customers match.">
        {(items) => (
          <Table head={['Customer', 'Lead status', 'First contact', 'Last contact', 'Assigned']}>
            {items.map((c) => (
              <tr key={c.id}>
                <td className={td}><Link to={`/admin/customers/${c.id}`} className="link-line text-accent">{c.name}</Link><br /><span className="text-muted">{c.email}{c.phone && ` · ${c.phone}`}</span></td>
                <td className={td}><Badge attention={c.lead_status === 'new'}>{labelOf(leadStatuses, c.lead_status)}</Badge></td>
                <td className={td}>{sourceLabels[c.source as keyof typeof sourceLabels] ?? c.source}<br /><span className="text-muted">{fmtDateTime(c.created_at)}</span></td>
                <td className={`${td} whitespace-nowrap`}>{fmtDateTime(c.last_contact_at)}</td>
                <td className={td}>{c.assigned_name ?? <span className="text-muted">Unassigned</span>}</td>
              </tr>
            ))}
          </Table>
        )}
      </ListView>
    </AdminPage>
  )
}
