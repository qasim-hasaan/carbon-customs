import { Link } from 'react-router'
import { workshopServices } from '../data/services'
import { navLinks, siteConfig } from '../config/site'
import { Logo } from './Logo'
import { SplitText } from './SplitText'

const year = new Date().getFullYear()

export function Footer() {
  const { contact, hours } = siteConfig
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-page grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">{siteConfig.tagline}</p>
          {siteConfig.social.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              {siteConfig.social.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="link-line hover:text-fg">{s.label}</a></li>)}
            </ul>
          )}
        </div>
        <FooterCol title="Explore">
          {navLinks.map((l) => (
            <li key={l.to}><Link className="link-line hover:text-fg" to={l.to}>{l.label}</Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Services">
          {workshopServices.slice(0, 6).map((s) => (
            <li key={s.id}><Link className="link-line hover:text-fg" to={`/services#${s.id}`}>{s.name}</Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Visit">
          <li>{contact.addressLine1}<br />{contact.addressLine2}</li>
          <li>{contact.phone}</li>
          <li>{contact.email}</li>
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
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:justify-between">
          <p>© {year} {siteConfig.name}. All rights reserved.</p>
          <p>Vehicle listings shown are sample data for demonstration.</p>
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
