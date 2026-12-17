import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { workshopServices } from '../data/services'
import { legalLinks, navLinks, siteConfig } from '../config/site'
import { useAsync } from '../hooks/useAsync'
import { getSiteContent } from '../services/contentService'
import { SocialIcon } from './SocialIcon'

const year = new Date().getFullYear()

/** Closing credits: actions, the directory, visit details, then the full-width wordmark. */
export function Footer() {
  const { contact } = siteConfig
  // Opening hours follow the workshop settings in the admin; the static copy shows until they load.
  const hours = useAsync(getSiteContent, []).data?.hours ?? siteConfig.hours
  return (
    <footer className="overflow-clip border-t border-line bg-surface">
      <div className="container-page grid gap-x-8 gap-y-14 pb-12 pt-20 md:grid-cols-12 md:pt-28">
        <div className="flex flex-col gap-8 border-b border-line pb-14 md:col-span-12 lg:flex-row lg:items-end lg:justify-between">
          <p className="display text-5xl md:text-6xl">Bring the car.<br /><span className="text-muted">We'll talk.</span></p>
          <div className="flex flex-wrap gap-3">
            <Link to="/custom-build" className="btn btn-primary">Start your build <ArrowRight className="size-4" aria-hidden /></Link>
            <Link to="/book" className="btn btn-secondary">Book a service</Link>
          </div>
        </div>
        <FooterCol title="Explore" className="md:col-span-3">
          {navLinks.map((l) => (
            <li key={l.to}><Link className="link-line hover:text-fg" to={l.to}>{l.label}</Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Services" className="md:col-span-3">
          {workshopServices.filter((_, i) => i % 2 === 0).map((s) => (
            <li key={s.id}><Link className="link-line hover:text-fg" to={`/services#${s.id}`}>{s.name}</Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Help" className="md:col-span-2">
          {legalLinks.map((l) => (
            <li key={l.to}><Link className="link-line hover:text-fg" to={l.to}>{l.label}</Link></li>
          ))}
        </FooterCol>
        <div className="text-sm text-muted md:col-span-4 lg:col-span-3 lg:col-start-10">
          <h2 className="label text-fg">Visit</h2>
          <p className="mt-4">{contact.addressLine1}<br />{contact.addressLine2}</p>
          <p className="mt-3">{contact.phone}<br /><span className="break-all">{contact.email}</span></p>
          <dl className="mono mt-5 space-y-1 text-xs">
            {hours.map((h) => (
              <div key={h.days} className="flex justify-between gap-4 border-b border-line pb-1"><dt>{h.days}</dt><dd className="text-fg">{h.time}</dd></div>
            ))}
          </dl>
          {/* Concept handles are shown, not linked: the matching real accounts may belong to someone else. */}
          <ul className="mt-6 flex gap-5" aria-label="Social media (concept profiles)">
            {siteConfig.social.map((s) => (
              <li key={s.network} title={`${s.label}: ${s.handle} (concept profile)`} className="inline-flex">
                <SocialIcon network={s.network} />
                <span className="sr-only">{s.label}: {s.handle}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs">Concept profiles, not live accounts.</p>
        </div>
      </div>

      <div className="container-page" data-reveal="mask">
        <p aria-hidden className="display line select-none whitespace-nowrap text-center text-[13.4vw] leading-[0.8] text-fg 2xl:text-[12.4rem]">
          <span>Carbon<span className="text-accent">/</span>Customs</span>
        </p>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-6 text-xs leading-relaxed text-muted lg:flex-row lg:justify-between lg:gap-8">
          <p>© {year} {siteConfig.name}. Concept website.</p>
          <p className="lg:max-w-2xl lg:text-right">{siteConfig.conceptNotice} Vehicle photos are representative; sources are on the <Link to="/credits" className="text-link">image credits</Link> page. Makes and models are trademarks of their owners.</p>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <h2 className="label text-fg">{title}</h2>
      <ul className="mt-4 space-y-1 text-sm text-muted md:space-y-2.5 [&_a]:inline-block [&_a]:py-1.5 md:[&_a]:py-0">{children}</ul>
    </div>
  )
}
