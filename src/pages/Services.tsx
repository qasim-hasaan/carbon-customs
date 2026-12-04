import { ArrowRight, Check } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import { CtaSection } from '../components/CtaSection'
import { FaqList } from '../components/Faq'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { Seo } from '../components/Seo'
import { ServiceIcon } from '../components/ServiceIcon'
import { SmartImage } from '../components/SmartImage'
import { LoadError, Loading } from '../components/StatusMessage'
import { images, serviceImages, type SiteImage } from '../config/images'
import { faqGroups } from '../content/faq'
import { useAsync } from '../hooks/useAsync'
import { getWorkshopServices } from '../services/workshopService'
import type { ServiceCategory, WorkshopService } from '../types'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

// Services are grouped into three tracks, each with its own photo and introduction.
const tracks: { id: ServiceCategory; anchor: string; title: string; text: string; image: SiteImage }[] = [
  { id: 'service', anchor: 'service-and-repair', title: 'Service and repair', image: images.areaService,
    text: 'Manufacturer-level servicing, diagnostics, wheels and tires for cars and motorcycles. Every job starts with a written quote.' },
  { id: 'performance', anchor: 'performance', title: 'Performance engineering', image: images.workshopBays,
    text: 'Upgrades planned with data and validated on our dyno: calibration, exhaust, suspension and brakes that work together.' },
  { id: 'styling', anchor: 'styling-and-protection', title: 'Styling and protection', image: images.areaCustomization,
    text: 'Aero, carbon fiber, wraps, paint protection film and ceramic coatings, finished in our dust-controlled studio.' },
]

const steps = [
  { title: 'Consultation', text: 'Tell us about the vehicle and what you want from it. We ask how you drive before we suggest anything.' },
  { title: 'Inspection and quote', text: 'We inspect the vehicle and send a written quote with parts, labor and a completion date. Nothing starts until you approve it.' },
  { title: 'The work', text: 'Work is carried out in our own bays and studio, with photo updates from your service advisor.' },
  { title: 'Quality check and handover', text: 'A second technician checks every job. We road-test, explain what was done and hand over the records.' },
]

