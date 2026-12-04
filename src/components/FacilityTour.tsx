import { ArrowRight } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { images } from '../config/images'
import { SectionHeading } from './SectionHeading'

const areas = [
  { title: 'Showroom', image: images.areaShowroom, text: 'Cars on display under one roof, with a reception desk and seating to talk through a purchase.', to: '/showroom', cta: 'Browse the showroom' },
  { title: 'Service & repair bay', image: images.areaService, text: 'Lifts, tool stations and marked bays for servicing, diagnostics and repairs.', to: '/workshop', cta: 'Inside the workshop' },
  { title: 'Auto customization', image: images.areaCustomization, text: 'A dedicated space for wraps, styling and performance work, with finishes on hand to compare.', to: '/configurator', cta: 'Try the 3D configurator' },
  { title: 'Parts warehouse', image: images.areaParts, text: 'Wheels, tyres and parts stored on site and organized by aisle.', to: '/services', cta: 'See our services' },
  { title: 'Customer lounge', image: images.areaLounge, text: 'A comfortable place to wait while your vehicle is in the workshop.', to: '/contact', cta: 'Plan a visit' },
]

/** Interactive tour of the facility: pick an area to swap the main photo. */
export function FacilityTour() {
  const [active, setActive] = useState(0)
  const area = areas[active]

  return (
    <section className="section border-t border-line">
      <div className="container-page">
        <SectionHeading eyebrow="Inside Carbon Customs" title="Explore the facility">
          <p>One building for buying, servicing and building your vehicle. Choose an area to look around.</p>
        </SectionHeading>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div data-reveal="image" className="relative overflow-hidden border border-line bg-surface">
            <div className="relative aspect-[16/9]">
              {areas.map((a, i) => (
                <img key={a.title} src={a.image.src} alt={i === active ? a.image.alt : ''} aria-hidden={i !== active} width={a.image.width} height={a.image.height}
                  loading="lazy" decoding="async"
                  className={`absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700 motion-reduce:transition-none ${i === active ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`} />
              ))}
            </div>
            <div className="p-5 md:absolute md:inset-x-0 md:bottom-0 md:bg-[linear-gradient(180deg,transparent,rgb(11_11_12/0.92))] md:p-8 md:pt-24" aria-live="polite">
              <div key={active} className="swap-in">
              <p className="font-display text-sm text-accent">{String(active + 1).padStart(2, '0')} / {String(areas.length).padStart(2, '0')}</p>
              <h3 className="mt-1 text-3xl md:text-4xl">{area.title}</h3>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-fg/85">{area.text}</p>
              <Link to={area.to} className="mt-2 inline-flex min-h-11 items-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-accent hover:text-accent-hover">
                {area.cta} <ArrowRight className="size-4" aria-hidden />
              </Link>
              </div>
            </div>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-1" aria-label="Facility areas">
            {areas.map((a, i) => (
              <li key={a.title} data-reveal="up" style={{ '--i': i } as CSSProperties}>
                <button type="button" onClick={() => setActive(i)} aria-pressed={i === active}
                  className={`group flex w-full items-center gap-3 border p-2 text-left transition-colors ${i === active ? 'border-accent bg-surface-2' : 'border-line hover:border-line-strong'}`}>
                  <img src={a.image.src} alt="" width={a.image.width} height={a.image.height} loading="lazy" decoding="async"
                    className={`aspect-[4/3] w-16 shrink-0 object-cover transition-opacity sm:hidden lg:block ${i === active ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'}`} />
                  <span className="font-display text-base font-semibold uppercase leading-tight">{a.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
