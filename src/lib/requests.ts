/** Option lists and labels for customer requests and the CRM, shared by the forms, the admin and the API. */

export const customizationCategories = [
  { value: 'exterior', label: 'Exterior modifications' },
  { value: 'interior', label: 'Interior customization' },
  { value: 'tuning', label: 'Performance tuning' },
  { value: 'suspension', label: 'Suspension upgrades' },
  { value: 'wheels', label: 'Wheels and tires' },
  { value: 'exhaust', label: 'Exhaust systems' },
  { value: 'carbon', label: 'Carbon-fiber components' },
  { value: 'wrap', label: 'Vehicle wrapping' },
  { value: 'ppf', label: 'Paint protection' },
  { value: 'detailing', label: 'Detailing' },
] as const

export const budgetOptions = [
  { value: 'under_5k', label: 'Under $5,000' },
  { value: '5k_15k', label: '$5,000 – $15,000' },
  { value: '15k_30k', label: '$15,000 – $30,000' },
  { value: '30k_60k', label: '$30,000 – $60,000' },
  { value: 'over_60k', label: 'Over $60,000' },
  { value: 'not_sure', label: 'Not sure yet' },
] as const

export const leadStatuses = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'quotation_sent', label: 'Quotation sent' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'converted', label: 'Converted' },
  { value: 'closed', label: 'Closed' },
] as const

export const inquiryStatuses = [
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'closed', label: 'Closed' },
] as const

export const customizationStatuses = [
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'approved', label: 'Approved' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
] as const

export const quoteStatuses = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'withdrawn', label: 'Withdrawn' },
] as const

export const appointmentStatusLabels = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  declined: 'Declined',
} as const

export const roleLabels = { super_admin: 'Super administrator', admin: 'Administrator', sales: 'Sales', workshop: 'Workshop' } as const

export const sourceLabels = { contact_form: 'Contact form', vehicle_inquiry: 'Vehicle inquiry', booking: 'Service booking', custom_build: 'Custom build' } as const

export const values = <T extends readonly { value: string }[]>(list: T) => list.map((o) => o.value) as [T[number]['value'], ...T[number]['value'][]]
export const labelOf = (list: readonly { value: string; label: string }[], value: string) => list.find((o) => o.value === value)?.label ?? value
