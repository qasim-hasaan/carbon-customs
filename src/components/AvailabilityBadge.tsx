import { availabilityLabel } from '../lib/format'
import type { Availability } from '../types'

const dot: Record<Availability, string> = {
  available: 'bg-ok',
  reserved: 'bg-warn',
  incoming: 'bg-accent',
  sold: 'bg-muted',
}

export function AvailabilityBadge({ status }: { status: Availability }) {
  return (
    <span className="label inline-flex items-center gap-2 text-fg">
      <span className={`size-1.5 ${dot[status]}`} aria-hidden />
      {availabilityLabel[status]}
    </span>
  )
}
