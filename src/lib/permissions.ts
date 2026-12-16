// Who may do what in the admin. The server enforces this on every request (server/auth.ts);
// the admin UI reads the same map only to hide what a role cannot use.

export const roles = ['super_admin', 'admin', 'sales', 'workshop'] as const
export type Role = (typeof roles)[number]

export const permissions = {
  overview: ['super_admin', 'admin', 'sales', 'workshop'],
  inventory: ['super_admin', 'admin'],
  content: ['super_admin', 'admin'],
  settings: ['super_admin', 'admin'],
  crm: ['super_admin', 'admin', 'sales'],
  appointments: ['super_admin', 'admin', 'workshop'],
  customizations: ['super_admin', 'admin', 'sales', 'workshop'],
  quotes: ['super_admin', 'admin', 'sales'],
  notifications: ['super_admin', 'admin'],
  staff: ['super_admin'],
  audit: ['super_admin'],
} as const satisfies Record<string, readonly Role[]>
export type Permission = keyof typeof permissions

export const allows = (role: Role, p: Permission) => (permissions[p] as readonly Role[]).includes(role)
