import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { images, serviceImages, type SiteImage } from '../config/images'
import { navLinks, siteConfig } from '../config/site'
import { Logo } from './Logo'

const bookVisit = `/contact?${new URLSearchParams({ topic: 'Book a viewing' })}`

/** The few destinations shown in the bar on wide screens; the menu holds everything. */
const barLinks = ['/showroom', '/configurator', '/services', '/workshop', '/about', '/contact']

/** The photo the menu shows beside each destination. */
const menuImages: Record<string, SiteImage> = {
  '/': images.heroCar,
  '/showroom': images.areaShowroom,
  '/configurator': images.configuratorPoster,
  '/services': serviceImages['performance'],
  '/workshop': images.areaService,
  '/about': images.facilityExterior,
  '/team': images.team,
  '/contact': images.areaLounge,
}

const barLink = ({ isActive }: { isActive: boolean }) =>
  `group relative inline-flex min-h-11 items-center gap-2 font-display text-[0.9375rem] font-semibold uppercase tracking-[0.08em] transition-colors ${isActive ? 'text-fg' : 'text-muted hover:text-fg'}`

/** Solid background once the page has scrolled; hidden while scrolling down, back on any scroll up. */
function useScrollState() {
  const [state, setState] = useState({ hidden: false, scrolled: false })
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 6 && y > 8) return
      setState({ hidden: y > last && y > 200, scrolled: y > 8 })
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return state
}

export function Navbar() {
  const { pathname } = useLocation()
  const { hidden, scrolled } = useScrollState()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState<string | null>(null)
  const current = navLinks.find((l) => l.to === pathname)?.to ?? '/'
  const preview = menuImages[hover ?? current]

  // Navigating closes the menu.
  useEffect(() => { dialog.current?.close() }, [pathname])
  const show = () => { dialog.current?.showModal(); setOpen(true) }

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[translate,background-color,border-color] duration-500 ease-[var(--ease)] focus-within:translate-y-0 ${
        hidden && !open ? '-translate-y-full' : ''
      } ${scrolled ? 'border-line bg-bg' : 'border-transparent bg-bg/0'}`}
    >
      <div className="container-page flex h-16 items-center justify-between gap-6 md:h-20">
        <Logo />
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-8">
            {navLinks.filter((l) => barLinks.includes(l.to)).map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={barLink}>
                  {({ isActive }) => (
                    <>
                      <span aria-hidden className={`size-1 bg-accent transition-[opacity,scale] duration-300 ${isActive ? 'opacity-100' : 'scale-0 opacity-0'}`} />
                      {'short' in l ? l.short : l.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <Link to={bookVisit} className="btn btn-primary hidden md:inline-flex">Book a visit</Link>
          <button type="button" onClick={show} aria-haspopup="dialog" aria-expanded={open} aria-label="Open menu"
            className="group -mr-2 inline-flex min-h-11 items-center gap-3 px-2 font-display text-[0.9375rem] font-semibold uppercase tracking-[0.1em] text-fg">
            <span className="max-sm:sr-only">Menu</span>
            <span aria-hidden className="grid w-7 gap-[5px]">
              <span className="h-px bg-fg transition-[width] duration-300 ease-[var(--ease)] group-hover:w-5" />
              <span className="ml-auto h-px w-5 bg-fg transition-[width] duration-300 ease-[var(--ease)] group-hover:w-7" />
            </span>
          </button>
        </div>
      </div>

      {/* Full-screen menu. A modal <dialog> keeps focus inside, closes on Escape and returns focus to the button. */}
      <dialog ref={dialog} aria-label="Site menu" onClose={() => { setOpen(false); setHover(null) }}
        className="menu-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-bg p-0 text-fg backdrop:bg-transparent">
        <div className="flex min-h-full flex-col">
          <div className="container-page flex h-16 shrink-0 items-center justify-between md:h-20">
            <Logo onClick={() => dialog.current?.close()} />
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close menu" autoFocus
              className="-mr-2 inline-flex min-h-11 items-center gap-3 px-2 font-display text-[0.9375rem] font-semibold uppercase tracking-[0.1em]">
              <span className="max-sm:sr-only">Close</span>
              <span aria-hidden className="relative block size-6 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:rotate-45 before:bg-fg after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-rotate-45 after:bg-fg" />
            </button>
          </div>
          <div className="container-page grid flex-1 gap-10 border-t border-line pb-8 pt-6 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:pt-10">
            <nav aria-label="Mobile">
              <ul>
                {navLinks.map((l, i) => (
                  <li key={l.to} className="menu-item border-b border-line" style={{ '--i': i } as React.CSSProperties}>
                    <NavLink to={l.to} end={l.to === '/'} onMouseEnter={() => setHover(l.to)} onFocus={() => setHover(l.to)}
                      className={({ isActive }) => `group flex min-h-12 items-baseline gap-4 py-1.5 transition-colors md:gap-6 ${isActive ? 'text-fg' : 'text-fg/55 hover:text-fg focus-visible:text-fg'}`}>
                      {({ isActive }) => (
                        <>
                          <span className={`label w-6 shrink-0 ${isActive ? 'text-accent' : 'text-muted'}`}>{String(i + 1).padStart(2, '0')}</span>
                          <span className="display text-[2.6rem] transition-transform duration-500 ease-[var(--ease)] group-hover:translate-x-2 sm:text-6xl lg:text-[4.5rem]">{l.label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
                <li className="menu-item pt-6" style={{ '--i': navLinks.length } as React.CSSProperties}>
                  <Link to={bookVisit} className="btn btn-primary w-full sm:w-auto">Book a visit</Link>
                </li>
              </ul>
            </nav>
            <div className="flex flex-col gap-8 max-lg:order-first max-lg:hidden">
              <div className="relative aspect-[4/3] overflow-hidden border border-line bg-surface">
                {/* Re-keyed per destination so each photo fades in; images inside the closed dialog are not downloaded. */}
                <img key={preview.src} src={preview.src} alt="" width={preview.width} height={preview.height} loading="lazy" decoding="async"
                  className={`swap-in absolute inset-0 size-full ${preview === images.heroCar ? 'object-contain p-8' : 'object-cover'}`} />
              </div>
              <MenuContact />
            </div>
            <div className="lg:hidden"><MenuContact /></div>
          </div>
        </div>
      </dialog>
    </header>
  )
}

function MenuContact() {
  const { contact } = siteConfig
  return (
    <div className="grid grid-cols-2 gap-6 text-sm text-muted">
      <div>
        <p className="label text-fg">Visit</p>
        <p className="mt-2">{contact.addressLine1}<br />{contact.addressLine2}</p>
        <p className="mt-1 text-xs">Concept location</p>
      </div>
      <div>
        <p className="label text-fg">Talk to us</p>
        <p className="mt-2">{contact.phone}<br /><span className="break-all">{contact.email}</span></p>
        <Link to="/custom-build" className="mt-2 inline-flex min-h-11 items-center gap-1 text-fg link-line">Start a build <ArrowUpRight className="size-4" aria-hidden /></Link>
      </div>
    </div>
  )
}
