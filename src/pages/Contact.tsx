import { CircleCheck, Clock, Mail, MapPin, Phone, Share2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { siteConfig } from '../config/site'
import { validateInquiry, type InquiryErrors } from '../lib/validation'
import { submitInquiry } from '../services/inquiryService'
import type { Inquiry } from '../types'

type FieldName = 'name' | 'email' | 'phone' | 'subject' | 'message'
const topics = ['Vehicle inquiry', 'Book a service', 'Custom build', 'General question']
const order: FieldName[] = ['name', 'email', 'phone', 'subject', 'message']

export default function Contact() {
  const [params] = useSearchParams()
  const empty = (): Inquiry => ({ name: '', email: '', phone: '', subject: params.get('subject') ?? '', message: '', vehicleId: params.get('vehicle') ?? undefined })
  const [values, setValues] = useState<Inquiry>(empty)
  const [errors, setErrors] = useState<InquiryErrors>({})
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle')

  const set = (name: FieldName, value: string) => {
    const next = { ...values, [name]: value }
    setValues(next)
    if (touched[name]) setErrors(validateInquiry(next))
  }
  const blur = (name: FieldName) => {
    setTouched((t) => ({ ...t, [name]: true }))
    setErrors(validateInquiry(values))
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const found = validateInquiry(values)
    setErrors(found)
    setTouched({ name: true, email: true, phone: true, subject: true, message: true })
    const first = order.find((f) => found[f])
    if (first) {
      document.getElementById(`contact-${first}`)?.focus()
      return
    }
    setStatus('submitting')
    await submitInquiry(values)
    setStatus('done')
  }

  const shown = (f: FieldName) => (touched[f] ? errors[f] : undefined)
  const { contact, hours } = siteConfig

  return (
    <>
      <Seo title="Contact" description="Contact Carbon Customs to ask about a vehicle, book a workshop service or start planning a custom build." />
      <PageHero eyebrow="Contact" title="Get in touch">
        <p>Ask about a vehicle, book a service or start planning a custom build.</p>
      </PageHero>
      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div className="border border-line bg-surface p-6 md:p-10">
            {status === 'done' ? (
              <div role="status" className="py-8">
                <CircleCheck className="size-10 text-accent" strokeWidth={1.5} aria-hidden />
                <h2 className="mt-6 text-4xl">Demo mode: message not sent</h2>
                <p className="mt-4 max-w-lg leading-relaxed text-muted">
                  Your details passed validation, but this website is not connected to a backend yet. Nothing was sent or stored. To reach us, use the contact details shown on this page once they are published.
                </p>
                <button type="button" className="btn btn-secondary mt-8" onClick={() => { setValues(empty()); setErrors({}); setTouched({}); setStatus('idle') }}>
                  Write another message
                </button>
              </div>
            ) : (
              <form noValidate onSubmit={onSubmit}>
                <h2 className="text-3xl md:text-4xl">Send a message</h2>
                <p className="mt-2 text-sm text-muted">Fields marked * are required.</p>
                <fieldset className="mt-8">
                  <legend className="mb-3 text-sm">What is it about?</legend>
                  <div className="flex flex-wrap gap-2">
                    {topics.map((t) => (
                      <button key={t} type="button" aria-pressed={values.subject === t} onClick={() => set('subject', t)}
                        className={`min-h-11 border px-4 text-sm transition-colors duration-300 ${values.subject === t ? 'border-accent bg-accent text-bg' : 'border-line-strong text-muted hover:border-fg hover:text-fg'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  <Field id="name" label="Name *" error={shown('name')}>
                    <input id="contact-name" autoComplete="name" value={values.name} onChange={(e) => set('name', e.target.value)} onBlur={() => blur('name')} {...aria('name', shown('name'))} className="field" />
                  </Field>
                  <Field id="email" label="Email *" error={shown('email')}>
                    <input id="contact-email" type="email" autoComplete="email" value={values.email} onChange={(e) => set('email', e.target.value)} onBlur={() => blur('email')} {...aria('email', shown('email'))} className="field" />
                  </Field>
                  <Field id="phone" label="Phone (optional)" error={shown('phone')}>
                    <input id="contact-phone" type="tel" autoComplete="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} onBlur={() => blur('phone')} {...aria('phone', shown('phone'))} className="field" />
                  </Field>
                  <Field id="subject" label="Subject *" error={shown('subject')}>
                    <input id="contact-subject" value={values.subject} onChange={(e) => set('subject', e.target.value)} onBlur={() => blur('subject')} {...aria('subject', shown('subject'))} className="field" />
                  </Field>
                  <Field id="message" label="Message *" error={shown('message')} wide>
                    <textarea id="contact-message" rows={6} value={values.message} onChange={(e) => set('message', e.target.value)} onBlur={() => blur('message')} {...aria('message', shown('message'))} className="field resize-y" />
                  </Field>
                </div>
                <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted">Demo mode: submissions are not sent anywhere yet.</p>
                  <button type="submit" disabled={status === 'submitting'} className="btn btn-primary disabled:opacity-60">
                    {status === 'submitting' ? 'Checking…' : 'Send message'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <aside className="space-y-10">
            <InfoBlock icon={<Phone className="size-5" aria-hidden />} title="Phone">{contact.phone}</InfoBlock>
            <InfoBlock icon={<Mail className="size-5" aria-hidden />} title="Email">{contact.email}</InfoBlock>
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
            {siteConfig.social.length > 0 && (
              <InfoBlock icon={<Share2 className="size-5" aria-hidden />} title="Follow us">
                <ul className="flex flex-wrap gap-x-5 gap-y-1">
                  {siteConfig.social.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="link-line hover:text-fg">{s.label}</a></li>)}
                </ul>
              </InfoBlock>
            )}
            <p className="border-l-2 border-accent pl-4 text-sm leading-relaxed text-muted">
              Questions about quotes, inspections or custom builds? See the <Link to="/services#faq" className="link-line text-fg">common questions</Link>.
            </p>
            {siteConfig.mapEmbedUrl ? (
              <iframe title="Map to Carbon Customs" src={siteConfig.mapEmbedUrl} loading="lazy" className="aspect-[4/3] w-full border border-line" />
            ) : (
              <div className="placeholder-hatch flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 border border-line text-muted">
                <MapPin className="size-6" aria-hidden />
                <span className="text-xs">[Map placeholder]</span>
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  )
}

const aria = (f: FieldName, error?: string) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `contact-${f}-error` : undefined,
  'aria-required': f === 'phone' ? undefined : true,
})

function Field({ id, label, error, wide, children }: { id: FieldName; label: string; error?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`contact-${id}`} className="mb-1.5 block text-sm">{label}</label>
      {children}
      {error && <p id={`contact-${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  )
}

function InfoBlock({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center border border-line text-accent">{icon}</span>
      <div className="text-sm text-muted">
        <h2 className="mb-1.5 font-display text-lg font-semibold tracking-[0.04em] text-fg">{title}</h2>
        {children}
      </div>
    </div>
  )
}
