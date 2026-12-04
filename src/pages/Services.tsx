import { ArrowRight, Plus } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import { CtaSection } from '../components/CtaSection'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { Seo } from '../components/Seo'
import { ServiceIcon } from '../components/ServiceIcon'
import { LoadError, Loading } from '../components/StatusMessage'
import { images, type SiteImage } from '../config/images'
import { useAsync } from '../hooks/useAsync'
import { getWorkshopServices } from '../services/workshopService'
import type { ServiceCategory, WorkshopService } from '../types'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

// Services are grouped into three tracks, each with its own photo and introduction.
const tracks: { id: ServiceCategory; anchor: string; title: string; text: string; image: SiteImage }[] = [
  { id: 'service', anchor: 'service-and-repair', title: 'Service and repair', image: images.areaService,
    text: 'Scheduled maintenance, fault finding and mechanical repairs for cars and motorcycles. Work is explained and quoted before it starts.' },
  { id: 'custom', anchor: 'customization-and-performance', title: 'Customization and performance', image: images.areaCustomization,
    text: 'Styling, wheels, lighting and performance parts, planned around how you drive or ride and fitted in our own workshop.' },
  { id: 'care', anchor: 'care-and-inspection', title: 'Care and inspection', image: images.workshopBays,
    text: 'Detailing to restore and protect the finish, and independent condition checks before you buy, sell or travel.' },
]

// Each step restates how the workshop already describes its process elsewhere on the site.
const steps = [
  { title: 'Tell us what you need', text: 'Send a message or visit us. Describe the vehicle and the problem, or the result you are after.' },
  { title: 'Inspection and quote', text: 'We look at the vehicle and give you a clear quote. No work starts until you agree to it.' },
  { title: 'The work', text: 'Your vehicle is worked on in our own workshop, and we keep you updated while it is with us.' },
  { title: 'Checked and handed back', text: 'Work is checked before handover, and we explain what was done and why.' },
]

const faqs = [
  { q: 'Do you work on vehicles that were not bought from Carbon Customs?', a: 'Yes. Maintenance, diagnostics, repairs and customization are open to any car or motorcycle, wherever you bought it.' },
  { q: 'Do you service motorcycles as well as cars?', a: 'Yes. Motorcycles have their own servicing track, covering sport, touring, adventure and cruiser models, from chain care to valve clearance checks.' },
  { q: 'How do I get a quote?', a: 'Send us a message through the contact page with the vehicle and the work you need. We will arrange to look at it and quote before any work begins.' },
  { q: 'Can you inspect a vehicle before I buy it?', a: 'Yes. A pre-purchase inspection includes a multi-point condition report, a road test and photo documentation.' },
  { q: 'Are showroom vehicles checked before they are sold?', a: 'Every vehicle in the showroom is inspected in our workshop before it is listed.' },
  { q: 'Can I plan a custom build before committing?', a: 'Yes. Try finishes in the 3D configurator, then talk the build through with us. Customization is planned with you before anything is fitted.' },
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
      <Seo title="Workshop Services" description="Servicing, diagnostics, repairs, customization, performance upgrades, detailing and inspections for cars and motorcycles at the Carbon Customs workshop." image={images.areaCustomization.src} />
      <PageHero eyebrow="Services" title="Workshop services" image={images.areaCustomization}>
        <p>Maintenance, repairs, upgrades and care for cars and motorcycles. Every job starts with a conversation and a clear quote.</p>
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
              <div data-reveal="image" className="border border-line">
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
            <p>Something else on your mind? <Link to="/contact" className="link-line text-fg">Send us a message</Link>.</p>
          </SectionHeading>
          <div className="border-t border-line">
            {faqs.map((f, i) => (
              <details key={f.q} data-reveal="up" style={stagger(i)} className="group border-b border-line">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-xl font-semibold uppercase leading-tight transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="size-5 shrink-0 text-accent transition-transform duration-300 group-open:rotate-45" aria-hidden />
                </summary>
                <p className="max-w-2xl pb-6 leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaSection title="Not sure what you need?" text="Describe the problem or the result you are after, and we will recommend the right service." image={images.areaService} />
    </>
  )
}

/** A service with what it includes; a bronze rule draws across the top on hover. */
function ServiceCard({ s, i }: { s: WorkshopService; i: number }) {
  return (
    <li id={s.id} data-reveal="up" style={stagger(i % 2)} className="flex scroll-mt-20">
      <div className="group relative flex flex-1 flex-col border border-line bg-surface p-6 transition-colors duration-500 before:absolute before:inset-x-0 before:-top-px before:h-px before:origin-left before:scale-x-0 before:bg-accent before:transition-transform before:duration-700 before:ease-[var(--ease)] hover:border-line-strong hover:before:scale-x-100 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <span className="flex size-12 items-center justify-center border border-line bg-bg transition-colors duration-500 group-hover:border-accent">
            <ServiceIcon name={s.icon} className="size-6 text-accent" />
          </span>
          <span className="text-xs text-muted">{s.appliesTo.length === 2 ? 'Cars and motorcycles' : 'Motorcycles'}</span>
        </div>
        <h3 className="mt-6 text-3xl">{s.name}</h3>
        <p className="mt-3 leading-relaxed text-muted">{s.summary}</p>
        <ul className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {s.includes.map((item) => (
            <li key={item} className="flex gap-3"><span className="mt-2 h-px w-3 shrink-0 bg-accent" aria-hidden />{item}</li>
          ))}
        </ul>
        <Link
          aria-label={`Request this service: ${s.name}`}
          to={`/contact?${new URLSearchParams({ subject: `Service request: ${s.name}` })}`}
          className="mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-8 font-display text-base font-semibold uppercase tracking-[0.06em] text-accent hover:text-accent-hover"
        >
          Request this service <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
    </li>
  )
}
