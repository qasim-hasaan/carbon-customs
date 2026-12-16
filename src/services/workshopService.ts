import type { WorkshopService } from '../types'
import { api } from './api'

export async function getWorkshopServices(): Promise<WorkshopService[]> {
  return (await api<WorkshopService[]>('/services')).data
}
