import { defaultWorkshop, isDate, slotsFor, type WorkshopSettings } from './booking.ts'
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

/** `workshop`: the opening hours and closures that decide which days can be chosen (the site's live settings when known). */
export function validateInquiry(v: Inquiry, today = localDate(), workshop: WorkshopSettings = defaultWorkshop): InquiryErrors {
  const e: InquiryErrors = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your full name.'
  if (!v.email.trim()) e.email = 'Please enter your email address.'
  else if (!EMAIL.test(v.email.trim())) e.email = 'Please enter a valid email address, like name@example.com.'
  if (v.phone?.trim() && !PHONE.test(v.phone.trim())) e.phone = 'Please enter a valid phone number, or leave it blank.'
  if (!inquiryTopics.includes(v.topic as (typeof inquiryTopics)[number])) e.topic = 'Please choose what your inquiry is about.'
  if (v.preferredDate) {
    // isDate also refuses days that do not exist (2027-02-30), which JavaScript would roll into the next month.
    if (!isDate(v.preferredDate)) e.preferredDate = 'Please choose a valid date.'
    else if (v.preferredDate < today) e.preferredDate = 'Please choose a date from today onwards.'
    else if (slotsFor(workshop, v.preferredDate).length === 0) e.preferredDate = 'We are closed that day. Please choose another day.'
  }
  if (v.message.trim().length < 10) e.message = 'Please write a message of at least 10 characters.'
  return e
}
