import { ArrowRight } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { CarStage } from '../components/CarStage'
import { CtaSection } from '../components/CtaSection'
import { FacilityTour } from '../components/FacilityTour'
import { Seo } from '../components/Seo'
import { SectionHeading } from '../components/SectionHeading'
import { LoadError, Loading } from '../components/StatusMessage'
import { TeamSection } from '../components/TeamSection'
import { VehicleCard } from '../components/VehicleCard'
import { carModel, images } from '../config/images'
import { serviceTracks } from '../content/serviceTracks'
import { useAsync } from '../hooks/useAsync'
import { parseBuild } from '../lib/configurator'
import { getFeaturedVehicles } from '../services/vehicleService'
import { getWorkshopServices } from '../services/workshopService'

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export default function Home() {
  const featured = useAsync(getFeaturedVehicles, [])
  const services = useAsync(getWorkshopServices, [])
  const hero = images.showroomInterior

  return (
    <>
      <Seo description="Carbon Customs: premium sports cars, SUVs and superbikes, performance engineering, customization and protection in Tempe, Arizona. Explore the inventory or build your car in 3D." />
      {/* The photo fills whatever height the text leaves, so both always fit the first screen and never overlap. */}
      <section className="flex min-h-[calc(100svh-6.5rem)] flex-col">
        <div className="relative min-h-[38svh] flex-1 overflow-hidden">
          <img src={hero.src} srcSet={hero.srcSet} sizes="100vw" alt={hero.alt} width={hero.width} height={hero.height} fetchPriority="high" className="intro-settle absolute inset-0 size-full object-cover object-[50%_60%]" />
        </div>
        <div className="container-page grid gap-6 py-8 md:py-10 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16">
          <h1 className="text-[2.75rem] leading-[0.95] sm:text-6xl lg:text-7xl xl:text-[5.25rem]">Sold, serviced and built under one roof</h1>
          <div>
            <p className="max-w-xl leading-relaxed text-muted md:text-lg">
              A showroom, performance workshop and customization studio for cars and motorcycles, run by one team.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/showroom" className="btn btn-primary">Browse the showroom <ArrowRight className="size-4" aria-hidden /></Link>
              <Link to="/configurator" className="btn btn-secondary">Build in 3D</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="container-page">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading title="From the showroom floor">
              <p>Every vehicle passes our 120-point inspection and a road test before it is listed.</p>
            </SectionHeading>
            <Link to="/showroom" className="btn btn-secondary self-start md:self-auto">View all vehicles</Link>
          </div>
          {featured.loading ? <Loading label="Loading vehicles" /> : featured.error ? <LoadError /> : (
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {/* Two columns on tablets would leave the third card alone, so it waits for three columns. */}
              {featured.data!.slice(0, 3).map((v, i) => <li key={v.id} data-reveal="up" style={stagger(i)} className={`flex [&>*]:flex-1 ${i === 2 ? 'sm:max-lg:hidden' : ''}`}><VehicleCard vehicle={v} /></li>)}
            </ul>
          )}
        </div>
      </section>

      <ShowroomIn3D />

      <section className="section border-t border-line">
        <div className="container-page">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading title="Workshop and studio">
              <p>The team that prepares our showroom vehicles also services, tunes and finishes yours.</p>
            </SectionHeading>
            <Link to="/services" className="btn btn-secondary self-start md:self-auto">All services</Link>
          </div>
          <div className="mt-12 grid gap-12 lg:grid-cols-3 lg:gap-8">
            {serviceTracks.map((t, i) => (
              <div key={t.id} data-reveal="up" style={stagger(i)}>
                <h3 className="text-2xl">{t.title}</h3>
                <ul className="mt-5 border-t border-line">
                  {services.data?.filter((s) => s.category === t.id).map((s) => (
                    <li key={s.id} className="border-b border-line">
                      <Link to={`/services#${s.id}`} className="group flex min-h-13 items-center justify-between gap-4 py-3 text-muted transition-colors hover:text-fg">
                        {s.name}
                        <ArrowRight className="size-4 shrink-0 transition-[translate,color] duration-300 group-hover:translate-x-1 group-hover:text-accent" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FacilityTour />
      <TeamSection />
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
    <section className="section border-t border-line bg-surface/40">
      <div className="container-page">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading title="Walk around it before you build it">
            <p>Rotate, zoom and inspect a {carModel.name} from any angle, on desktop or touch screen. Then open the configurator to change paint, wheels, calipers and carbon-fiber parts.</p>
          </SectionHeading>
          <Link to="/configurator" className="btn btn-secondary self-start md:self-auto">Open the configurator <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div data-reveal="image" className="mt-12 border border-line">
          <div className="relative aspect-square overflow-hidden sm:aspect-[16/9]">
            <CarStage live={live} onStart={() => setLive(true)} build={defaultBuild} view={view} onReset={() => setView('front')} />
          </div>
          {/* Camera buttons get their own strip, so nothing covers the car. */}
          {live && (
            <div className="swap-in flex border-t border-line" role="group" aria-label="Camera view">
              {(['front', 'side', 'rear'] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
                  className={`min-h-12 border-r border-line px-5 font-display text-sm font-semibold uppercase tracking-wider transition-colors ${view === v ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>{v}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
