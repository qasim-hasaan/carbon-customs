import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { getLenis } from '../hooks/useMotion'
import { assemblyStills, carModel } from '../config/images'
import { ChapterMark } from './Chapter'
import './machine.css'

const stages = [
  {
    name: 'Fitment',
    at: 0,
    focus: 0.14,
    to: '/services#exterior',
    link: 'Exterior customization',
    text: 'Every custom build starts with precise measurements. We assess your vehicle’s dimensions, ride height and clearance to plan upgrades that fit perfectly.',
  },
  {
    name: 'Wheels & Brakes',
    at: 0.17,
    focus: 0.31,
    to: '/services#suspension-brakes',
    link: 'Suspension and brakes',
    text: 'From suspension tuning to wheel fitment and brake upgrades, we tailor your car’s stance, handling and stopping performance to the way you drive.',
  },
  {
    name: 'Carbon Trim',
    at: 0.365,
    focus: 0.507,
    to: '/services#carbon-fiber',
    link: 'Carbon components',
    text: 'Personalize your cockpit with carbon-fiber trim panels and cabin details, finished to complement your car’s character and the leather you choose.',
  },
  {
    name: 'Paint & Finish',
    at: 0.515,
    focus: 0.65,
    to: '/services#detailing',
    link: 'Explore detailing',
    text: 'Define your car’s appearance with custom wraps, paint correction and protective coatings. Choose the color, depth and finish that make it yours.',
  },
  {
    name: 'Your Build',
    at: 0.815,
    focus: 0.98,
    to: '/configurator',
    link: 'Build yours',
    text: 'Red paint, silver wheels and yellow calipers bring this 458 together. Explore your own combination of colors, materials and finishes in our 3D Studio.',
  },
]

const manualMode = () =>
  matchMedia('(prefers-reduced-motion: reduce), (max-height: 349px), (max-width: 599px) and (max-height: 539px)')
