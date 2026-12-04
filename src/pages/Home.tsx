import { ArrowRight, Car, Paintbrush, Wrench } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { CarStage } from '../components/CarStage'
import { CtaSection } from '../components/CtaSection'
import { FacilityTour } from '../components/FacilityTour'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { ServiceIcon } from '../components/ServiceIcon'
import { SmartImage } from '../components/SmartImage'
import { SplitText } from '../components/SplitText'
import { StatsBand } from '../components/StatsBand'
import { TeamSection } from '../components/TeamSection'
import { LoadError, Loading } from '../components/StatusMessage'
import { VehicleCard } from '../components/VehicleCard'
import { images } from '../config/images'
import { useAsync } from '../hooks/useAsync'
import { getFeaturedVehicles } from '../services/vehicleService'
import { getWorkshopServices } from '../services/workshopService'
import { carModel } from '../config/images'
import { parseBuild } from '../lib/configurator'

const pillars = [
  { icon: Car, title: 'Showroom', text: 'Supercars, performance SUVs, sedans and superbikes, each through our 120-point inspection before it is listed.' },
  { icon: Wrench, title: 'Engineering', text: 'Manufacturer-level diagnostics, servicing and dyno-validated performance work for cars and motorcycles.' },
  { icon: Paintbrush, title: 'Studio', text: 'Carbon fiber, wraps, paint protection film and ceramic coatings, finished in a dust-controlled studio.' },
]

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export default function Home() {
  const featured = useAsync(getFeaturedVehicles, [])
  const services = useAsync(getWorkshopServices, [])
  const hero = images.showroomInterior

  return (
    <>
      <Seo description="Carbon Customs: premium sports cars, SUVs and superbikes, performance engineering, customization and protection in Tempe, Arizona. Explore the inventory or build your car in 3D." />
      {/* Layers: photo drifts down, text drifts up and fades as you scroll away. */}
      <section className="relative flex min-h-[calc(100svh-4rem)] items-end overflow-hidden md:min-h-[calc(100svh-5rem)]">
        <div className="hero-drift absolute inset-0">
          <img src={hero.src} srcSet={hero.srcSet} sizes="100vw" alt={hero.alt} width={hero.width} height={hero.height} fetchPriority="high" className="intro-zoom size-full object-cover" />
        </div>
        <div className="intro-veil absolute inset-0" aria-hidden />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(11_11_12/0.35)_0%,rgb(11_11_12/0.55)_45%,rgb(11_11_12/0.95)_100%)]" aria-hidden />
        <div className="hero-fade container-page relative pb-16 pt-32 md:pb-24">
          <p className="eyebrow intro" style={delay(300)}>Showroom · Workshop · Custom builds</p>
          <h1 className="intro-split mt-5 max-w-4xl text-[3.25rem] leading-[0.95] sm:text-7xl lg:text-[6.5rem]" style={delay(450)}>
            <SplitText text="Engineered for the road." /> <span className="text-accent"><SplitText text="Built for performance." start={5} /></span>
          </h1>
          <p className="intro mt-6 max-w-xl text-base leading-relaxed text-fg/85 md:text-lg" style={delay(1150)}>
            A premium showroom, performance workshop and customization studio in one building. Buy, service and build your car or motorcycle with one team.
          </p>
          <div className="intro mt-9 flex flex-wrap gap-3" style={delay(1300)}>
            <Link to="/showroom" className="btn btn-primary">Explore Showroom <ArrowRight className="size-4" aria-hidden /></Link>
            <Link to="/configurator" className="btn btn-secondary bg-bg/40">Build Yours in 3D</Link>
          </div>
        </div>
      </section>

      <StatsBand />

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <SectionHeading eyebrow="Carbon Customs" title="One place to buy, maintain and build.">
            <p>The same team that prepares every vehicle in the showroom services and customizes cars and motorcycles for our customers. You deal with the people who know the vehicle.</p>
          </SectionHeading>
          <ul className="grid gap-px border border-line bg-line sm:grid-cols-3">
            {pillars.map(({ icon: Icon, title, text }, i) => (
              <li key={title} data-reveal="up" style={stagger(i)} className="group bg-bg p-6 md:p-8">
                <Icon className="size-6 text-accent transition-transform duration-500 ease-[var(--ease)] group-hover:-translate-y-1" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-6 text-2xl">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ShowroomIn3D />

      <section className="section border-t border-line bg-surface/40">
        <div className="container-page">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading eyebrow="Featured" title="From the showroom floor" />
            <Link to="/showroom" className="btn btn-secondary self-start md:self-auto">View all vehicles</Link>
          </div>
          {featured.loading ? <Loading label="Loading vehicles" /> : featured.error ? <LoadError /> : (
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.data!.slice(0, 3).map((v, i) => <li key={v.id} data-reveal="up" style={stagger(i)} className="flex [&>*]:flex-1"><VehicleCard vehicle={v} /></li>)}
            </ul>
          )}
        </div>
      </section>

      {/* Customization gets its own full-bleed band: it is what sets the business apart from a plain dealer. */}
      <section className="relative overflow-hidden border-t border-line">
        <img src={images.areaCustomization.src} alt={images.areaCustomization.alt} width={images.areaCustomization.width} height={images.areaCustomization.height} loading="lazy" decoding="async" className="parallax absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(11_11_12/0.94)_0%,rgb(11_11_12/0.75)_50%,rgb(11_11_12/0.2)_100%)]" aria-hidden />
        <div className="container-page relative py-24 md:py-36">
          <SectionHeading eyebrow="Custom builds" title="Built around how you drive.">
            <p>Wheels, lighting, styling and performance parts, planned with you and fitted in our own workshop. Start by trying finishes in 3D, then bring the idea to us.</p>
          </SectionHeading>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/configurator" className="btn btn-primary">Open the configurator <ArrowRight className="size-4" aria-hidden /></Link>
            <Link to="/services#styling-and-protection" className="btn btn-secondary">Styling services</Link>
          </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div data-reveal="image" className="overflow-hidden border border-line">
            <SmartImage src={images.workshopBays.src} alt={images.workshopBays.alt} width={images.workshopBays.width} height={images.workshopBays.height} className="reveal-zoom aspect-[4/3] w-full object-cover" />
          </div>
          <div>
            <SectionHeading eyebrow="The workshop" title="Open bays, proper tools, careful work.">
              <p>Our workshop sits alongside the showroom. Lifts, diagnostic equipment and dedicated work areas let our technicians handle routine servicing through to full custom builds.</p>
            </SectionHeading>
            <ul className="mt-8 space-y-3 text-sm">
              {['Servicing and repairs for cars and motorcycles', 'Computer diagnostics and inspections', 'Performance and styling upgrades fitted in-house'].map((t, i) => (
                <li key={t} data-reveal="up" style={stagger(i + 2)} className="flex gap-3"><span className="mt-2 h-px w-4 shrink-0 bg-accent" aria-hidden />{t}</li>
              ))}
            </ul>
            <Link to="/workshop" className="btn btn-secondary mt-10">Inside the workshop</Link>
          </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="container-page">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading eyebrow="Services" title="What we do in the workshop" />
            <Link to="/services" className="btn btn-secondary self-start md:self-auto">All services</Link>
          </div>
          {services.data && (
            <ul className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {services.data.map((s, i) => (
                <li key={s.id} data-reveal="up" style={stagger(i % 4)} className="bg-bg">
                  <Link to={`/services#${s.id}`} className="group flex h-full flex-col p-6 transition-colors duration-300 hover:bg-surface">
                    <ServiceIcon name={s.icon} className="size-6 text-accent transition-transform duration-500 ease-[var(--ease)] group-hover:translate-x-1" />
                    <h3 className="mt-5 text-xl">{s.name}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{s.summary}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <FacilityTour />
      <TeamSection showLink />

      <CtaSection />
    </>
  )
}

const defaultBuild = parseBuild(new URLSearchParams())

/** 3D showroom: a still render until the visitor chooses to explore, then the live model (rotate, zoom, reset, full screen). */
function ShowroomIn3D() {
  const [live, setLive] = useState(false)
  const [view, setView] = useState<'front' | 'side' | 'rear'>('front')
  return (
    <section className="section border-t border-line">
      <div className="container-page">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="3D showroom" title="Walk around it before you build it.">
            <p>Rotate, zoom and inspect a {carModel.name} from any angle, on desktop or touch screen. Then open the configurator to change paint, wheels, calipers and carbon-fiber parts.</p>
          </SectionHeading>
          <Link to="/configurator" className="btn btn-secondary self-start md:self-auto">Open the configurator <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div data-reveal="image" className="relative mt-12 aspect-[4/3] overflow-hidden border border-line sm:aspect-[16/9]">
          <CarStage live={live} onStart={() => setLive(true)} build={defaultBuild} view={view} onReset={() => setView('front')} />
          {live && (
            <div className="absolute bottom-3 left-3 flex border border-line-strong bg-bg/70" role="group" aria-label="Camera view">
              {(['front', 'side', 'rear'] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
                  className={`min-h-11 px-4 font-display text-sm font-semibold uppercase tracking-wider transition-colors ${view === v ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>{v}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
