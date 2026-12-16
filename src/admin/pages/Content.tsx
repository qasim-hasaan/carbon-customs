import { Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { weekdayNames, weekOrder, type WorkshopSettings } from '../../lib/booking'
import type { Announcement, FaqGroup } from '../../services/contentService'
import { get, send } from '../api'
import { can, useAction, useSession } from '../lib'
import { AdminPage, ErrorNote, Spinner } from '../ui'

interface AllContent { faq: FaqGroup[]; announcement: Announcement; workshop: WorkshopSettings }

export default function Content() {
  const { user } = useSession()
  const content = useAsync(() => get<AllContent>('/admin/content'), [])
  if (content.error) return <AdminPage title="Site content"><ErrorNote error={content.error} /></AdminPage>
  if (!content.data) return <AdminPage title="Site content"><Spinner /></AdminPage>
  return (
    <AdminPage title="Site content">
      <p className="-mt-2 mb-8 max-w-2xl text-sm text-muted">Changes show on the website within a minute. The concept-site notices are part of the page layout and cannot be removed here.</p>
      <AnnouncementForm initial={content.data.announcement} />
      {can(user, 'settings') && <WorkshopForm initial={content.data.workshop} />}
      <FaqForm initial={content.data.faq} />
    </AdminPage>
  )
}

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="mb-12 border-t border-line pt-8 first:border-t-0 first:pt-0">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">{text}</p>
      <div className="mt-6">{children}</div>
    </section>
  )
}

/** Saves one content key and reports the result next to the button. */
function useSave(key: string) {
  const { run, busy, error } = useAction()
  const [saved, setSaved] = useState(false)
  const save = (value: unknown) => run(async () => { setSaved(false); await send('PUT', `/admin/content/${key}`, value); setSaved(true) })
  const footer = (
    <div className="mt-6 flex flex-wrap items-center gap-4">
      <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-60">{busy ? 'Saving…' : 'Save'}</button>
      {saved && <p role="status" className="text-sm text-muted">Saved.</p>}
      {error && <ErrorNote error={error} />}
    </div>
  )
  return { save, footer }
}

function AnnouncementForm({ initial }: { initial: Announcement }) {
  const [a, setA] = useState(initial)
  const { save, footer } = useSave('announcement')
  const submit = (e: FormEvent) => { e.preventDefault(); void save(a) }
  return (
    <Section title="Announcement banner" text="One line above the header on every page, for holiday hours or an event. Links must point to a page on this site, like /book.">
      <form onSubmit={submit} className="grid max-w-3xl gap-5 sm:grid-cols-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" checked={a.active} onChange={(e) => setA({ ...a, active: e.target.checked })} className="size-5 accent-[var(--color-accent)]" /> Show the banner
        </label>
        <div className="sm:col-span-2"><label htmlFor="ann-text" className="mb-1.5 block text-sm">Text</label><input id="ann-text" maxLength={200} value={a.text} onChange={(e) => setA({ ...a, text: e.target.value })} className="field" /></div>
        <div><label htmlFor="ann-label" className="mb-1.5 block text-sm">Link text (optional)</label><input id="ann-label" maxLength={40} value={a.linkLabel} onChange={(e) => setA({ ...a, linkLabel: e.target.value })} className="field" /></div>
        <div><label htmlFor="ann-link" className="mb-1.5 block text-sm">Link to (optional)</label><input id="ann-link" maxLength={200} value={a.linkTo} onChange={(e) => setA({ ...a, linkTo: e.target.value })} placeholder="/book" className="field" /></div>
        <div className="sm:col-span-2">{footer}</div>
      </form>
    </Section>
  )
}

