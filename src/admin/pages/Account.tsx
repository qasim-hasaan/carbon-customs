import { useState, type FormEvent } from 'react'
import { roleLabels } from '../../lib/requests'
import { send } from '../api'
import { useAction, useSession } from '../lib'
import { AdminPage, ErrorNote } from '../ui'

export default function Account() {
  const { user } = useSession()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [done, setDone] = useState(false)
  const { run, busy, error, setError } = useAction()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (next.length < 12) return setError('Use at least 12 characters for the new password.')
    void run(async () => { await send('POST', '/auth/password/change', { current, next }); setDone(true); setCurrent(''); setNext('') })
  }
  return (
    <AdminPage title="Your account">
      <p className="text-sm">{user!.name} · {user!.email} · {roleLabels[user!.role]}</p>
      <form onSubmit={submit} className="mt-8 grid max-w-md gap-5">
        <h2 className="text-2xl">Change password</h2>
        <div><label htmlFor="current" className="mb-1.5 block text-sm">Current password</label><input id="current" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className="field" /></div>
        <div><label htmlFor="next" className="mb-1.5 block text-sm">New password</label><input id="next" type="password" autoComplete="new-password" required minLength={12} value={next} onChange={(e) => setNext(e.target.value)} className="field" /><p className="mt-1.5 text-xs text-muted">At least 12 characters. Changing it signs out your other sessions.</p></div>
        <button type="submit" disabled={busy} className="btn btn-primary justify-self-start disabled:opacity-60">{busy ? 'Saving…' : 'Change password'}</button>
        {done && <p role="status" className="text-sm text-muted">Password changed.</p>}
        {error && <ErrorNote error={error} />}
      </form>
    </AdminPage>
  )
}
