import type { Role } from '../src/lib/permissions.ts'
export type { Role }

export interface StaffUser {
  id: string
  email: string
  name: string
  role: Role
}

export interface Ctx {
  req: Request
  url: URL
  params: Record<string, string>
}

export type RouteDef = [method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, handler: (c: Ctx) => Promise<Response>]
