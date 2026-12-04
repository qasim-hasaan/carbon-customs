import { workshopServices } from '../data/services'
import type { WorkshopService } from '../types'

// shortcut: static data; swap for a database query later without touching the UI.
export async function getWorkshopServices(): Promise<WorkshopService[]> {
  return workshopServices
}
