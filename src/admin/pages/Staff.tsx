import { useState, type FormEvent } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { roles, type Role } from '../../lib/permissions'
import { roleLabels } from '../../lib/requests'
import { fmtDateTime, get, send, type Staff } from '../api'
import { td, useAction, useSession } from '../lib'
import { AdminPage, Badge, ErrorNote, OneTimeLink, Spinner, Table } from '../ui'

const roleHelp: Record<Role, string> = {
  super_admin: 'Everything, including staff accounts, the audit log and erasing customers.',
  admin: 'Inventory, bookings, customers, builds, quotes, site content and settings.',
  sales: 'Inquiries, customers and quotes assigned to them or unassigned.',
  workshop: 'Bookings and builds assigned to them or unassigned; can start and complete jobs.',
}

export default function StaffPage() {
  const { user } = useSession()
  const staff = useAsync(() => get<Staff[]>('/admin/staff'), [], { keepPrevious: true })
  const { run, busy, error } = useAction()
  const [link, setLink] = useState<{ path: string; note: string }>()
  const [invite, setInvite] = useState({ name: '', email: '', role: 'sales' as Role })

  const onInvite = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      const r = await send<{ invitePath: string; emailSent: boolean }>('POST', '/admin/staff', invite)
      setLink({ path: r.invitePath, note: `${invite.name} is added. ${r.emailSent ? 'An invitation email is on its way. You can also' : 'Email is not set up yet, so'} send them this one-time link to choose a password. It expires in 72 hours and is shown only once.` })
      setInvite({ name: '', email: '', role: 'sales' })
      staff.reload()
    })
  }
  const patch = (s: Staff, body: Record<string, unknown>) => run(async () => { await send('PATCH', `/admin/staff/${s.id}`, body); staff.reload() })
  const resetLink = (s: Staff) => run(async () => {
    const r = await send<{ resetPath: string }>('POST', `/admin/staff/${s.id}/reset-link`)
    setLink({ path: r.resetPath, note: `One-time password link for ${s.name}. It expires in 24 hours and is shown only once; send it to them directly.` })
  })

  return (
    <AdminPage title="Staff">
      {link && <OneTimeLink path={link.path} note={link.note} />}
      {error && <ErrorNote error={error} />}
      {staff.error && !staff.data ? <ErrorNote error={staff.error} /> : !staff.data ? <Spinner /> : (
        <Table head={['Name', 'Role', 'Status', 'Last sign-in', '']}>
          {staff.data.map((s) => (
            <tr key={s.id}>
              <td className={td}>{s.name}<br /><span className="text-muted">{s.email}</span></td>
              <td className={td}>
                <label htmlFor={`role-${s.id}`} className="sr-only">Role of {s.name}</label>
                <select id={`role-${s.id}`} value={s.role} disabled={busy || s.id === user!.id} onChange={(e) => patch(s, { role: e.target.value })} className="field min-w-44">
                  {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
                </select>
              </td>
              <td className={td}>
                <span className="flex flex-wrap gap-1.5">
                  <Badge attention={!s.active}>{s.active ? 'Active' : 'Deactivated'}</Badge>
                  {!s.has_password && <Badge>Invited</Badge>}
                  {s.locked && <Badge attention>Locked for a few minutes</Badge>}
                </span>
              </td>
              <td className={`${td} whitespace-nowrap`}>{fmtDateTime(s.last_login_at) || <span className="text-muted">Never</span>}</td>
              <td className={td}>
                {s.id !== user!.id && (
                  <span className="flex flex-wrap gap-x-4">
                    {s.active && <button type="button" disabled={busy} onClick={() => resetLink(s)} className="link-line min-h-11 text-accent">Password link</button>}
                    <button type="button" disabled={busy} onClick={() => (s.active ? confirm(`Deactivate ${s.name}? They are signed out at once and cannot sign in until reactivated.`) : true) && patch(s, { active: !s.active })} className="link-line min-h-11 text-accent">
                      {s.active ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}

      <section aria-labelledby="invite-heading" className="mt-12 border-t border-line pt-8">
        <h2 id="invite-heading" className="text-2xl">Add a staff member</h2>
        <form onSubmit={onInvite} className="mt-6 grid max-w-3xl gap-5 sm:grid-cols-2">
          <div><label htmlFor="invite-name" className="mb-1.5 block text-sm">Name</label><input id="invite-name" required maxLength={100} value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} className="field" /></div>
          <div><label htmlFor="invite-email" className="mb-1.5 block text-sm">Work email</label><input id="invite-email" type="email" required value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} className="field" /></div>
          <div className="sm:col-span-2">
            <label htmlFor="invite-role" className="mb-1.5 block text-sm">Role</label>
            <select id="invite-role" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })} className="field max-w-xs">
              {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
            </select>
            <p className="mt-1.5 text-xs text-muted">{roleHelp[invite.role]}</p>
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary justify-self-start disabled:opacity-60">Create account</button>
        </form>
      </section>
    </AdminPage>
  )
}
