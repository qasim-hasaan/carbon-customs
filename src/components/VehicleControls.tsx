import { Undo2, Volume2 } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { carStateDefault, type CarState } from '../lib/configurator'
import { press as hornOn, release as hornOff } from './horn'

const btn = (on: boolean) =>
  `grid size-11 place-items-center border transition-colors md:size-12 ${on ? 'border-fg bg-fg text-bg' : 'border-line-strong bg-bg/80 text-fg hover:border-accent hover:text-accent'}`

function Icon({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
}
/** The dipped-beam symbol from the dashboard. */
const HeadlightIcon = () => <Icon><path d="M14 5c4 0 7 3 7 7s-3 7-7 7c-1.5 0-2-3-2-7s.5-7 2-7z" /><path d="M9 7 3 9M9 12l-6 2M9 17l-6 2" /></Icon>
/** A car door in profile, window and handle, as on a door-ajar warning. */
const DoorIcon = () => <Icon><path d="M5 4h8.5L19 10v9a1 1 0 0 1-1 1H5z" /><path d="M7.5 6.5H13l3.5 3.5h-9z" /><path d="M13.5 13.5h2.5" /></Icon>
/** A car in profile with its front lid raised. */
const BonnetIcon = () => <Icon><path d="M3 16v-3.2l4-.9M10 10.5h5.5l2.8 2.6 2.7.7V16" /><path d="M10.5 10.5 4 6.5" /><circle cx="7.5" cy="16.5" r="1.8" /><circle cx="17" cy="16.5" r="1.8" /></Icon>

/**
 * The studio's vehicle controls, a column of icon buttons on the side of the 3D viewer: headlights, both doors and the
 * bonnet (toggles), the horn (sounds while held) and a reset that puts them back without touching the build.
 */
export function VehicleControls({ car, onChange }: { car: CarState; onChange: (c: CarState) => void }) {
  const toggles = [
    { key: 'headlights', label: 'Headlights', icon: <HeadlightIcon /> },
    { key: 'doors', label: 'Doors', icon: <DoorIcon /> },
    { key: 'bonnet', label: 'Bonnet', icon: <BonnetIcon /> },
  ] as const
  return (
    <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col md:right-5" role="group" aria-label="Vehicle controls">
      {toggles.map(({ key, label, icon }) => (
        <button key={key} type="button" onClick={() => onChange({ ...car, [key]: !car[key] })} aria-pressed={car[key]} aria-label={label}
          title={`${label}: ${key === 'headlights' ? (car[key] ? 'on' : 'off') : car[key] ? 'open' : 'closed'}`} className={`${btn(car[key])} -mt-px first:mt-0`}>
          {icon}
        </button>
      ))}
      <HornButton />
      <button type="button" onClick={() => onChange(carStateDefault)} aria-label="Reset vehicle controls" title="Reset lights, doors and bonnet (keeps the build)" className={`${btn(false)} mt-2`}>
        <Undo2 className="size-5" aria-hidden />
      </button>
    </div>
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
    <button type="button" aria-label="Horn, hold to sound" title="Horn: hold to sound" className={`${btn(on)} -mt-px touch-none select-none`}
      onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); start() }}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onBlur={stop}
      onKeyDown={(e) => key(e, true)} onKeyUp={(e) => key(e, false)} onContextMenu={(e) => e.preventDefault()}>
      <Volume2 className="size-5" aria-hidden />
    </button>
  )
}
