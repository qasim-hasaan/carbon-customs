import type { CSSProperties } from 'react'
import { companyStats } from '../config/site'

/** Headline company figures in a ruled row. */
export function StatsBand() {
  return (
    <section aria-label="Carbon Customs in numbers" className="border-y border-line">
      <dl className="container-page grid grid-cols-2 lg:grid-cols-4">
        {companyStats.map((s, i) => (
          <div key={s.label} data-reveal="up" style={{ '--i': i } as CSSProperties} className={`flex flex-col py-10 md:py-14 ${i % 2 ? 'pl-6 md:pl-10' : 'pr-6'} ${i > 0 ? 'lg:border-l lg:border-line lg:pl-10' : ''} ${i % 2 ? 'border-l border-line' : ''} ${i > 1 ? 'border-t border-line lg:border-t-0' : ''}`}>
            <dt className="order-1 mt-3 text-sm text-fg/85">{s.label}</dt>
            <dd className="font-display text-5xl font-semibold leading-none md:text-6xl">{s.value}</dd>
            <dd className="order-2 mt-1 text-xs text-muted">{s.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
