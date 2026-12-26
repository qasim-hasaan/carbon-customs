import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import gsap from 'gsap'
import { Link } from 'react-router'
import { ChapterMark, MaskedLines } from '../components/Chapter'
import { MachineChapter } from '../components/MachineChapter'
import { IntroCurtain } from '../components/IntroCurtain'
import { Seo } from '../components/Seo'
import { SmartImage } from '../components/SmartImage'
import { LoadError, Loading } from '../components/StatusMessage'
import { VehicleImage } from '../components/VehicleImage'
import { carModel, films, heroLights, images, paintChip, serviceImages } from '../config/images'
import { Film } from '../components/Film'
import { companyIntro, values } from '../content/company'
import { serviceTracks } from '../content/serviceTracks'
import { useAsync } from '../hooks/useAsync'
import { EASE, introPending, reducedMotion } from '../hooks/useMotion'
import { chooseLivery, liveries, liveryById, parseBuild } from '../lib/configurator'
import { availabilityLabel, formatDistance, formatPrice, segmentLabel } from '../lib/format'
import { getFeaturedVehicles } from '../services/vehicleService'
import { getWorkshopServices } from '../services/workshopService'
import type { VehicleListItem } from '../types'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties
const pad = (n: number) => String(n).padStart(2, '0')

