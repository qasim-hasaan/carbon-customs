import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

gsap.registerPlugin(ScrollTrigger)

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Mechanical precision: fast out, long settle, no bounce. */
export const EASE = 'expo.out'
export const EASE_IN_OUT = 'power3.inOut'

let lenis: Lenis | null = null
/** Smooth scroll instance (null under reduced motion), for scroll-to calls that should glide. */
export const getLenis = () => lenis

const stagger = (el: Element) => Number((el as HTMLElement).style.getPropertyValue('--i') || 0) * 0.07
const clear = 'transform,opacity,clipPath,visibility'

/** One reveal per [data-reveal] element; the element's pre-reveal state lives in index.css until data-in is set. */
function reveal(el: HTMLElement) {
  const kind = el.dataset.reveal
  el.setAttribute('data-in', '')
  const tl = gsap.timeline({ delay: stagger(el), defaults: { ease: EASE }, onComplete: () => { gsap.set(tl.getChildren(true, true, false).flatMap((t) => (t as gsap.core.Tween).targets()), { clearProps: clear }) } })
  if (kind === 'up') tl.from(el, { y: 28, opacity: 0, duration: 1.1 }, 0)
  if (kind === 'image') tl.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.3, ease: EASE_IN_OUT }, 0)
  if (kind === 'wipe') tl.from(el, { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.3, ease: EASE_IN_OUT }, 0)
  const lines = el.querySelectorAll('.line > span')
  if (lines.length) tl.from(lines, { yPercent: 108, duration: 1.15, stagger: 0.09 }, 0)
  const settle = el.querySelectorAll('.settle-in')
  if (settle.length) tl.from(settle, { scale: 1.16, duration: 2, ease: 'power2.out' }, 0)
  const draw = el.querySelectorAll('.draw')
  if (draw.length) tl.from(draw, { scaleX: 0, transformOrigin: 'left center', duration: 1.2, ease: EASE_IN_OUT }, 0.1)
  const markers = el.querySelectorAll('.marker')
  if (markers.length) tl.from(markers, { opacity: 0, scale: 0.6, duration: 0.5, stagger: 0.05 }, 0.6)
}

/** Entrances for elements that appear (re-keyed content, page changes, the hero, the menu, the opening titles). */
const entrances: [string, (el: HTMLElement) => void][] = [
  ['.swap-in, .page-enter', (el) => gsap.from(el, { opacity: 0, y: 14, duration: 0.6, ease: EASE, clearProps: clear })],
  ['.intro-settle', (el) => gsap.from(el, { scale: 1.07, xPercent: 3, duration: 2.2, ease: EASE, clearProps: 'transform' })],
  ['.reel-in', (el) => gsap.from(el, { clipPath: 'inset(0% 0% 0% 100%)', duration: 1.1, ease: EASE_IN_OUT, clearProps: 'clipPath' })],
  ['.intro-curtain', (el) => {
    gsap.timeline({ defaults: { ease: EASE } })
      .from(el.querySelectorAll('.intro-word'), { opacity: 0, y: 18, duration: 0.8, stagger: 0.3 }, 0)
      .fromTo(el.querySelector('.intro-scan'), { xPercent: -101 }, { xPercent: 101, duration: 1.1, ease: EASE_IN_OUT }, 0.15)
      .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.75, ease: EASE_IN_OUT }, 1.35)
  }],
]

/** Scroll-linked drift: [data-parallax="0.12"] moves by that share of its height while it crosses the viewport. */
function parallax(el: HTMLElement) {
  const amount = Number(el.dataset.parallax) || 0.1
  return gsap.fromTo(el, { yPercent: amount * 100 }, { yPercent: -amount * 100, ease: 'none', scrollTrigger: { trigger: el.parentElement ?? el, start: 'top bottom', end: 'bottom top', scrub: true } })
}

/**
 * The site's motion engine (GSAP + ScrollTrigger + Lenis), mounted once in Layout. Under reduced motion
 * it does nothing: no smooth scroll, no hidden states (index.css gates them behind html.motion).
 */
export function useMotion() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    if (reducedMotion()) return
    const root = document.documentElement
    root.classList.add('motion')

    lenis = new Lenis({ lerp: 0.1, autoRaf: false, prevent: (node) => !!node.closest('dialog, [data-lenis-prevent]') })
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (t: number) => lenis?.raf(t * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        io.unobserve(e.target)
        reveal(e.target as HTMLElement)
      }
    }, { rootMargin: '0px 0px -8% 0px' })

    const seen = new WeakSet<Element>()
    const drifts = new Map<Element, gsap.core.Tween>()
    let frame = 0
    let refresh = 0
    let height = 0
    // Lazy pages and API data change the layout: re-measure scroll positions once things settle.
    // A refresh resets the scroll position, which stops a phone's momentum scroll and cancels smooth
    // jumps, so it waits until the visitor stops scrolling and is skipped if the page height is unchanged.
    const settle = () => {
      clearTimeout(refresh)
      refresh = window.setTimeout(() => {
        refresh = 0
        const h = document.documentElement.scrollHeight
        if (h !== height) { height = h; ScrollTrigger.refresh() }
      }, 250)
    }
    const onScroll = () => { if (refresh) settle() }
    addEventListener('scroll', onScroll, { passive: true })
    const scan = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        document.querySelectorAll('[data-reveal]:not([data-in])').forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el) } })
        for (const [selector, run] of entrances) document.querySelectorAll<HTMLElement>(selector).forEach((el) => { if (!seen.has(el)) { seen.add(el); run(el) } })
        for (const [el, tween] of drifts) if (!el.isConnected) { tween.scrollTrigger?.kill(); tween.kill(); drifts.delete(el) }
        document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => { if (!drifts.has(el)) drifts.set(el, parallax(el)) })
        settle()
      })
    }
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })

    // The full-screen menu: its items rise in sequence each time it opens.
    const menu = new MutationObserver((records) => {
      for (const r of records) {
        const d = r.target as HTMLDialogElement
        if (r.attributeName !== 'open' || !d.open) continue
        gsap.fromTo(d, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power2.out' })
        gsap.from(d.querySelectorAll('.menu-item'), { opacity: 0, y: 24, duration: 0.8, ease: EASE, stagger: 0.045, delay: 0.1, clearProps: clear })
        lenis?.stop()
      }
      if (!document.querySelector('dialog[open]')) lenis?.start()
    })
    menu.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(refresh)
      removeEventListener('scroll', onScroll)
      mo.disconnect()
      menu.disconnect()
      io.disconnect()
      for (const t of drifts.values()) { t.scrollTrigger?.kill(); t.kill() }
      gsap.ticker.remove(raf)
      lenis?.destroy()
      lenis = null
      root.classList.remove('motion')
    }
  }, [])

  // A new page starts at the top with fresh scroll measurements.
  useLayoutEffect(() => {
    lenis?.resize()
    ScrollTrigger.refresh()
  }, [pathname])
}
