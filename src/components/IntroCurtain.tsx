import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { introLayers as layers } from '../config/images'
import { INTRO_KEY } from '../hooks/useMotion'

/** Longest wait for the layers (preloaded on a first visit) before the intro is dropped. */
const LOAD_LIMIT = 500
const FAIL_SAFE = 4000

const Layer = ({ name, image }: { name: string; image: { src: string; srcSet?: string } }) => (
  <img data-intro={name} src={image.src} srcSet={image.srcSet} sizes={layers.sizes} alt="" className="absolute inset-0 size-full opacity-0 mix-blend-screen" />
)

/**
 * Opening titles: the studio 458's headlights, close up in the dark. The running lights wake from the inner edge outward, the
 * projectors catch in one pulse, the wordmark appears below and it all dissolves into the homepage (3.5 s).
 * Each light is its own render (scripts/render-intro.py) added over the dark, so every lamp dims on its own.
 * `onReveal` fires as the dissolve starts, for the hero's entrance; `onDone` when the titles can be removed. Any
 * click or key skips. The page renders underneath, inert, and its scrolling is locked in index.css.
 */
export function IntroCurtain({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onReveal, onDone })
  useLayoutEffect(() => { callbacks.current = { onReveal, onDone } })

  useLayoutEffect(() => {
    const page = document.getElementById('root')!
    page.inert = true
    return () => { page.inert = false }
  }, [])

  useEffect(() => {
    const el = ref.current!
    const done = () => { callbacks.current.onReveal(); callbacks.current.onDone() }
    // Keys act on the titles only: Space or End must not also scroll the page they uncover.
    const onKey = (e: KeyboardEvent) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault(); done() }
    addEventListener('keydown', onKey)
    const failSafe = setTimeout(done, FAIL_SAFE)
    const late = setTimeout(done, LOAD_LIMIT)
    let live = true
    const ctx = gsap.context(() => {}, el)
    Promise.all(Array.from(el.querySelectorAll('img'), (i) => i.decode())).then(() => {
      if (!live) return
      clearTimeout(late)
      ctx.add(() => play(el, () => callbacks.current.onReveal(), done))
    }, () => { if (live) done() })
    try { sessionStorage.setItem(INTRO_KEY, '1') } catch { /* private mode: plays again next visit, harmless */ }
    return () => {
      live = false
      clearTimeout(failSafe)
      clearTimeout(late)
      removeEventListener('keydown', onKey)
      ctx.revert()
    }
  }, [])

  return createPortal(
    <div ref={ref} className="intro-curtain fixed inset-0 z-[60] overflow-hidden bg-bg" data-lenis-prevent onClick={() => { onReveal(); onDone() }}>
      <div aria-hidden className="intro-stage">
        <div data-intro="camera" className="absolute inset-0 origin-center">
          <Layer name="housing" image={layers.housing} />
          <Layer name="reflections" image={layers.reflections} />
          <Layer name="led" image={layers.led} />
          <Layer name="projectors" image={layers.projectors} />
          <Layer name="glow" image={layers.glow} />
          {/* Anamorphic streaks, one through each projector. */}
          {[29.1, 70.9].map((x) => <span key={x} data-intro="streak" className="intro-streak" style={{ left: `${x}%` }} />)}
        </div>
        <p data-intro="brand" className="intro-brand font-display uppercase">
          <span className="font-bold">Carbon</span>
          <span data-intro="rule" className="h-[0.74em] w-px bg-accent md:w-0.5" />
          <span className="font-medium text-muted">Customs</span>
        </p>
      </div>
      <button type="button" className="label sr-only focus:not-sr-only focus:absolute focus:bottom-6 focus:right-6 focus:px-3 focus:py-3">Skip intro</button>
    </div>,
    document.body,
  )
}

/** The 3.5 s sequence, in seconds from the first frame. Scoped to the titles by the caller's gsap.context. */
function play(el: HTMLElement, reveal: () => void, done: () => void) {
  const on = (name: string) => `[data-intro="${name}"]`
  const lamps = [on('projectors'), on('glow'), on('streak'), on('reflections')]
  gsap.timeline({ onComplete: done, defaults: { ease: 'power2.out' } })
    // Darkness: the faintest trace of metal, and a slow push-in that has all but stopped by the hold.
    .fromTo(on('camera'), { scale: 0.97 }, { scale: 1, duration: 2.6 }, 0)
    .to(on('housing'), { opacity: 0.22, duration: 0.35, ease: 'sine.in' }, 0)
    // The running lights wake row by row, up from the projector to the outer tip.
    .to(on('housing'), { opacity: 0.85, duration: 0.75, ease: 'sine.inOut' }, 0.35)
    .set(on('led'), { opacity: 1 }, 0.35)
    .fromTo(on('led'), { '--lit': '48%' }, { '--lit': '76%', duration: 0.65, ease: 'sine.inOut' }, 0.42)
    // Ignition: one pulse, 100 ms up, then the lamps settle to a level that is easy to look at.
    .to([on('projectors'), on('glow'), on('reflections')], { opacity: 1, duration: 0.1, ease: 'power2.in' }, 1.1)
    .fromTo(on('streak'), { scaleX: 0.35 }, { scaleX: 1, opacity: 0.8, duration: 0.12, ease: 'power2.in' }, 1.1)
    .to(on('projectors'), { opacity: 0.82, duration: 0.4 }, 1.22)
    .to(on('glow'), { opacity: 0.45, duration: 0.45 }, 1.22)
    .to(on('reflections'), { opacity: 0.6, duration: 0.5 }, 1.22)
    .to(on('streak'), { opacity: 0.14, scaleX: 0.7, duration: 0.4 }, 1.22)
    // The wordmark opens from its red rule.
    .fromTo(on('rule'), { scaleY: 0 }, { scaleY: 1, duration: 0.4 }, 1.4)
    .fromTo(on('brand'), { opacity: 0, y: 10, '--track': '0.24em', '--open': '-12%' }, { opacity: 1, y: 0, '--track': '0.14em', '--open': '62%', duration: 0.75, ease: 'power3.out' }, 1.4)
    // Lamps down, and the dark dissolves into the hero as it makes its entrance.
    .to(lamps, { opacity: 0, duration: 0.45, ease: 'sine.inOut' }, 2.85)
    .to(on('brand'), { opacity: 0, duration: 0.35, ease: 'sine.inOut' }, 2.85)
    .to([on('led'), on('housing')], { opacity: 0, duration: 0.45, ease: 'sine.inOut' }, 2.9)
    .call(reveal, undefined, 3)
    .to(el, { opacity: 0, duration: 0.45, ease: 'sine.inOut' }, 3.05)
}