export default function Home() {
  const [intro, setIntro] = useState(introPending)
  // The hero holds its entrance until the opening titles dissolve.
  const [heroHeld, setHeroHeld] = useState(intro)
  return (
    <>
      <Seo description="Carbon Customs: a showroom, performance workshop and customization studio for sports cars, SUVs and superbikes in Tempe, Arizona. Explore the collection or build your car in 3D." />
      {intro && <IntroCurtain onReveal={() => setHeroHeld(false)} onDone={() => setIntro(false)} />}
      <Hero held={heroHeld} />
      <Manifesto />
      <MachineChapter />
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
 * so the headline and the car paint at once (LCP). `held` keeps the entrance at its first frame.
 */
function useHeroMotion<T extends HTMLElement>(held: boolean) {
  const ref = useRef<T>(null)
  const entrance = useRef<gsap.core.Timeline>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    const ctx = gsap.context(() => {
      entrance.current = gsap.timeline({ paused: true, defaults: { ease: EASE } })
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
  useLayoutEffect(() => { if (!held) entrance.current?.play() }, [held])
  return ref
}

/** Chapter 01. The headline sits behind the car and the second line in front of it; everything shifts a little with the pointer and scroll. */
function Hero({ held }: { held: boolean }) {
  const ref = useHeroMotion<HTMLElement>(held)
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

/** Chapter 04. Featured stock from the database, one vehicle at a time. */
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

/** The studio link for a homepage choice: the livery with its paint, coat and the trim of its renders. */
const finishLink = (id: string) => `/configurator?${chooseLivery(new URLSearchParams(), id)}`
const views = (id: string) => (liveryById(id) ?? liveries.default).home!
const sizes = { profile: '(min-width: 1024px) 50vw, 92vw', top: '(min-width: 1024px) 40vw, 92vw' }
type View = ReturnType<typeof views>['profile']
const srcSet = (v: View) => `${v.mobile} 760w, ${v.src} 1550w`

/**
 * One view of the car. While the finish changes (`from` is the outgoing one), the new paint sweeps over the old from
 * tail to nose with a light band on its edge (.finish-view in index.css); both renders share one silhouette.
 */
function FinishView({ view, from, sizes: s, alt, className }: { view: View; from?: View; sizes: string; alt: string; className: string }) {
  const img = (v: View) => ({ src: v.src, srcSet: srcSet(v), sizes: s, width: v.width, height: v.height })
  return (
    <div className={`finish-view ${className}`}>
      {from && <img {...img(from)} alt="" aria-hidden decoding="sync" className="finish-old" />}
      <img {...img(view)} alt={alt} loading="lazy" decoding="async" className={from && 'finish-new'} />
      {from && <img {...img(view)} alt="" aria-hidden decoding="sync" className="finish-sheen" />}
    </div>
  )
}

/**
 * Chapter 05. The configurator model from the side and from above, in the factory finish or one of the four featured
 * liveries (pre-rendered by the owner: no 3D here), leading into the live studio with the same choice.
 */
function PaintExplorer() {
  // chosen: the pressed button; shown: the pair on screen, which changes only once both of its images are decoded;
  // from: the pair being painted over, only while that plays.
  const [pick, setPick] = useState<{ chosen: string; shown: string; from?: string }>({ chosen: 'none', shown: 'none' })
  const stage = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!pick.from) return
    const ctx = gsap.context(() => {
      gsap.timeline({ onComplete: () => setPick((p) => ({ ...p, from: undefined })) })
        .fromTo('.finish-view', { '--paint': '-15%' }, { '--paint': '115%', duration: 1.1, ease: 'power2.inOut' }, 0)
        // The car rolls a little toward its nose and settles back on its mark.
        .to('.finish-side', { x: 16, duration: 0.55, ease: 'power2.out' }, 0)
        .to('.finish-top', { x: 13, y: -8, duration: 0.55, ease: 'power2.out' }, 0)
        .to('.finish-view', { x: 0, y: 0, duration: 0.75, ease: 'power3.inOut' }, 0.55)
    }, stage)
    return () => ctx.revert()
  }, [pick.from, pick.shown])
  const request = useRef(0)
  const choose = (id: string) => {
    const r = ++request.current
    setPick((p) => ({ ...p, chosen: id }))
    const pair = views(id)
    Promise.all((['profile', 'top'] as const).map((k) => {
      const img = new Image()
      img.sizes = sizes[k]
      img.srcset = srcSet(pair[k])
      img.src = pair[k].src
      return img.decode()
    })).then(
      () => { if (r === request.current) setPick((p) => ({ chosen: id, shown: id, from: p.shown === id || reducedMotion() ? undefined : p.shown })) },
      // Keep the last good pair, and the button that goes with it.
      () => { if (r === request.current) setPick((p) => ({ ...p, chosen: p.shown })) },
    )
  }
  const { profile, top } = views(pick.shown)
  const old = pick.from ? views(pick.from) : undefined
  const b = parseBuild(chooseLivery(new URLSearchParams(), pick.shown))
  const finish = `${b.livery.id === 'none' ? '' : `${b.livery.label} livery on `}${b.paint.label}, ${b.coat.label.toLowerCase()} finish, with ${b.calipers.label.toLowerCase()} calipers`
  const choices = [{ id: 'none', name: liveries.default.label, chip: paintChip('red', 'metallic') }, ...liveries.homepage.map((id) => liveryById(id)!)]

  return (
    <section aria-labelledby="studio-title" className="relative overflow-clip border-y border-line bg-surface">
      <div className="container-page paint-explorer">
        <div data-reveal="mask">
          <ChapterMark n="05">Customization studio</ChapterMark>
          <h2 id="studio-title" className="display mt-[clamp(0.5rem,2svh,1.5rem)] text-[clamp(2rem,min(6vw,10svh),6rem)]"><MaskedLines lines={['Choose the finish.', <>Watch it change<span className="text-accent">.</span></>]} /></h2>
        </div>

        <div className="relative" data-reveal="up">
          {/* Side view left, top view (already turned) right, each whole and contained in its cell (.finish-views in index.css). */}
          <div className="absolute inset-0 [container-type:size]">
            <div ref={stage} className="finish-views">
              <FinishView view={profile} from={old?.profile} sizes={sizes.profile} alt={`${carModel.name} from the side, ${finish}`} className="finish-side" />
              <FinishView view={top} from={old?.top} sizes={sizes.top} alt={`${carModel.name} from above, ${finish}`} className="finish-top" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-line pt-2 md:[@media(min-height:700px)]:pt-4">
          <div className="flex items-center gap-4">
            <div className="flex gap-1.5" role="group" aria-label="Finish">
              {choices.map((c) => (
                <button key={c.id} type="button" onClick={() => choose(c.id)} aria-pressed={pick.chosen === c.id} title={c.name}
                  className={`border p-0.5 transition-[border-color,translate] duration-300 ease-[var(--ease)] ${pick.chosen === c.id ? '-translate-y-1 border-fg' : 'border-transparent hover:border-line-strong'}`}>
                  <img src={c.chip} alt="" width={360} height={220} loading="lazy" decoding="async" className="block h-9 w-[3.375rem] border border-line-strong object-cover" />
                  <span className="sr-only">{c.name}</span>
                </button>
              ))}
            </div>
            {/* Hidden on short screens, where the row has to leave room for the back-to-top button. */}
            <p key={pick.chosen} className="swap-in label text-muted [@media(max-height:500px)]:hidden">{choices.find((c) => c.id === pick.chosen)!.name}</p>
          </div>
          <Link to={finishLink(pick.chosen)} className="btn btn-primary">Open in the 3D studio <ArrowRight className="size-4" aria-hidden /></Link>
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
    // From lg up the chapter fits one window: the films take the height the heading leaves, never narrower than 4:5.
    <section aria-labelledby="inside-title" className="section border-t border-line lg:flex lg:h-svh lg:min-h-[44rem] lg:flex-col lg:py-14">
      <div className="container-page lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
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
        <ul className="mt-16 grid gap-6 md:grid-cols-3 lg:mt-10 lg:min-h-0 lg:flex-1 lg:grid-rows-1" aria-label="In the bays">
          {[films.polish, films.ceramic, films.engine].map((f, i) => (
            <li key={f.src} data-reveal="image" style={stagger(i)} className="lg:min-h-0 lg:@container">
              <Film film={f} frameClassName="aspect-video md:aspect-[4/5] lg:aspect-auto lg:h-full lg:max-h-[125cqw]" />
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
