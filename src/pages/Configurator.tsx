import { ArrowRight, CarFront, Check, DoorClosed, DoorOpen, Link2, RotateCcw, Volume2 } from 'lucide-react'
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CarStage } from '../components/CarStage'
import { press as hornOn, release as hornOff } from '../components/horn'
import { Seo } from '../components/Seo'
import { carModel, images } from '../config/images'
import { backdrops, cameraLabels, cameraViews, carParts, carStateDefault, configGroups, configOptions, configSteps, describeBuild, groupTitles, parseBuild, stepViews, type Backdrop, type CameraView, type CarPart, type CarState, type ConfigGroup, type ConfigStep } from '../lib/configurator'

const SAVED = 'cc-build'

type Step = ConfigStep | 'summary'

export default function Configurator() {
  const [params, setParams] = useSearchParams()
  const build = useMemo(() => parseBuild(params), [params])
  // null once the camera has gone to a door or the hood, so any view button brings it back.
  const [view, setView] = useState<CameraView | null>('front')
  const [step, setStep] = useState<Step>('exterior')
  const [copied, setCopied] = useState<'done' | 'failed'>()
  // The 3D model loads on the first interaction, so the page itself stays light.
  const [live, setLive] = useState(false)
  const [backdrop, setBackdrop] = useState<Backdrop>(backdrops[0])
  // Lights, doors and hood: play only, never part of the build or its link.
  const [car, setCar] = useState<CarState>(carStateDefault)
  const toggle = (k: keyof CarState) => {
    if (k !== 'headlights' && !car[k]) setView(null)
    setCar((c) => ({ ...c, [k]: !c[k] }))
  }
  // The last build is kept on this device: a visit without a build link picks up where it left off.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED)
      if (params.size === 0 && saved) setParams(new URLSearchParams(saved), { replace: true })
    } catch { /* storage blocked: start from the default build */ }
    // Only on arrival; later changes are saved below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    try { if (params.size > 0) localStorage.setItem(SAVED, params.toString()) } catch { /* storage blocked */ }
  }, [params])
  const resetBuild = () => {
    try { localStorage.removeItem(SAVED) } catch { /* storage blocked */ }
    setParams(new URLSearchParams(), { replace: true, preventScrollReset: true })
  }
  const steps: Step[] = [...configSteps.map((s) => s.id), 'summary']

  const goStep = (s: Step) => {
    setStep(s)
    setView(stepViews[s])
  }
  const choose = (g: ConfigGroup, id: string) => {
    const next = new URLSearchParams(params)
    next.set(g, id)
    setParams(next, { replace: true, preventScrollReset: true })
    setCopied(undefined)
    setLive(true)
  }
  // The clipboard is missing on plain http and can be refused by the browser.
  const copyLink = () => navigator.clipboard?.writeText(window.location.href).then(() => setCopied('done'), () => setCopied('failed')) ?? setCopied('failed')
  const nextStep = steps[steps.indexOf(step) + 1]
  const label = (s: Step) => (s === 'summary' ? 'Summary' : configSteps.find((c) => c.id === s)!.label)
  const groups: readonly ConfigGroup[] = step === 'summary' ? [] : configSteps.find((c) => c.id === step)!.groups

  return (
    <div className="lg:grid lg:h-[calc(100dvh-5rem)] lg:grid-cols-[1fr_26rem]">
      <Seo title="3D Vehicle Configurator" description="Customize a 3D supercar: paint, carbon-fiber parts, wheel color and finish, brake calipers and interior leather. Rotate, zoom, then share the build with the Carbon Customs studio." image={images.configuratorPoster.src} />
      {/* Sticky on phones and tablets, so the car stays in view while its options are changed.
          Text and controls sit in their own strip below the model, never on top of it. */}
      <section className="sticky top-0 z-20 flex h-[46svh] flex-col border-b border-line bg-bg lg:relative lg:h-auto lg:border-b-0 lg:border-r" aria-label="3D preview">
        <div className="relative min-h-0 flex-1">
          <CarStage live={live} onStart={() => setLive(true)} build={build} view={view} onReset={() => setView('front')} backdrop={backdrop} car={car} />
        </div>
        {live && (
          <div className="swap-in flex shrink-0 items-stretch justify-between border-t border-line">
            <div className="flex overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Camera view">
              {(Object.keys(cameraViews) as CameraView[]).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
                  className={`label min-h-11 shrink-0 border-r border-line px-3 transition-colors md:min-h-13 md:px-4 ${view === v ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>
                  {cameraLabels[v]}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 border-l border-line" role="group" aria-label="Studio environment">
              {backdrops.map((b) => (
                <button key={b.id} type="button" onClick={() => setBackdrop(b)} aria-pressed={backdrop.id === b.id} title={b.label}
                  className={`grid min-h-11 w-11 place-items-center border-r border-line last:border-r-0 md:min-h-13 md:w-13 ${backdrop.id === b.id ? 'bg-surface-2' : 'hover:bg-surface'}`}>
                  <span aria-hidden className={`size-4 border ${backdrop.id === b.id ? 'border-accent' : 'border-line-strong'}`} style={{ background: b.bg }} />
                  <span className="sr-only">{b.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {live && (
          <div className="swap-in flex shrink-0 items-stretch justify-between border-t border-line">
            <div className="flex overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Vehicle controls">
              <button type="button" onClick={() => toggle('headlights')} aria-pressed={car.headlights} title="Headlights" className={carBtn(car.headlights)}>
                <HeadlightIcon /><span className="max-sm:sr-only">Headlights</span>
              </button>
              {(Object.keys(carParts) as CarPart[]).map((p) => {
                const Icon = p === 'hood' ? CarFront : car[p] ? DoorOpen : DoorClosed
                return (
                  <button key={p} type="button" onClick={() => toggle(p)} aria-pressed={car[p]} title={`${carParts[p].label}: ${car[p] ? 'open' : 'closed'}`} className={carBtn(car[p])}>
                    <Icon className="size-4" aria-hidden /><span className="max-sm:sr-only">{carParts[p].label}</span>
                  </button>
                )
              })}
              <HornButton />
            </div>
            <button type="button" onClick={() => setCar(carStateDefault)} title="Reset lights, doors and hood (keeps the build)"
              className="label inline-flex min-h-11 shrink-0 items-center gap-2 border-l border-line px-3 text-muted transition-colors hover:text-fg md:min-h-13 md:px-4">
              <RotateCcw className="size-4" aria-hidden /><span className="max-md:sr-only">Reset</span><span className="sr-only"> vehicle controls</span>
            </button>
          </div>
        )}
      </section>

      <aside className="flex min-h-0 flex-col bg-surface/40" aria-label="Build options">
        <header className="border-b border-line px-5 py-4 md:px-8">
          <p className="label flex items-center gap-3 text-muted"><span className="size-1.5 bg-accent" aria-hidden />Customization studio</p>
          <h1 className="display mt-2 text-4xl">{carModel.name}</h1>
        </header>
        <nav className="grid grid-cols-4 border-b border-line" aria-label="Configurator steps">
          {steps.map((s) => (
            <button key={s} type="button" onClick={() => goStep(s)} aria-current={step === s ? 'step' : undefined}
              className={`label min-h-12 border-b-2 px-1 transition-colors ${step === s ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'}`}>
              {label(s)}
            </button>
          ))}
        </nav>

        {/* Swatches only, the chosen name beside each title, so a whole step fits on a laptop screen. */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 md:px-8">
          {step === 'summary' ? (
            <dl className="divide-y divide-line border-y border-line">
              {configGroups.map((g) => (
                <div key={g} className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-sm text-muted">{groupTitles[g]}</dt>
                  <dd className="flex items-center gap-3 text-sm">
                    {build[g].label}
                    <Swatch color={build[g].color} paint={build.paint.color} small />
                  </dd>
                </div>
              ))}
            </dl>
          ) : groups.map((g) => (
            <fieldset key={g}>
              <legend className="flex w-full items-baseline justify-between gap-3">
                <span className="font-display text-xl font-semibold uppercase">{groupTitles[g]}</span>
                <span className="label text-muted">{build[g].label}</span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {configOptions[g].map((o) => {
                  const on = build[g].id === o.id
                  return (
                    <label key={o.id} title={o.label} className={`cursor-pointer border p-0.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${on ? 'border-fg' : 'border-transparent hover:border-line-strong'}`}>
                      <input type="radio" name={g} value={o.id} checked={on} onChange={() => choose(g, o.id)} aria-label={o.label} className="sr-only" />
                      <Swatch color={o.color} paint={build.paint.color} />
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="flex gap-2 border-t border-line px-5 py-4 md:px-8">
          {nextStep ? (
            <button type="button" onClick={() => goStep(nextStep)} className="btn btn-primary flex-1">
              {label(nextStep)} <ArrowRight className="size-4" aria-hidden />
            </button>
          ) : (
            <Link to={`/custom-build?${new URLSearchParams([['subject', `Custom build: ${carModel.name}, ${describeBuild(build)}`], ['category', 'exterior'], ['category', 'wheels'], ['category', 'interior']])}`} className="btn btn-primary flex-1">
              Ask about this build <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
          <button type="button" onClick={copyLink} title="Copy build link" className="btn btn-secondary px-4">
            {copied === 'done' ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
            <span className="sr-only" aria-live="polite">{copied === 'done' ? 'Link copied' : copied === 'failed' ? 'Copy it from the address bar' : 'Copy build link'}</span>
          </button>
          <button type="button" onClick={resetBuild} title="Reset build" className="btn btn-secondary px-4">
            <RotateCcw className="size-4" aria-hidden /><span className="sr-only">Reset build</span>
          </button>
        </div>
      </aside>
    </div>
  )
}

const carBtn = (on: boolean) =>
  `label inline-flex min-h-11 shrink-0 items-center gap-2 border-r border-line px-3 transition-colors md:min-h-13 md:px-4 ${on ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg'}`

/** The dipped-beam symbol from the dashboard. */
function HeadlightIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 5c4 0 7 3 7 7s-3 7-7 7c-1.5 0-2-3-2-7s.5-7 2-7z" />
      <path d="M9 7 3 9M9 12l-6 2M9 17l-6 2" />
    </svg>
  )
}

/** Sounds for as long as it is held (pointer, Space or Enter); a tap gives a short beep. */
function HornButton() {
  const [on, setOn] = useState(false)
  const start = () => { hornOn(); setOn(true) }
  const stop = () => { hornOff(); setOn(false) }
  useEffect(() => hornOff, [])
  const key = (e: KeyboardEvent, down: boolean) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (!down) stop()
    else if (!e.repeat) start()
  }
  return (
    <button type="button" title="Horn: hold to sound" className={`${carBtn(on)} touch-none select-none`}
      onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); start() }}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onBlur={stop}
      onKeyDown={(e) => key(e, true)} onKeyUp={(e) => key(e, false)} onContextMenu={(e) => e.preventDefault()}>
      <Volume2 className="size-4" aria-hidden /><span className="max-sm:sr-only">Horn</span><span className="sr-only">, hold to sound</span>
    </button>
  )
}

/** Color chip for an option; 'body' means the current paint color, and carbon gets a woven pattern. */
function Swatch({ color, paint, small }: { color: string; paint: string; small?: boolean }) {
  const background = color === 'body' ? paint : color === '#1d1f22' ? 'repeating-linear-gradient(45deg,#0c0d0f 0 3px,#2c2f34 3px 6px)' : color
  // A soft highlight across glossy chips, so the swatch reads as a painted surface.
  const sheen = color.startsWith('#') && color !== '#1d1f22' ? 'linear-gradient(150deg,rgb(255 255 255 / 0.35),transparent 40%),' : ''
  return <span className={`block ${small ? 'size-5' : 'size-9'} shrink-0 border border-line-strong`} style={{ background: sheen + background }} aria-hidden />
}
