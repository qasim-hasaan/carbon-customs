import { useEffect, useRef, useState } from 'react'
import { wheelCursor } from '../config/images'

/** Where the system cursor does the job better: typing, selecting, the 3D viewer's grab hand, disabled controls, embeds. */
const NATIVE = 'input, textarea, select, iframe, [contenteditable]:not([contenteditable="false"]), [data-native-cursor], :disabled, [aria-disabled="true"], label:has(:disabled)'
const CLICKABLE = 'a[href], button, summary, label, [role="button"], [role="link"], [role="tab"], [role="option"]'

const IDLE = 120 // deg/s: a turn every 3 s
const HOVER = 100 // extra deg/s over something clickable
const GAIN = 0.35 // extra deg/s per px/s of pointer speed
const MAX = 720 // deg/s: two turns a second, well below where the ten spokes would strobe backwards at 60 fps

/**
 * The site's cursor on mouse-and-motion devices: a wheel that turns all the time, faster as the mouse moves, with
 * the brake caliper held still between the spinning layers. Position and turn are written straight to the DOM;
 * React renders it once. Without a fine pointer, with reduced motion or without the Popover API, the system
 * cursor stays.
 */
export function WheelCursor() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)')
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setOn(fine.matches && !calm.matches && typeof HTMLElement.prototype.showPopover === 'function')
    update()
    fine.addEventListener('change', update)
    calm.addEventListener('change', update)
    return () => { fine.removeEventListener('change', update); calm.removeEventListener('change', update) }
  }, [])
  return on ? <Wheel /> : null
}

function Wheel() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current!
    const html = document.documentElement
    let ready = false, shown = false, native = false, selecting = false, down = false
    let x = 0, y = 0, lastX = 0, lastY = 0, target: Element | null = null
    let angle = 0, speed = IDLE, velocity = 0, raf = 0, last = 0

    const frame = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
      last = now
      velocity += (Math.hypot(x - lastX, y - lastY) / dt - velocity) * Math.min(1, dt * 12)
      lastX = x; lastY = y
      const goal = Math.min(MAX, IDLE + (el.dataset.hover !== undefined ? HOVER : 0) + velocity * GAIN)
      // Spins up quickly, coasts down slowly, never stops.
      speed += (goal - speed) * Math.min(1, dt * (goal > speed ? 10 : 2.5))
      angle = (angle + speed * dt) % 360
      el.style.setProperty('--spin', `${angle.toFixed(2)}deg`)
      raf = requestAnimationFrame(frame)
    }

    /** Shows the wheel (and hides the system cursor) only when it can stand in for it. */
    const apply = () => {
      const show = ready && shown && !native && !selecting
      html.classList.toggle('has-wheel-cursor', show)
      el.toggleAttribute('data-visible', show)
      if (show && !raf) { last = 0; lastX = x; lastY = y; raf = requestAnimationFrame(frame) }
      if (!show && raf) { cancelAnimationFrame(raf); raf = 0 }
    }
    const hide = () => { shown = false; apply() }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return hide()
      x = e.clientX; y = e.clientY
      el.style.transform = `translate3d(${x}px, ${y}px, 0)` // here, not in the frame loop: no frame of lag
      if (e.target !== target) {
        target = e.target instanceof Element ? e.target : null
        native = !target || !!target.closest(NATIVE)
        el.toggleAttribute('data-hover', !native && !!target?.closest(CLICKABLE))
      }
      // Over the page's own scrollbar the system arrow shows whatever we do.
      shown = x < html.clientWidth && y < html.clientHeight
      apply()
    }
    const onDown = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0) { down = true; el.setAttribute('data-press', '') } }
    const onUp = () => { down = false; selecting = false; el.removeAttribute('data-press'); apply() }
    // Dragging out a text selection gets the system I-beam; a plain click keeps the wheel.
    const onSelection = () => { if (down && !selecting && !document.getSelection()?.isCollapsed) { selecting = true; apply() } }
    const onOut = (e: PointerEvent) => { if (!e.relatedTarget) hide() } // left the window
    // A modal <dialog> joins the top layer above the wheel: lift the wheel back over it.
    const raise = new MutationObserver(() => { if (el.matches(':popover-open') && document.querySelector('dialog:modal')) { el.hidePopover(); el.showPopover() } })

    let live = true
    Promise.all([...el.querySelectorAll('img')].map((i) => i.decode())).then(() => {
      if (!live) return
      if (!el.matches(':popover-open')) el.showPopover()
      ready = true
      apply()
    }, () => {}) // assets missing: the system cursor stays

    raise.observe(document.body, { subtree: true, attributeFilter: ['open'] })
    addEventListener('pointermove', onMove, { passive: true })
    addEventListener('pointerdown', onDown, { passive: true })
    addEventListener('pointerup', onUp, { passive: true })
    addEventListener('pointercancel', onUp, { passive: true })
    addEventListener('blur', hide)
    document.addEventListener('pointerout', onOut)
    document.addEventListener('selectionchange', onSelection)
    return () => {
      live = false
      raise.disconnect()
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerdown', onDown)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onUp)
      removeEventListener('blur', hide)
      document.removeEventListener('pointerout', onOut)
      document.removeEventListener('selectionchange', onSelection)
      cancelAnimationFrame(raf)
      html.classList.remove('has-wheel-cursor')
      if (el.matches(':popover-open')) el.hidePopover()
    }
  }, [])

  return (
    <div ref={root} popover="manual" aria-hidden className="wheel-cursor">
      <div className="wheel-cursor-body">
        <img src={wheelCursor.back} alt="" width={128} height={128} className="wheel-cursor-spin" />
        <img src={wheelCursor.caliper} alt="" width={128} height={128} />
        <img src={wheelCursor.front} alt="" width={128} height={128} className="wheel-cursor-spin" />
      </div>
    </div>
  )
}
