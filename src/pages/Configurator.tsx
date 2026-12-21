import { ArrowRight, Check, Link2, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CarStage } from '../components/CarStage'
import { Seo } from '../components/Seo'
import { carModel, images, paintChip } from '../config/images'
import { viewerFailed, type ViewerStatus } from '../lib/viewerState'
import { backdrops, cameraLabels, cameraViews, carStateDefault, chooseLivery, configGroups, configOptions, configSteps, describeBuild, groupTitles, liveryById, parseBuild, stepViews, type Backdrop, type CameraView, type CarState, type ConfigGroup, type ConfigStep, type PaintId } from '../lib/configurator'

const SAVED = 'cc-build'

type Step = ConfigStep | 'summary'

export default function Configurator() {
  const [params, setParams] = useSearchParams()
  const build = useMemo(() => parseBuild(params), [params])
  const [view, setView] = useState<CameraView>('front')
  const [step, setStep] = useState<Step>('exterior')
  const [copied, setCopied] = useState<'done' | 'failed'>()
  // The 3D model loads on the first interaction, so the page itself stays light.
  const [live, setLive] = useState(false)
  const [backdrop, setBackdrop] = useState<Backdrop>(backdrops[0])
  // Lights, doors and bonnet: play only, never part of the build or its link.
  const [car, setCar] = useState<CarState>(carStateDefault)
  // When the 3D view fails, its camera and backdrop buttons are switched off; the stage says why.
  const [viewer, setViewer] = useState<ViewerStatus>()
  const off = !!viewer && viewerFailed(viewer)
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
    // A livery brings its paint and coat in the same step; a plain paint takes the graphic off.
    const next = g === 'livery' ? chooseLivery(params, id) : new URLSearchParams(params)
    if (g === 'paint') next.delete('livery')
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
          Camera and backdrop buttons sit in a strip below the model; the vehicle controls are a slim column of icons on
          the viewer's side (the owner asked for them there), and text never goes on top of the car. */}
      <section className="sticky top-0 z-20 flex h-[46svh] flex-col border-b border-line bg-bg lg:relative lg:h-auto lg:border-b-0 lg:border-r" aria-label="3D preview">
        <div className="relative min-h-0 flex-1">
          <CarStage live={live} onStart={() => setLive(true)} build={build} view={view} onReset={() => setView('front')} backdrop={backdrop} car={car} onCar={setCar} onStatus={setViewer} />
        </div>
        {live && (
          <div className="swap-in flex shrink-0 items-stretch justify-between border-t border-line [&_button:disabled]:pointer-events-none [&_button:disabled]:opacity-40">
            <div className="flex overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Camera view">
              {(Object.keys(cameraViews) as CameraView[]).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} disabled={off}
                  className={`label min-h-11 shrink-0 border-r border-line px-3 transition-colors md:min-h-13 md:px-4 ${view === v ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>
                  {cameraLabels[v]}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 border-l border-line" role="group" aria-label="Studio environment">
              {backdrops.map((b) => (
                <button key={b.id} type="button" onClick={() => setBackdrop(b)} aria-pressed={backdrop.id === b.id} title={b.label} disabled={off}
                  className={`grid min-h-11 w-11 place-items-center border-r border-line last:border-r-0 md:min-h-13 md:w-13 ${backdrop.id === b.id ? 'bg-surface-2' : 'hover:bg-surface'}`}>
                  <span aria-hidden className={`size-4 border ${backdrop.id === b.id ? 'border-accent' : 'border-line-strong'}`} style={{ background: b.bg }} />
                  <span className="sr-only">{b.label}</span>
                </button>
              ))}
            </div>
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
              {g === 'livery' ? (
                // Liveries: the owner's chips with their names, and No livery showing the plain paint.
                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {configOptions.livery.map((o) => {
                    const on = build.livery.id === o.id
                    const chip = liveryById(o.id)?.chip ?? paintChip(build.paint.id as PaintId, build.coat.id)
                    return (
                      <label key={o.id} className={`cursor-pointer border p-0.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${on ? 'border-fg' : 'border-transparent hover:border-line-strong'}`}>
                        <input type="radio" name={g} value={o.id} checked={on} onChange={() => choose(g, o.id)} className="sr-only" />
                        <img src={chip} alt="" width={360} height={220} decoding="async" className="block aspect-[18/11] w-full border border-line-strong object-cover" />
                        <span className={`label mt-1 block truncate text-[0.625rem] ${on ? 'text-fg' : 'text-muted'}`}>{o.label}</span>
                      </label>
                    )
                  })}
                </div>
              ) : <div className="mt-3 flex flex-wrap gap-1.5">
                {configOptions[g].map((o) => {
                  const on = build[g].id === o.id
                  return (
                    <label key={o.id} title={o.label} className={`cursor-pointer border p-0.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${on ? 'border-fg' : 'border-transparent hover:border-line-strong'}`}>
                      <input type="radio" name={g} value={o.id} checked={on} onChange={() => choose(g, o.id)} aria-label={o.label} className="sr-only" />
                      {/* Paint: chips of the chosen finish only, so ten small files load at a time. */}
                      {g === 'paint'
                        ? <img src={paintChip(o.id as PaintId, build.coat.id)} alt="" width={240} height={160} decoding="async" className="block h-9 w-[3.375rem] border border-line-strong object-cover" />
                        : <Swatch color={o.color} paint={build.paint.color} />}
                    </label>
                  )
                })}
              </div>}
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

/** Color chip for an option; 'body' means the current paint color, and carbon gets a woven pattern. */
function Swatch({ color, paint, small }: { color: string; paint: string; small?: boolean }) {
  const background = color === 'body' ? paint : color === '#1d1f22' ? 'repeating-linear-gradient(45deg,#0c0d0f 0 3px,#2c2f34 3px 6px)' : color
  // A soft highlight across glossy chips, so the swatch reads as a painted surface.
  const sheen = color.startsWith('#') && color !== '#1d1f22' ? 'linear-gradient(150deg,rgb(255 255 255 / 0.35),transparent 40%),' : ''
  return <span className={`block ${small ? 'size-5' : 'size-9'} shrink-0 border border-line-strong`} style={{ background: sheen + background }} aria-hidden />
}
