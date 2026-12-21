import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { images, serviceImages, type SiteImage } from '../config/images'
import { navLinks, siteConfig } from '../config/site'
import { Logo } from './Logo'

const bookVisit = `/contact?${new URLSearchParams({ topic: 'Book a viewing' })}`

/** The two destinations in the bar, beside Book a visit; the menu holds everything, on every screen size. */
const barLinks = ['/configurator', '/showroom']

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
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-8">
            {barLinks.map((to) => navLinks.find((l) => l.to === to)!).map((l) => (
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

      {/* Full-screen menu. A modal <dialog> keeps focus inside, closes on Escape and returns focus to the button.
          It never scrolls: it is exactly one screen, the rows share its height and their type is sized from it
          (container query units), and the photo takes whatever room is left beside them. */}
      <dialog ref={dialog} aria-label="Site menu" onClose={() => { setOpen(false); setHover(null) }}
        className="menu-dialog m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden overscroll-contain bg-bg p-0 text-fg backdrop:bg-transparent">
        <div className="flex h-full flex-col">
          <div className="container-page flex h-16 shrink-0 items-center justify-between md:h-20">
            <Logo onClick={() => dialog.current?.close()} />
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close menu" autoFocus
              className="-mr-2 inline-flex min-h-11 items-center gap-3 px-2 font-display text-[0.9375rem] font-semibold uppercase tracking-[0.1em]">
              <span className="max-sm:sr-only">Close</span>
              <span aria-hidden className="relative block size-6 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:rotate-45 before:bg-fg after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-rotate-45 after:bg-fg" />
            </button>
          </div>
          <div className="container-page grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-6 border-t border-line pb-5 pt-3 md:pb-8 md:pt-5 lg:grid-cols-[1.25fr_1fr] lg:grid-rows-1 lg:gap-16 lg:pt-8">
            <nav aria-label="Mobile" className="flex min-h-0 flex-col">
              {/* Short screens (a phone on its side) get two columns, so every row keeps a full-size tap target. */}
              <ul className="flex min-h-0 flex-1 flex-col [container-type:size] [@media(max-height:560px)]:grid [@media(max-height:560px)]:grid-flow-col [@media(max-height:560px)]:grid-cols-2 [@media(max-height:560px)]:grid-rows-4 [@media(max-height:560px)]:gap-x-8">
                {navLinks.map((l, i) => (
                  <li key={l.to} className="menu-item min-h-0 flex-1 border-b border-line" style={{ '--i': i } as React.CSSProperties}>
                    <NavLink to={l.to} end={l.to === '/'} onMouseEnter={() => setHover(l.to)} onFocus={() => setHover(l.to)}
                      className={({ isActive }) => `group flex h-full min-h-11 items-center gap-4 transition-colors md:gap-6 ${isActive ? 'text-fg' : 'text-fg/55 hover:text-fg focus-visible:text-fg'}`}>
                      {({ isActive }) => (
                        <>
                          <span className={`label w-6 shrink-0 ${isActive ? 'text-accent' : 'text-muted'}`}>{String(i + 1).padStart(2, '0')}</span>
                          {/* One line each, sized to the row: about two thirds of its height, never wider than the column. */}
                          <span className="display whitespace-nowrap text-[clamp(1.375rem,min(8cqh,12cqw),4.5rem)] leading-none [@media(max-height:560px)]:text-[clamp(1.25rem,min(14cqh,6cqw),2.5rem)] transition-transform duration-500 ease-[var(--ease)] group-hover:translate-x-2">{'short' in l ? l.short : l.label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <div className="menu-item shrink-0 pt-4 md:pt-6" style={{ '--i': navLinks.length } as React.CSSProperties}>
                <Link to={bookVisit} className="btn btn-primary w-full sm:w-auto">Book a visit</Link>
              </div>
            </nav>
            <div className="flex min-h-0 flex-col gap-6 max-lg:hidden">
              {/* Fills the height the contact details leave, so the frame's ratio follows the screen. */}
              <div className="relative min-h-0 flex-1 overflow-hidden border border-line bg-surface">
                {/* Re-keyed per destination so each photo fades in; images inside the closed dialog are not downloaded. */}
                <img key={preview.src} src={preview.src} alt="" width={preview.width} height={preview.height} loading="lazy" decoding="async"
                  className={`swap-in absolute inset-0 size-full ${preview === images.heroCar ? 'object-contain p-8' : 'object-cover'}`} />
              </div>
              <MenuContact />
            </div>
            {/* Phones: the contact details under the list, left out on short screens so the list keeps its room. */}
            <div className="lg:hidden [@media(max-height:700px)]:hidden"><MenuContact /></div>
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
