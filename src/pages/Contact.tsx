import { Clock, Headset, Info, Mail, MapPin, Phone, X } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { SocialIcon } from '../components/SocialIcon'
import { images } from '../config/images'
import { siteConfig } from '../config/site'
import { useAsync } from '../hooks/useAsync'
import { formatPrice, vehicleTitle } from '../lib/format'
import { appointmentTopics, inquiryTopics, localDate, validateInquiry, vehicleTopics, type InquiryErrors } from '../lib/validation'
import { submitInquiry } from '../services/inquiryService'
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
  const [errors, setErrors] = useState<InquiryErrors>({})
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle')

  const set = (name: FieldName | 'subject', value: string) => {
    const next = { ...values, [name]: value }
    setValues(next)
    if (name !== 'subject' && touched[name]) setErrors(validateInquiry(next))
  }
  const blur = (name: FieldName) => {
    setTouched((t) => ({ ...t, [name]: true }))
    setErrors(validateInquiry(values))
  }

  const showVehicle = vehicleTopics.includes(values.topic)
  const showDate = appointmentTopics.includes(values.topic)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // Fields hidden by the chosen category are not sent or validated.
    const payload = { ...values, vehicleId: showVehicle ? values.vehicleId : '', preferredDate: showDate ? values.preferredDate : '' }
    const found = validateInquiry(payload)
    setErrors(found)
    setTouched(Object.fromEntries(order.map((f) => [f, true])))
    const first = order.find((f) => found[f])
    if (first) {
      document.getElementById(`contact-${first}`)?.focus()
      return
    }
    setStatus('submitting')
    await submitInquiry(payload)
    setStatus('done')
  }

  const shown = (f: FieldName) => (touched[f] ? errors[f] : undefined)
  const { contact, hours } = siteConfig
  const forSale = (vehicles.data ?? []).filter((v) => v.availability !== 'sold')
  const chosen = vehicles.data?.find((v) => v.id === values.vehicleId)

  return (
    <>
      <Seo title="Contact" description="Contact Carbon Customs to ask about a vehicle, book a viewing or a workshop service, or plan a custom build. Phone, email, opening hours and location." />
      <PageHero eyebrow="Contact" title="Get in touch" image={images.areaLounge}>
        <p>Ask about a vehicle, book a viewing or a service, or start planning a custom build. We reply within one working day.</p>
      </PageHero>
      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div className="border border-line bg-surface p-6 md:p-10">
            {status === 'done' ? (
              <div role="status" className="swap-in py-4">
                <Info className="size-10 text-accent" strokeWidth={1.5} aria-hidden />
                <h2 className="mt-6 text-4xl">Demo mode: message not sent</h2>
                <p className="mt-4 max-w-lg leading-relaxed text-muted">
                  Your details passed every check, but this is a demonstration site with no backend. Nothing was sent or stored. In a live deployment, this is what our team would receive:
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
                <button type="button" className="btn btn-secondary mt-8" onClick={() => { setValues(empty()); setErrors({}); setTouched({}); setStatus('idle') }}>
                  Write another message
                </button>
              </div>
            ) : (
              <form noValidate onSubmit={onSubmit}>
                <h2 className="text-3xl md:text-4xl">Send a message</h2>
                <p className="mt-2 text-sm text-muted">Fields marked * are required.</p>
                {values.subject && (
                  <p className="mt-6 flex items-center justify-between gap-4 border border-line-strong bg-bg px-4 py-2 text-sm">
                    <span><span className="text-muted">Regarding: </span>{values.subject}</span>
                    <button type="button" onClick={() => set('subject', '')} aria-label="Remove this subject" className="grid size-9 shrink-0 place-items-center text-muted hover:text-fg"><X className="size-4" aria-hidden /></button>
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
                  <p className="max-w-xs text-xs leading-relaxed text-muted">Demo mode: nothing is sent or stored. See the <Link to="/privacy" className="link-line text-fg">privacy policy</Link>.</p>
                  <button type="submit" disabled={status === 'submitting'} className="btn btn-primary disabled:opacity-60">
                    {status === 'submitting' ? 'Checking…' : 'Send message'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <aside className="space-y-10">
            <InfoBlock icon={<Phone className="size-5" aria-hidden />} title="Phone">{contact.phone}</InfoBlock>
            <InfoBlock icon={<Mail className="size-5" aria-hidden />} title="Email">
              Sales: {contact.email}<br />Service: {contact.supportEmail}
            </InfoBlock>
            <InfoBlock icon={<MapPin className="size-5" aria-hidden />} title="Location">
              <address className="not-italic">{contact.addressLine1}<br />{contact.addressLine2}</address>
            </InfoBlock>
            <InfoBlock icon={<Clock className="size-5" aria-hidden />} title="Operating hours">
              <dl className="space-y-1.5">
                {hours.map((h) => (
                  <div key={h.days} className="flex justify-between gap-6"><dt>{h.days}</dt><dd>{h.time}</dd></div>
                ))}
              </dl>
            </InfoBlock>
            <InfoBlock icon={<Headset className="size-5" aria-hidden />} title="Customer support">{siteConfig.support}</InfoBlock>
            <InfoBlock icon={<SocialIcon network="instagram" className="size-4" />} title="Social media">
              <ul className="space-y-2">
                {siteConfig.social.map((s) => (
                  <li key={s.network} className="flex items-center gap-3"><SocialIcon network={s.network} /><span className="text-fg">{s.label}</span> {s.handle}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs">Concept profiles for this demonstration, not live accounts.</p>
            </InfoBlock>
            <p className="border-l-2 border-accent pl-4 text-sm leading-relaxed text-muted">
              Questions about warranties, finance or turnaround times? See the <Link to="/faq" className="link-line inline-flex min-h-11 items-center text-fg">FAQ</Link>.
            </p>
          </aside>
        </div>
      </section>
      <section className="border-t border-line" aria-labelledby="map-heading">
        <div className="container-page flex flex-col gap-2 py-6 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 id="map-heading" className="text-2xl">Find us</h2>
          <p className="text-xs text-muted">Concept location: the map shows Tempe, Arizona for demonstration. There is no Carbon Customs site there.</p>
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

function InfoBlock({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center border border-line text-accent">{icon}</span>
      <div className="text-sm leading-relaxed text-muted">
        <h2 className="mb-1.5 font-display text-lg font-semibold tracking-[0.04em] text-fg">{title}</h2>
        {children}
      </div>
    </div>
  )
}
