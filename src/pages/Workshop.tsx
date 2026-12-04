import { ArrowRight, Bike, Car, Cpu, PaintBucket, Sofa, Warehouse } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { CtaSection } from '../components/CtaSection'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { ServiceIcon } from '../components/ServiceIcon'
import { TeamSection } from '../components/TeamSection'
import { images } from '../config/images'
import { useAsync } from '../hooks/useAsync'
import { getWorkshopServices } from '../services/workshopService'

const facilities = [
  { icon: Warehouse, title: 'Service bays', text: 'Open, well-lit bays with vehicle lifts, organized tool storage and clear workspace around every car or motorcycle.' },
  { icon: Cpu, title: 'Diagnostic stations', text: 'Computer diagnostic equipment for reading fault codes, monitoring live data and testing electrical systems.' },
  { icon: PaintBucket, title: 'Detailing area', text: 'A separate space for washing, paint correction and protective coatings, away from mechanical work.' },
  { icon: Sofa, title: 'Customer lounge', text: 'A comfortable space beside the showroom floor where you can wait or talk through your build.' },
]

const activities = [
  'Scheduled servicing and oil changes',
  'Brake, tyre and suspension work',
  'Clutch, transmission and drivetrain repairs',
  'Cooling, exhaust and electrical repairs',
  'Pre-sale preparation of showroom vehicles',
  'Pre-purchase and condition inspections',
]

const capabilities = [
  { icon: Car, title: 'Cars', text: 'Sports cars, performance saloons, SUVs and off-road vehicles.' },
  { icon: Bike, title: 'Motorcycles', text: 'Sportbikes, naked bikes, adventure tourers and cruisers.' },
]

export default function Workshop() {
  const services = useAsync(getWorkshopServices, [])
  return (
    <>
      <Seo title="Workshop" description="Inside the Carbon Customs workshop: service bays, diagnostic stations and a detailing area for cars and motorcycles, next to the showroom floor." image={images.areaService.src} />
      <PageHero eyebrow="Workshop" title="Where every vehicle is prepared, serviced and built." image={images.areaService}>
        <p>Our workshop sits next to the showroom floor. It prepares the vehicles we sell and services, repairs and customizes the ones our customers bring in.</p>
      </PageHero>

      <section className="section">
        <div className="container-page">
          <SectionHeading eyebrow="Environment and facilities" title="A clean, organized place to work">
            <p>A tidy workshop leads to careful work. Each area has a defined purpose, so vehicles move from inspection to finished job without clutter or confusion.</p>
          </SectionHeading>
          <ul className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {facilities.map(({ icon: Icon, title, text }, i) => (
              <li key={title} data-reveal="up" style={{ '--i': i } as CSSProperties} className="bg-bg p-6 md:p-8">
                <Icon className="size-6 text-accent" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-6 text-2xl">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <TeamSection />

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading eyebrow="Maintenance and repair" title="Day-to-day workshop activity" />
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {activities.map((a, i) => (
                <li key={a} data-reveal="up" style={{ '--i': i } as CSSProperties} className="flex items-baseline gap-5 py-4">
                  <span className="font-display text-sm text-accent">{String(i + 1).padStart(2, '0')}</span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <SectionHeading eyebrow="Capabilities" title="Cars and motorcycles, side by side" />
            <ul className="mt-8 space-y-4">
              {capabilities.map(({ icon: Icon, title, text }, i) => (
                <li key={title} data-reveal="up" style={{ '--i': i + 1 } as CSSProperties} className="flex gap-5 border border-line bg-surface p-6">
                  <Icon className="size-7 shrink-0 text-accent" strokeWidth={1.5} aria-hidden />
                  <div><h3 className="text-2xl">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="container-page">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading eyebrow="Services offered" title="What you can book" />
            <Link to="/services" className="btn btn-secondary self-start md:self-auto">Service details</Link>
          </div>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {services.data?.map((s, i) => (
              <li key={s.id} data-reveal="up" style={{ '--i': i % 4 } as CSSProperties}>
                <Link to={`/services#${s.id}`} className="group flex min-h-14 items-center gap-3 border border-line px-4 py-3 transition-colors hover:border-line-strong hover:bg-surface">
                  <ServiceIcon name={s.icon} className="size-5 text-accent" />
                  <span className="flex-1 text-sm">{s.name}</span>
                  <ArrowRight className="size-4 text-muted transition-[translate,color] duration-500 ease-[var(--ease)] group-hover:translate-x-1 group-hover:text-accent" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaSection title="Book your vehicle in" text="Tell us about your car or motorcycle and the work you need. We will get back to you to arrange a time." />
    </>
  )
}
