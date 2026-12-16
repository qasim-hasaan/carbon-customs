import { ArrowDown, ArrowUp, Trash2, Upload } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAsync } from '../../hooks/useAsync'
import { availabilityLabel, vehicleTitle } from '../../lib/format'
import { segmentOptions } from '../../lib/vehicleQuery'
import { ApiError } from '../../services/api'
import { acceptImages, compressImage } from '../../services/upload'
import type { Vehicle } from '../../types'
import { call, get, send } from '../api'
import { useAction } from '../lib'
import { AdminPage, ErrorNote, Spinner } from '../ui'

const blank = {
  make: '', model: '', trim: '', year: String(new Date().getFullYear()), category: 'car', segment: 'sports', condition: 'used', mileageKm: '0', price: '',
  negotiable: false, availability: 'available', featured: false, engine: '', powerHp: '', torqueNm: '', transmission: '', drivetrain: '', fuel: 'Gasoline',
  bodyStyle: '', exteriorColor: '', interiorColor: '', acceleration: '', description: '', features: '',
}
type Form = typeof blank

const toForm = (v: Vehicle): Form => ({
  make: v.make, model: v.model, trim: v.trim ?? '', year: String(v.year), category: v.category, segment: v.segment, condition: v.condition ?? 'used',
  mileageKm: String(v.mileageKm), price: String(v.pricing.price), negotiable: v.pricing.negotiable, availability: v.availability, featured: v.featured,
  engine: v.specs.engine, powerHp: String(v.specs.powerHp), torqueNm: String(v.specs.torqueNm), transmission: v.specs.transmission, drivetrain: v.specs.drivetrain,
  fuel: v.specs.fuel, bodyStyle: v.specs.bodyStyle, exteriorColor: v.specs.exteriorColor, interiorColor: v.specs.interiorColor ?? '',
  acceleration: v.specs.acceleration == null ? '' : String(v.specs.acceleration), description: v.description, features: v.features.join('\n'),
})

const toInput = (f: Form) => ({
  ...f,
  trim: f.trim || null, interiorColor: f.interiorColor || null, acceleration: f.acceleration ? Number(f.acceleration) : null,
  features: f.features.split('\n').map((s) => s.trim()).filter(Boolean),
})

export default function VehicleEdit() {
  const { id } = useParams()
  const isNew = !id
  const vehicle = useAsync(() => (id ? get<Vehicle>(`/admin/vehicles/${id}`) : Promise.resolve(undefined)), [id])
  if (vehicle.error) return <AdminPage title="Vehicle"><ErrorNote error={vehicle.error} /></AdminPage>
  if (!isNew && !vehicle.data) return <AdminPage title="Vehicle"><Spinner /></AdminPage>
  return <Editor key={id ?? 'new'} initial={vehicle.data} />
}

