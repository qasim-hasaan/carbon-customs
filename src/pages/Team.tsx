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
      <PageHero eyebrow="Meet the team" title="The people behind every build." image={images.team}>
        <p>Eight specialists across the showroom, workshop, studio and warehouse. Each of them knows your vehicle by name, not by job number.</p>
      </PageHero>

      <section className="section">
        <div className="container-page">
          <SectionHeading eyebrow="Leadership and specialists" title="Who you will meet" />
          <ul className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m, i) => {
              const photo = teamPortrait(m.id, m.name)
              return (
                <li key={m.id} id={m.id} data-reveal="up" style={{ '--i': i % 4 } as CSSProperties} className="group scroll-mt-24">
                  <div className="overflow-hidden border border-line">
                    <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading={i < 4 ? 'eager' : 'lazy'} decoding="async"
                      className="aspect-[4/5] w-full object-cover grayscale-[35%] transition-[filter,scale] duration-700 ease-[var(--ease)] group-hover:scale-[1.03] group-hover:grayscale-0" />
                  </div>
                  <p className="mt-5 text-xs uppercase tracking-[0.14em] text-accent">{m.department}</p>
                  <h3 className="mt-2 text-3xl">{m.name}</h3>
                  <p className="mt-1 text-sm text-fg/85">{m.title}</p>
                  <p className="mt-4 text-sm leading-relaxed text-muted">{m.bio}</p>
                  <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${m.name}'s expertise`}>
                    {m.skills.map((s) => <li key={s} className="border border-line px-2.5 py-1 text-xs text-muted">{s}</li>)}
                  </ul>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <TeamSection />

      <CtaSection title="Talk to the right person" text="Tell us what you need and we will put you in touch with the specialist who handles it." image={images.areaLounge} />
    </>
  )
}
