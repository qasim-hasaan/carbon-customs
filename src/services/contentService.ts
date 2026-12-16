import type { WorkshopSettings } from '../lib/booking'
import { api } from './api'

export interface FaqGroup {
  id: string
  title: string
  items: { q: string; a: string }[]
}

export interface Announcement {
  active: boolean
  text: string
  linkLabel: string
  linkTo: string
}

export interface SiteContent {
  faq: FaqGroup[]
  announcement: Announcement | null
  workshop: WorkshopSettings
  hours: { days: string; time: string }[]
}

let cached: Promise<SiteContent> | undefined
/** Editable site content (FAQ, banner, opening hours). Fetched once per visit; a failure is retried on the next call. */
export function getSiteContent(): Promise<SiteContent> {
  cached ??= api<SiteContent>('/content').then((r) => r.data).catch((e) => {
    cached = undefined
    throw e
  })
  return cached
}
