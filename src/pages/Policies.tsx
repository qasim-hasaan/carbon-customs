import { Link } from 'react-router'
import { DocPage } from '../components/DocPage'
import { siteConfig } from '../config/site'
import { policies } from '../content/policies'

export default function Policies() {
  return (
    <DocPage eyebrow="Policies" title="Business policies" description="Carbon Customs demonstration policies: vehicle and service warranties, financing, part-exchange, payments, turnaround, courtesy cars, inspections, cancellations and refunds."
      intro="Warranties, payments, appointments and returns, in plain language."
      notice={<><strong className="text-fg">Demonstration policies.</strong> {siteConfig.conceptNotice} These policies are illustrative and are not an offer or a commercial commitment.</>}
      sections={policies.map((p) => ({ id: p.id, title: p.title }))}>
      {policies.map((p) => (
        <section key={p.id} id={p.id} className="mb-14 scroll-mt-24 border-b border-line pb-14 last:mb-0 last:border-0">
          <h2 className="text-3xl md:text-4xl">{p.title}</h2>
          <p className="mt-3 text-lg text-fg/85">{p.summary}</p>
          <ul className="mt-6 space-y-3">
            {p.points.map((pt) => <li key={pt} className="flex gap-3 leading-relaxed text-muted"><span className="mt-3 h-px w-3 shrink-0 bg-accent" aria-hidden />{pt}</li>)}
          </ul>
        </section>
      ))}
      <p className="text-muted">Questions about a policy? See the <Link to="/faq" className="link-line text-fg">FAQ</Link> or <Link to="/contact" className="link-line text-fg">contact us</Link>.</p>
    </DocPage>
  )
}
