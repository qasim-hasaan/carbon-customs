import { ArrowRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { images } from '../config/images'
import { team } from '../content/team'
import { SectionHeading } from './SectionHeading'

/**
 * Group photo with a marker per person; each marker links to that person's profile on /team.
 * Phones get the names as a list instead, because eight markers would overlap there.
 */
export function TeamSection({ heading = true }: { heading?: boolean }) {
  const img = images.team
  return (
    <section className={heading ? 'section border-t border-line bg-surface/40' : 'pb-16 md:pb-24'}>
      <div className="container-page">
        {heading && <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading title="One team, one building">
            <p>Sales, engineering, workshop, studio and parts work side by side. Select a person to read their profile.</p>
          </SectionHeading>
          <Link to="/team" className="btn btn-secondary self-start md:self-auto">Meet the team <ArrowRight className="size-4" aria-hidden /></Link>
        </div>}

        <figure data-reveal="image" className="relative overflow-hidden border border-line">
          <img src={img.src} srcSet={img.srcSet} sizes="(min-width: 1280px) 1216px, 100vw" alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" className="block h-auto w-full" />
          <ul className="max-md:hidden">
            {team.map((m, i) => (
              <li key={m.id} className="marker group absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${m.x}%`, top: `${m.y}%`, '--i': i } as CSSProperties}>
                <Link to={`/team#${m.id}`} aria-label={`${m.name}, ${m.title}`}
                  className="grid size-8 place-items-center rounded-full border border-fg/70 bg-bg/60 transition-colors hover:border-accent hover:bg-accent focus-visible:bg-accent ">
                  <span className="size-2 rounded-full bg-accent group-hover:bg-bg group-focus-within:bg-bg" aria-hidden />
                </Link>
                <div aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-3 w-max max-w-52 -translate-x-1/2 translate-y-1 border border-line-strong bg-bg px-3 py-2 opacity-0 transition-[opacity,transform] group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none">
                  <p className="font-display text-base font-semibold uppercase">{m.name}</p>
                  <p className="text-xs text-muted">{m.title}</p>
                </div>
              </li>
            ))}
          </ul>
        </figure>
        <ul className="mt-4 grid grid-cols-2 gap-x-6 md:hidden">
          {team.map((m) => (
            <li key={m.id} className="border-b border-line">
              <Link to={`/team#${m.id}`} className="block py-3">
                <span className="block font-display text-lg font-semibold uppercase leading-tight">{m.name}</span>
                <span className="mt-1 block text-xs leading-snug text-muted">{m.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
