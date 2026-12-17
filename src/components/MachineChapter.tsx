import { ArrowRight } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type * as THREE from 'three'
import { carModel, images } from '../config/images'
import { EASE, reducedMotion } from '../hooks/useMotion'
import { describeBuild, paintFinishes, parseBuild } from '../lib/configurator'
import { ChapterMark, MaskedLines } from './Chapter'
import type { Scene } from './carScene'

type Shot = { pos: THREE.Vector3Tuple; target: THREE.Vector3Tuple; spin: number }
interface Step { name: string; text: string; build: string; shot: Shot }

/** Five stops on one camera path; the car turns on the dial and its spec changes at each stop. */
const steps: Step[] = [
  { name: 'Proportion', text: 'Every build starts by measuring the car as it is: ride height, wheel offset, panel gaps. Nothing is changed before it is understood.', build: 'paint=red&coat=metallic&calipers=yellow&carbon=body', shot: { pos: [6.4, 2.4, -7.6], target: [0, 0.45, 0], spin: 0 } },
  { name: 'Surface', text: 'Paint is a system, not a color: base, flake and clearcoat. Correction, film and ceramic coating are planned as one finish.', build: 'paint=obsidian&coat=gloss&calipers=red&carbon=black', shot: { pos: [5.6, 0.85, 0.4], target: [0, 0.6, 0], spin: 0.7 } },
  { name: 'Carbon', text: 'Pre-preg carbon-fiber parts with a matched weave and a UV-stable clear, fitted and finished in the studio.', build: 'paint=chalk&coat=satin&calipers=black&carbon=carbon&wheels=black&finish=satin', shot: { pos: [3.2, 4.9, -3.4], target: [0, 0.35, 0], spin: Math.PI } },
  { name: 'Stance', text: 'Forged wheels, road-force balanced, over big brake kits with calipers in the color you choose.', build: 'paint=gunmetal&coat=matte&calipers=red&carbon=carbon&wheels=bronze&finish=satin', shot: { pos: [2.6, 0.7, -2.6], target: [0.8, 0.35, -1.25], spin: Math.PI * 2 } },
  { name: 'Yours', text: 'Every combination you have just seen, and many more, is one click away in the customization studio.', build: 'paint=red&coat=metallic&calipers=yellow&carbon=carbon', shot: { pos: [4.6, 1.6, -5.9], target: [0, 0.5, 0], spin: Math.PI * 2 + 0.35 } },
]
const builds = steps.map((s) => parseBuild(new URLSearchParams(s.build)))
const pad = (n: number) => String(n).padStart(2, '0')
const ease = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t) as THREE.Vector3Tuple

/** Camera position, target and turntable angle at a point on the path (0 … steps - 1); narrow (portrait) frames pull the camera back. */
function shotAt(p: number, host?: HTMLElement | null): Shot {
  const i = Math.min(Math.floor(p), steps.length - 2)
  const t = ease(Math.min(Math.max(p - i, 0), 1))
  const a = steps[i].shot, b = steps[i + 1].shot
  const target = mix(a.target, b.target, t)
  const k = host ? Math.max(1, 1.1 / (host.clientWidth / Math.max(host.clientHeight, 1))) : 1
  const pos = mix(a.pos, b.pos, t).map((v, j) => target[j] + (v - target[j]) * k) as THREE.Vector3Tuple
  return { pos, target, spin: a.spin + (b.spin - a.spin) * t }
}

/**
 * Homepage chapter: the live configurator car on a built studio set, pinned while the visitor scrolls.
 * three.js (lazy chunk) loads only when the chapter is about a screen away. Reduced motion or no WebGL
 * get the same story as a still render and a list.
 */
