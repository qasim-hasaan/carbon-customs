import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { CtaSection } from '../components/CtaSection'
import { FacilityTour } from '../components/FacilityTour'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { images } from '../config/images'

const activities = [
  'Scheduled servicing and oil changes',
  'Brake, tire and suspension work',
  'Clutch, transmission and drivetrain repairs',
  'Cooling, exhaust and electrical repairs',
  'Pre-sale preparation of showroom vehicles',
  'Pre-purchase and condition inspections',
]

const capabilities = [
  { title: 'Cars', text: 'Sports cars, performance sedans, SUVs and off-road vehicles.' },
  { title: 'Motorcycles', text: 'Sportbikes, naked bikes, adventure tourers and cruisers.' },
]

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export default function Workshop() {
  return (
    <>
      <Seo title="Workshop" description="Inside the Carbon Customs workshop: service bays, diagnostic stations and a detailing area for cars and motorcycles, next to the showroom floor." image={images.areaService.src} />
      <PageHero index="The workshop" title="Where every vehicle is prepared, serviced and built" image={images.areaService}>
        <p>Our workshop sits next to the showroom floor. It prepares the vehicles we sell and services, repairs and customizes the ones our customers bring in.</p>
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading title="Day-to-day work" />
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {activities.map((a, i) => <li key={a} data-reveal="up" style={stagger(i)} className="py-4">{a}</li>)}
            </ul>
            <Link to="/services" className="btn btn-secondary mt-8">See all services</Link>
          </div>
          <div>
            <img src={images.workshopBays.src} srcSet={images.workshopBays.srcSet} sizes="(min-width: 1024px) 45vw, 100vw" alt={images.workshopBays.alt} width={images.workshopBays.width} height={images.workshopBays.height} loading="lazy" decoding="async" className="aspect-[4/3] w-full border border-line object-cover" />
            <dl className="mt-8 grid gap-6 sm:grid-cols-2">
              {capabilities.map(({ title, text }) => (
                <div key={title}>
                  <dt className="font-display text-2xl font-semibold uppercase">{title}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <FacilityTour />

      <CtaSection title="Book your vehicle in" text="Tell us about your car or motorcycle and the work you need. We will get back to you to arrange a time." topic="Book a service" />
    </>
  )
}
