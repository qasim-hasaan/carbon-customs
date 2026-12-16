import { ArrowRight, Check, Link2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CarStage } from '../components/CarStage'
import { Seo } from '../components/Seo'
import { carModel } from '../config/images'
import { cameraViews, configGroups, configOptions, configSteps, describeBuild, groupTitles, parseBuild, stepViews, type CameraView, type ConfigGroup, type ConfigStep } from '../lib/configurator'

type Step = ConfigStep | 'summary'

export default function Configurator() {
  const [params, setParams] = useSearchParams()
  const build = useMemo(() => parseBuild(params), [params])
  const [view, setView] = useState<CameraView>('front')
  const [step, setStep] = useState<Step>('exterior')
  const [copied, setCopied] = useState<'done' | 'failed'>()
  // The 3D model loads on the first interaction, so the page itself stays light.
  const [live, setLive] = useState(false)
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
      <Seo title="3D Vehicle Configurator" description="Customize a 3D supercar: paint, carbon-fiber parts, wheel color and finish, brake calipers and interior leather. Rotate, zoom, then share the build with the Carbon Customs studio." image={'/images/configurator-poster.webp'} />
      {/* Sticky on phones and tablets, so the car stays in view while its options are changed.
          Text and controls sit in their own strip below the model, never on top of it. */}
      <section className="sticky top-0 z-20 flex h-[46svh] flex-col border-b border-line bg-bg lg:relative lg:h-auto lg:border-b-0 lg:border-r" aria-label="3D preview">
        <div className="relative min-h-0 flex-1">
          <CarStage live={live} onStart={() => setLive(true)} build={build} view={view} onReset={() => setView('front')} />
        </div>
        {live && (
          <div className="swap-in flex shrink-0 items-center justify-between gap-4 border-t border-line">
            <div className="flex overflow-x-auto" role="group" aria-label="Camera view">
              {(Object.keys(cameraViews) as CameraView[]).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
                  className={`min-h-11 shrink-0 border-r border-line px-3 font-display text-sm font-semibold uppercase tracking-wider transition-colors md:min-h-13 md:px-5 ${view === v ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>
                  {v}
                </button>
              ))}
            </div>
            <p className="pr-5 text-xs text-muted max-md:hidden">Drag to rotate · scroll to zoom</p>
          </div>
        )}
      </section>

      <aside className="flex min-h-0 flex-col bg-surface/40" aria-label="Build options">
        <header className="border-b border-line p-5 md:px-8 md:py-7">
          <h1 className="text-3xl md:text-4xl">Build a {carModel.name}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{describeBuild(build)}</p>
          <p className="mt-3 text-xs text-muted">{carModel.credit}. Not affiliated with Ferrari S.p.A.</p>
        </header>
        <nav className="grid grid-cols-4 border-b border-line" aria-label="Configurator steps">
          {steps.map((s, i) => (
            <button key={s} type="button" onClick={() => goStep(s)} aria-current={step === s ? 'step' : undefined}
              className={`min-h-14 border-b-2 px-1 font-display text-sm font-semibold uppercase tracking-wide transition-colors ${step === s ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'}`}>
              <span className="mr-1 text-accent">{i + 1}</span> {label(s)}
            </button>
          ))}
        </nav>

        <div className="flex-1 space-y-10 overflow-y-auto p-5 md:p-8">
          {step === 'summary' ? (
            <div>
              <h2 className="text-3xl">Your build</h2>
              <dl className="mt-6 divide-y divide-line border-y border-line">
                {configGroups.map((g) => (
                  <div key={g} className="flex items-center justify-between gap-4 py-4">
                    <dt className="text-sm text-muted">{groupTitles[g]}</dt>
                    <dd className="flex items-center gap-3 text-sm">
                      {build[g].label}
                      <Swatch color={build[g].color} paint={build.paint.color} small />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-sm leading-relaxed text-muted">Send us this build and the studio will talk you through fitment, finishes and pricing for your own car. Nothing is ordered online.</p>
            </div>
          ) : groups.map((g) => (
            <fieldset key={g}>
              <legend className="w-full">
                <span className="block font-display text-2xl font-semibold uppercase">{groupTitles[g]}</span>
                <span className="mt-1 block text-sm text-muted">{build[g].label}</span>
              </legend>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {configOptions[g].map((o) => {
                  const on = build[g].id === o.id
                  return (
                    <label key={o.id} className={`flex min-h-12 cursor-pointer items-center gap-3 border px-3 py-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${on ? 'border-accent bg-surface-2' : 'border-line hover:border-line-strong'}`}>
                      <input type="radio" name={g} value={o.id} checked={on} onChange={() => choose(g, o.id)} className="sr-only" />
                      <Swatch color={o.color} paint={build.paint.color} />
                      <span className="flex-1 text-sm leading-tight">{o.label}</span>
                      {on && <Check className="size-4 shrink-0 text-accent" aria-hidden />}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="grid gap-3 border-t border-line p-5 md:p-8">
          {nextStep ? (
            <button type="button" onClick={() => goStep(nextStep)} className="btn btn-primary">
              Next: {label(nextStep)} <ArrowRight className="size-4" aria-hidden />
            </button>
          ) : (
            <Link to={`/custom-build?${new URLSearchParams([['subject', `Custom build: ${carModel.name}, ${describeBuild(build)}`], ['category', 'exterior'], ['category', 'wheels'], ['category', 'interior']])}`} className="btn btn-primary">
              Ask about this build <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
          <button type="button" onClick={copyLink} className="btn btn-secondary">
            <Link2 className="size-4" aria-hidden /> <span aria-live="polite">{copied === 'done' ? 'Link copied' : copied === 'failed' ? 'Copy it from the address bar' : 'Copy build link'}</span>
          </button>
        </div>
      </aside>
    </div>
  )
}

/** Color chip for an option; 'body' means the current paint color, and carbon gets a woven pattern. */
function Swatch({ color, paint, small }: { color: string; paint: string; small?: boolean }) {
  const background = color === 'body' ? paint : color === '#1d1f22' ? 'repeating-linear-gradient(45deg,#0c0d0f 0 3px,#2c2f34 3px 6px)' : color
  return <span className={`${small ? 'size-5' : 'size-7'} shrink-0 rounded-[2px] border border-line-strong`} style={{ background }} aria-hidden />
}
