import { ArrowUp } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { useReveals } from '../hooks/useReveals'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

/** Scrolls to top on page change (not on query-string changes like showroom filters), or to #hash targets. */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])
  return null
}

/** Thin bar at the top while a page's code loads. Full height so the footer stays below the fold (no layout shift). */
function RouteLoader() {
  return (
    <div role="status" aria-label="Loading page" className="min-h-[100svh]">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-line">
        <div className="h-full w-1/3 animate-[route-bar_1.1s_var(--ease)_infinite] bg-accent" />
      </div>
    </div>
  )
}

/** Appears once the visitor is well down the page. */
function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 1.5)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <button
      type="button"
      aria-label="Back to top"
      inert={!show}
      onClick={() => window.scrollTo({ top: 0 })}
      className={`fixed bottom-5 right-5 z-30 grid size-12 place-items-center border border-line-strong bg-bg text-fg transition-[opacity,translate,border-color,color] duration-500 ease-[var(--ease)] hover:border-accent hover:text-accent md:bottom-8 md:right-8 ${
        show ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <ArrowUp className="size-5" strokeWidth={1.5} aria-hidden />
    </button>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  useReveals()
  return (
    <>
      <ScrollManager />
      <a href="#main" className="sr-only z-50 bg-accent px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      {/* One quiet line so the concept business is never mistaken for a real one. */}
      <p className="border-b border-line bg-surface px-5 py-2 text-center text-xs text-muted">
        Concept website: Carbon Customs is a fictional business for demonstration. <Link to="/terms" className="link-line text-fg">About this site</Link>
      </p>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<RouteLoader />}>
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </Suspense>
      </main>
      <Footer />
      <BackToTop />
    </>
  )
}
