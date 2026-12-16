import { ChevronLeft, ChevronRight, LoaderCircle, Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Seo } from '../components/Seo'
import { useDirectory, useParam, useSession, type useList } from './lib'

/** Page frame: title, optional actions, and a noindex tag (admin pages never belong in search results). */
export function AdminPage({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <>
      <Seo title={`${title} · Admin`} description="Carbon Customs staff area." noindex />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <h1 className="text-4xl md:text-5xl">{title}</h1>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
      <div className="pt-6">{children}</div>
    </>
  )
}

export function SearchBox({ label = 'Search', placeholder }: { label?: string; placeholder: string }) {
  const [q, setQ] = useParam('q')
  return (
    <div className="min-w-56 flex-1">
      <label htmlFor="admin-search" className="mb-1.5 block text-xs text-muted">{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input id="admin-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="field pl-9" />
      </div>
    </div>
  )
}

export function FilterSelect({ name, label, options, fallback = '' }: { name: string; label: string; options: readonly { value: string; label: string }[]; fallback?: string }) {
  const [value, setValue] = useParam(name, fallback)
  return (
    <div>
      <label htmlFor={`filter-${name}`} className="mb-1.5 block text-xs text-muted">{label}</label>
      <select id={`filter-${name}`} value={value} onChange={(e) => setValue(e.target.value)} className="field">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

export function Filters({ children }: { children: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end gap-4">{children}</div>
}

/** Rows, loading, empty and error states, and paging for a list. */
export function ListView<T>({ state, empty, children }: { state: ReturnType<typeof useList<T>>; empty: string; children: (items: T[]) => ReactNode }) {
  const [, setPage] = useParam('page')
  if (state.error && !state.data) return <ErrorNote error={state.error} />
  if (!state.data) return <Spinner />
  const { items, total, page, pageSize } = state.data
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div aria-busy={state.loading}>
      <p className="mb-3 text-sm text-muted" aria-live="polite">{total} {total === 1 ? 'result' : 'results'}{pages > 1 && ` · page ${page} of ${pages}`}</p>
      {state.error && <ErrorNote error={state.error} />}
      {items.length ? children(items) : <p className="border border-dashed border-line-strong px-6 py-12 text-center text-muted">{empty}</p>}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(String(page - 1))} className="btn btn-secondary disabled:opacity-40"><ChevronLeft className="size-4" aria-hidden /> Previous</button>
          <button type="button" disabled={page >= pages} onClick={() => setPage(String(page + 1))} className="btn btn-secondary disabled:opacity-40">Next <ChevronRight className="size-4" aria-hidden /></button>
        </nav>
      )}
    </div>
  )
}

/** A scrollable table with hairline rows. */
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    // Focusable so keyboard users can scroll it sideways on narrow screens.
    <div tabIndex={0} role="region" aria-label="Table (scrolls sideways on small screens)" className="overflow-x-auto border-y border-line focus-visible:outline-2 focus-visible:outline-accent">
      <table className="w-full min-w-[44rem] text-left text-sm">
        <thead className="text-xs text-muted"><tr>{head.map((h, i) => <th key={i} scope="col" className="px-3 py-2.5 font-normal">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}
export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <p role="status" className="flex items-center gap-3 py-12 text-muted"><LoaderCircle className="size-5 animate-spin" aria-hidden /> {label}…</p>
}

export function ErrorNote({ error }: { error: Error | string }) {
  return <p role="alert" className="my-4 border border-danger/50 px-4 py-3 text-sm text-danger">{typeof error === 'string' ? error : error.message}</p>
}

/** A muted label for a status; bronze only for the ones that need attention. */
export function Badge({ children, attention }: { children: ReactNode; attention?: boolean }) {
  return <span className={`inline-block whitespace-nowrap border px-2 py-0.5 text-xs ${attention ? 'border-accent text-accent' : 'border-line-strong text-muted'}`}>{children}</span>
}

/** Sales and workshop staff can only take a record themselves or leave it unassigned (the server checks this too). */
export function AssignSelect({ id, value, onChange, disabled }: { id: string; value: string | null; onChange: (v: string | null) => void; disabled?: boolean }) {
  const { user } = useSession()
  const directory = useDirectory()
  const restricted = user!.role === 'sales' || user!.role === 'workshop'
  const options = (directory.data ?? []).filter((s) => !restricted || s.id === user!.id || s.id === value)
  return (
    <select id={id} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value || null)} className="field">
      <option value="">Unassigned</option>
      {options.map((s) => <option key={s.id} value={s.id} disabled={restricted && s.id !== user!.id}>{s.name}</option>)}
    </select>
  )
}

/** Copyable one-time link, shown once after an invite or reset. */
export function OneTimeLink({ path, note }: { path: string; note: string }) {
  const url = `${window.location.origin}${path}`
  const [copied, setCopied] = useState(false)
  return (
    <div role="status" className="my-4 border border-accent px-4 py-3 text-sm">
      <p>{note}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input readOnly value={url} aria-label="One-time link" onFocus={(e) => e.target.select()} className="field min-w-0 flex-1 font-mono text-xs" />
        <button type="button" className="btn btn-secondary" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}>{copied ? 'Copied' : 'Copy link'}</button>
      </div>
    </div>
  )
}