function WorkshopForm({ initial }: { initial: WorkshopSettings }) {
  const [w, setW] = useState(initial)
  const [closed, setClosed] = useState(initial.closedDates.join('\n'))
  const { save, footer } = useSave('workshop')
  const submit = (e: FormEvent) => { e.preventDefault(); void save({ ...w, closedDates: closed.split(/\s+/).filter(Boolean) }) }
  const num = (k: 'capacity' | 'leadDays' | 'horizonDays', label: string, hint: string) => (
    <div><label htmlFor={`w-${k}`} className="mb-1.5 block text-sm">{label}</label><input id={`w-${k}`} inputMode="numeric" value={w[k]} onChange={(e) => setW({ ...w, [k]: Number(e.target.value.replace(/\D/g, '')) })} className="field" /><p className="mt-1.5 text-xs text-muted">{hint}</p></div>
  )
  return (
    <Section title="Workshop hours and booking" text="These set the opening hours shown on the site and the times customers can book. Existing bookings are not moved.">
      <form onSubmit={submit} className="grid max-w-4xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {num('capacity', 'Bays per time slot', 'Vehicles that can be dropped off at once.')}
        <div>
          <label htmlFor="w-slot" className="mb-1.5 block text-sm">Slot length</label>
          <select id="w-slot" value={w.slotMinutes} onChange={(e) => setW({ ...w, slotMinutes: Number(e.target.value) })} className="field">
            {[30, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutes</option>)}
          </select>
        </div>
        {num('leadDays', 'Earliest booking (days ahead)', '1 means from tomorrow.')}
        {num('horizonDays', 'Latest booking (days ahead)', 'How far ahead customers can book.')}
        <div className="sm:col-span-2"><label htmlFor="w-tz" className="mb-1.5 block text-sm">Time zone</label><input id="w-tz" value={w.timezone} onChange={(e) => setW({ ...w, timezone: e.target.value })} className="field" /><p className="mt-1.5 text-xs text-muted">IANA name, like America/Phoenix.</p></div>
        <fieldset className="sm:col-span-2 lg:col-span-4">
          <legend className="mb-3 text-sm">Opening hours</legend>
          <ul className="divide-y divide-line border-y border-line">
            {weekOrder.map((d) => {
              const h = w.hours[d]
              return (
                <li key={d} className="grid grid-cols-[7rem_auto_1fr] items-center gap-4 py-2 text-sm">
                  <span>{weekdayNames[d]}</span>
                  <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={Boolean(h)} onChange={(e) => setW({ ...w, hours: { ...w.hours, [d]: e.target.checked ? { open: '09:00', close: '17:00' } : null } })} className="size-5 accent-[var(--color-accent)]" />Open</label>
                  {h ? (
                    <span className="flex items-center gap-2">
                      <input type="time" aria-label={`${weekdayNames[d]} opens`} value={h.open} onChange={(e) => setW({ ...w, hours: { ...w.hours, [d]: { ...h, open: e.target.value } } })} className="field w-32 [color-scheme:dark]" />
                      to
                      <input type="time" aria-label={`${weekdayNames[d]} closes`} value={h.close} onChange={(e) => setW({ ...w, hours: { ...w.hours, [d]: { ...h, close: e.target.value } } })} className="field w-32 [color-scheme:dark]" />
                    </span>
                  ) : <span className="text-muted">Closed</span>}
                </li>
              )
            })}
          </ul>
        </fieldset>
        <div className="sm:col-span-2"><label htmlFor="w-closed" className="mb-1.5 block text-sm">Closed dates</label><textarea id="w-closed" rows={4} value={closed} onChange={(e) => setClosed(e.target.value)} placeholder="2026-12-25" className="field resize-y font-mono text-xs" /><p className="mt-1.5 text-xs text-muted">One date per line, YYYY-MM-DD.</p></div>
        <div className="sm:col-span-2 lg:col-span-4">{footer}</div>
      </form>
    </Section>
  )
}

function FaqForm({ initial }: { initial: FaqGroup[] }) {
  const [groups, setGroups] = useState(initial)
  const { save, footer } = useSave('faq')
  const submit = (e: FormEvent) => { e.preventDefault(); void save(groups) }
  const setItem = (g: number, i: number, k: 'q' | 'a', value: string) =>
    setGroups(groups.map((gr, gi) => (gi !== g ? gr : { ...gr, items: gr.items.map((it, ii) => (ii === i ? { ...it, [k]: value } : it)) })))
  return (
    <Section title="FAQ" text="Questions on the FAQ page, grouped by topic. The Services page shows the first questions of the workshop and customization groups.">
      <form onSubmit={submit} className="grid max-w-4xl gap-8">
        {groups.map((g, gi) => (
          <fieldset key={g.id} className="border-l border-line pl-5">
            <legend className="mb-3 font-display text-xl font-semibold uppercase">{g.title}</legend>
            <ol className="grid gap-5">
              {g.items.map((it, ii) => (
                <li key={ii} className="grid gap-2">
                  <div className="flex items-end gap-2">
                    <div className="flex-1"><label htmlFor={`q-${gi}-${ii}`} className="mb-1.5 block text-xs text-muted">Question {ii + 1}</label><input id={`q-${gi}-${ii}`} value={it.q} maxLength={300} onChange={(e) => setItem(gi, ii, 'q', e.target.value)} className="field" /></div>
                    <button type="button" aria-label={`Remove question ${ii + 1} from ${g.title}`} onClick={() => setGroups(groups.map((gr, x) => (x === gi ? { ...gr, items: gr.items.filter((_, y) => y !== ii) } : gr)))} className="grid size-11 place-items-center text-muted hover:text-fg"><Trash2 className="size-4" aria-hidden /></button>
                  </div>
                  <label htmlFor={`a-${gi}-${ii}`} className="sr-only">Answer {ii + 1}</label>
                  <textarea id={`a-${gi}-${ii}`} rows={2} value={it.a} maxLength={2000} onChange={(e) => setItem(gi, ii, 'a', e.target.value)} className="field resize-y" />
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setGroups(groups.map((gr, x) => (x === gi ? { ...gr, items: [...gr.items, { q: '', a: '' }] } : gr)))} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-accent"><Plus className="size-4" aria-hidden /> Add a question</button>
          </fieldset>
        ))}
        {footer}
      </form>
    </Section>
  )
}
