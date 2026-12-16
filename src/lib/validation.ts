import type { Inquiry } from '../types/index.ts'

export type InquiryErrors = Partial<Record<keyof Inquiry, string>>

export const inquiryTopics = ['Vehicle inquiry', 'Book a viewing', 'Book a service', 'Custom build', 'Finance or trade-in', 'General question'] as const
/** Topics that are about a specific vehicle in stock, and topics that need an appointment date. */
export const vehicleTopics: readonly string[] = ['Vehicle inquiry', 'Book a viewing', 'Finance or trade-in']
export const appointmentTopics: readonly string[] = ['Book a viewing', 'Book a service', 'Custom build']

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const PHONE = /^\+?[\d\s().-]{7,20}$/

/** Today as YYYY-MM-DD in local time, the format of <input type="date">. */
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function validateInquiry(v: Inquiry, today = localDate()): InquiryErrors {
  const e: InquiryErrors = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your full name.'
  if (!v.email.trim()) e.email = 'Please enter your email address.'
  else if (!EMAIL.test(v.email.trim())) e.email = 'Please enter a valid email address, like name@example.com.'
  if (v.phone?.trim() && !PHONE.test(v.phone.trim())) e.phone = 'Please enter a valid phone number, or leave it blank.'
  if (!inquiryTopics.includes(v.topic as (typeof inquiryTopics)[number])) e.topic = 'Please choose what your inquiry is about.'
  if (v.preferredDate) {
    // Parsed as UTC noon so the weekday does not shift with the visitor's time zone.
    const day = new Date(`${v.preferredDate}T12:00:00Z`)
    if (Number.isNaN(day.getTime())) e.preferredDate = 'Please choose a valid date.'
    else if (v.preferredDate < today) e.preferredDate = 'Please choose a date from today onwards.'
    else if (day.getUTCDay() === 0) e.preferredDate = 'We are closed on Sundays. Please choose another day.'
  }
  if (v.message.trim().length < 10) e.message = 'Please write a message of at least 10 characters.'
  return e
}
