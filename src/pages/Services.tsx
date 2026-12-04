import { useEffect, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import { CtaSection } from '../components/CtaSection'
import { PageHero } from '../components/PageHero'
import { ServiceIcon } from '../components/ServiceIcon'
import { LoadError, Loading } from '../components/StatusMessage'
import { images } from '../config/images'
import { useAsync } from '../hooks/useAsync'
import { getWorkshopServices } from '../services/workshopService'

export default function Services() {
  const { data, loading, error } = useAsync(getWorkshopServices, [])
  const { hash } = useLocation()

  // Data loads asynchronously, so scroll to #service anchors once cards exist.
  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [data, hash])

  return (
    <>
      <PageHero eyebrow="Services" title="Workshop services" image={images.areaCustomization}>
        <p>Maintenance, repairs, upgrades and care for cars and motorcycles. Every job starts with a conversation and a clear quote.</p>
      </PageHero>
      <section className="section">
        <div className="container-page">
          {loading ? <Loading label="Loading services" /> : error ? <LoadError /> : (
            <ul className="grid gap-6 md:grid-cols-2">
              {data!.map((s, i) => (
                <li key={s.id} id={s.id} data-reveal="up" style={{ '--i': i % 2 } as CSSProperties} className="flex scroll-mt-28">
                  <div className="group relative flex flex-1 flex-col border border-line bg-surface p-6 transition-colors duration-500 before:absolute before:inset-x-0 before:-top-px before:h-px before:origin-left before:scale-x-0 before:bg-accent before:transition-transform before:duration-700 before:ease-[var(--ease)] hover:border-line-strong hover:before:scale-x-100 md:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex size-12 items-center justify-center border border-line bg-bg transition-colors duration-500 group-hover:border-accent">
                      <ServiceIcon name={s.icon} className="size-6 text-accent" />
                    </span>
                    <span className="text-xs text-muted">{s.appliesTo.length === 2 ? 'Cars and motorcycles' : 'Motorcycles'}</span>
                  </div>
                  <h2 className="mt-6 text-3xl">{s.name}</h2>
                  <p className="mt-3 leading-relaxed text-muted">{s.summary}</p>
                  <ul className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    {s.includes.map((i) => (
                      <li key={i} className="flex gap-3"><span className="mt-2 h-px w-3 shrink-0 bg-accent" aria-hidden />{i}</li>
                    ))}
                  </ul>
                  <Link
                    aria-label={`Request this service: ${s.name}`}
                    to={`/contact?${new URLSearchParams({ subject: `Service request: ${s.name}` })}`}
                    className="link-line mt-8 self-start font-display text-base font-semibold uppercase tracking-[0.06em] text-accent hover:text-accent-hover"
                  >
                    Request this service →
                  </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <CtaSection title="Not sure what you need?" text="Describe the problem or the result you are after, and we will recommend the right service." />
    </>
  )
}
