import { ArrowRight, Plus } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import { ChapterMark } from '../components/Chapter'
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

  // Data loads asynchronously, so act on #anchors once rows exist; a #service-id opens that service's row.
  useEffect(() => {
    if (!data || !hash) return
    const el = document.getElementById(hash.slice(1))
    if (el instanceof HTMLDetailsElement) el.open = true
    el?.scrollIntoView()
  }, [data, hash])

  return (
    <>
      <Seo title="Automotive Services" description="Twelve services at Carbon Customs: maintenance, diagnostics, wheels and tires, motorcycles, performance upgrades, ECU tuning, exhausts, suspension and brakes, exterior styling, carbon fiber, wraps and PPF, ceramic coating." image={images.areaCustomization.src} />
      <PageHero index="Services" title="Engineering, service and studio work" image={images.areaCustomization}>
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

      {loading ? <Loading label="Loading services" /> : error ? <LoadError /> : serviceTracks.map((t, ti) => {
        const photo = serviceImages[t.photo]
        return (
          <section key={t.id} id={t.anchor} className={`section scroll-mt-12 ${ti > 0 ? 'border-t border-line' : ''}`}>
            <div className="container-page">
              <div className="grid gap-6 lg:grid-cols-12 lg:items-end" data-reveal="up">
                <div className="lg:col-span-8">
                  <ChapterMark n={String(ti + 1).padStart(2, '0')}>Discipline</ChapterMark>
                  <h2 className="display mt-5 text-[clamp(3rem,7vw,7rem)]">{t.title}</h2>
                </div>
                <p className="max-w-md leading-relaxed text-muted md:text-lg lg:col-span-4">{t.text}</p>
              </div>
              <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-12">
                {photo && (
                  <div className="lg:col-span-5">
                    <div data-reveal="image" className="overflow-hidden lg:sticky lg:top-28">
                      <SmartImage src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 1024px) 38vw, 100vw" alt={photo.alt} width={photo.width} height={photo.height} style={{ objectPosition: photo.position }} className="settle-in aspect-[16/10] w-full object-cover" />
                    </div>
                  </div>
                )}
                <ul className="border-t border-line-strong lg:col-span-7">
                  {data!.filter((s) => s.category === t.id).map((s) => <ServiceRow key={s.id} s={s} n={data!.indexOf(s) + 1} />)}
                </ul>
              </div>
            </div>
          </section>
        )
      })}

      <section id="how-it-works" className="section scroll-mt-16 border-t border-line">
        <div className="container-page">
          <SectionHeading title="From first message to handover" />
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} data-reveal="up" style={stagger(i)} className="border-t border-line-strong pt-5">
                <span className="label text-accent">{String(i + 1).padStart(2, '0')}</span>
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

/** One service as a disclosure row: index and name; opening it shows what it is, what is included and the booking link. */
function ServiceRow({ s, n }: { s: WorkshopService; n: number }) {
  return (
    <li className="border-b border-line">
      <details id={s.id} className="group scroll-mt-20">
        <summary className="flex min-h-20 cursor-pointer list-none items-center gap-5 py-4 transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
          <span className="label w-6 shrink-0 text-accent">{String(n).padStart(2, '0')}</span>
          <h3 className="flex-1 font-display text-3xl font-semibold uppercase leading-none md:text-[2.5rem]">{s.name}</h3>
          <Plus className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden />
        </summary>
        <div className="grid gap-x-10 gap-y-6 pb-10 sm:pl-11 md:grid-cols-2">
          <p className="leading-relaxed text-muted">{s.summary}</p>
          <div>
            <h4 className="label text-muted">What's included</h4>
            <ul className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
              {s.includes.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <Link
            to={`/book?${new URLSearchParams({ service: s.id })}`}
            className="group/book inline-flex min-h-11 items-center gap-2 font-display text-lg font-semibold uppercase tracking-[0.06em] text-fg hover:text-accent md:col-span-2"
          >
            Book {s.name.toLowerCase()} <ArrowRight className="size-4 transition-transform duration-300 group-hover/book:translate-x-1" aria-hidden />
          </Link>
        </div>
      </details>
    </li>
  )
}
