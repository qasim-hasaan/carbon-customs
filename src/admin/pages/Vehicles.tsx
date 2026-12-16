import { Link } from 'react-router'
import { availabilityLabel, formatDistance, formatPrice, vehicleTitle } from '../../lib/format'
import type { VehicleListItem } from '../../types'
import { td, useList } from '../lib'
import { AdminPage, Badge, Filters, FilterSelect, ListView, SearchBox, Table } from '../ui'

export default function Vehicles() {
  const state = useList<VehicleListItem>('/admin/vehicles', { pageSize: '25' })
  return (
    <AdminPage title="Inventory" actions={<Link to="/admin/vehicles/new" className="btn btn-primary">Add a vehicle</Link>}>
      <Filters>
        <SearchBox placeholder="Make, model, year or color" />
        <FilterSelect name="status" label="Listing" fallback="active" options={[{ value: 'active', label: 'On the website' }, { value: 'archived', label: 'Archived' }, { value: 'all', label: 'All' }]} />
      </Filters>
      <ListView state={state} empty="No vehicles match.">
        {(items) => (
          <Table head={['Vehicle', 'Price', 'Mileage', 'Status', 'Photos']}>
            {items.map((v) => (
              <tr key={v.id}>
                <td className={td}><Link to={`/admin/vehicles/${v.id}`} className="link-line text-accent">{vehicleTitle(v)}</Link><br /><span className="text-xs text-muted">{v.id}</span></td>
                <td className={`${td} tabular-nums`}>{formatPrice(v.pricing.price)}{v.pricing.negotiable && <span className="text-muted"> · negotiable</span>}</td>
                <td className={`${td} tabular-nums`}>{formatDistance(v.mileageKm)}</td>
                <td className={td}><span className="flex flex-wrap gap-1.5"><Badge>{availabilityLabel[v.availability]}</Badge>{v.featured && <Badge attention>Featured</Badge>}{v.archived && <Badge>Archived</Badge>}</span></td>
                <td className={td}>{v.photos?.length ? `${v.photos.length} uploaded` : <span className="text-muted">Representative</span>}</td>
              </tr>
            ))}
          </Table>
        )}
      </ListView>
    </AdminPage>
  )
}
