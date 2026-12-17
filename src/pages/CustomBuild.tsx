import { CircleCheck, ImagePlus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Choices, Field, FormFailure, Step, Summary } from '../components/Form'
import { Honeypot } from '../components/Honeypot'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { siteConfig } from '../config/site'
import { addDays, defaultWorkshop, todayIn } from '../lib/booking'
import { budgetOptions, customizationCategories, labelOf } from '../lib/requests'
import { fieldAria, focusFirst, honeypotValue } from '../lib/forms'
import { EMAIL, PHONE } from '../lib/validation'
import { ApiError, newIdempotencyKey } from '../services/api'
import { requestCustomization } from '../services/customizationService'
import type { Receipt } from '../services/inquiryService'
import { acceptImages, compressImage } from '../services/upload'

const MAX_PHOTOS = 5
/** Under the hosting platform's 4.5 MB request limit, with room for the form fields. */
const MAX_TOTAL_BYTES = 4_200_000
const order = ['cb-categories', 'cb-make', 'cb-model', 'cb-year', 'cb-budget', 'cb-description', 'cb-target', 'cb-photos', 'cb-name', 'cb-email', 'cb-phone']
const empty = { make: '', model: '', year: '', budget: '', description: '', targetDate: '', name: '', email: '', phone: '' }
type Values = typeof empty
interface Photo { blob: Blob; url: string; name: string }

function validate(v: Values, categories: string[], photos: Photo[]) {
  const e: Record<string, string> = {}
  if (!categories.length) e['cb-categories'] = 'Choose at least one kind of work.'
  if (!v.make.trim()) e['cb-make'] = 'Enter the make.'
  if (!v.model.trim()) e['cb-model'] = 'Enter the model.'
  if (v.year && !/^(19|20)\d{2}$/.test(v.year)) e['cb-year'] = 'Enter a four-digit year, or leave it blank.'
  if (!v.budget) e['cb-budget'] = 'Choose a budget range.'
  if (v.description.trim().length < 20) e['cb-description'] = 'Describe the build in at least 20 characters.'
  if (photos.reduce((n, p) => n + p.blob.size, 0) > MAX_TOTAL_BYTES) e['cb-photos'] = 'The photos are too large together. Remove one and try again.'
  if (v.name.trim().length < 2) e['cb-name'] = 'Please enter your full name.'
  if (!EMAIL.test(v.email.trim())) e['cb-email'] = 'Please enter a valid email address, like name@example.com.'
  if (v.phone.trim() && !PHONE.test(v.phone.trim())) e['cb-phone'] = 'Please enter a valid phone number, or leave it blank.'
  return e
}

const serverField: Record<string, string> = { categories: 'cb-categories', 'vehicle.make': 'cb-make', 'vehicle.model': 'cb-model', 'vehicle.year': 'cb-year', budget: 'cb-budget', description: 'cb-description', targetDate: 'cb-target', images: 'cb-photos', name: 'cb-name', email: 'cb-email', phone: 'cb-phone' }

