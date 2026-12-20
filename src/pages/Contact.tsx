import { CircleCheck, X } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Honeypot } from '../components/Honeypot'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { siteConfig } from '../config/site'
import { useAsync } from '../hooks/useAsync'
import { formatPrice, vehicleTitle } from '../lib/format'
import { honeypotValue } from '../lib/forms'
import { appointmentTopics, inquiryTopics, localDate, validateInquiry, vehicleTopics, type InquiryErrors } from '../lib/validation'
import { ApiError, newIdempotencyKey } from '../services/api'
import { getSiteContent } from '../services/contentService'
import { submitInquiry, type Receipt } from '../services/inquiryService'
import { getVehicles } from '../services/vehicleService'
import type { Inquiry } from '../types'

type FieldName = 'name' | 'email' | 'phone' | 'topic' | 'vehicleId' | 'preferredDate' | 'message'
const order: FieldName[] = ['name', 'email', 'phone', 'topic', 'preferredDate', 'message']

export default function Contact() {
  const [params] = useSearchParams()
  const vehicles = useAsync(getVehicles, [])
  const empty = (): Inquiry => {
    const topic = params.get('topic') ?? ''
    return { name: '', email: '', phone: '', topic: inquiryTopics.includes(topic as never) ? topic : '', subject: params.get('subject') ?? '', message: '', vehicleId: params.get('vehicle') ?? '', preferredDate: '' }
  }
  const [values, setValues] = useState<Inquiry>(empty)
  // A new link to this page (such as "Book a visit" in the header) updates the prefilled fields and keeps what was typed.
  const [seenParams, setSeenParams] = useState(params)
  if (params !== seenParams) {
    setSeenParams(params)
    const { topic, subject, vehicleId } = empty()
    setValues({ ...values, topic, subject, vehicleId })
  }
  const [errors, setErrors] = useState<InquiryErrors>({})
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle')
  const [receipt, setReceipt] = useState<Receipt>()
  const [failure, setFailure] = useState('')
  // Kept across retries of the same message, so a resend after a timeout is not stored twice.
  const [key, setKey] = useState(newIdempotencyKey)
  const content = useAsync(getSiteContent, [])

  const set = (name: FieldName | 'subject', value: string) => {
    const next = { ...values, [name]: value }
    setValues(next)
    if (name !== 'subject' && touched[name]) setErrors(validateInquiry(next, undefined, content.data?.workshop))
  }
  const blur = (name: FieldName) => {
    setTouched((t) => ({ ...t, [name]: true }))
    setErrors(validateInquiry(values, undefined, content.data?.workshop))
  }

  const showVehicle = vehicleTopics.includes(values.topic)
  const showDate = appointmentTopics.includes(values.topic)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const website = honeypotValue(e.currentTarget)
    // Fields hidden by the chosen category are not sent or validated.
    const payload = { ...values, vehicleId: showVehicle ? values.vehicleId : '', preferredDate: showDate ? values.preferredDate : '' }
    const found = validateInquiry(payload, undefined, content.data?.workshop)
    setErrors(found)
    setTouched(Object.fromEntries(order.map((f) => [f, true])))
    const first = order.find((f) => found[f])
    if (first) {
      document.getElementById(`contact-${first}`)?.focus()
      return
    }
    setStatus('submitting')
    setFailure('')
    try {
      setReceipt(await submitInquiry({ ...payload, website }, key))
      setStatus('done')
    } catch (err) {
      setStatus('idle')
      const fields = err instanceof ApiError ? (err.fields as InquiryErrors | undefined) : undefined
      if (fields && Object.keys(fields).length) {
        setErrors(fields)
        document.getElementById(`contact-${order.find((f) => fields[f]) ?? 'name'}`)?.focus()
      }
      setFailure(err instanceof Error ? err.message : 'Your message could not be sent. Please try again.')
    }
  }

  const shown = (f: FieldName) => (touched[f] ? errors[f] : undefined)
  const { contact } = siteConfig
  const hours = content.data?.hours ?? siteConfig.hours
  const forSale = (vehicles.data ?? []).filter((v) => v.availability !== 'sold')
  const chosen = vehicles.data?.find((v) => v.id === values.vehicleId)

  return (
    <>
      <Seo title="Contact" description="Contact Carbon Customs to ask about a vehicle, book a viewing or a workshop service, or plan a custom build. Phone, email, opening hours and location." />
      <PageHero index="Contact" title="Let's talk">
        <p>Ask about a vehicle, book a viewing or a service, or start planning a custom build. We reply within one working day.</p>
      </PageHero>
      <section className="py-10 md:py-16">
        <div className="container-page grid grid-cols-1 items-start gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div className="border border-line bg-surface p-5 md:p-10">
            {status === 'done' ? (
              <div role="status" className="swap-in py-4">
                <CircleCheck className="size-10 text-accent" strokeWidth={1.5} aria-hidden />
                <h2 className="mt-6 text-4xl">Message received</h2>
                <p className="mt-4 max-w-lg leading-relaxed text-muted">
                  Thank you. Your reference is <strong className="font-semibold text-fg">{receipt?.reference}</strong>. Our team replies within one working day, by email or phone. This is what you sent:
                </p>
                <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
                  {([
                    ['Name', values.name],
                    ['Email', values.email],
                    ['Phone', values.phone],
                    ['Inquiry', values.topic],
                    ['Regarding', values.subject],
                    ['Vehicle', showVehicle && chosen ? vehicleTitle(chosen) : ''],
                    ['Preferred date', showDate ? values.preferredDate : ''],
                    ['Message', values.message],
                  ] as const).filter(([, val]) => val).map(([k, val]) => (
                    <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-3"><dt className="text-muted">{k}</dt><dd className="whitespace-pre-line break-words">{val}</dd></div>
                  ))}
                </dl>
                <button type="button" className="btn btn-secondary mt-8" onClick={() => { setValues(empty()); setErrors({}); setTouched({}); setStatus('idle'); setKey(newIdempotencyKey()) }}>
                  Write another message
                </button>
              </div>
            ) : (
              <form noValidate onSubmit={onSubmit} className="relative">
                <Honeypot />
                <h2 className="text-3xl md:text-4xl">Send a message</h2>
                <p className="mt-2 text-sm text-muted">Fields marked * are required.</p>
                {values.subject && (
                  <p className="mt-6 flex items-center justify-between gap-4 border border-line-strong bg-bg px-4 py-2 text-sm">
                    <span><span className="text-muted">Regarding: </span>{values.subject}</span>
                    <button type="button" onClick={() => set('subject', '')} aria-label="Remove this subject" className="-mr-2 grid size-11 shrink-0 place-items-center text-muted hover:text-fg"><X className="size-4" aria-hidden /></button>
                  </p>
                )}
                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  <Field id="name" label="Full name *" error={shown('name')}>
                    <input id="contact-name" autoComplete="name" value={values.name} onChange={(e) => set('name', e.target.value)} onBlur={() => blur('name')} {...aria('name', shown('name'), true)} className="field" />
                  </Field>
                  <Field id="email" label="Email *" error={shown('email')}>
                    <input id="contact-email" type="email" autoComplete="email" value={values.email} onChange={(e) => set('email', e.target.value)} onBlur={() => blur('email')} {...aria('email', shown('email'), true)} className="field" />
                  </Field>
                  <Field id="phone" label="Phone (optional)" error={shown('phone')}>
                    <input id="contact-phone" type="tel" autoComplete="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} onBlur={() => blur('phone')} {...aria('phone', shown('phone'))} className="field" />
                  </Field>
                  <Field id="topic" label="Inquiry category *" error={shown('topic')}>
                    <select id="contact-topic" value={values.topic} onChange={(e) => set('topic', e.target.value)} onBlur={() => blur('topic')} {...aria('topic', shown('topic'), true)} className="field">
                      <option value="">Choose a category</option>
                      {inquiryTopics.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </Field>
                  {showVehicle && (
                    <Field id="vehicleId" label="Vehicle (optional)">
                      <select id="contact-vehicleId" value={values.vehicleId} onChange={(e) => set('vehicleId', e.target.value)} className="field">
                        <option value="">Not sure yet</option>
                        {forSale.map((v) => <option key={v.id} value={v.id}>{vehicleTitle(v)} · {formatPrice(v.pricing.price)}</option>)}
                      </select>
                    </Field>
                  )}
                  {showDate && (
                    <Field id="preferredDate" label="Preferred date (optional)" error={shown('preferredDate')} hint="Monday to Saturday. We confirm the time by email.">
                      <input id="contact-preferredDate" type="date" min={localDate()} value={values.preferredDate} onChange={(e) => set('preferredDate', e.target.value)} onBlur={() => blur('preferredDate')} {...aria('preferredDate', shown('preferredDate'))} className="field [color-scheme:dark]" />
                    </Field>
                  )}
                  <Field id="message" label="Message *" error={shown('message')} wide>
                    <textarea id="contact-message" rows={6} value={values.message} onChange={(e) => set('message', e.target.value)} onBlur={() => blur('message')} {...aria('message', shown('message'), true)} className="field resize-y" placeholder="Tell us about the vehicle and what you need." />
                  </Field>
                </div>
                <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-sm text-xs leading-relaxed text-muted">{siteConfig.formNotice} See the <Link to="/privacy" className="text-link">privacy policy</Link>.</p>
                  <button type="submit" disabled={status === 'submitting'} className="btn btn-primary disabled:opacity-60">
                    {status === 'submitting' ? 'Sending…' : 'Send message'}
                  </button>
                </div>
                {failure && <p role="alert" className="mt-6 border border-danger/50 px-4 py-3 text-sm text-danger">{failure}</p>}
              </form>
            )}
          </div>

          <aside aria-label="Contact details">
            <dl className="divide-y divide-line border-y border-line text-sm leading-relaxed">
              <Detail label="Phone">{contact.phone}</Detail>
              <Detail label="Sales"><Email address={contact.email} /></Detail>
              <Detail label="Service"><Email address={contact.supportEmail} /></Detail>
              <Detail label="Address">{contact.addressLine1}<br />{contact.addressLine2}</Detail>
              {hours.map((h) => <Detail key={h.days} label={h.days}>{h.time}</Detail>)}
            </dl>
            <p className="mt-8 text-sm leading-relaxed text-muted">{siteConfig.support}</p>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Questions about warranties, financing or turnaround times? See the <Link to="/faq" className="text-link">FAQ</Link>.
            </p>
          </aside>
        </div>
      </section>
      <section className="border-t border-line" aria-labelledby="map-heading">
        <div className="container-page flex flex-col gap-2 py-6 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 id="map-heading" className="text-2xl">Find us</h2>
          <p className="text-xs text-muted">Concept location: the map shows Tempe, Arizona. There is no Carbon Customs site there.</p>
        </div>
        <iframe title="Map of Tempe, Arizona, the demonstration location for Carbon Customs" src={siteConfig.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
          className="block h-[420px] w-full border-t border-line grayscale invert-[0.9] hue-rotate-180" />
      </section>
    </>
  )
}

const aria = (f: FieldName, error: string | undefined, required = false) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `contact-${f}-error` : undefined,
  'aria-required': required || undefined,
})

function Field({ id, label, error, hint, wide, children }: { id: FieldName; label: string; error?: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`contact-${id}`} className="mb-1.5 block text-sm">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p id={`contact-${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  )
}

/** Wraps at the @ instead of mid-word when the column is narrow. */
function Email({ address }: { address: string }) {
  const [user, domain] = address.split('@')
  return <>{user}<wbr />@{domain}</>
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 py-3.5">
      <dt className="text-muted">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  )
}
