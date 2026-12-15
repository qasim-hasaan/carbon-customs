import { Menu, X } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { navLinks } from '../config/site'
import { Logo } from './Logo'

const bookVisit = `/contact?${new URLSearchParams({ topic: 'Book a viewing' })}`

// Underline grows from the left on hover and stays for the active page.
const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative py-2 font-display text-base xl:text-[1.0625rem] font-medium uppercase tracking-[0.06em] transition-colors hover:text-fg after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:transition-transform after:duration-300 after:ease-[var(--ease)] hover:after:scale-x-100 ${
    isActive ? 'text-fg after:bg-accent after:scale-x-100' : 'text-muted after:bg-fg/50 after:scale-x-0'
  }`

/** Hides the bar while scrolling down a page and brings it back on any scroll up. */
function useHideOnScroll() {
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 8)
      if (Math.abs(y - last) < 6) return
      setHidden(y > last && y > 160)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return { hidden, scrolled }
}

export function Navbar() {
  const { pathname } = useLocation()
  // Menu belongs to the page it was opened on, so it closes itself on navigation.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null)
  const { hidden, scrolled } = useHideOnScroll()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-bg transition-[translate,border-color] duration-300 ease-[var(--ease)] focus-within:translate-y-0 ${
        hidden && !open ? '-translate-y-full' : ''
      } ${scrolled ? 'border-line' : 'border-transparent'}`}
    >
      <div className="container-page flex h-16 items-center justify-between md:h-20">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-5 xl:gap-8">
            {/* The logo is the home link on wide screens. */}
            {navLinks.filter((l) => l.to !== '/').map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={linkClass}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <Link to={bookVisit} className="btn btn-primary hidden lg:inline-flex">Book a visit</Link>
        <button
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center text-fg lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          <span className="relative size-6">
            <Menu aria-hidden className={`absolute inset-0 transition-[opacity,rotate] duration-300 ${open ? 'rotate-90 opacity-0' : 'opacity-100'}`} />
            <X aria-hidden className={`absolute inset-0 transition-[opacity,rotate] duration-300 ${open ? 'opacity-100' : '-rotate-90 opacity-0'}`} />
          </span>
        </button>
      </div>
      {/* Height animates via grid rows; inert keeps the closed menu out of tab order. */}
      <div
        id="mobile-menu"
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-[var(--ease)] lg:hidden ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <nav aria-label="Mobile" className="max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <ul className="container-page flex flex-col border-t border-line py-4">
            {navLinks.map((l, i) => (
              <li
                key={l.to}
                style={{ transitionDelay: open ? `${i * 25}ms` : '0ms' } as CSSProperties}
                className={`transition-[opacity,translate] duration-300 ease-[var(--ease)] ${open ? 'opacity-100' : '-translate-y-2 opacity-0'}`}
              >
                <NavLink
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center border-l-2 pl-4 font-display text-xl font-medium uppercase tracking-[0.06em] transition-colors ${
                      isActive ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
            <li>
              <Link to={bookVisit} className="btn btn-primary mt-4 w-full">Book a visit</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
