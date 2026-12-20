import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import gsap from 'gsap'
import { Link } from 'react-router'
import { ChapterMark, MaskedLines } from '../components/Chapter'
import { IntroCurtain } from '../components/IntroCurtain'
import { Seo } from '../components/Seo'
import { SmartImage } from '../components/SmartImage'
import { LoadError, Loading } from '../components/StatusMessage'
import { VehicleImage } from '../components/VehicleImage'
import { carModel, films, heroLights, images, paintRenders, serviceImages } from '../config/images'
import { Film } from '../components/Film'
import { companyIntro, values } from '../content/company'
import { serviceTracks } from '../content/serviceTracks'
import { useAsync } from '../hooks/useAsync'
import { EASE, reducedMotion } from '../hooks/useMotion'
import { configOptions } from '../lib/configurator'
import { availabilityLabel, formatDistance, formatPrice, segmentLabel } from '../lib/format'
import { getFeaturedVehicles } from '../services/vehicleService'
import { getWorkshopServices } from '../services/workshopService'
import type { VehicleListItem } from '../types'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties
const pad = (n: number) => String(n).padStart(2, '0')

export default function Home() {
  return (
    <>
      <Seo description="Carbon Customs: a showroom, performance workshop and customization studio for sports cars, SUVs and superbikes in Tempe, Arizona. Explore the collection or build your car in 3D." />
      <IntroCurtain />
      <Hero />
      <Manifesto />
      <Layers />
      <ShowroomReel />
      <PaintExplorer />
      <ServiceIndex />
      <Inside />
      <Closing />
    </>
  )
}

/**
 * Hero choreography (GSAP): the car rolls onto its mark and the red full stop lands, then layers follow
 * the mouse at different depths and the whole stage parts as the visitor scrolls away. Transforms only,
 * so the headline and the car paint at once (LCP); waits for the opening titles when they play.
 */
function useHeroMotion<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    const ctx = gsap.context(() => {
      const delay = document.querySelector('.intro-curtain') ? 1.45 : 0.1
      gsap.timeline({ delay, defaults: { ease: EASE } })
        .from('[data-hero="car"]', { xPercent: 22, duration: 2.4 }, 0)
        .from('[data-hero="reflection"]', { opacity: 0, duration: 1.6 }, 0.6)
        .from('[data-hero="back"]', { scale: 1.06, duration: 2.2 }, 0)
        .from('[data-hero="front"]', { xPercent: -6, duration: 1.8 }, 0.15)
        .from('[data-hero="dot"]', { scale: 0, transformOrigin: '50% 80%', duration: 0.6, ease: 'back.out(3)' }, 1)
        .from('[data-hero="meta"]', { opacity: 0, y: 12, duration: 1, stagger: 0.08 }, 0.5)
      const layers = gsap.utils.toArray<HTMLElement>('[data-depth]').map((l) => ({
        d: Number(l.dataset.depth),
        x: gsap.quickTo(l, 'x', { duration: 1.4, ease: 'power3' }),
        y: gsap.quickTo(l, 'y', { duration: 1.4, ease: 'power3' }),
      }))
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        const px = (e.clientX / innerWidth) * 2 - 1, py = (e.clientY / innerHeight) * 2 - 1
        for (const l of layers) { l.x(px * l.d); l.y(py * l.d * 0.4) }
      }
      addEventListener('pointermove', onMove, { passive: true })
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 }, defaults: { ease: 'none' } })
        .to('[data-hero="back"]', { yPercent: -35, opacity: 0.25 }, 0)
        .to('[data-hero="front"]', { xPercent: 14 }, 0)
        .to('[data-hero="stage-car"]', { yPercent: 18, scale: 1.12 }, 0)
      return () => removeEventListener('pointermove', onMove)
    }, el)
    return () => ctx.revert()
  }, [])
  return ref
}

