import { useEffect, useState } from 'react'

const KEY = 'cc-intro-seen'

/**
 * Opening titles for the first homepage visit of a session: the wordmark, a precision scan line,
 * then the curtain lifts off the hero. About 1.6 s, no loading delay (the page renders underneath),
 * skipped by any click or key, and never shown with reduced motion.
 */
export function IntroCurtain() {
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem(KEY) && !matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      return false
    }
  })
  useEffect(() => {
    if (!show) return
    try { sessionStorage.setItem(KEY, '1') } catch { /* private mode: plays again next visit, harmless */ }
    const done = () => setShow(false)
    const timer = setTimeout(done, 2100)
    addEventListener('keydown', done, { once: true })
    return () => { clearTimeout(timer); removeEventListener('keydown', done) }
  }, [show])
  if (!show) return null
  return (
    <div className="intro-curtain fixed inset-0 z-[60] grid place-items-center bg-bg" onClick={() => setShow(false)}>
      <div aria-hidden className="grid justify-items-center gap-5">
        <p className="intro-word font-display text-[clamp(2rem,6vw,4.5rem)] uppercase leading-none tracking-[0.2em]">
          <span className="font-bold">Carbon</span> <span className="font-medium text-muted">Customs</span>
        </p>
        <span className="relative block h-px w-[min(70vw,28rem)] overflow-hidden bg-line">
          <span className="intro-scan absolute inset-0 bg-accent" />
        </span>
        <p className="intro-word label text-muted" style={{ animationDelay: '350ms' }}>Engineered obsession</p>
      </div>
      <button type="button" onClick={() => setShow(false)} className="label absolute bottom-6 right-6 min-h-11 px-3 text-muted hover:text-fg">Skip intro</button>
    </div>
  )
}
