import type { CSSProperties } from 'react'
import { CtaSection } from '../components/CtaSection'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { Seo } from '../components/Seo'
import { TeamSection } from '../components/TeamSection'
import { images, teamPortrait } from '../config/images'
import { team } from '../content/team'

export default function Team() {
  return (
    <>
      <Seo title="Meet the Team" description="Meet the eight people behind Carbon Customs: leadership, sales, performance engineering, workshop, studio, parts and customer experience." image={images.team.src} />
      <PageHero index="The team" title="The people behind every build" ruled={false}>
        <p>Eight specialists across the showroom, workshop, studio and warehouse. Select a person to jump to their profile.</p>
      </PageHero>

      <TeamSection heading={false} />

      <section className="section border-t border-line">
        <div className="container-page">
          <SectionHeading title="Who you will meet" />
          <ul className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m, i) => {
              const photo = teamPortrait(m.id, m.name)
              return (
                <li key={m.id} id={m.id} data-reveal="up" style={{ '--i': i % 4 } as CSSProperties} className="scroll-mt-24">
                  <div className="overflow-hidden border border-line">
                    <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" decoding="async"
                      className="aspect-[4/5] w-full object-cover max-sm:aspect-square max-sm:object-top" />
                  </div>
                  <h3 className="mt-5 text-3xl">{m.name}</h3>
                  <p className="mt-1.5 text-sm">{m.title}</p>
                  <p className="text-sm text-muted">{m.department}</p>
                  <p className="mt-4 text-sm leading-relaxed text-muted">{m.bio}</p>
                  <ul className="mt-4 border-t border-line text-sm" aria-label={`${m.name}'s expertise`}>
                    {m.skills.map((s) => <li key={s} className="border-b border-line py-2">{s}</li>)}
                  </ul>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <CtaSection title="Talk to the right person" text="Tell us what you need and we will put you in touch with the specialist who handles it." />
    </>
  )
}
