import { useEffect } from 'react'

/**
 * Marks every [data-reveal] element with data-in the first time it scrolls into view;
 * the CSS motion system in index.css does the animating. One observer for the whole
 * app, and a MutationObserver picks up elements from lazy pages and async data.
 */
export function useReveals() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.setAttribute('data-in', '')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    let frame = 0
    const scan = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => document.querySelectorAll('[data-reveal]:not([data-in])').forEach((el) => io.observe(el)))
    }
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      cancelAnimationFrame(frame)
      mo.disconnect()
      io.disconnect()
    }
  }, [])
}
