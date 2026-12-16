import type { CustomizationRequest } from '../types'
import { api } from './api'
import type { Receipt } from './inquiryService'

/** Sends a custom build request with up to five reference photos (already compressed in the browser). */
export async function requestCustomization(request: CustomizationRequest & { website?: string }, images: Blob[], idempotencyKey: string): Promise<Receipt> {
  const form = new FormData()
  form.set('data', JSON.stringify(request))
  images.forEach((img, i) => form.append('images', img, `reference-${i + 1}.${img.type.split('/')[1] ?? 'jpg'}`))
  return (await api<Receipt>('/customizations', { method: 'POST', body: form, headers: { 'Idempotency-Key': idempotencyKey } })).data
}