export default function CustomBuild() {
  const [params] = useSearchParams()
  const [subject, setSubject] = useState(() => params.get('subject')?.slice(0, 300) ?? '')
  const [categories, setCategories] = useState<string[]>(() => params.getAll('category').filter((c) => customizationCategories.some((o) => o.value === c)))
  const [values, setValues] = useState(empty)
  const [consultation, setConsultation] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [preparing, setPreparing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle')
  const [failure, setFailure] = useState('')
  const [receipt, setReceipt] = useState<Receipt>()
  const [key] = useState(newIdempotencyKey)

  const recheck = (v = values, c = categories, p = photos) => submitted && setErrors(validate(v, c, p))
  const set = (name: keyof Values, value: string) => {
    const next = { ...values, [name]: value }
    setValues(next)
    recheck(next)
  }
  const toggle = (value: string) => {
    const next = categories.includes(value) ? categories.filter((c) => c !== value) : [...categories, value]
    setCategories(next)
    recheck(values, next)
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return
    const room = MAX_PHOTOS - photos.length
    const picked = [...files].slice(0, room)
    setPreparing(true)
    const added: Photo[] = []
    const problems: string[] = files.length > room ? [`Only ${MAX_PHOTOS} photos can be attached.`] : []
    for (const file of picked) {
      try {
        const { blob } = await compressImage(file)
        added.push({ blob, url: URL.createObjectURL(blob), name: file.name })
      } catch (e) {
        problems.push((e as Error).message)
      }
    }
    setPreparing(false)
    const next = [...photos, ...added]
    setPhotos(next)
    setErrors((prev) => ({ ...prev, 'cb-photos': problems.join(' ') }))
    if (!problems.length) recheck(values, categories, next)
  }
  const removePhoto = (i: number) => {
    URL.revokeObjectURL(photos[i].url)
    const next = photos.filter((_, j) => j !== i)
    setPhotos(next)
    recheck(values, categories, next)
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const website = honeypotValue(e.currentTarget)
    setSubmitted(true)
    const found = validate(values, categories, photos)
    setErrors(found)
    if (focusFirst(order, found) || preparing) return
    setStatus('submitting')
    setFailure('')
    const v = values
    try {
      setReceipt(await requestCustomization({
        categories, vehicle: { make: v.make.trim(), model: v.model.trim(), year: v.year ? Number(v.year) : undefined }, budget: v.budget,
        description: subject ? `${subject}\n\n${v.description.trim()}` : v.description.trim(), targetDate: v.targetDate || undefined, consultation,
        name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() || undefined, website,
      }, photos.map((p) => p.blob), key))
      setStatus('done')
      scrollTo({ top: 0 })
    } catch (err) {
      setStatus('idle')
      if (err instanceof ApiError && err.fields) {
        const mapped = Object.fromEntries(Object.entries(err.fields).map(([k, msg]) => [serverField[k] ?? k, msg]))
        setErrors(mapped)
        focusFirst(order, mapped)
      }
      setFailure(err instanceof Error ? err.message : 'Your request could not be sent. Please try again.')
    }
  }

  const minTarget = addDays(todayIn(defaultWorkshop.timezone), 1)

  return (
    <>
      <Seo title="Custom Build Request" description="Plan a custom build or performance upgrade with Carbon Customs: tell us about the vehicle, the work and your budget, add reference photos, and the studio team will get back to you." />
      <PageHero index="Custom builds" title="Plan a custom build">
        <p>Tell us about the vehicle and what you have in mind. The studio team reviews every request and replies with questions or a written quote. Nothing is charged or booked until you approve a quote.</p>
      </PageHero>
      <section className="py-10 md:py-16">
        <div className="container-page max-w-4xl">
          {status === 'done' ? (
            <div role="status" className="swap-in border border-line bg-surface p-5 md:p-10">
              <CircleCheck className="size-10 text-accent" strokeWidth={1.5} aria-hidden />
              <h2 className="mt-6 text-4xl">Build request received</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-muted">
                Your reference is <strong className="font-semibold text-fg">{receipt?.reference}</strong>. The studio team will review it and contact you, usually within two working days. Any price comes as a written quote for you to approve.
              </p>
              <Summary rows={[
                ['Regarding', subject],
                ['Work', categories.map((c) => labelOf(customizationCategories, c)).join(', ')],
                ['Vehicle', `${values.year} ${values.make} ${values.model}`.trim()],
                ['Budget', labelOf(budgetOptions, values.budget)],
                ['Target date', values.targetDate],
                ['Consultation', consultation ? 'Requested' : ''],
                ['Photos', photos.length ? String(photos.length) : ''],
                ['Description', values.description],
              ]} />
              <Link to="/configurator" className="btn btn-secondary mt-8">Back to the configurator</Link>
            </div>
          ) : (
            <form noValidate onSubmit={onSubmit} className="relative grid gap-12">
              <Honeypot />
              {subject && (
                <p className="flex items-center justify-between gap-4 border border-line-strong bg-bg px-4 py-2 text-sm">
                  <span><span className="text-muted">Regarding: </span>{subject}</span>
                  <button type="button" onClick={() => setSubject('')} aria-label="Remove this subject" className="-mr-2 grid size-11 shrink-0 place-items-center text-muted hover:text-fg"><X className="size-4" aria-hidden /></button>
                </p>
              )}
              <Step title="The work" first>
                <Choices id="cb-categories" legend="What would you like done? Choose all that apply." error={errors['cb-categories']}>
                  <ul className="grid gap-x-8 sm:grid-cols-2">
                    {customizationCategories.map((c) => (
                      <li key={c.value} className="border-b border-line">
                        <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2 text-sm">
                          <input type="checkbox" checked={categories.includes(c.value)} onChange={() => toggle(c.value)} className="size-5 shrink-0 accent-[var(--color-accent)]" />
                          {c.label}
                        </label>
                      </li>
                    ))}
                  </ul>
                </Choices>
              </Step>

              <Step title="The vehicle">
                <div className="grid gap-6 sm:grid-cols-3">
                  <Field id="cb-make" label="Make *" error={errors['cb-make']}>
                    <input id="cb-make" value={values.make} onChange={(e) => set('make', e.target.value)} {...fieldAria('cb-make', errors['cb-make'], true)} className="field" />
                  </Field>
                  <Field id="cb-model" label="Model *" error={errors['cb-model']}>
                    <input id="cb-model" value={values.model} onChange={(e) => set('model', e.target.value)} {...fieldAria('cb-model', errors['cb-model'], true)} className="field" />
                  </Field>
                  <Field id="cb-year" label="Year (optional)" error={errors['cb-year']}>
                    <input id="cb-year" inputMode="numeric" maxLength={4} value={values.year} onChange={(e) => set('year', e.target.value.replace(/\D/g, ''))} {...fieldAria('cb-year', errors['cb-year'])} className="field" />
                  </Field>
                </div>
              </Step>

              <Step title="Your plans">
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field id="cb-budget" label="Budget *" error={errors['cb-budget']}>
                    <select id="cb-budget" value={values.budget} onChange={(e) => set('budget', e.target.value)} {...fieldAria('cb-budget', errors['cb-budget'], true)} className="field">
                      <option value="">Choose a range</option>
                      {budgetOptions.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                    </select>
                  </Field>
                  <Field id="cb-target" label="Target completion (optional)" error={errors['cb-target']}>
                    <input id="cb-target" type="date" min={minTarget} value={values.targetDate} onChange={(e) => set('targetDate', e.target.value)} {...fieldAria('cb-target', errors['cb-target'])} className="field [color-scheme:dark]" />
                  </Field>
                  <Field id="cb-description" label="Describe the build *" error={errors['cb-description']} wide>
                    <textarea id="cb-description" rows={6} maxLength={5000} value={values.description} onChange={(e) => set('description', e.target.value)} {...fieldAria('cb-description', errors['cb-description'], true)}
                      placeholder="The look or result you want, how you use the car, parts you have in mind." className="field resize-y" />
                  </Field>
                  <div className="sm:col-span-2">
                    <p className="mb-1.5 text-sm" id="cb-photos-label">Reference photos (optional, up to {MAX_PHOTOS})</p>
                    <div className="flex flex-wrap gap-3">
                      {photos.map((p, i) => (
                        <div key={p.url} className="relative size-24 border border-line">
                          <img src={p.url} alt={`Reference photo ${i + 1}`} className="size-full object-cover" />
                          <button type="button" onClick={() => removePhoto(i)} aria-label={`Remove reference photo ${i + 1}`} className="absolute right-0 top-0 grid size-11 place-items-start justify-end p-1 text-fg">
                            <span className="grid size-6 place-items-center bg-bg/90"><X className="size-4" aria-hidden /></span>
                          </button>
                        </div>
                      ))}
                      {photos.length < MAX_PHOTOS && (
                        <label className="grid size-24 cursor-pointer place-items-center border border-dashed border-line-strong text-muted hover:border-fg hover:text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
                          <input id="cb-photos" type="file" accept={acceptImages} multiple className="sr-only" aria-labelledby="cb-photos-label" aria-describedby={errors['cb-photos'] ? 'cb-photos-error' : 'cb-photos-hint'}
                            onChange={(e) => { void addPhotos(e.target.files); e.target.value = '' }} />
                          <span className="grid justify-items-center gap-1 text-xs"><ImagePlus className="size-6" strokeWidth={1.5} aria-hidden />{preparing ? 'Preparing…' : 'Add'}</span>
                        </label>
                      )}
                    </div>
                    {errors['cb-photos'] ? <p id="cb-photos-error" className="mt-1.5 text-sm text-danger">{errors['cb-photos']}</p>
                      : <p id="cb-photos-hint" className="mt-1.5 text-xs text-muted">JPEG, PNG or WebP. Photos are resized before upload and only our team can see them.</p>}
                  </div>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:col-span-2">
                    <input type="checkbox" checked={consultation} onChange={(e) => setConsultation(e.target.checked)} className="size-5 accent-[var(--color-accent)]" />
                    I would like a consultation at the studio
                  </label>
                </div>
              </Step>

              <Step title="Your details">
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field id="cb-name" label="Full name *" error={errors['cb-name']}>
                    <input id="cb-name" autoComplete="name" value={values.name} onChange={(e) => set('name', e.target.value)} {...fieldAria('cb-name', errors['cb-name'], true)} className="field" />
                  </Field>
                  <Field id="cb-email" label="Email *" error={errors['cb-email']}>
                    <input id="cb-email" type="email" autoComplete="email" value={values.email} onChange={(e) => set('email', e.target.value)} {...fieldAria('cb-email', errors['cb-email'], true)} className="field" />
                  </Field>
                  <Field id="cb-phone" label="Phone (optional)" error={errors['cb-phone']}>
                    <input id="cb-phone" type="tel" autoComplete="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} {...fieldAria('cb-phone', errors['cb-phone'])} className="field" />
                  </Field>
                </div>
              </Step>

              <div>
                <div className="flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-sm text-xs leading-relaxed text-muted">{siteConfig.formNotice} See the <Link to="/privacy" className="text-link">privacy policy</Link>.</p>
                  <button type="submit" disabled={status === 'submitting' || preparing} className="btn btn-primary disabled:opacity-60">
                    {status === 'submitting' ? 'Sending…' : 'Send request'}
                  </button>
                </div>
                <FormFailure message={failure} />
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  )
}