type Viewer = ReturnType<typeof import('./assemblyScene').mountAssembly>
export function MachineChapter() {
  const chapter = useRef<HTMLElement>(null),
    pin = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(0)
  const [mode, setMode] = useState<'loading' | 'live' | 'still' | 'manual'>(() =>
    manualMode().matches ? 'manual' : 'loading',
  )
  const [retry, setRetry] = useState(0)
  const [nearby, setNearby] = useState(false)
  const current = stages[active]
  useLayoutEffect(() => {
    const root = chapter.current!,
      stage = pin.current!,
      surface = canvas.current!
    // Keep ordinary document scroll, including Lenis, touch, history jumps and keyboard navigation.
    const manual = manualMode()
    const refresh = () => {
      setMode(manual.matches ? 'manual' : 'loading')
      setActive(0)
      setRetry((n) => n + 1)
    }
    manual.addEventListener('change', refresh)
    if (manual.matches) {
      return () => manual.removeEventListener('change', refresh)
    }
    let disposed = false,
      near = false,
      frame = 0,
      p = 0,
      loaded = false,
      timer = 0
    let viewer: Viewer | undefined
    function paint() {
      frame = 0
      if (!near || disposed) return
      const box = root.getBoundingClientRect()
      const travel = Math.max(1, box.height - stage.offsetHeight)
      p = Math.max(0, Math.min(1, -box.top / travel))
      stage.style.setProperty('--cc-in', String(Math.min(1, p / 0.045)))
      const i = stages.findLastIndex((s) => p >= s.at)
      stage.style.setProperty('--cc-p', String(p))
      stage.style.setProperty('--cc-grid', String(1 - Math.min(1, Math.max(0, (p - 0.69) / 0.28)) * 0.9))
      stage.dataset.progress = p.toFixed(4)
      const counter = stage.querySelector('[data-value]')
      if (counter) counter.textContent = String(Math.round(p * 100)).padStart(3, '0')
      setActive(i)
      try {
        viewer?.draw(p)
      } catch {
        fail()
      }
    }
    const schedule = () => {
      if (near && !frame) frame = requestAnimationFrame(paint)
    }
    const fail = () => {
      if (!disposed) {
        clearTimeout(timer)
        viewer?.stop()
        viewer = undefined
        setMode('still')
      }
    }
    const start = async () => {
      loaded = true
      try {
        const { mountAssembly } = await import('./assemblyScene')
        if (disposed) return
        viewer = mountAssembly(
          surface,
          () => {
            if (!disposed) {
              clearTimeout(timer)
              setMode('live')
            }
          },
          fail,
        )
        viewer.draw(p)
        timer = window.setTimeout(fail, 30000)
      } catch {
        fail()
      }
    }
    const watch = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting
        if (!near) return
        schedule()
        if (!loaded) {
          setNearby(true)
          void start()
        }
      },
      { rootMargin: '85% 0px' },
    )
    const resize = new ResizeObserver(schedule)
    resize.observe(root)
    resize.observe(stage)
    watch.observe(root)
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      disposed = true
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      watch.disconnect()
      resize.disconnect()
      viewer?.stop()
      manual.removeEventListener('change', refresh)
      window.removeEventListener('scroll', schedule)
    }
  }, [retry])
  function jump(i: number) {
    if (mode === 'manual') {
      setActive(i)
      return
    }
    const root = chapter.current!,
      stage = pin.current!
    const y =
      window.scrollY +
      root.getBoundingClientRect().top +
      (root.offsetHeight - stage.offsetHeight) * stages[i].focus
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(y, { duration: 0.62 })
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }
  function onKey(e: KeyboardEvent) {
    const el = (e.target as HTMLElement).closest('button')
    if (!el) return
    const i = Number(el.dataset.index)
    const next = (
      {
        ArrowDown: i + 1,
        ArrowRight: i + 1,
        ArrowUp: i - 1,
        ArrowLeft: i - 1,
        Home: 0,
        End: stages.length - 1,
      } as Record<string, number>
    )[e.key]
    if (next === undefined) return
    e.preventDefault()
    const n = (next + stages.length) % stages.length
    chapter.current?.querySelector<HTMLButtonElement>('[data-index="' + n + '"]')?.focus({ preventScroll: true })
    jump(n)
  }
  return (
    <section className="cc-machine" aria-labelledby="layers-title" ref={chapter} data-view={mode}>
      <div className="cc-pin" ref={pin}>
        <div className="container-page cc-sheet">
          <header className="cc-head">
            <ChapterMark n="03">Our expertise</ChapterMark>
            <span className="label">{carModel.name}</span>
          </header>
          <div className="cc-core">
            <h2 className="display" id="layers-title">
              Custom{' '}
              <span>
                builds<i>.</i>
              </span>
            </h2>
            <div className="cc-viewport" role="group" aria-label={current.name + ' assembly study'}>
              <div className="cc-grid" />
              <div className="cc-cross" />
              {mode !== 'live' &&
                (nearby || mode === 'manual') &&
                assemblyStills.map((src, i) => (
                  <img
                    key={src}
                    alt=""
                    src={src}
                    width="1000"
                    height="620"
                    fetchPriority={i === active ? 'auto' : 'low'}
                    style={{ visibility: i === active ? 'visible' : 'hidden' }}
                  />
                ))}
              <canvas aria-hidden="true" ref={canvas} key={retry} />
              <div className="cc-tag label">
                <b />
                {mode === 'manual' || mode === 'still' ? 'Assembly study' : 'Assembly sequence'}
              </div>
              {mode !== 'manual' && (
                <span className="cc-percent mono">
                  <span data-value>000</span>%
                </span>
              )}
              {mode === 'still' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('loading')
                    setRetry((n) => n + 1)
                  }}
                >
                  Retry 3D
                </button>
              )}
            </div>
            <div className="cc-copy" id="layer-panel" role="tabpanel" aria-labelledby={'cc-step-' + active}>
              <h3 className="display">
                <span className="mono">0{active + 1}</span>
                {current.name}
              </h3>
              <p>{current.text}</p>
              <Link to={current.to}>
                {current.link} <ArrowRight size={17} aria-hidden />
              </Link>
            </div>
          </div>
          <div className="cc-steps" role="tablist" aria-label="Assembly stages" onKeyDown={onKey}>
            {stages.map((s, i) => (
              <button
                key={s.name}
                data-index={i}
                type="button"
                id={'cc-step-' + i}
                role="tab"
                aria-controls="layer-panel"
                tabIndex={active === i ? 0 : -1}
                aria-selected={active === i}
                onClick={() => jump(i)}
              >
                <span className="mono">0{i + 1}</span>{' '}
                <strong>{s.name}</strong>
              </button>
            ))}
          </div>
          <footer className="cc-note label">
            <span>
              {mode === 'manual' ? (
                'Select a stage'
              ) : (
                <>
                  <ArrowDown size={13} aria-hidden /> Scroll to assemble
                </>
              )}
            </span>
            <span>
              Concept study <em>/</em> 458
            </span>
          </footer>
        </div>
      </div>
    </section>
  )
}
