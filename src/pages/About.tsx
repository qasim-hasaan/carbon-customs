import { Car, Handshake, Paintbrush, ShieldCheck, Wrench } from 'lucide-react'
import type { CSSProperties } from 'react'
import { CtaSection } from '../components/CtaSection'
import { FacilityTour } from '../components/FacilityTour'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { TeamSection } from '../components/TeamSection'
import { images } from '../config/images'

const parts = [
  { icon: Car, title: 'Vehicle sales', text: 'A curated showroom of cars and motorcycles, each prepared and checked in our own workshop.' },
  { icon: Wrench, title: 'Workshop services', text: 'Maintenance, diagnostics and repairs, whether you bought your vehicle from us or not.' },
  { icon: Paintbrush, title: 'Customization', text: 'Styling and performance work planned around how you use your vehicle.' },
]

const values = [
  { icon: ShieldCheck, title: 'Commitment to quality', text: 'We would rather take longer and do the job properly. Work is checked before it is handed back, and we explain what was done and why.' },
  { icon: Handshake, title: 'Customer experience', text: 'Clear quotes, honest advice and updates while your vehicle is with us. If something is not worth doing, we will say so.' },
]

export default function About() {
  return (
    <>
      <Seo title="About" description="Carbon Customs combines a vehicle showroom with a working automotive workshop, so the people who sell your vehicle are the people who look after it." image={images.facilityExterior.src} />
      <PageHero eyebrow="About" title="Sales, service and custom work under one roof." image={images.facilityExterior}>
        <p>Carbon Customs combines a vehicle showroom with a working automotive workshop, so the people who sell your vehicle are the same people who look after it.</p>
      </PageHero>

      <section className="section">
        <div className="container-page">
          <SectionHeading eyebrow="What we do" title="Three parts, one team" />
          <ul className="mt-12 grid gap-px border border-line bg-line md:grid-cols-3">
            {parts.map(({ icon: Icon, title, text }, i) => (
              <li key={title} data-reveal="up" style={{ '--i': i } as CSSProperties} className="bg-bg p-6 md:p-8">
                <Icon className="size-6 text-accent" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-6 text-2xl">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section border-t border-line bg-surface/40">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-20">
          <SectionHeading eyebrow="Philosophy" title="Know the vehicle. Respect the owner.">
            <p>Every car and motorcycle has a history and an owner who cares about it. We treat each one that way, from the first inspection to the final detail.</p>
            <p className="mt-4">Bringing sales, servicing and customization together means nothing is lost between departments: the workshop knows what the showroom sold, and the showroom knows what the workshop found.</p>
          </SectionHeading>
          <ul className="space-y-8">
            {values.map(({ icon: Icon, title, text }, i) => (
              <li key={title} data-reveal="up" style={{ '--i': i + 1 } as CSSProperties} className="flex gap-5">
                <Icon className="size-7 shrink-0 text-accent" strokeWidth={1.5} aria-hidden />
                <div><h3 className="text-2xl">{title}</h3><p className="mt-2 leading-relaxed text-muted">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <TeamSection />
      <FacilityTour />

      <CtaSection title="Come and see us" text="Visit the showroom, bring your vehicle to the workshop, or start planning a build." image={images.showroomInterior} />
    </>
  )
}
