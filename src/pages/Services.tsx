import { ArrowRight } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import { CtaSection } from '../components/CtaSection'
import { FaqList } from '../components/Faq'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { Seo } from '../components/Seo'
import { SmartImage } from '../components/SmartImage'
import { LoadError, Loading } from '../components/StatusMessage'
import { images, serviceImages } from '../config/images'
import { faqGroups } from '../content/faq'
import { serviceTracks } from '../content/serviceTracks'
import { useAsync } from '../hooks/useAsync'
import { getWorkshopServices } from '../services/workshopService'
import type { WorkshopService } from '../types'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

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
      <PageHero title="Engineering, service and studio work" image={images.areaCustomization}>
        <p>Twelve services across three disciplines, for cars and motorcycles. Every job starts with a conversation and a written quote.</p>
      </PageHero>

      <nav aria-label="Service categories" className="sticky top-0 z-30 border-b border-line bg-bg">
        <ul className="container-page flex gap-6 overflow-x-auto py-1 text-sm whitespace-nowrap md:gap-10">
          {serviceTracks.map((t) => (
            <li key={t.id}><a href={`#${t.anchor}`} className="link-line inline-flex min-h-11 items-center text-muted hover:text-fg">{t.title}</a></li>
          ))}
          <li><a href="#how-it-works" className="link-line inline-flex min-h-11 items-center text-muted hover:text-fg">How it works</a></li>
          <li><a href="#faq" className="link-line inline-flex min-h-11 items-center text-muted hover:text-fg">FAQ</a></li>
        </ul>
      </nav>

      {loading ? <Loading label="Loading services" /> : error ? <LoadError /> : serviceTracks.map((t, ti) => (
        <section key={t.id} id={t.anchor} className={`section scroll-mt-12 ${ti > 0 ? 'border-t border-line' : ''}`}>
          <div className="container-page">
            <SectionHeading title={t.title}><p>{t.text}</p></SectionHeading>
            <ul className="mt-12 grid gap-6 md:grid-cols-2">
              {data!.filter((s) => s.category === t.id).map((s, i) => <ServiceCard key={s.id} s={s} i={i} />)}
            </ul>
          </div>
        </section>
      ))}

      <section id="how-it-works" className="section scroll-mt-16 border-t border-line">
        <div className="container-page">
          <SectionHeading title="From first message to handover" />
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} data-reveal="up" style={stagger(i)} className="border-t border-line-strong pt-5">
                <span className="font-display text-2xl font-semibold text-accent">{i + 1}</span>
                <h3 className="mt-3 text-2xl">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="faq" className="section scroll-mt-16 border-t border-line bg-surface/40">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <SectionHeading title="Common questions">
            <p>More answers on the <Link to="/faq" className="text-link">FAQ page</Link>, and warranty details in our <Link to="/policies#service-warranty" className="text-link">policies</Link>.</p>
          </SectionHeading>
          <FaqList items={[...faqGroups[1].items.slice(0, 3), ...faqGroups[2].items.slice(0, 3)]} />
        </div>
      </section>

      <CtaSection title="Not sure what you need?" text="Describe the problem or the result you are after, and we will recommend the right service." topic="Book a service" />
    </>
  )
}

/** A service with its photo, benefits and what it includes. */
function ServiceCard({ s, i }: { s: WorkshopService; i: number }) {
  const photo = serviceImages[s.id]
  return (
    <li id={s.id} data-reveal="up" style={stagger(i % 2)} className="flex scroll-mt-20">
      <article className="flex flex-1 flex-col border border-line bg-surface">
        <SmartImage src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 1280px) 596px, (min-width: 768px) 47vw, 100vw" alt={photo.alt} width={photo.width} height={photo.height} className="aspect-[16/9] w-full object-cover md:aspect-[2/1]" />
        <div className="flex flex-1 flex-col p-5 md:p-8">
          <h3 className="text-2xl md:text-3xl">{s.name}</h3>
          <p className="mt-3 leading-relaxed text-muted">{s.summary}</p>
          <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-6 text-sm leading-snug">
            <ServiceList title="Why it matters" items={s.benefits} />
            <ServiceList title="What is included" items={s.includes} />
          </div>
          <Link
            to={`/contact?${new URLSearchParams({ topic: 'Book a service', subject: `Service request: ${s.name}` })}`}
            className="group mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-6 font-display text-base font-semibold uppercase tracking-[0.06em] text-accent hover:text-accent-hover"
          >
            Book this service<span className="sr-only">: {s.name}</span> <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
      </article>
    </li>
  )
}

function ServiceList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="font-sans text-sm font-medium normal-case tracking-normal text-muted">{title}</h4>
      <ul className="mt-3 space-y-2.5">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}
