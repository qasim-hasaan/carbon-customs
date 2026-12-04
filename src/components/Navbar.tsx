import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { navLinks } from '../config/site'
import { Logo } from './Logo'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative py-2 font-display text-[1.0625rem] font-medium uppercase tracking-[0.06em] transition-colors hover:text-fg ${
    isActive ? 'text-fg after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-accent' : 'text-muted'
  }`

export function Navbar() {
  const { pathname } = useLocation()
  // Menu belongs to the page it was opened on, so it closes itself on navigation.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95">
      <div className="container-page flex h-16 items-center justify-between md:h-20">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {navLinks.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.to === '/'} className={linkClass}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <NavLink to="/contact" className="btn btn-primary hidden lg:inline-flex">
          Book a visit
        </NavLink>
        <button
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center text-fg lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="border-t border-line bg-bg lg:hidden">
          <ul className="container-page flex flex-col py-4">
            {navLinks.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center border-l-2 pl-4 font-display text-xl font-medium uppercase tracking-[0.06em] ${
                      isActive ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
