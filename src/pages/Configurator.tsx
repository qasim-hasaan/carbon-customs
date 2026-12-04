import { ArrowRight, Check, Link2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CarViewer } from '../components/CarViewer'
import { Seo } from '../components/Seo'
import { carModel } from '../config/images'
import { cameraViews, configGroups, configOptions, describeBuild, groupViews, parseBuild, type CameraView, type ConfigGroup } from '../lib/configurator'

const groupLabels: Record<ConfigGroup, string> = { paint: 'Exterior', wheels: 'Wheels', interior: 'Interior' }
const groupTitles: Record<ConfigGroup, string> = { paint: 'Exterior colour', wheels: 'Wheel finish', interior: 'Interior leather' }
type Step = ConfigGroup | 'summary'

export default function Configurator() {
  const [params, setParams] = useSearchParams()
  const build = useMemo(() => parseBuild(params), [params])
  const [view, setView] = useState<CameraView>('front')
  const [step, setStep] = useState<Step>('paint')
  const [copied, setCopied] = useState(false)
  const steps: Step[] = [...configGroups, 'summary']

  const goStep = (s: Step) => {
    setStep(s)
    setView(s === 'summary' ? 'front' : groupViews[s])
  }
  const choose = (g: ConfigGroup, id: string) => {
    const next = new URLSearchParams(params)
    next.set(g, id)
    setParams(next, { replace: true, preventScrollReset: true })
    setCopied(false)
  }
  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
  }
  const nextStep = steps[steps.indexOf(step) + 1]

  return (
    <div className="grid lg:h-[calc(100dvh-5rem)] lg:grid-cols-[1fr_26rem]">
      <Seo title="3D Build Configurator" description="Try exterior colours, wheel finishes and interior leather on a 3D car, then share the build or bring it to the Carbon Customs customization team." />
      <section className="relative h-[62svh] border-b border-line lg:h-auto lg:border-b-0 lg:border-r" aria-label="3D preview">
        <CarViewer build={build} view={view} />
        <div className="pointer-events-none absolute inset-x-0 top-0 p-5 md:p-8">
          <p className="eyebrow">Build configurator</p>
          <h1 className="mt-3 text-4xl md:text-6xl">{carModel.name}</h1>
          <p className="mt-2 text-sm text-muted">{describeBuild(build)}</p>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5 md:p-8">
          <div className="flex flex-wrap border border-line-strong bg-bg/70" role="group" aria-label="Camera view">
            {(Object.keys(cameraViews) as CameraView[]).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
                className={`min-h-11 px-4 font-display text-sm font-semibold uppercase tracking-wider transition-colors ${view === v ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>
                {v}
              </button>
            ))}
          </div>
          <p className="max-w-xs text-right text-xs text-muted">
            Drag to rotate · scroll to zoom<br />
            {carModel.credit}. Not affiliated with Ferrari S.p.A.
          </p>
        </div>
      </section>

      <aside className="flex min-h-0 flex-col bg-surface/40">
        <nav className="grid grid-cols-4 border-b border-line" aria-label="Configurator steps">
          {steps.map((s, i) => (
            <button key={s} type="button" onClick={() => goStep(s)} aria-current={step === s ? 'step' : undefined}
              className={`min-h-14 border-b-2 px-2 font-display text-sm font-semibold uppercase tracking-wider transition-colors ${step === s ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'}`}>
              <span className="mr-1 text-accent">{i + 1}</span> {s === 'summary' ? 'Summary' : groupLabels[s]}
            </button>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto p-5 md:p-8">
          {step === 'summary' ? (
            <>
              <h2 className="text-3xl">Your build</h2>
              <dl className="mt-6 divide-y divide-line border-y border-line">
                {configGroups.map((g) => (
                  <div key={g} className="flex items-center justify-between gap-4 py-4">
                    <dt className="text-sm text-muted">{groupTitles[g]}</dt>
                    <dd className="flex items-center gap-3 text-sm">
                      {build[g].label}
                      <span className="size-5 rounded-[2px] border border-line-strong" style={{ background: build[g].color }} aria-hidden />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-sm leading-relaxed text-muted">Send us this build and we will talk you through availability, finishes and pricing. Nothing is ordered online.</p>
            </>
          ) : (
            <fieldset>
              <legend className="w-full">
                <span className="block font-display text-3xl font-semibold uppercase">{groupTitles[step]}</span>
                <span className="mt-1 block text-sm text-muted">{build[step].label}</span>
              </legend>
              <div className="mt-6 grid gap-2">
                {configOptions[step].map((o) => {
                  const on = build[step].id === o.id
                  return (
                    <label key={o.id} className={`flex min-h-14 cursor-pointer items-center gap-4 border px-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${on ? 'border-accent bg-surface-2' : 'border-line hover:border-line-strong'}`}>
                      <input type="radio" name={step} value={o.id} checked={on} onChange={() => choose(step, o.id)} className="sr-only" />
                      <span className="size-8 shrink-0 rounded-[2px] border border-line-strong" style={{ background: o.color }} aria-hidden />
                      <span className="flex-1 text-sm">{o.label}</span>
                      {on && <Check className="size-4 text-accent" aria-hidden />}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}
        </div>

        <div className="grid gap-3 border-t border-line p-5 md:p-8">
          {nextStep ? (
            <button type="button" onClick={() => goStep(nextStep)} className="btn btn-primary">
              Next: {nextStep === 'summary' ? 'Summary' : groupLabels[nextStep]} <ArrowRight className="size-4" aria-hidden />
            </button>
          ) : (
            <Link to={`/contact?subject=${encodeURIComponent(`Custom build: ${carModel.name}, ${describeBuild(build)}`)}`} className="btn btn-primary">
              Ask about this build <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
          <button type="button" onClick={copyLink} className="btn btn-secondary">
            <Link2 className="size-4" aria-hidden /> {copied ? 'Link copied' : 'Copy build link'}
          </button>
        </div>
      </aside>
    </div>
  )
}