/** Chapter 01. The headline sits behind the car and the second line in front of it; everything shifts a little with the pointer and scroll. */
function Hero() {
  const ref = useHeroMotion<HTMLElement>()
  const car = images.heroCar
  return (
    <section ref={ref} aria-labelledby="hero-title" style={{ '--gutter': 'max(1.25rem, calc((100vw - 90rem) / 2 + 2.5rem))' } as CSSProperties} className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-clip md:min-h-[calc(100svh-5rem)]">
      {/* Studio: a dark room with a pool of light on the floor and a horizon line. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_45%_at_50%_78%,#1f2022_0%,#0d0d0e_55%,#080808_100%)]" />
      <div aria-hidden className="absolute inset-x-0 top-[71%] -z-10 h-px bg-gradient-to-r from-transparent via-line-strong to-transparent md:top-[73%]" />

      <div className="container-page flex justify-end pt-2 md:pt-4">
        <p data-hero="meta" className="label text-muted max-sm:hidden">Tempe, Arizona <span className="text-line-strong">·</span> Est. 2011</p>
      </div>

      {/* Stage: the first headline line sits behind the car, the second in front of it. */}
      <div className="relative min-h-[64vw] flex-1 sm:min-h-[52vw] md:min-h-0">
        <h1 id="hero-title" className="display pointer-events-none absolute inset-0 select-none">
          <span data-depth="-14" className="absolute inset-x-0 top-[2%] text-center text-[clamp(4.25rem,17.2vw,19rem)]"><span data-hero="back" className="inline-block">Engineered</span></span>{' '}
          <span data-depth="10" className="absolute bottom-[3%] left-[var(--gutter)] z-20 text-[clamp(3.25rem,9vw,9.5rem)] md:bottom-[5%]"><span data-hero="front" className="inline-block">Obsession<span data-hero="dot" className="inline-block text-accent">.</span></span></span>
        </h1>
        {/* Render of the configurator model, with its reflection on the studio floor. */}
        <div className="pointer-events-none absolute left-1/2 top-[22%] z-10 w-[118%] -translate-x-[54%] sm:w-[92%] md:top-[19%] lg:w-[70%] lg:-translate-x-[46%]">
          <div data-depth="20">
            <div data-hero="stage-car" className="relative">
              <div data-hero="car" className="relative">
                <img src={car.src} srcSet={car.srcSet} sizes="(min-width: 1024px) 70vw, (min-width: 640px) 92vw, 118vw" alt={car.alt} width={car.width} height={car.height} fetchPriority="high" className="relative w-full drop-shadow-[0_28px_24px_rgba(0,0,0,0.75)]" />
                {/* The lit headlights over the unlit car, flickering on and fading out on a loop (still under reduced motion). */}
                <img src={heroLights.src} srcSet={heroLights.srcSet} sizes="(min-width: 1024px) 70vw, (min-width: 640px) 92vw, 118vw" alt="" aria-hidden decoding="async" className="hero-lights absolute"
                  style={{ left: `${heroLights.rect.left}%`, top: `${heroLights.rect.top}%`, width: `${heroLights.rect.width}%`, height: `${heroLights.rect.height}%` }} />
              </div>
              <img src={car.src} srcSet={car.srcSet} sizes="(min-width: 1024px) 70vw, (min-width: 640px) 92vw, 118vw" alt="" width={car.width} height={car.height} aria-hidden data-hero="reflection"
                className="absolute inset-x-0 top-[96%] w-full -scale-y-100 opacity-25 [mask-image:linear-gradient(to_top,black,transparent_32%)]" />
            </div>
          </div>
        </div>
      </div>

      <div className="container-page relative z-30 grid gap-6 pb-6 pt-4 md:grid-cols-12 md:items-end md:pb-10">
        <div className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-8">
          <div className="flex flex-wrap gap-3">
            <Link to="/configurator" className="btn btn-primary">Enter Studio <ArrowRight className="size-4" aria-hidden /></Link>
            <Link to="/showroom" className="btn btn-secondary">Browse showroom</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Chapter 02. A light editorial spread: the philosophy in four ruled rows. */
function Manifesto() {
  const photo = images.manifesto
  return (
    <section aria-labelledby="manifesto-title" className="theme-paper section">
      <div className="container-page grid gap-x-10 gap-y-14 lg:grid-cols-12">
        <div className="lg:col-span-6" data-reveal="mask">
          <ChapterMark n="02">Manifesto</ChapterMark>
          <h2 id="manifesto-title" className="display display-lg mt-8">
            <MaskedLines lines={['Factory is', 'only the', <>beginning<span className="text-accent">.</span></>]} />
          </h2>
          <p className="mt-10 max-w-xl text-lg leading-relaxed text-muted md:text-xl" data-reveal="up" style={stagger(3)}>{companyIntro}</p>
        </div>
        <figure className="lg:col-span-6 lg:self-end" data-reveal="image">
          <div className="aspect-[4/3] overflow-hidden">
            <SmartImage src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 1024px) 46vw, 100vw" alt={photo.alt} width={photo.width} height={photo.height} className="settle-in size-full object-cover" />
          </div>
        </figure>
        <ol className="grid border-t border-line-strong sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
          {values.map((v, i) => (
            <li key={v.title} data-reveal="up" style={stagger(i)} className="border-b border-line py-8 sm:pr-8 lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0">
              <span className="label text-accent">{pad(i + 1)}</span>
              <h3 className="mt-4 text-3xl">{v.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{v.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** The layers of a build, in order; the last one sums them up. */
const layers = [
  { id: 'proportion', name: 'Proportion', text: 'We measure the car before we touch it: ride height, wheel offset, panel gaps. Every later layer is checked against those numbers.', image: images.layersProfile, contain: true, link: { to: '/services#exterior', label: 'Exterior customization' } },
  { id: 'surface', name: 'Surface', text: 'Paint corrected panel by panel, then sealed under a ceramic coating, so color, depth and gloss read as one finish.', image: serviceImages['detailing'], link: { to: '/services#detailing', label: 'Ceramic coating and detailing' } },
  { id: 'carbon', name: 'Carbon', text: 'Carbon-fiber parts with the weave lined up from panel to panel, test-fitted before they are clear-coated.', image: serviceImages['carbon-fiber'], link: { to: '/services#carbon-fiber', label: 'Carbon-fiber components' } },
  { id: 'stance', name: 'Stance', text: 'Coilovers set to the measured ride height, bigger brakes behind the wheels, calipers in the color you choose.', image: serviceImages['suspension-brakes'], link: { to: '/services#suspension-brakes', label: 'Suspension and brake upgrades' } },
  { id: 'yours', name: 'Yours', text: 'Try every layer on the same car in the 3D studio, then send us the build. You get a written plan and a quote.', image: images.configuratorPoster, link: null },
] as const

/** What the studio lets you choose for each layer, counted from the configurator's own options. */
const studioChoices = [
  ['Paint', `${configOptions.paint.length} colors, ${configOptions.coat.length} finishes`],
  ['Carbon', configOptions.carbon.map((o) => o.label.toLowerCase()).join(', ')],
  ['Wheels', `${configOptions.wheels.length} colors, ${configOptions.finish.length} finishes`],
  ['Calipers', `${configOptions.calipers.length} colors`],
] as const

/** Chapter 03. A build in layers: pick a layer to see it; no pinned scroll, and stacked on phones. */
function Layers() {
  const [active, setActive] = useState(0)
  const layer = layers[active]
  const choose = (i: number, focus = true) => {
    const next = (i + layers.length) % layers.length
    setActive(next)
    if (focus) document.getElementById(`layer-tab-${layers[next].id}`)?.focus()
  }
  // Tabs: arrow keys move between layers, Home and End jump to the ends.
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: active + 1, ArrowDown: active + 1, ArrowLeft: active - 1, ArrowUp: active - 1, Home: 0, End: layers.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    choose(to)
  }
  return (
    <section aria-labelledby="layers-title" className="section border-t border-line">
      <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-x-10">
        <div className="min-w-0 lg:col-span-4" data-reveal="mask">
          <ChapterMark n="03">The machine</ChapterMark>
          <h2 id="layers-title" className="display display-md mt-6"><MaskedLines lines={['Built in', <>layers<span className="text-accent">.</span></>]} /></h2>
          <div role="tablist" aria-label="Layers of a build" onKeyDown={onKey}
            className="mt-8 flex overflow-x-auto border-t border-line-strong [scrollbar-width:none] lg:mt-12 lg:flex-col lg:overflow-visible">
            {layers.map((l, i) => (
              <button key={l.id} id={`layer-tab-${l.id}`} type="button" role="tab" aria-selected={i === active} aria-controls="layer-panel" tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}
                className={`group relative flex min-h-12 shrink-0 items-baseline gap-4 border-line py-3 pr-5 text-left transition-colors duration-200 lg:border-b lg:pr-0 ${i === active ? 'text-fg' : 'text-fg/55 hover:text-fg'}`}>
                <span className={`label w-6 ${i === active ? 'text-accent' : 'text-muted'}`}>{pad(i + 1)}</span>
                <span className="font-display text-2xl font-semibold uppercase leading-none lg:text-3xl">{l.name}</span>
                <span aria-hidden className={`absolute -top-px left-0 h-0.5 bg-accent transition-[width] duration-300 ease-[var(--ease)] lg:hidden ${i === active ? 'w-full' : 'w-0'}`} />
              </button>
            ))}
          </div>
        </div>

        <div id="layer-panel" role="tabpanel" aria-labelledby={`layer-tab-${layer.id}`} className="min-w-0 lg:col-span-8">
          <div className="relative aspect-video overflow-hidden border border-line bg-[#050505]">
            <img key={layer.id} src={layer.image.src} srcSet={layer.image.srcSet} sizes="(min-width: 1024px) 60vw, 100vw" alt={layer.image.alt} width={layer.image.width} height={layer.image.height} loading="lazy" decoding="async"
              className={`swap-in size-full ${'contain' in layer ? 'object-contain' : 'object-cover'}`} />
          </div>
          <div key={layer.id} className="swap-in mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div>
              <h3 className="display text-4xl">{layer.name}</h3>
              <p className="mt-3 max-w-xl leading-relaxed text-muted">{layer.text}</p>
              {layer.id === 'yours' && (
                <dl className="mono mt-5 max-w-xl border-t border-line text-sm">
                  {studioChoices.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-6 border-b border-line py-2.5"><dt className="label text-muted">{k}</dt><dd className="text-right text-fg">{v}</dd></div>
                  ))}
                </dl>
              )}
            </div>
            {layer.link ? (
              <Link to={layer.link.to} className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-semibold uppercase tracking-[0.06em] hover:text-accent">{layer.link.label} <ArrowRight className="size-4" aria-hidden /></Link>
            ) : (
              <Link to="/configurator" className="btn btn-primary">Build yours <ArrowRight className="size-4" aria-hidden /></Link>
            )}
          </div>
          {layer.id !== 'yours' && (
            <button type="button" onClick={() => choose(active + 1, false)} className="label mt-6 inline-flex min-h-11 items-center gap-2 text-muted hover:text-fg">
              Next layer: {layers[active + 1].name} <ArrowRight className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

/** Chapter 03. Featured stock from the database, one vehicle at a time. */
function ShowroomReel() {
  const featured = useAsync(getFeaturedVehicles, [])
  const [index, setIndex] = useState(0)
  const list = featured.data ?? []
  const v = list[index] as VehicleListItem | undefined
  const go = (d: number) => setIndex((i) => (i + d + list.length) % list.length)

  return (
    // From lg up the whole chapter fits one window: the photo's height follows the window (keeping 16:10) and the rest is tight.
    <section aria-labelledby="reel-title" className="section overflow-clip lg:py-12">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6" data-reveal="mask">
          <div>
            <ChapterMark n="04">The collection</ChapterMark>
            <h2 id="reel-title" className="display display-md mt-6 text-balance lg:mt-4"><MaskedLines lines={['On the floor this week']} /></h2>
          </div>
          <Link to="/showroom" className="btn btn-secondary">Full inventory <ArrowRight className="size-4" aria-hidden /></Link>
        </div>

        {featured.loading ? <Loading label="Loading vehicles" /> : featured.error ? <LoadError /> : v && (
          <div className="mt-12 md:mt-16 lg:mt-8" role="region" aria-roledescription="carousel" aria-label="Featured vehicles">
            <div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
              <div className="relative" data-reveal="image">
                <Link to={`/showroom/${v.id}`} className="group block aspect-[16/10] overflow-hidden bg-surface lg:h-[clamp(18rem,calc(100svh-24rem),34rem)]" tabIndex={-1} aria-hidden>
                  <div key={v.id} className="reel-in size-full">
                    <VehicleImage vehicle={v} sizes="(min-width: 1024px) 56vw, 100vw" className="size-full transition-[scale] duration-[1.4s] ease-[var(--ease)] group-hover:scale-[1.03]" />
                  </div>
                </Link>
              </div>
              <div key={v.id} aria-live="polite" className="swap-in flex flex-col">
                <div className="flex items-center justify-between">
                  <p className="label text-muted">{pad(index + 1)} <span className="text-line-strong">/</span> {pad(list.length)}</p>
                  <p className="label text-muted">{segmentLabel[v.segment]} · {availabilityLabel[v.availability]}</p>
                </div>
                <p className="mt-8 text-sm text-muted lg:mt-auto">{v.year} {v.make}</p>
                <h3 className="display mt-2 text-[clamp(2.75rem,4vw,4.25rem)]">
                  <Link to={`/showroom/${v.id}`} className="hover:text-accent focus-visible:text-accent">{v.model}</Link>
                </h3>
                {v.trim && <p className="mt-1 font-display text-2xl uppercase text-muted">{v.trim}</p>}
                <dl className="mono mt-8 grid grid-cols-2 border-t border-line text-sm lg:mt-5">
                  {[
                    ['Power', `${v.specs.powerHp} hp`],
                    ['0–62 mph', v.specs.acceleration ? `${v.specs.acceleration.toFixed(1)} s` : '—'],
                    ['Engine', v.specs.engine],
                    ['Mileage', formatDistance(v.mileageKm)],
                  ].map(([k, val]) => (
                    <div key={k} className="border-b border-line py-3 odd:pr-4 lg:py-2">
                      <dt className="label text-muted">{k}</dt>
                      <dd className="mt-1 text-fg">{val}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
                  <p className="display text-4xl tabular-nums">{formatPrice(v.pricing.price)}</p>
                  <div className="flex items-center gap-4">
                    <Link to={`/showroom/${v.id}`} className="btn btn-primary">View vehicle <ArrowRight className="size-4" aria-hidden /></Link>
                    <div className="flex">
                      <button type="button" onClick={() => go(-1)} aria-label="Previous vehicle" className="grid size-12 place-items-center border border-line-strong transition-colors hover:border-fg"><ArrowLeft className="size-4" aria-hidden /></button>
                      <button type="button" onClick={() => go(1)} aria-label="Next vehicle" className="-ml-px grid size-12 place-items-center border border-line-strong transition-colors hover:border-fg"><ArrowRight className="size-4" aria-hidden /></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Index rail: every featured vehicle, with a progress line under the current one. */}
            <ol className="mt-16 lg:mt-8 grid grid-flow-col auto-cols-[minmax(9rem,1fr)] overflow-x-auto border-t border-line [scrollbar-width:none]" aria-label="Choose a featured vehicle">
              {list.map((x, i) => (
                <li key={x.id}>
                  <button type="button" onClick={() => setIndex(i)} aria-current={i === index ? 'true' : undefined}
                    className={`relative w-full py-4 pr-4 text-left transition-colors before:absolute before:inset-x-0 before:-top-px before:h-px before:origin-left before:bg-accent before:transition-transform before:duration-700 before:ease-[var(--ease)] ${i === index ? 'text-fg before:scale-x-100' : 'text-muted before:scale-x-0 hover:text-fg'}`}>
                    <span className="label block">{pad(i + 1)}</span>
                    <span className="mt-1 block font-display text-lg uppercase leading-tight">{x.make} {x.model}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  )
}

const optionLabel = (group: 'paint' | 'coat' | 'calipers', id: string) => configOptions[group].find((o) => o.id === id)!.label

/** Chapter 04. Paint and finish explorer: renders of the configurator model, leading into the live studio. */
function PaintExplorer() {
  const [active, setActive] = useState(0)
  const { build } = paintRenders[active]
  const swatch = (id: string) => configOptions.paint.find((o) => o.id === id)!.color

  return (
    <section aria-labelledby="studio-title" className="section relative overflow-clip border-y border-line bg-surface">
      <div className="container-page">
        <div className="grid gap-8 lg:grid-cols-12" data-reveal="mask">
          <div className="lg:col-span-7">
            <ChapterMark n="05">Customization studio</ChapterMark>
            <h2 id="studio-title" className="display display-md mt-6"><MaskedLines lines={['Choose the finish.', <>Watch it change<span className="text-accent">.</span></>]} /></h2>
          </div>
        </div>

        <div className="relative mt-10 md:mt-6" data-reveal="up">
          <p aria-hidden className="display pointer-events-none absolute inset-x-0 top-[8%] select-none text-center text-[clamp(4rem,16vw,15rem)] text-fg/[0.045]">{optionLabel('paint', build.paint)}</p>
          <div className="relative mx-auto aspect-[1400/520] max-w-6xl">
            {paintRenders.map((r, i) => (
              <img key={r.build.paint} src={r.image.src} srcSet={r.image.srcSet} sizes="(min-width: 1152px) 1152px, 100vw" width={r.image.width} height={r.image.height} loading="lazy" decoding="async"
                alt={i === active ? `${carModel.name} in ${optionLabel('paint', r.build.paint)}, ${optionLabel('coat', r.build.coat).toLowerCase()} finish, with ${optionLabel('calipers', r.build.calipers).toLowerCase()} calipers` : ''}
                aria-hidden={i !== active}
                className={`absolute inset-x-0 top-0 w-full transition-[opacity,translate] duration-700 ease-[var(--ease)] ${i === active ? 'opacity-100' : 'translate-x-4 opacity-0'}`} />
            ))}
            <div aria-hidden className="absolute inset-x-[8%] top-[78%] h-6 rounded-[50%] bg-black/70 blur-xl" />
          </div>
        </div>

        <div className="mt-6">
          <fieldset className="min-w-0">
            <legend className="label text-muted">Paint and finish</legend>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
              {paintRenders.map((r, i) => (
                <label key={r.build.paint} title={`${optionLabel('paint', r.build.paint)}, ${optionLabel('coat', r.build.coat)}`}
                  className={`relative grid size-14 shrink-0 cursor-pointer place-items-center border transition-[border-color] duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent md:size-16 ${i === active ? 'border-fg' : 'border-line-strong hover:border-muted'}`}>
                  <input type="radio" name="paint-explorer" className="sr-only" checked={i === active} onChange={() => setActive(i)} />
                  <span className="sr-only">{optionLabel('paint', r.build.paint)}, {optionLabel('coat', r.build.coat).toLowerCase()}</span>
                  <span aria-hidden className={`size-9 transition-transform duration-300 ease-[var(--ease)] md:size-10 ${i === active ? 'scale-100' : 'scale-90'}`}
                    style={{ background: `${r.build.coat === 'matte' ? '' : 'linear-gradient(150deg,rgb(255 255 255 / 0.45),transparent 38%),'}${swatch(r.build.paint)}` }} />
                </label>
              ))}
            </div>
            <p className="mt-4 font-display text-2xl uppercase" aria-live="polite">
              {optionLabel('paint', build.paint)} <span className="text-muted">· {optionLabel('coat', build.coat)} · {optionLabel('calipers', build.calipers)} calipers</span>
            </p>
          </fieldset>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line pt-8">
          <Link to={`/configurator?${new URLSearchParams(build)}`} className="btn btn-primary">Open in the 3D studio <ArrowRight className="size-4" aria-hidden /></Link>
          <p className="text-sm text-muted">Turn it in 3D, then change the wheels, calipers and trim.</p>
        </div>
      </div>
    </section>
  )
}

/** Chapter 05. Services as large index rows; the photo beside the list follows the row under the pointer or focus. */
function ServiceIndex() {
  const services = useAsync(getWorkshopServices, [])
  const [active, setActive] = useState<string | null>(null)
  const list = services.data ?? []
  const current = list.find((s) => s.id === active) ?? list[0]

  return (
    <section aria-labelledby="services-title" className="section">
      <div className="container-page">
        <div data-reveal="mask">
          <ChapterMark n="06">Workshop and studio</ChapterMark>
          <h2 id="services-title" className="display display-md mt-6"><MaskedLines lines={['Service. Speed.', <>Finish<span className="text-accent">.</span></>]} /></h2>
        </div>
        {services.loading ? <Loading label="Loading services" /> : services.error ? <LoadError /> : (
          <div className="mt-14 grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7" onMouseLeave={() => setActive(null)}>
              {serviceTracks.map((t, ti) => (
                <div key={t.id} className={ti > 0 ? 'mt-12' : ''}>
                  <div className="flex items-baseline justify-between gap-4 border-b border-line-strong pb-3">
                    <h3 className="label text-fg">{t.title}</h3>
                    <Link to={`/services#${t.anchor}`} className="label inline-flex min-h-11 items-center gap-1 text-muted hover:text-fg">Overview<span className="sr-only">: {t.title}</span> <ArrowUpRight className="size-3.5" aria-hidden /></Link>
                  </div>
                  <ul>
                    {list.filter((s) => s.category === t.id).map((s) => {
                      const n = list.indexOf(s) + 1
                      const on = current?.id === s.id
                      return (
                        <li key={s.id} className="border-b border-line">
                          <Link to={`/services#${s.id}`} onMouseEnter={() => setActive(s.id)} onFocus={() => setActive(s.id)}
                            className={`group flex min-h-16 items-center gap-5 py-3 transition-colors md:min-h-20 ${on ? 'text-fg' : 'text-fg/60 hover:text-fg'}`}>
                            <span className={`label w-6 shrink-0 transition-colors ${on ? 'text-accent' : 'text-muted'}`}>{pad(n)}</span>
                            <span className="flex-1 font-display text-3xl font-semibold uppercase leading-none transition-transform duration-500 ease-[var(--ease)] group-hover:translate-x-2 md:text-[2.75rem]">{s.name}</span>
                            <ArrowRight className={`size-5 shrink-0 transition-[opacity,translate] duration-300 ${on ? 'opacity-100' : '-translate-x-2 opacity-0'}`} aria-hidden />
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
            {current && (
              <aside className="hidden lg:col-span-5 lg:block" aria-label="Selected service">
                <div className="sticky top-28">
                  <div className="relative aspect-[16/10] overflow-hidden bg-surface">
                    {list.map((s) => {
                      const p = serviceImages[s.id]
                      return p && <img key={s.id} src={p.src} srcSet={p.srcSet} sizes="38vw" alt={s.id === current.id ? p.alt : ''} aria-hidden={s.id !== current.id} width={p.width} height={p.height} loading="lazy" decoding="async"
                        className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-700 ease-[var(--ease)] ${s.id === current.id ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`} />
                    })}
                  </div>
                  <div key={current.id} className="swap-in mt-5">
                    <p className="leading-relaxed text-muted">{current.summary}</p>
                    <Link to={`/book?${new URLSearchParams({ service: current.id })}`} className="mt-4 inline-flex min-h-11 items-center gap-2 font-display text-lg font-semibold uppercase tracking-[0.06em] text-fg hover:text-accent">
                      Book {current.name.toLowerCase()} <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/** Chapter 07. The work itself, in three short films. */
function Inside() {
  return (
    <section aria-labelledby="inside-title" className="section border-t border-line">
      <div className="container-page">
        <div className="grid gap-8 lg:grid-cols-12" data-reveal="mask">
          <div className="lg:col-span-8">
            <ChapterMark n="07">Inside Carbon Customs</ChapterMark>
            <h2 id="inside-title" className="display display-lg mt-6"><MaskedLines lines={['Patience,', <>by hand<span className="text-accent">.</span></>]} /></h2>
          </div>
          <div className="self-end lg:col-span-4" data-reveal="up" style={stagger(2)}>
            <p className="leading-relaxed text-muted">Paint corrected panel by panel. Coatings laid in a dust-free room. Engines opened, measured and closed again. Nothing here is rushed.</p>
            <div className="mt-6 flex flex-wrap gap-x-6">
              <Link to="/workshop" className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-semibold uppercase tracking-[0.06em] hover:text-accent">The workshop <ArrowRight className="size-4" aria-hidden /></Link>
              <Link to="/team" className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-semibold uppercase tracking-[0.06em] hover:text-accent">The team <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
          </div>
        </div>
        {/* Film strip: the work itself, in motion. */}
        <ul className="mt-16 grid gap-6 md:grid-cols-3" aria-label="In the bays">
          {[films.polish, films.ceramic, films.engine].map((f, i) => (
            <li key={f.src} data-reveal="image" style={stagger(i)}>
              <Film film={f} frameClassName="aspect-video md:aspect-[4/5]" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Chapter 08. Closing: one statement, one main action. */
function Closing() {
  return (
    <section aria-labelledby="closing-title" className="border-t border-line">
      <div data-reveal="image">
        <Film film={films.studio} frameClassName="aspect-[16/9] md:aspect-[21/8]" />
      </div>
      <div className="container-page grid gap-10 py-16 md:py-24 lg:grid-cols-12 lg:items-end" data-reveal="mask">
        <h2 id="closing-title" className="display display-lg lg:col-span-8"><MaskedLines lines={['Bring the car.', <>Leave the rest<span className="text-accent">.</span></>]} /></h2>
        <div className="lg:col-span-4" data-reveal="up" style={stagger(2)}>
          <p className="leading-relaxed text-muted">Tell us what you want from it. You get a written plan and a quote, and nothing starts until you say yes.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/custom-build" className="btn btn-primary">Start your build <ArrowRight className="size-4" aria-hidden /></Link>
            <Link to={`/contact?${new URLSearchParams({ topic: 'Custom build' })}`} className="btn btn-secondary">Book a consultation</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
