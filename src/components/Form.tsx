import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { siteConfig } from '../config/site'

/** What happens to what is sent, said before the first field (the business is a concept). */
export function FormNotice() {
  return (
    <p className="border border-line-strong bg-bg px-4 py-3 text-sm leading-relaxed text-muted">
      <span className="font-medium text-fg">Concept site. </span>{siteConfig.formNotice} See the <Link to="/privacy" className="text-link">privacy policy</Link> for how it is kept.
    </p>
  )
}

/** Label, control, hint and error for one form field. The control's id must be `id`; errors are announced through aria-describedby. */
export function Field({ id, label, error, hint, wide, children }: { id: string; label: string; error?: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1.5 block text-sm">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  )
}

/** A group of checkboxes or radio buttons with its own legend and error. */
export function Choices({ legend, error, id, children }: { legend: string; error?: string; id: string; children: ReactNode }) {
  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={error ? `${id}-error` : undefined} className="outline-none">
      <legend className="mb-3 text-sm">{legend}</legend>
      {children}
      {error && <p id={`${id}-error`} className="mt-2 text-sm text-danger">{error}</p>}
    </fieldset>
  )
}

/** Shown when a submission fails, with the server's (safe) explanation. */
export function FormFailure({ message }: { message: string }) {
  return message ? <p role="alert" className="mt-6 border border-danger/50 px-4 py-3 text-sm text-danger">{message}</p> : null
}

/** Label/value rows, for receipts and summaries; empty values are left out. */
export function Summary({ rows }: { rows: [string, string | undefined][] }) {
  return (
    <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-3"><dt className="text-muted">{k}</dt><dd className="whitespace-pre-line break-words">{v}</dd></div>
      ))}
    </dl>
  )
}

/** One titled section of a long form, ruled off from the one before. */
export function Step({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <div className={`grid gap-6 md:grid-cols-[12rem_1fr] ${first ? '' : 'border-t border-line pt-8'}`}>
      <h2 className="text-2xl md:text-3xl">{title}</h2>
      <div>{children}</div>
    </div>
  )
}
