import { ArrowRight, Plus } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import { ChapterMark } from '../components/Chapter'
import { CtaSection } from '../components/CtaSection'
import { FaqList } from '../components/Faq'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { Seo } from '../components/Seo'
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
  { title: 'The work', text: 'Done in our own bays and studio, with photo updates from your service advisor.' },
  { title: 'Quality check and handover', text: 'A second technician checks every job. We road-test it, walk you through the work and hand over the records.' },
]

export default function Services() {
  const { data, loading, error } = useAsync(getWorkshopServices, [])
  const { hash } = useLocation()
  // Each discipline's photo follows its last opened row, back to the default when that row closes.
  const [picked, setPicked] = useState<Record<string, string | undefined>>({})
  const pick = (track: string, id: string, open: boolean) =>
    setPicked((p) => (open ? { ...p, [track]: id } : p[track] === id ? { ...p, [track]: undefined } : p))

  // Data loads asynchronously, so act on #anchors once rows exist; a #service-id opens that service's row.
  useEffect(() => {
    if (!data || !hash) return
    const el = document.getElementById(hash.slice(1))
    if (el instanceof HTMLDetailsElement) el.open = true
    el?.scrollIntoView()
  }, [data, hash])

  return (
    <>
      <Seo title="Automotive Services" description="Twelve services at Carbon Customs: maintenance, diagnostics, wheels and tires, motorcycles, performance upgrades, ECU tuning, exhausts, suspension and brakes, exterior styling, carbon fiber, wraps and PPF, ceramic coating." image={images.servicesBanner.src} />
      <PageHero index="Services" title="Engineering, service and studio work" image={images.servicesBanner}>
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
        const rows = data!.filter((s) => s.category === t.id)
        const shown = picked[t.id] ?? t.photo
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
                <div className="lg:col-span-5">
                  <div data-reveal="image" className="overflow-hidden lg:sticky lg:top-28">
                    <div className="settle-in relative aspect-[16/10] bg-surface">
                      {rows.map((s) => {
                        const p = serviceImages[s.id]
                        const on = s.id === shown
                        return p && <img key={s.id} src={p.src} srcSet={p.srcSet} sizes="(min-width: 1024px) 38vw, 100vw" alt={on ? p.alt : ''} aria-hidden={!on} width={p.width} height={p.height} loading="lazy" decoding="async"
                          className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-700 ease-[var(--ease)] motion-reduce:transition-none ${on ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`} />
                      })}
                    </div>
                  </div>
                </div>
                <ul className="border-t border-line-strong lg:col-span-7">
                  {rows.map((s) => <ServiceRow key={s.id} s={s} n={data!.indexOf(s) + 1} onToggle={(open) => pick(t.id, s.id, open)} />)}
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
function ServiceRow({ s, n, onToggle }: { s: WorkshopService; n: number; onToggle: (open: boolean) => void }) {
  return (
    <li className="border-b border-line">
      <details id={s.id} className="group scroll-mt-20" onToggle={(e) => onToggle(e.currentTarget.open)}>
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
