import type { Inquiry } from '../types'

export type InquiryErrors = Partial<Record<keyof Inquiry, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^\+?[\d\s().-]{7,20}$/

export function validateInquiry(v: Inquiry): InquiryErrors {
  const e: InquiryErrors = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your name.'
  if (!v.email.trim()) e.email = 'Please enter your email address.'
  else if (!EMAIL.test(v.email.trim())) e.email = 'Please enter a valid email address, like name@example.com.'
  if (v.phone?.trim() && !PHONE.test(v.phone.trim())) e.phone = 'Please enter a valid phone number, or leave it blank.'
  if (v.subject.trim().length < 3) e.subject = 'Please add a subject.'
  if (v.message.trim().length < 10) e.message = 'Please write a message of at least 10 characters.'
  return e
}