export function MachineChapter({ n }: { n: string }) {
  const [live] = useState(() => !reducedMotion() && !!document.createElement('canvas').getContext('webgl2'))
  const [step, setStep] = useState(0)
  const [ready, setReady] = useState(false)
  const section = useRef<HTMLElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene | null>(null)
  const progress = useRef(0)

  // Load the scene once the chapter is near.
  useEffect(() => {
    if (!live) return
    let dispose: (() => void) | undefined
    let cancelled = false
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const { buildScene } = await import('./carScene')
      if (cancelled || !canvas.current || !host.current) return
      const s = buildScene(canvas.current, host.current, (st) => {
        if (st !== 'ready') return
        s.apply(builds[Math.round(progress.current)])
        const shot = shotAt(progress.current, host.current)
        s.fly(shot.pos, shot.target, 100)
        s.spin(shot.spin)
        setReady(true)
      }, () => {}, { scripted: true, stage: true })
      scene.current = s
      dispose = s.dispose
    }, { rootMargin: '120% 0px' })
    io.observe(section.current!)
    return () => { cancelled = true; io.disconnect(); scene.current = null; dispose?.() }
  }, [live])

  // Scroll drives the camera path; each stop swaps the build.
  useLayoutEffect(() => {
    if (!live) return
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress * (steps.length - 1)
        progress.current = p
        const shot = shotAt(p, host.current)
        scene.current?.fly(shot.pos, shot.target, 3)
        scene.current?.spin(shot.spin)
        setStep(Math.round(p))
      },
    })
    return () => st.kill()
  }, [live])

  useEffect(() => { scene.current?.apply(builds[step]) }, [step])

  // Step copy and readouts change with a short masked rise; the numbers count to their new values.
  const copy = useRef<HTMLDivElement>(null)
  const coat = paintFinishes[builds[step].coat.id as keyof typeof paintFinishes]
  useLayoutEffect(() => {
    if (!live || !copy.current) return
    const ctx = gsap.context(() => {
      gsap.from('[data-step-line]', { yPercent: 110, duration: 0.9, ease: EASE, stagger: 0.06 })
      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const to = Number(el.dataset.count)
        const from = Number(el.dataset.from ?? to)
        const o = { v: from }
        gsap.to(o, { v: to, duration: 1, ease: 'power2.out', onUpdate: () => { el.textContent = o.v.toFixed(2) } })
        el.dataset.from = String(to)
      })
    }, copy)
    return () => ctx.revert()
  }, [step, live])

  if (!live) {
    return (
      <section aria-labelledby="machine-title" className="section border-t border-line">
        <div className="container-page grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ChapterMark n={n}>The machine</ChapterMark>
            <h2 id="machine-title" className="display mt-5 text-[clamp(3rem,6.5vw,6.5rem)]">Anatomy of<br />obsession<span className="text-accent">.</span></h2>
          </div>
          <img src={images.heroCar.src} srcSet={images.heroCar.srcSet} sizes="(min-width: 1024px) 55vw, 100vw" alt={images.heroCar.alt} width={images.heroCar.width} height={images.heroCar.height} loading="lazy" className="w-full lg:col-span-7" />
          <ol className="grid gap-x-8 border-t border-line-strong sm:grid-cols-2 lg:col-span-12 lg:grid-cols-5">
            {steps.map((s, i) => (
              <li key={s.name} className="border-b border-line py-6">
                <p className="label text-accent">{pad(i + 1)}</p>
                <h3 className="display mt-2 text-3xl">{s.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    )
  }

  const current = steps[step]
  return (
    <section ref={section} aria-labelledby="machine-title" className="relative border-t border-line" style={{ height: `${steps.length * 90 + 10}svh` }}>
      <div className="sticky top-0 grid h-svh grid-rows-[auto_minmax(0,1fr)_auto] overflow-clip bg-bg lg:grid-cols-12 lg:grid-rows-1">
        <div className="container-page pt-6 lg:col-span-4 lg:flex lg:flex-col lg:justify-center lg:pr-0 lg:pt-0">
          <ChapterMark n={n}>The machine</ChapterMark>
          <h2 id="machine-title" className="display mt-4 text-[clamp(2.5rem,5vw,5.5rem)]"><MaskedLines lines={['Anatomy of', <>obsession<span className="text-accent">.</span></>]} /></h2>
          <ol aria-label="What we look at" className="mt-6 flex gap-1 lg:mt-10">
            {steps.map((s, i) => (
              <li key={s.name} className="flex-1">
                <span className="sr-only">{`${pad(i + 1)} ${s.name}: ${s.text}`}</span>
                <span aria-hidden className="block h-0.5 bg-line"><span className="block h-full origin-left bg-accent transition-transform duration-500" style={{ transform: `scaleX(${i <= step ? 1 : 0})` }} /></span>
              </li>
            ))}
          </ol>
          <Link to={`/configurator?${current.build}`} className="text-link label mt-5 hidden w-fit items-center gap-2 lg:inline-flex">Open this build in the studio <ArrowRight className="size-3.5" aria-hidden /></Link>
        </div>

        <div ref={host} className="relative lg:col-span-8 lg:row-start-1 lg:col-start-5">
          <img src={images.heroCar.src} srcSet={images.heroCar.srcSet} sizes="(min-width: 1024px) 60vw, 100vw" alt="" aria-hidden width={images.heroCar.width} height={images.heroCar.height} loading="lazy"
            className={`absolute inset-0 m-auto w-[86%] object-contain transition-opacity duration-700 ${ready ? 'opacity-0' : 'opacity-100'}`} />
          <canvas ref={canvas} role="img" aria-label={`3D model of a ${carModel.name} turning on a studio dial: ${describeBuild(builds[step])}.`}
            className={`block size-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`} />
        </div>

        <div ref={copy} aria-hidden className="container-page grid gap-4 border-t border-line pb-6 pt-5 lg:absolute lg:bottom-10 lg:left-0 lg:w-1/3 lg:border-0 lg:pb-0 lg:pr-0">
          <div className="flex items-baseline gap-4 overflow-clip">
            <span data-step-line className="label text-accent">{pad(step + 1)} / {pad(steps.length)}</span>
            <span data-step-line className="display text-3xl md:text-4xl">{current.name}</span>
          </div>
          <p className="overflow-clip text-sm leading-relaxed text-muted md:text-base"><span data-step-line className="block">{current.text}</span></p>
          <dl className="grid grid-cols-3 border-t border-line pt-3 font-mono text-[11px] uppercase tracking-[0.1em]">
            <div><dt className="text-muted">Paint</dt><dd className="mt-1 truncate">{builds[step].paint.label}</dd></div>
            <div><dt className="text-muted">Clearcoat</dt><dd className="mt-1" data-count={coat.clearcoat}>{coat.clearcoat.toFixed(2)}</dd></div>
            <div><dt className="text-muted">Roughness</dt><dd className="mt-1" data-count={coat.roughness}>{coat.roughness.toFixed(2)}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  )
}
