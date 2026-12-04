import { Link } from 'react-router'
import { workshopServices } from '../data/services'
import { legalLinks, navLinks, siteConfig } from '../config/site'
import { Logo } from './Logo'
import { SocialIcon } from './SocialIcon'
import { SplitText } from './SplitText'

const year = new Date().getFullYear()

export function Footer() {
  const { contact, hours } = siteConfig
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-page grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1fr_1.2fr]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">{siteConfig.tagline}</p>
          {/* Concept handles are shown, not linked: the matching real accounts may belong to someone else. */}
          <ul className="mt-6 flex gap-2" aria-label="Social media (concept profiles)">
            {siteConfig.social.map((s) => (
              <li key={s.network} title={`${s.label}: ${s.handle} (concept profile)`} className="grid size-10 place-items-center border border-line text-muted">
                <SocialIcon network={s.network} />
                <span className="sr-only">{s.label}: {s.handle}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Concept profiles, not live accounts.</p>
        </div>
        <FooterCol title="Explore">
          {navLinks.map((l) => (
            <li key={l.to}><Link className="link-line hover:text-fg" to={l.to}>{l.label}</Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Services">
          {workshopServices.filter((_, i) => i % 2 === 0).map((s) => (
            <li key={s.id}><Link className="link-line hover:text-fg" to={`/services#${s.id}`}>{s.name}</Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Help">
          {legalLinks.map((l) => (
            <li key={l.to}><Link className="link-line hover:text-fg" to={l.to}>{l.label}</Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Visit">
          <li>{contact.addressLine1}<br />{contact.addressLine2}</li>
          <li>{contact.phone}</li>
          <li className="break-all">{contact.email}</li>
          {hours.map((h) => (
            <li key={h.days} className="flex justify-between gap-4"><span>{h.days}</span><span>{h.time}</span></li>
          ))}
        </FooterCol>
      </div>
      {/* Oversized wordmark as a quiet sign-off; the Logo above is the accessible name. */}
      <div className="container-page overflow-hidden" data-reveal="heading" aria-hidden>
        <p className="whitespace-nowrap font-display text-[13.5vw] font-bold uppercase leading-[0.88] tracking-[0.02em] text-line xl:text-[11.5rem]">
          <SplitText text="Carbon Customs" />
        </p>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-6 text-xs leading-relaxed text-muted lg:flex-row lg:justify-between lg:gap-8">
          <p>© {year} {siteConfig.name}. Concept website.</p>
          <p className="lg:max-w-2xl lg:text-right">{siteConfig.conceptNotice} Vehicle photos are representative and credited on each listing; makes and models are trademarks of their owners.</p>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-base font-semibold tracking-[0.08em] text-fg">{title}</h2>
      <ul className="mt-4 space-y-1 text-sm text-muted md:space-y-2.5 [&_a]:inline-block [&_a]:py-1.5 md:[&_a]:py-0">{children}</ul>
    </div>
  )
}
