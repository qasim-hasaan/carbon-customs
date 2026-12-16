import { Link } from 'react-router'
import { budgetOptions, customizationCategories, customizationStatuses, labelOf } from '../../lib/requests'
import { fmtDateTime, type Build } from '../api'
import { td, useList } from '../lib'
import { AdminPage, Badge, Filters, FilterSelect, ListView, SearchBox, Table } from '../ui'

export default function Builds() {
  const state = useList<Build>('/admin/customizations', { status: 'open' })
  return (
    <AdminPage title="Custom builds">
      <Filters>
        <SearchBox placeholder="Name, email, reference or vehicle" />
        <FilterSelect name="status" label="Status" fallback="open" options={[{ value: 'open', label: 'Open' }, { value: 'all', label: 'All' }, ...customizationStatuses]} />
      </Filters>
      <ListView state={state} empty="No build requests match.">
        {(items) => (
          <Table head={['Received', 'Customer', 'Vehicle', 'Work', 'Budget', 'Status']}>
            {items.map((b) => (
              <tr key={b.id}>
                <td className={`${td} whitespace-nowrap`}><Link to={`/admin/custom-builds/${b.id}`} className="link-line text-accent">{b.reference}</Link><br /><span className="text-muted">{fmtDateTime(b.created_at)}</span></td>
                <td className={td}>{b.customer_name}<br /><span className="text-muted">{b.customer_email}</span></td>
                <td className={td}>{b.vehicle_year} {b.vehicle_make} {b.vehicle_model}</td>
                <td className={td}>{b.categories.map((c) => labelOf(customizationCategories, c)).join(', ')}{b.image_count > 0 && <span className="text-muted"> · {b.image_count} photo{b.image_count > 1 && 's'}</span>}</td>
                <td className={td}>{labelOf(budgetOptions, b.budget)}</td>
                <td className={td}><Badge attention={b.status === 'new'}>{labelOf(customizationStatuses, b.status)}</Badge>{b.assigned_name && <><br /><span className="text-xs text-muted">{b.assigned_name}</span></>}</td>
              </tr>
            ))}
          </Table>
        )}
      </ListView>
    </AdminPage>
  )
}
