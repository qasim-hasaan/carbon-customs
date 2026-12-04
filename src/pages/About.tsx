import { Award, Compass, Target } from 'lucide-react'
import type { CSSProperties } from 'react'
import { CtaSection } from '../components/CtaSection'
import { FacilityTour } from '../components/FacilityTour'
import { PageHero } from '../components/PageHero'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { StatsBand } from '../components/StatsBand'
import { TeamSection } from '../components/TeamSection'
import { images } from '../config/images'
import { siteConfig, yearsInBusiness } from '../config/site'
import { achievements, companyIntro, milestones, mission, reasons, values, vision } from '../content/company'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export default function About() {
  return (
    <>
      <Seo title="About Us" description={`Founded in ${siteConfig.established}, Carbon Customs combines a premium showroom, performance engineering workshop, customization studio and parts warehouse in Tempe, Arizona.`} image={images.facilityExterior.src} />
      <PageHero eyebrow="About us" title="Built by enthusiasts. Run by engineers." image={images.facilityExterior}>
        <p>{companyIntro}</p>
      </PageHero>

      <StatsBand />

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <SectionHeading eyebrow="Our story" title={`${yearsInBusiness} years from two bays to one address.`}>
            <p>Carbon Customs began in {siteConfig.established} as a two-bay workshop with a single dynamometer and a simple promise: work on every car as if it were our own. Customers kept asking us to find their next car, protect it and make it faster, so we grew into each of those things in turn.</p>
            <p className="mt-4">Today the showroom, workshop, studio and warehouse share one building, one team and one record of every vehicle.</p>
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

      <section className="section border-t border-line bg-surface/40">
        <div className="container-page">
         <div className="grid gap-px border border-line bg-line md:grid-cols-2">
          {[{ icon: Target, title: 'Mission', text: mission }, { icon: Compass, title: 'Vision', text: vision }].map(({ icon: Icon, title, text }, i) => (
            <div key={title} data-reveal="up" style={stagger(i)} className="bg-bg p-8 md:p-12">
              <Icon className="size-7 text-accent" strokeWidth={1.5} aria-hidden />
              <h2 className="mt-6 text-4xl">{title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-fg/85">{text}</p>
            </div>
          ))}
         </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="container-page">
          <SectionHeading eyebrow="Values" title="How we work" />
          <ul className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <li key={v.title} data-reveal="up" style={stagger(i)} className="bg-bg p-6 md:p-8">
                <span className="font-display text-4xl font-semibold text-line-strong">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-5 text-2xl">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{v.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section border-t border-line bg-surface/40">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading eyebrow="Why Carbon Customs" title="Why owners choose us" />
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
              <img src={images.showroomInterior.src} srcSet={images.showroomInterior.srcSet} sizes="(min-width: 1024px) 50vw, 100vw" alt={images.showroomInterior.alt} width={images.showroomInterior.width} height={images.showroomInterior.height} loading="lazy" decoding="async" className="reveal-zoom aspect-[4/3] w-full object-cover" />
            </div>
            <h3 className="mt-10 flex items-center gap-3 text-2xl"><Award className="size-6 text-accent" strokeWidth={1.5} aria-hidden /> Experience and expertise</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {achievements.map((a) => <li key={a} className="flex gap-3 leading-relaxed text-muted"><span className="mt-2.5 h-px w-4 shrink-0 bg-accent" aria-hidden />{a}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <TeamSection showLink />
      <FacilityTour />

      <CtaSection title="Come and see us" text="Visit the showroom, bring your vehicle to the workshop, or start planning a build." image={images.showroomInterior} />
    </>
  )
}
