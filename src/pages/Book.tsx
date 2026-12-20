import { CircleCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Choices, Field, FormFailure, Step, Summary } from '../components/Form'
import { Honeypot } from '../components/Honeypot'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { LoadError, Loading } from '../components/StatusMessage'
import { siteConfig } from '../config/site'
import { useAsync } from '../hooks/useAsync'
import { bookingWindow, defaultWorkshop, formatTime } from '../lib/booking'
import { fieldAria, focusFirst, honeypotValue } from '../lib/forms'
import { EMAIL, PHONE } from '../lib/validation'
import { ApiError, newIdempotencyKey } from '../services/api'
import { getAvailability, requestBooking } from '../services/bookingService'
import { getSiteContent } from '../services/contentService'
import type { Receipt } from '../services/inquiryService'
import { getWorkshopServices } from '../services/workshopService'

const order = ['book-services', 'book-make', 'book-model', 'book-year', 'book-date', 'book-time', 'book-name', 'book-email', 'book-phone']
const empty = { make: '', model: '', year: '', date: '', time: '', name: '', email: '', phone: '', notes: '' }
type Values = typeof empty

function validate(v: Values, serviceIds: string[]) {
  const e: Record<string, string> = {}
  if (!serviceIds.length) e['book-services'] = 'Choose at least one service.'
  if (!v.make.trim()) e['book-make'] = 'Enter the make.'
  if (!v.model.trim()) e['book-model'] = 'Enter the model.'
  if (v.year && !/^(19|20)\d{2}$/.test(v.year)) e['book-year'] = 'Enter a four-digit year, or leave it blank.'
  if (!v.date) e['book-date'] = 'Choose a date.'
  if (!v.time) e['book-time'] = 'Choose a time.'
  if (v.name.trim().length < 2) e['book-name'] = 'Please enter your full name.'
  if (!EMAIL.test(v.email.trim())) e['book-email'] = 'Please enter a valid email address, like name@example.com.'
  if (v.phone.trim() && !PHONE.test(v.phone.trim())) e['book-phone'] = 'Please enter a valid phone number, or leave it blank.'
  return e
}

/** Maps the API's field names to this form's ids. */
const serverField: Record<string, string> = { serviceIds: 'book-services', 'vehicle.make': 'book-make', 'vehicle.model': 'book-model', 'vehicle.year': 'book-year', date: 'book-date', time: 'book-time', name: 'book-name', email: 'book-email', phone: 'book-phone' }

const longDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export default function Book() {
  const [params] = useSearchParams()
  const services = useAsync(getWorkshopServices, [])
  const settings = useAsync(getSiteContent, []).data?.workshop ?? defaultWorkshop
  const { first, last } = bookingWindow(settings)
  const [serviceIds, setServiceIds] = useState<string[]>(() => params.getAll('service'))
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle')
  const [failure, setFailure] = useState('')
  const [receipt, setReceipt] = useState<Receipt>()
  const [key, setKey] = useState(newIdempotencyKey)
  const slots = useAsync(() => (values.date ? getAvailability(values.date) : Promise.resolve(undefined)), [values.date])

  const set = (name: keyof Values, value: string) => {
    const next = { ...values, [name]: value, ...(name === 'date' && { time: '' }) }
    setValues(next)
    if (submitted) setErrors(validate(next, serviceIds))
  }
  const toggle = (id: string) => {
    const next = serviceIds.includes(id) ? serviceIds.filter((s) => s !== id) : [...serviceIds, id]
    setServiceIds(next)
    if (submitted) setErrors(validate(values, next))
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const website = honeypotValue(e.currentTarget)
    setSubmitted(true)
    const found = validate(values, serviceIds)
    setErrors(found)
    if (focusFirst(order, found)) return
    setStatus('submitting')
    setFailure('')
    try {
      const v = values
      setReceipt(await requestBooking({
        serviceIds, vehicle: { make: v.make.trim(), model: v.model.trim(), year: v.year ? Number(v.year) : undefined },
        date: v.date, time: v.time, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() || undefined, notes: v.notes.trim() || undefined, website,
      }, key))
      setStatus('done')
      scrollTo({ top: 0 })
    } catch (err) {
      setStatus('idle')
      if (err instanceof ApiError && err.fields) {
        const mapped = Object.fromEntries(Object.entries(err.fields).map(([k, msg]) => [serverField[k] ?? k, msg]))
        setErrors(mapped)
        focusFirst(order, mapped)
      }
      // Someone else took the slot: show fresh availability so another time can be picked.
      if (err instanceof ApiError && err.status === 409) {
        set('time', '')
        slots.reload()
      }
      setFailure(err instanceof Error ? err.message : 'Your booking could not be sent. Please try again.')
    }
  }

  const chosen = services.data?.filter((s) => serviceIds.includes(s.id)) ?? []
  const vehicle = `${values.year} ${values.make} ${values.model}`.trim()

  return (
    <>
      <Seo title="Book a Service" description="Request a workshop booking at Carbon Customs: choose services, pick a date and time, and our service team confirms it with you." />
      <PageHero index="Workshop booking" title="Book a service">
        <p>Choose the work, then a drop-off time. We hold the time while our service team checks it and confirms with you, usually within one working day.</p>
      </PageHero>
      <section className="py-10 md:py-16">
        <div className="container-page max-w-4xl">
          {status === 'done' ? (
            <div role="status" className="swap-in border border-line bg-surface p-5 md:p-10">
              <CircleCheck className="size-10 text-accent" strokeWidth={1.5} aria-hidden />
              <h2 className="mt-6 text-4xl">Booking request received</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-muted">
                Your reference is <strong className="font-semibold text-fg">{receipt?.reference}</strong>. The booking is <strong className="font-semibold text-fg">not confirmed yet</strong>: our service team will confirm the time with you by email or phone. To change anything, call {siteConfig.contact.phone}.
              </p>
              <Summary rows={[
                ['Requested time', `${longDate(values.date)}, ${formatTime(values.time)}`],
                ['Services', chosen.map((s) => s.name).join(', ')],
                ['Vehicle', vehicle],
                ['Name', values.name],
                ['Email', values.email],
                ['Phone', values.phone],
                ['Notes', values.notes],
              ]} />
              <button type="button" className="btn btn-secondary mt-8" onClick={() => { setValues(empty); setServiceIds([]); setErrors({}); setSubmitted(false); setStatus('idle'); setKey(newIdempotencyKey()) }}>
                Book another visit
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={onSubmit} className="relative grid gap-12">
              <Honeypot />
              <Step title="Services" first>
                {services.error ? <LoadError /> : !services.data ? <Loading label="Loading services" /> : (
                  <Choices id="book-services" legend="What do you need? Choose one or more." error={errors['book-services']}>
                    <ul className="grid gap-x-8 sm:grid-cols-2">
                      {services.data.map((s) => (
                        <li key={s.id} className="border-b border-line">
                          <label className="flex min-h-12 cursor-pointer items-start gap-3 py-3 text-sm hover:text-fg">
                            <input type="checkbox" checked={serviceIds.includes(s.id)} onChange={() => toggle(s.id)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]" />
                            <span><span className="block text-fg">{s.name}</span><span className="text-muted">{s.summary.split(/(?<=\.) /)[0]}</span></span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </Choices>
                )}
              </Step>

              <Step title="Your vehicle">
                <div className="grid gap-6 sm:grid-cols-3">
                  <Field id="book-make" label="Make *" error={errors['book-make']}>
                    <input id="book-make" value={values.make} onChange={(e) => set('make', e.target.value)} placeholder="Porsche" {...fieldAria('book-make', errors['book-make'], true)} className="field" />
                  </Field>
                  <Field id="book-model" label="Model *" error={errors['book-model']}>
                    <input id="book-model" value={values.model} onChange={(e) => set('model', e.target.value)} placeholder="911 Carrera" {...fieldAria('book-model', errors['book-model'], true)} className="field" />
                  </Field>
                  <Field id="book-year" label="Year (optional)" error={errors['book-year']}>
                    <input id="book-year" inputMode="numeric" maxLength={4} value={values.year} onChange={(e) => set('year', e.target.value.replace(/\D/g, ''))} {...fieldAria('book-year', errors['book-year'])} className="field" />
                  </Field>
                </div>
              </Step>

              <Step title="Date and time">
                <div className="grid gap-6 sm:grid-cols-[16rem_1fr]">
                  <Field id="book-date" label="Drop-off date *" error={errors['book-date']} hint={`Times are local to the workshop (${settings.timezone.split('/')[1]?.replace('_', ' ') ?? settings.timezone}).`}>
                    <input id="book-date" type="date" min={first} max={last} value={values.date} onChange={(e) => set('date', e.target.value)} {...fieldAria('book-date', errors['book-date'], true)} className="field [color-scheme:dark]" />
                  </Field>
                  <Choices id="book-time" legend="Drop-off time *" error={errors['book-time']}>
                    {!values.date ? <p className="text-sm text-muted">Choose a date to see free times.</p>
                      : slots.error ? <p className="text-sm text-danger">Free times could not be loaded. Please try again.</p>
                      : !slots.data ? <p className="text-sm text-muted">Checking free times…</p>
                      : slots.data.message ? <p className="text-sm text-muted">{slots.data.message}</p>
                      : (
                        <div className="flex flex-wrap gap-2">
                          {slots.data.slots.map((s) => (
                            <label key={s.time} className={`relative inline-flex min-h-11 items-center border px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${s.remaining === 0 ? 'cursor-not-allowed border-line text-muted line-through' : values.time === s.time ? 'cursor-pointer border-accent bg-accent text-bg' : 'cursor-pointer border-line-strong hover:border-fg'}`}>
                              <input type="radio" name="book-time" value={s.time} checked={values.time === s.time} disabled={s.remaining === 0} onChange={() => set('time', s.time)} className="sr-only"
                                aria-label={`${formatTime(s.time)}, ${s.remaining === 0 ? 'fully booked' : `${s.remaining} ${s.remaining === 1 ? 'bay' : 'bays'} free`}`} />
                              {formatTime(s.time)}
                            </label>
                          ))}
                        </div>
                      )}
                  </Choices>
                </div>
              </Step>

              <Step title="How to reach you">
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field id="book-name" label="Full name *" error={errors['book-name']}>
                    <input id="book-name" autoComplete="name" value={values.name} onChange={(e) => set('name', e.target.value)} {...fieldAria('book-name', errors['book-name'], true)} className="field" />
                  </Field>
                  <Field id="book-email" label="Email *" error={errors['book-email']}>
                    <input id="book-email" type="email" autoComplete="email" value={values.email} onChange={(e) => set('email', e.target.value)} {...fieldAria('book-email', errors['book-email'], true)} className="field" />
                  </Field>
                  <Field id="book-phone" label="Phone (optional)" error={errors['book-phone']}>
                    <input id="book-phone" type="tel" autoComplete="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} {...fieldAria('book-phone', errors['book-phone'])} className="field" />
                  </Field>
                  <Field id="book-notes" label="Notes (optional)" wide>
                    <textarea id="book-notes" rows={4} maxLength={2000} value={values.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Symptoms, warning lights, or anything we should know." className="field resize-y" />
                  </Field>
                </div>
              </Step>

              <div>
                <div className="flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-sm text-xs leading-relaxed text-muted">A request, not a confirmed booking, and nothing is charged. {siteConfig.formNotice} See the <Link to="/privacy" className="text-link">privacy policy</Link>.</p>
                  <button type="submit" disabled={status === 'submitting'} className="btn btn-primary disabled:opacity-60">
                    {status === 'submitting' ? 'Sending…' : 'Request booking'}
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
