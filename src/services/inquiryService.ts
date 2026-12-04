import type { Inquiry } from '../types'

export interface InquiryResult {
  /** 'demo' means nothing was sent or stored. */
  status: 'demo' | 'sent'
}

/**
 * Sends an inquiry. To go live, replace the body with a request to an email or
 * database service (for example a serverless function that emails the sales or
 * service team), and return { status: 'sent' } when it succeeds.
 */
// shortcut: demo mode, no backend; nothing leaves the browser.
export async function submitInquiry(inquiry: Inquiry): Promise<InquiryResult> {
  void inquiry
  await new Promise((r) => setTimeout(r, 600))
  return { status: 'demo' }
}
