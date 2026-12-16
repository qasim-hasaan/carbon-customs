import type { Inquiry } from '../types'
import { api } from './api'

export interface Receipt {
  reference: string
  status: 'received' | 'pending'
}

/** Stores the inquiry and notifies the team. Throws ApiError (with field errors) when it is not accepted. */
export async function submitInquiry(inquiry: Inquiry & { website?: string }, idempotencyKey: string): Promise<Receipt> {
  const { vehicleId, preferredDate, ...rest } = inquiry
  return (await api<Receipt>('/inquiries', { method: 'POST', json: { ...rest, vehicleId: vehicleId || undefined, preferredDate: preferredDate || undefined }, headers: { 'Idempotency-Key': idempotencyKey } })).data
}
