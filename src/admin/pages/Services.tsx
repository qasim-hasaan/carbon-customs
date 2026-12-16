import { useState, type FormEvent } from 'react'
import { useAsync } from '../../hooks/useAsync'
import type { WorkshopService } from '../../types'
import { get, send } from '../api'
import { td, useAction } from '../lib'
import { AdminPage, Badge, ErrorNote, Spinner, Table } from '../ui'

type Service = WorkshopService & { active: boolean; position: number }
const blank = { name: '', category: 'service', summary: '', benefits: '', includes: '', appliesTo: ['car', 'motorcycle'], active: true, position: 100 }
const categories = [{ value: 'service', label: 'Service and repair' }, { value: 'performance', label: 'Performance' }, { value: 'styling', label: 'Styling and protection' }]

export default function Services() {
  const services = useAsync(() => get<Service[]>('/admin/services'), [], { keepPrevious: true })
  const [editing, setEditing] = useState<Service | 'new'>()
  return (
    <AdminPage title="Services" actions={<button type="button" onClick={() => setEditing('new')} className="btn btn-primary">Add a service</button>}>
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-muted">Services listed on the Services page and offered in the booking form. Hide a service to stop new bookings for it; existing bookings keep it.</p>
      {editing && <Editor key={editing === 'new' ? 'new' : editing.id} service={editing === 'new' ? undefined : editing} onDone={() => { setEditing(undefined); services.reload() }} />}
      {services.error && !services.data ? <ErrorNote error={services.error} /> : !services.data ? <Spinner /> : (
        <Table head={['Order', 'Service', 'Category', 'Shown', '']}>
          {services.data.map((s) => (
            <tr key={s.id}>
              <td className={`${td} tabular-nums`}>{s.position}</td>
              <td className={td}>{s.name}<br /><span className="text-muted">{s.summary.slice(0, 120)}{s.summary.length > 120 && '…'}</span></td>
              <td className={td}>{categories.find((c) => c.value === s.category)?.label}</td>
              <td className={td}><Badge attention={!s.active}>{s.active ? 'Shown' : 'Hidden'}</Badge></td>
              <td className={td}><button type="button" onClick={() => { setEditing(s); scrollTo({ top: 0 }) }} className="link-line min-h-11 text-accent">Edit<span className="sr-only"> {s.name}</span></button></td>
            </tr>
          ))}
        </Table>
      )}
    </AdminPage>
  )
}

function Editor({ service, onDone }: { service?: Service; onDone: () => void }) {
  const [f, setF] = useState(service ? { ...service, benefits: service.benefits.join('\n'), includes: service.includes.join('\n'), appliesTo: service.appliesTo as string[] } : blank)
  const { run, busy, error } = useAction()
  const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const body = { name: f.name, category: f.category, summary: f.summary, benefits: lines(f.benefits), includes: lines(f.includes), appliesTo: f.appliesTo, active: f.active, position: Number(f.position) || 0 }
    void run(async () => { await (service ? send('PUT', `/admin/services/${service.id}`, body) : send('POST', '/admin/services', body)); onDone() })
  }
  const toggleApplies = (v: string) => setF({ ...f, appliesTo: f.appliesTo.includes(v) ? f.appliesTo.filter((x) => x !== v) : [...f.appliesTo, v] })
  return (
    <form onSubmit={submit} className="mb-10 grid gap-5 border border-line bg-surface p-5 sm:grid-cols-2 md:p-8">
      <h2 className="text-2xl sm:col-span-2">{service ? `Edit ${service.name}` : 'New service'}</h2>
      <div><label htmlFor="s-name" className="mb-1.5 block text-sm">Name</label><input id="s-name" required maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="field" /></div>
      <div>
        <label htmlFor="s-category" className="mb-1.5 block text-sm">Category</label>
        <select id="s-category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as never })} className="field">{categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
      </div>
      <div className="sm:col-span-2"><label htmlFor="s-summary" className="mb-1.5 block text-sm">Summary</label><textarea id="s-summary" required rows={3} maxLength={600} value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} className="field resize-y" /></div>
      <div><label htmlFor="s-benefits" className="mb-1.5 block text-sm">Why it matters (one per line)</label><textarea id="s-benefits" rows={4} value={f.benefits} onChange={(e) => setF({ ...f, benefits: e.target.value })} className="field resize-y" /></div>
      <div><label htmlFor="s-includes" className="mb-1.5 block text-sm">What is included (one per line)</label><textarea id="s-includes" rows={4} value={f.includes} onChange={(e) => setF({ ...f, includes: e.target.value })} className="field resize-y" /></div>
      <fieldset className="flex flex-wrap gap-6">
        <legend className="mb-2 text-sm">For</legend>
        {['car', 'motorcycle'].map((v) => <label key={v} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={f.appliesTo.includes(v)} onChange={() => toggleApplies(v)} className="size-5 accent-[var(--color-accent)]" />{v === 'car' ? 'Cars' : 'Motorcycles'}</label>)}
      </fieldset>
      <div className="flex items-end gap-6">
        <div><label htmlFor="s-position" className="mb-1.5 block text-sm">Order</label><input id="s-position" inputMode="numeric" value={f.position} onChange={(e) => setF({ ...f, position: Number(e.target.value.replace(/\D/g, '')) })} className="field w-24" /></div>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="size-5 accent-[var(--color-accent)]" />Shown on the site</label>
      </div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-60">{busy ? 'Saving…' : 'Save service'}</button>
        <button type="button" onClick={onDone} className="btn btn-secondary">Cancel</button>
      </div>
      {error && <div className="sm:col-span-2"><ErrorNote error={error} /></div>}
    </form>
  )
}
