import { ArrowUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigationType } from 'react-router'
import { useAsync } from '../hooks/useAsync'
import { getLenis, useMotion } from '../hooks/useMotion'
import { getSiteContent } from '../services/contentService'
import { ErrorBoundary } from './ErrorBoundary'
import { Footer } from './Footer'
import { Navbar } from './Navbar'
import { WheelCursor } from './WheelCursor'

/** Where each history entry was left, by location key, so Back and Forward return there. */
const scrollPositions = new Map<string, number>()

/**
 * Scrolls to top on page change (not on query-string changes like showroom filters), or to #hash
 * targets; Back and Forward return to where that page was left. Rendered after the page, so it runs
 * once a lazy page has loaded.
 */
function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  const pop = useNavigationType() === 'POP'
  // While a position is being restored, the page may still be too short for it: don't save the clamped value.
  const restoring = useRef(false)
  useEffect(() => {
    // The path check: a new, shorter page clamps the scroll before this listener moves to its key; don't let that count here.
    const save = () => { if (!restoring.current && window.location.pathname === pathname) scrollPositions.set(key, window.scrollY) }
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [key, pathname])
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    const saved = pop ? scrollPositions.get(key) : undefined
    // Native jumps: Lenis follows them, and scrollIntoView keeps each target's scroll-margin.
    getLenis()?.stop()
    let frame = 0
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    const stop = () => {
      cancelAnimationFrame(frame)
      restoring.current = false
      for (const t of inputs) removeEventListener(t, stop)
    }
    if (saved !== undefined) {
      // The page's data may arrive late (slow phones, slow networks) and its layout shifts as images load: keep
      // trying for up to 3 s until the position is reachable, then hold it a moment longer while things settle.
      // The visitor scrolling or typing ends it at once.
      const now = () => performance.now()
      const deadline = now() + 3000
      let reached = 0
      restoring.current = true
      for (const t of inputs) addEventListener(t, stop, { passive: true })
      const restore = () => {
        if (Math.abs(window.scrollY - saved) > 2) window.scrollTo({ top: saved, behavior: 'instant' })
        if (Math.abs(window.scrollY - saved) <= 2) reached ||= now()
        if ((reached && now() - reached > 600) || now() > deadline) stop()
        else frame = requestAnimationFrame(restore)
      }
      restore()
    } else if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
    getLenis()?.start()
    return stop
    // Not on key: query-only changes (showroom filters) keep the scroll position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hash])
  return null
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
      onClick={() => { const lenis = getLenis(); if (lenis) lenis.scrollTo(0, { duration: 1.4 }); else window.scrollTo({ top: 0 }) }}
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
  const main = useRef<HTMLElement>(null)
  // The first page skips the fade so its content paints at once.
  const [landing] = useState(pathname)
  const lastPath = useRef(pathname)
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    // Keyboard and screen-reader users continue from the new page, not from a link that is gone.
    main.current?.focus({ preventScroll: true })
  }, [pathname])
  useMotion()
  const announcement = useAsync(getSiteContent, []).data?.announcement
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-accent px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      {announcement && (
        <aside aria-label="Announcement" className="border-b border-line px-5 py-2.5 text-center text-sm">
          {announcement.text}{announcement.linkTo && announcement.linkLabel && <> <Link to={announcement.linkTo} className="text-link">{announcement.linkLabel}</Link></>}
        </aside>
      )}
      <Navbar />
      {/* At least a screen tall, so the footer never shows (and then jumps away) while a page loads its data. */}
      <main id="main" ref={main} tabIndex={-1} className="min-h-svh outline-none">
        <ErrorBoundary resetKey={pathname}>
          {/* No Suspense fallback: the boot screen covers the first load (see main.tsx), and the router keeps the old page up while the next one loads. */}
          <div key={pathname} className={pathname === landing ? undefined : 'page-enter'}>
            <Outlet />
          </div>
          <ScrollManager />
        </ErrorBoundary>
      </main>
      <Footer />
      <BackToTop />
      <WheelCursor />
    </>
  )
}
