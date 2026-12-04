import type { Inquiry } from '../types'

export interface InquiryResult {
  /** 'demo' means nothing was sent or stored. */
  status: 'demo' | 'sent'
}

// shortcut: demo mode, no backend. Replace with an API/Supabase insert; keep returning InquiryResult.
export async function submitInquiry(inquiry: Inquiry): Promise<InquiryResult> {
  void inquiry
  await new Promise((r) => setTimeout(r, 400))
  return { status: 'demo' }
}