export default function Services() {
  const { data, loading, error } = useAsync(getWorkshopServices, [])
  const { hash } = useLocation()

  // Data loads asynchronously, so scroll to #service anchors once cards exist.
  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [data, hash])

  return (
    <>
      <Seo title="Automotive Services" description="Twelve services at Carbon Customs: maintenance, diagnostics, wheels and tires, motorcycles, performance upgrades, ECU tuning, exhausts, suspension and brakes, exterior styling, carbon fiber, wraps and PPF, ceramic coating." image={images.areaCustomization.src} />
      <PageHero eyebrow="Services" title="Engineering, service and studio work" image={images.areaCustomization}>
        <p>Twelve services across three disciplines, for cars and motorcycles. Every job starts with a conversation and a written quote.</p>
      </PageHero>

      <nav aria-label="Service categories" className="sticky top-0 z-30 border-b border-line bg-bg">
        <ul className="container-page flex gap-6 overflow-x-auto py-3 text-sm whitespace-nowrap md:gap-10">
          {tracks.map((t, i) => (
            <li key={t.id}>
              <a href={`#${t.anchor}`} className="link-line inline-flex min-h-11 items-center gap-2 text-muted hover:text-fg">
                <span className="font-display text-accent">{String(i + 1).padStart(2, '0')}</span>{t.title}
              </a>
            </li>
          ))}
          <li><a href="#how-it-works" className="link-line inline-flex min-h-11 items-center text-muted hover:text-fg">How it works</a></li>
          <li><a href="#faq" className="link-line inline-flex min-h-11 items-center text-muted hover:text-fg">FAQ</a></li>
        </ul>
      </nav>

      {loading ? <Loading label="Loading services" /> : error ? <LoadError /> : tracks.map((t, ti) => (
        <section key={t.id} id={t.anchor} className={`section scroll-mt-16 ${ti > 0 ? 'border-t border-line' : ''} ${ti === 1 ? 'bg-surface/40' : ''}`}>
          <div className="container-page">
            <div className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-20 ${ti % 2 ? 'lg:[&>*:first-child]:order-2' : ''}`}>
              <div data-reveal="image" className="overflow-hidden border border-line">
                <img src={t.image.src} srcSet={t.image.srcSet} sizes="(min-width: 1024px) 50vw, 100vw" alt={t.image.alt} width={t.image.width} height={t.image.height} loading={ti === 0 ? 'eager' : 'lazy'} decoding="async" className="reveal-zoom aspect-[16/10] w-full object-cover" />
              </div>
              <SectionHeading eyebrow={`${String(ti + 1).padStart(2, '0')} / ${String(tracks.length).padStart(2, '0')}`} title={t.title}>
                <p>{t.text}</p>
              </SectionHeading>
            </div>
            <ul className="mt-12 grid gap-6 md:grid-cols-2">
              {data!.filter((s) => s.category === t.id).map((s, i) => <ServiceCard key={s.id} s={s} i={i} />)}
            </ul>
          </div>
        </section>
      ))}

      <section id="how-it-works" className="section scroll-mt-16 border-t border-line">
        <div className="container-page">
          <SectionHeading eyebrow="How it works" title="From first message to handover" />
          <ol className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} data-reveal="up" style={stagger(i)} className="bg-bg p-6 md:p-8">
                <span className="font-display text-5xl font-semibold text-line-strong">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-6 text-2xl">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="faq" className="section scroll-mt-16 border-t border-line bg-surface/40">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <SectionHeading eyebrow="FAQ" title="Common questions">
            <p>More answers on the <Link to="/faq" className="link-line text-fg">FAQ page</Link>, and warranty details in our <Link to="/policies#service-warranty" className="link-line text-fg">policies</Link>.</p>
          </SectionHeading>
          <FaqList items={[...faqGroups[1].items.slice(0, 3), ...faqGroups[2].items.slice(0, 3)]} />
        </div>
      </section>

      <CtaSection title="Not sure what you need?" text="Describe the problem or the result you are after, and we will recommend the right service." image={images.areaService} />
    </>
  )
}

/** A service with its photo, benefits and what it includes; a bronze rule draws across the top on hover. */
function ServiceCard({ s, i }: { s: WorkshopService; i: number }) {
  const photo = serviceImages[s.id]
  return (
    <li id={s.id} data-reveal="up" style={stagger(i % 2)} className="flex scroll-mt-20">
      <article className="group relative flex flex-1 flex-col border border-line bg-surface transition-colors duration-500 before:absolute before:inset-x-0 before:-top-px before:z-10 before:h-px before:origin-left before:scale-x-0 before:bg-accent before:transition-transform before:duration-700 before:ease-[var(--ease)] hover:border-line-strong hover:before:scale-x-100">
        <figure className="relative overflow-hidden">
          <SmartImage src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 768px) 600px, 100vw" alt={photo.alt} width={photo.width} height={photo.height} className="aspect-[16/9] w-full object-cover transition-[scale] duration-700 ease-[var(--ease)] group-hover:scale-[1.04]" />
          <figcaption className="absolute bottom-2 right-2 bg-bg/80 px-1.5 py-0.5 text-[0.625rem] text-muted">Photo: {photo.credit.author}, {photo.credit.license} (<Link to="/credits" className="underline hover:text-fg">source</Link>)</figcaption>
          <span className="absolute left-4 top-4 flex size-11 items-center justify-center border border-line bg-bg/85">
            <ServiceIcon name={s.icon} className="size-5 text-accent" />
          </span>
        </figure>
        <div className="flex flex-1 flex-col p-6 md:p-8">
          <p className="text-xs text-muted">{s.appliesTo.length === 2 ? 'Cars and motorcycles' : 'Motorcycles'}</p>
          <h3 className="mt-2 text-3xl">{s.name}</h3>
          <p className="mt-3 leading-relaxed text-muted">{s.summary}</p>
          <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
            <div>
              <h4 className="text-xs uppercase tracking-[0.12em] text-accent">Benefits</h4>
              <ul className="mt-3 space-y-2">
                {s.benefits.map((b) => <li key={b} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{b}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="text-xs uppercase tracking-[0.12em] text-accent">Includes</h4>
              <ul className="mt-3 space-y-2">
                {s.includes.map((item) => <li key={item} className="flex gap-2.5"><span className="mt-2 h-px w-3 shrink-0 bg-accent" aria-hidden />{item}</li>)}
              </ul>
            </div>
          </div>
          <Link
            aria-label={`Book ${s.name}`}
            to={`/contact?${new URLSearchParams({ topic: 'Book a service', subject: `Service request: ${s.name}` })}`}
            className="mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-8 font-display text-base font-semibold uppercase tracking-[0.06em] text-accent hover:text-accent-hover"
          >
            Book this service <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
      </article>
    </li>
  )
}
