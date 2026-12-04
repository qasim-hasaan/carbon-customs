import type { CSSProperties } from 'react'
import { images } from '../config/images'
import { teamMembers } from '../config/site'
import { SectionHeading } from './SectionHeading'

const roles = [
  { title: 'Sales and customer relations', text: 'Your first contact in the showroom: vehicle questions, viewings and keeping you informed while work is underway.' },
  { title: 'Service technicians', text: 'Handle scheduled maintenance, inspections and routine repairs, and keep service records accurate.' },
  { title: 'Diagnostic specialists', text: 'Track down warning lights, electrical faults and performance issues before any parts are replaced.' },
  { title: 'Motorcycle technicians', text: 'Focus on sport, touring, adventure and cruiser motorcycles, from chain care to valve checks.' },
  { title: 'Customization team', text: 'Plan and fit styling, lighting, wheel and performance upgrades with attention to finish.' },
  { title: 'Detailing', text: 'Wash, paint correction, interior cleaning and protective coatings, in a space kept apart from mechanical work.' },
  { title: 'Parts and warehouse', text: 'Order, store and track the wheels, tyres and parts used in the workshop, organized by aisle on site.' },
  { title: 'Workshop management', text: 'Schedules the work across the bays and checks each job before the vehicle is handed back.' },
]

/** Team photo with a marker per person (hover, tap or tab to see who they are) and the roles they cover. */
export function TeamSection() {
  const img = images.team
  return (
    <section className="section border-t border-line bg-surface/40">
      <div className="container-page">
        <SectionHeading eyebrow="Our team" title="The people who work on your vehicle">
          <p>Sales, service, customization and parts are handled by one team in one building. Select a marker on the photo to meet them.</p>
        </SectionHeading>

        <figure data-reveal="image" className="relative mt-12 overflow-hidden border border-line">
          <img src={img.src} srcSet={img.srcSet} sizes="(min-width: 1280px) 1216px, 100vw" alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" className="reveal-zoom block h-auto w-full" />
          <ul>
            {teamMembers.map((m, i) => (
              <li key={m.name} className="marker group absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${m.x}%`, top: `${m.y}%`, '--i': i } as CSSProperties}>
                <button type="button" aria-label={`${m.name}, ${m.role}`}
                  className="grid size-7 place-items-center rounded-full border border-fg/70 bg-bg/60 transition-colors hover:border-accent hover:bg-accent focus-visible:bg-accent md:size-8">
                  <span className="size-2 rounded-full bg-accent group-hover:bg-bg group-focus-within:bg-bg" aria-hidden />
                </button>
                <div aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-3 w-max max-w-48 -translate-x-1/2 translate-y-1 border border-line-strong bg-bg px-3 py-2 opacity-0 transition-[opacity,transform] group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none">
                  <p className="font-display text-base font-semibold uppercase">{m.name}</p>
                  <p className="text-xs text-muted">{m.role}</p>
                </div>
              </li>
            ))}
          </ul>
        </figure>

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((r, i) => (
            <li key={r.title} data-reveal="up" style={{ '--i': i } as CSSProperties} className="border-t border-accent/60 pt-5">
              <h3 className="text-2xl">{r.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{r.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