function Editor({ initial }: { initial?: Vehicle }) {
  const navigate = useNavigate()
  const [v, setV] = useState(initial)
  const [form, setForm] = useState<Form>(initial ? toForm(initial) : blank)
  const [fields, setFields] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)
  const { run, busy, error } = useAction()
  const set = <K extends keyof Form>(k: K, value: Form[K]) => { setForm({ ...form, [k]: value }); setSaved(false) }

  const save = (e: FormEvent) => {
    e.preventDefault()
    setFields({})
    void run(async () => {
      try {
        const result = v ? await send<Vehicle>('PUT', `/admin/vehicles/${v.id}`, toInput(form)) : await send<Vehicle>('POST', '/admin/vehicles', toInput(form))
        setSaved(true)
        if (!v) navigate(`/admin/vehicles/${result.id}`, { replace: true })
        else setV(result)
      } catch (err) {
        if (err instanceof ApiError && err.fields) {
          setFields(err.fields)
          document.getElementById(`v-${Object.keys(err.fields)[0]}`)?.focus()
        }
        throw err
      }
    })
  }
  const archive = (yes: boolean) => {
    if (yes && !confirm('Archive this vehicle? It disappears from the website but stays in the admin, and you can restore it.')) return
    void run(async () => setV(await send<Vehicle>('POST', `/admin/vehicles/${v!.id}/${yes ? 'archive' : 'restore'}`)))
  }

  const input = (k: keyof Form, label: string, props: Record<string, unknown> = {}) => (
    <Labelled k={k} label={label} error={fields[k]}>
      <input id={`v-${k}`} value={form[k] as string} onChange={(e) => set(k, e.target.value as never)} aria-invalid={fields[k] ? true : undefined} aria-describedby={fields[k] ? `v-${k}-error` : undefined} className="field" {...props} />
    </Labelled>
  )
  const select = (k: keyof Form, label: string, options: readonly { value: string; label: string }[]) => (
    <Labelled k={k} label={label} error={fields[k]}>
      <select id={`v-${k}`} value={form[k] as string} onChange={(e) => set(k, e.target.value as never)} className="field">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Labelled>
  )

  return (
    <AdminPage title={v ? vehicleTitle(v) : 'Add a vehicle'} actions={<>
      {v && !v.archived && <Link to={`/showroom/${v.id}`} className="btn btn-secondary">View on site</Link>}
      <Link to="/admin/vehicles" className="btn btn-secondary">All vehicles</Link>
    </>}>
      {v?.archived && <p className="mb-6 border border-line-strong px-4 py-3 text-sm">This vehicle is archived and not shown on the website.</p>}
      <form onSubmit={save} noValidate className="grid gap-10">
        <Group title="Listing">
          {input('make', 'Make *', { required: true, maxLength: 60 })}
          {input('model', 'Model *', { required: true, maxLength: 60 })}
          {input('trim', 'Trim', { maxLength: 80 })}
          {input('year', 'Year *', { inputMode: 'numeric', required: true })}
          {select('category', 'Category', [{ value: 'car', label: 'Car' }, { value: 'motorcycle', label: 'Motorcycle' }])}
          {select('segment', 'Showroom section', segmentOptions.filter((o) => o.value !== 'all'))}
          {select('condition', 'Condition', [{ value: 'used', label: 'Pre-owned' }, { value: 'new', label: 'New' }])}
          {input('mileageKm', 'Mileage (km) *', { inputMode: 'numeric', required: true })}
          {input('price', 'Price (USD) *', { inputMode: 'numeric', required: true })}
          {select('availability', 'Availability', Object.entries(availabilityLabel).map(([value, label]) => ({ value, label })))}
          <Check label="Price negotiable" checked={form.negotiable} onChange={(b) => set('negotiable', b)} />
          <Check label="Featured on the home page" checked={form.featured} onChange={(b) => set('featured', b)} />
        </Group>
        <Group title="Specifications">
          {input('engine', 'Engine *', { required: true, maxLength: 120 })}
          {input('powerHp', 'Power (hp) *', { inputMode: 'numeric', required: true })}
          {input('torqueNm', 'Torque (Nm) *', { inputMode: 'numeric', required: true })}
          {input('transmission', 'Transmission *', { required: true, maxLength: 120 })}
          {input('drivetrain', 'Drivetrain *', { required: true, maxLength: 120 })}
          {select('fuel', 'Fuel', ['Gasoline', 'Diesel', 'Hybrid', 'Electric'].map((f) => ({ value: f, label: f })))}
          {input('bodyStyle', 'Body style *', { required: true, maxLength: 60 })}
          {input('exteriorColor', 'Exterior color *', { required: true, maxLength: 80 })}
          {input('interiorColor', 'Interior', { maxLength: 120 })}
          {input('acceleration', '0–60 mph (seconds)', { inputMode: 'decimal' })}
        </Group>
        <Group title="Description">
          <Labelled k="description" label="Description *" error={fields.description} wide>
            <textarea id="v-description" rows={6} maxLength={4000} value={form.description} onChange={(e) => set('description', e.target.value)} className="field resize-y" />
          </Labelled>
          <Labelled k="features" label="Features, one per line" error={fields.features} wide>
            <textarea id="v-features" rows={6} value={form.features} onChange={(e) => set('features', e.target.value)} className="field resize-y" />
          </Labelled>
        </Group>
        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
          <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-60">{busy ? 'Saving…' : v ? 'Save changes' : 'Create listing'}</button>
          {saved && <p role="status" className="text-sm text-muted">Saved. The website shows the change within a minute.</p>}
          {v && <button type="button" disabled={busy} onClick={() => archive(!v.archived)} className="btn btn-secondary ml-auto disabled:opacity-60">{v.archived ? 'Restore to website' : 'Archive'}</button>}
        </div>
        {error && <ErrorNote error={error} />}
      </form>
      {v && <Photos v={v} onChange={setV} />}
    </AdminPage>
  )
}

