import { LogOut, Menu, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { Field, FormFailure } from '../components/Form'
import { Logo } from '../components/Logo'
import { Seo } from '../components/Seo'
import { fieldAria } from '../lib/forms'
import { roleLabels } from '../lib/requests'
import type { Permission } from '../lib/permissions'
import { api } from '../services/api'
import { setOnExpired, type StaffUser } from './api'
import { can, SessionContext, useAction, useSession } from './lib'
import { Spinner } from './ui'

const Overview = lazy(() => import('./pages/Overview'))
const Vehicles = lazy(() => import('./pages/Vehicles'))
const VehicleEdit = lazy(() => import('./pages/VehicleEdit'))
const Appointments = lazy(() => import('./pages/Appointments'))
const Inquiries = lazy(() => import('./pages/Inquiries'))
const Builds = lazy(() => import('./pages/Builds'))
const BuildDetail = lazy(() => import('./pages/BuildDetail'))
const Customers = lazy(() => import('./pages/Customers'))
const CustomerDetail = lazy(() => import('./pages/CustomerDetail'))
const Staff = lazy(() => import('./pages/Staff'))
const Content = lazy(() => import('./pages/Content'))
const Services = lazy(() => import('./pages/Services'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Audit = lazy(() => import('./pages/Audit'))
const Account = lazy(() => import('./pages/Account'))

const nav: { to: string; label: string; perm: Permission }[] = [
  { to: '/admin', label: 'Overview', perm: 'overview' },
  { to: '/admin/appointments', label: 'Bookings', perm: 'appointments' },
  { to: '/admin/inquiries', label: 'Inquiries', perm: 'crm' },
  { to: '/admin/custom-builds', label: 'Custom builds', perm: 'customizations' },
  { to: '/admin/customers', label: 'Customers', perm: 'crm' },
  { to: '/admin/vehicles', label: 'Inventory', perm: 'inventory' },
  { to: '/admin/services', label: 'Services', perm: 'content' },
  { to: '/admin/content', label: 'Site content', perm: 'content' },
  { to: '/admin/staff', label: 'Staff', perm: 'staff' },
  { to: '/admin/notifications', label: 'Email outbox', perm: 'notifications' },
  { to: '/admin/audit', label: 'Audit log', perm: 'audit' },
]

/** The staff area: its own layout, sign-in, and the management pages for each role. */
export default function AdminApp() {
  const [user, setUser] = useState<StaffUser | null>()
  useEffect(() => {
    setOnExpired(() => setUser(null))
    api<StaffUser>('/auth/me').then((r) => setUser(r.data), () => setUser(null))
  }, [])
  const { pathname } = useLocation()
  if (pathname.startsWith('/admin/set-password')) return <SetPassword />
  if (pathname.startsWith('/admin/forgot')) return <Forgot />
  if (user === undefined) return <Centered><Spinner label="Checking your session" /></Centered>
  return (
    <SessionContext value={{ user, setUser }}>
      {user ? <Shell /> : <Login />}
    </SessionContext>
  )
}

function Shell() {
  const { user, setUser } = useSession()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const signOut = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
  }
  const links = nav.filter((n) => can(user, n.perm))
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#admin-main" className="sr-only z-50 bg-accent px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <header className="flex items-center justify-between border-b border-line px-5 py-3 lg:hidden">
        <Link to="/admin"><Logo /></Link>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="admin-nav" aria-label={open ? 'Close menu' : 'Open menu'} className="grid size-11 place-items-center">
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </header>
      <aside id="admin-nav" className={`${open ? 'block' : 'hidden'} border-b border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-r`}>
        <div className="hidden px-6 pb-4 pt-6 lg:block"><Link to="/admin"><Logo /></Link></div>
        <nav aria-label="Admin" className="px-3 py-3">
          <ul>
            {links.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end={n.to === '/admin'} onClick={() => setOpen(false)} className={({ isActive }) => `flex min-h-11 items-center px-3 text-sm ${isActive ? 'bg-surface-2 text-fg shadow-[inset_2px_0_0_var(--color-accent)]' : 'text-muted hover:text-fg'}`}>{n.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-line px-6 py-4 text-sm">
          <p className="truncate">{user!.name}</p>
          <p className="text-xs text-muted">{roleLabels[user!.role]}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            <Link to="/admin/account" className="link-line inline-flex min-h-11 items-center text-muted hover:text-fg">Account</Link>
            <Link to="/" className="link-line inline-flex min-h-11 items-center text-muted hover:text-fg">View site</Link>
            <button type="button" onClick={signOut} className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-fg"><LogOut className="size-4" aria-hidden /> Sign out</button>
          </div>
        </div>
      </aside>
      <main id="admin-main" tabIndex={-1} className="min-w-0 px-5 py-8 outline-none md:px-10">
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<Spinner />}>
          <Routes>
            <Route index element={<Overview />} />
            <Route path="appointments" element={<Guard perm="appointments"><Appointments /></Guard>} />
            <Route path="inquiries" element={<Guard perm="crm"><Inquiries /></Guard>} />
            <Route path="custom-builds" element={<Guard perm="customizations"><Builds /></Guard>} />
            <Route path="custom-builds/:id" element={<Guard perm="customizations"><BuildDetail /></Guard>} />
            <Route path="customers" element={<Guard perm="crm"><Customers /></Guard>} />
            <Route path="customers/:id" element={<Guard perm="crm"><CustomerDetail /></Guard>} />
            <Route path="vehicles" element={<Guard perm="inventory"><Vehicles /></Guard>} />
            <Route path="vehicles/new" element={<Guard perm="inventory"><VehicleEdit /></Guard>} />
            <Route path="vehicles/:id" element={<Guard perm="inventory"><VehicleEdit /></Guard>} />
            <Route path="services" element={<Guard perm="content"><Services /></Guard>} />
            <Route path="content" element={<Guard perm="content"><Content /></Guard>} />
            <Route path="staff" element={<Guard perm="staff"><Staff /></Guard>} />
            <Route path="notifications" element={<Guard perm="notifications"><Notifications /></Guard>} />
            <Route path="audit" element={<Guard perm="audit"><Audit /></Guard>} />
            <Route path="account" element={<Account />} />
            <Route path="*" element={<NotThere text="This admin page does not exist." />} />
          </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}

function Guard({ perm, children }: { perm: Permission; children: ReactNode }) {
  const { user } = useSession()
  return can(user, perm) ? children : <NotThere text="Your role does not include this area. Ask a super administrator if you need it." />
}

function NotThere({ text }: { text: string }) {
  return (
    <>
      <Seo title="Not available · Admin" description="Carbon Customs staff area." noindex />
      <h1 className="text-4xl">Not available</h1>
      <p className="mt-4 text-muted">{text} <Link to="/admin" className="text-link">Back to the overview</Link></p>
    </>
  )
}

function Centered({ children }: { children: ReactNode }) {
  return <main className="grid min-h-dvh place-items-center px-5 py-10"><div className="w-full max-w-md">{children}</div></main>
}

function Login() {
  const { setUser } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { run, busy, error } = useAction()
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => setUser((await api<StaffUser>('/auth/login', { method: 'POST', json: { email, password } })).data))
  }
  return (
    <Centered>
      <Seo title="Staff sign in" description="Carbon Customs staff area." noindex />
      <Logo />
      <h1 className="mt-8 text-4xl">Staff sign in</h1>
      <form onSubmit={onSubmit} className="mt-8 grid gap-5 border border-line bg-surface p-6">
        <Field id="login-email" label="Email">
          <input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        </Field>
        <Field id="login-password" label="Password">
          <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
        </Field>
        <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
        <FormFailure message={error} />
      </form>
      <p className="mt-6 text-sm text-muted"><Link to="/admin/forgot" className="text-link">Forgot your password?</Link> · <Link to="/" className="text-link">Back to the website</Link></p>
    </Centered>
  )
}

/** Invite and reset links land here; the token stays in the URL fragment, which browsers never send to the server. */
function SetPassword() {
  const navigate = useNavigate()
  const token = new URLSearchParams(window.location.hash.slice(1)).get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const { run, busy, error, setError } = useAction()
  const mismatch = confirm && confirm !== password ? 'The passwords do not match.' : undefined
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (password.length < 12) return setError('Use at least 12 characters.')
    if (mismatch) return setError(mismatch)
    void run(async () => {
      await api('/auth/password/reset', { method: 'POST', json: { token, password } })
      history.replaceState(null, '', '/admin/set-password')
      setDone(true)
    })
  }
  return (
    <Centered>
      <Seo title="Choose a password" description="Carbon Customs staff area." noindex />
      <Logo />
      <h1 className="mt-8 text-4xl">Choose a password</h1>
      {done ? (
        <div role="status" className="mt-8 border border-line bg-surface p-6">
          <p>Your password is set. You can sign in now.</p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => navigate('/admin')}>Sign in</button>
        </div>
      ) : !token ? (
        <p className="mt-6 text-muted">This page needs the link from your invitation or reset email. <Link to="/admin/forgot" className="text-link">Request a new link</Link></p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 grid gap-5 border border-line bg-surface p-6">
          <Field id="new-password" label="New password" hint="At least 12 characters. A short sentence is easy to remember and hard to guess.">
            <input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
          </Field>
          <Field id="confirm-password" label="Repeat the password" error={mismatch}>
            <input id="confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} {...fieldAria('confirm-password', mismatch)} className="field" />
          </Field>
          <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-60">{busy ? 'Saving…' : 'Set password'}</button>
          <FormFailure message={error} />
        </form>
      )}
    </Centered>
  )
}

function Forgot() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const { run, busy, error } = useAction()
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => setMessage((await api<{ message: string }>('/auth/password/forgot', { method: 'POST', json: { email } })).data.message))
  }
  return (
    <Centered>
      <Seo title="Reset your password" description="Carbon Customs staff area." noindex />
      <Logo />
      <h1 className="mt-8 text-4xl">Reset your password</h1>
      {message ? <p role="status" className="mt-8 border border-line bg-surface p-6">{message}</p> : (
        <form onSubmit={onSubmit} className="mt-8 grid gap-5 border border-line bg-surface p-6">
          <Field id="forgot-email" label="Your staff email">
            <input id="forgot-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
          </Field>
          <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-60">{busy ? 'Sending…' : 'Send reset link'}</button>
          <FormFailure message={error} />
        </form>
      )}
      <p className="mt-6 text-sm"><Link to="/admin" className="text-link">Back to sign in</Link></p>
    </Centered>
  )
}
