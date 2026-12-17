import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { images, type SiteImage } from '../config/images'
import { SectionHeading } from './SectionHeading'

const areas: { title: string; image: SiteImage; text: string; to: string; cta: string }[] = [
  { title: 'Showroom', image: images.areaShowroom, text: 'Cars on display under one roof, each ready to look over and talk through before a purchase.', to: '/showroom', cta: 'Browse the showroom' },
  { title: 'Service bays', image: images.areaService, text: 'Lifts, tool stations and marked bays for servicing, diagnostics and repairs.', to: '/services#service-and-repair', cta: 'See service and repair' },
  { title: 'Studio', image: images.areaCustomization, text: 'A dedicated space for wraps, styling and protection, with finishes on hand to compare.', to: '/configurator', cta: 'Try the 3D configurator' },
  { title: 'Parts warehouse', image: images.areaParts, text: 'Wheels, tires and parts stored on site and organized by aisle.', to: '/services#wheels-tires', cta: 'See wheel and tire services' },
  { title: 'Customer lounge', image: images.areaLounge, text: 'A comfortable place to wait while your vehicle is in the workshop.', to: '/contact', cta: 'Plan a visit' },
]

/** Interactive tour of the facility: pick an area to swap the main photo. */
export function FacilityTour() {
  const [active, setActive] = useState(0)
  const area = areas[active]

  return (
    <section className="section border-t border-line">
      <div className="container-page">
        <SectionHeading title="Look around the building" />

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_17rem]">
          <div data-reveal="image">
            <div className="relative aspect-[16/9] overflow-hidden border border-line bg-surface">
              {areas.map((a, i) => (
                <img key={a.title} src={a.image.src} srcSet={a.image.srcSet} sizes="(min-width: 1440px) 1100px, (min-width: 1024px) 75vw, 100vw" style={{ objectPosition: a.image.position }} alt={i === active ? a.image.alt : ''} aria-hidden={i !== active} width={a.image.width} height={a.image.height}
                  loading="lazy" decoding="async"
                  className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-700 ease-[var(--ease)] motion-reduce:transition-none ${i === active ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'}`} />
              ))}
            </div>
          </div>

          <ul className="grid grid-cols-2 content-start gap-x-6 border-t border-line max-lg:order-last lg:grid-cols-1" aria-label="Facility areas">
            {areas.map((a, i) => (
              <li key={a.title} className="border-b border-line">
                <button type="button" onClick={() => setActive(i)} aria-pressed={i === active}
                  className={`flex min-h-14 w-full items-center text-left font-display text-lg lg:text-xl font-semibold uppercase transition-colors duration-200 before:h-px before:bg-accent before:transition-[width,margin] before:duration-300 lg:min-h-16 ${i === active ? 'text-fg before:mr-3 before:w-5' : 'text-muted before:w-0 hover:text-fg'}`}>
                  {a.title}
                </button>
              </li>
            ))}
          </ul>

          <div aria-live="polite">
            <div key={active} className="swap-in flex flex-col gap-x-10 gap-y-2 md:flex-row md:items-center md:justify-between">
              <p className="max-w-lg leading-relaxed text-muted">{area.text}</p>
              <Link to={area.to} className="inline-flex min-h-11 shrink-0 items-center gap-2 font-display text-base font-semibold uppercase tracking-[0.06em] text-accent hover:text-accent-hover">
                {area.cta} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
        <p className="label mt-8 text-muted">Illustrative photos of real showrooms and workshops, not the concept facility. Sources on the <Link to="/credits#facility" className="text-link">credits page</Link>.</p>
      </div>
    </section>
  )
}
