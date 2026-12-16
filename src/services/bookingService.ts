import type { BookingRequest } from '../types'
import { api } from './api'
import type { Receipt } from './inquiryService'

export interface Availability {
  date: string
  slots: { time: string; remaining: number }[]
  /** Why the day has no slots (closed, too soon, too far ahead). */
  message?: string
}

export async function getAvailability(date: string): Promise<Availability> {
  return (await api<Availability>(`/availability?date=${encodeURIComponent(date)}`)).data
}

/** Sends a booking request. It stays 'pending' until the service team confirms it. */
export async function requestBooking(booking: BookingRequest & { website?: string }, idempotencyKey: string): Promise<Receipt> {
  return (await api<Receipt>('/appointments', { method: 'POST', json: booking, headers: { 'Idempotency-Key': idempotencyKey } })).data
}