function Photos({ v, onChange }: { v: Vehicle; onChange: (v: Vehicle) => void }) {
  const photos = v.photos ?? []
  const { run, busy, error } = useAction()
  const upload = (files: FileList | null) => {
    if (!files?.length) return
    void run(async () => {
      let latest = v
      for (const file of files) {
        const { blob, width, height } = await compressImage(file)
        const form = new FormData()
        form.set('file', blob, `${file.name.replace(/\.\w+$/, '')}.${blob.type.split('/')[1]}`)
        form.set('alt', 'photo')
        form.set('width', String(width))
        form.set('height', String(height))
        latest = (await call<Vehicle>(`/admin/vehicles/${v.id}/photos`, { method: 'POST', body: form })).data
        onChange(latest)
      }
    })
  }
  const move = (i: number, by: number) => {
    const ids = photos.map((p) => p.id!)
    ;[ids[i], ids[i + by]] = [ids[i + by], ids[i]]
    void run(async () => onChange(await send<Vehicle>('PUT', `/admin/vehicles/${v.id}/photos/order`, { ids })))
  }
  return (
    <section aria-labelledby="photos-heading" className="mt-12 border-t border-line pt-8">
      <h2 id="photos-heading" className="text-2xl">Photos</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        {photos.length ? 'The first photo is the cover. Photos are resized in your browser before upload.' : 'No photos uploaded: the website shows representative photos of the model, labelled as such. Uploaded photos replace them.'}
      </p>
      {photos.length > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.id} className="border border-line">
              <img src={p.src} alt={p.view} width={p.width} height={p.height} loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <div className="grid gap-2 p-3">
                <label htmlFor={`alt-${p.id}`} className="text-xs text-muted">What the photo shows (alt text)</label>
                <input id={`alt-${p.id}`} defaultValue={p.view} maxLength={200} className="field"
                  onBlur={(e) => e.target.value !== p.view && run(async () => onChange(await send<Vehicle>('PATCH', `/admin/vehicles/${v.id}/photos/${p.id}`, { alt: e.target.value })))} />
                <div className="flex gap-1">
                  <IconButton label={`Move photo ${i + 1} earlier`} disabled={busy || i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" aria-hidden /></IconButton>
                  <IconButton label={`Move photo ${i + 1} later`} disabled={busy || i === photos.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" aria-hidden /></IconButton>
                  <IconButton label={`Delete photo ${i + 1}`} disabled={busy} onClick={() => confirm('Delete this photo?') && run(async () => onChange(await send<Vehicle>('DELETE', `/admin/vehicles/${v.id}/photos/${p.id}`)))}><Trash2 className="size-4" aria-hidden /></IconButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className={`btn btn-secondary mt-6 cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${busy ? 'pointer-events-none opacity-60' : ''}`}>
        <Upload className="size-4" aria-hidden /> {busy ? 'Working…' : 'Upload photos'}
        <input type="file" accept={acceptImages} multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
      </label>
      {error && <ErrorNote error={error} />}
    </section>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <legend className="mb-4 font-display text-2xl font-semibold uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}

function Labelled({ k, label, error, wide, children }: { k: string; label: string; error?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2 xl:col-span-3' : ''}>
      <label htmlFor={`v-${k}`} className="mb-1.5 block text-sm">{label}</label>
      {children}
      {error && <p id={`v-${k}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  )
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (b: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 accent-[var(--color-accent)]" />{label}
    </label>
  )
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className="grid size-11 place-items-center border border-line text-muted hover:border-fg hover:text-fg disabled:opacity-30">{children}</button>
}
