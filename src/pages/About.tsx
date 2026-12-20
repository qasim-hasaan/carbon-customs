import type { CSSProperties } from 'react'
import { CtaSection } from '../components/CtaSection'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { StatsBand } from '../components/StatsBand'
import { TeamSection } from '../components/TeamSection'
import { images } from '../config/images'
import { siteConfig, yearsInBusiness } from '../config/site'
import { achievements, milestones, mission, reasons, vision } from '../content/company'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export default function About() {
  return (
    <>
      <Seo title="About Us" description={`Founded in ${siteConfig.established}, Carbon Customs is a showroom, performance workshop, customization studio and parts store in Tempe, Arizona.`} image={images.facilityExterior.src} />
      <PageHero index="About Carbon Customs" title="Built by enthusiasts. Run by engineers." image={images.facilityExterior}>
        <p>Two bays and a dyno in {siteConfig.established}. Today a showroom, a workshop and a finishing studio, still run by people who know the cars by sound.</p>
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <SectionHeading title={`${yearsInBusiness} years from two bays to one address`}>
            <p>It started with one promise: treat every car like our own. Customers kept asking us to find their next car, protect it and make it faster, so we learned to do each, one bay at a time.</p>
          </SectionHeading>
          <ol className="relative border-l border-line">
            {milestones.map((m, i) => (
              <li key={m.year} data-reveal="up" style={stagger(i % 3)} className="relative pb-10 pl-8 last:pb-0">
                <span className="absolute -left-[5px] top-2 size-[9px] rounded-full border border-accent bg-bg" aria-hidden />
                <p className="font-display text-2xl font-semibold text-accent">{m.year}</p>
                <h3 className="mt-1 text-2xl">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{m.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <StatsBand />

      <section className="section">
        <div className="container-page grid gap-12 md:grid-cols-2 lg:gap-20">
          {[{ title: 'What we do', text: mission }, { title: 'Where we are headed', text: vision }].map(({ title, text }, i) => (
            <div key={title} data-reveal="up" style={stagger(i)}>
              <h2 className="text-2xl text-muted">{title}</h2>
              <p className="mt-4 text-xl leading-relaxed md:text-2xl md:leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section border-t border-line bg-surface/40">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading title="Why owners choose us" />
            <ul className="mt-10 space-y-8">
              {reasons.map((r, i) => (
                <li key={r.title} data-reveal="up" style={stagger(i)} className="border-t border-line pt-6">
                  <h3 className="text-2xl">{r.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{r.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div data-reveal="image" className="overflow-hidden border border-line">
              <img src={images.showroomInterior.src} srcSet={images.showroomInterior.srcSet} sizes="(min-width: 1024px) 50vw, 100vw" alt={images.showroomInterior.alt} width={images.showroomInterior.width} height={images.showroomInterior.height} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
            </div>
            <h3 className="mt-10 text-2xl">Experience and expertise</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {achievements.map((a) => <li key={a} className="flex gap-3 leading-relaxed text-muted"><span className="mt-2.5 h-px w-4 shrink-0 bg-accent" aria-hidden />{a}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <TeamSection />

      <CtaSection title="Come and see us" text="Visit the showroom, bring your vehicle to the workshop, or start planning a build." topic="Book a viewing" />
    </>
  )
}
