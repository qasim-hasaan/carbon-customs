import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Film as FilmData } from '../config/images'
import { reducedMotion } from '../hooks/useMotion'

/**
 * Silent looping film. The file loads only when the frame nears the viewport and plays only while it is
 * on screen; with reduced motion it stays on its poster until played. A pause button is always there (WCAG 2.2.2).
 */
export function Film({ film, className = '', frameClassName = 'aspect-video' }: { film: FilmData; className?: string; frameClassName?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [still] = useState(reducedMotion)
  const held = useRef(still)
  const [paused, setPaused] = useState(still)

  useEffect(() => {
    const v = video.current!
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { v.pause(); return }
      if (!v.getAttribute('src')) v.src = film.src
      if (!held.current) v.play().catch(() => setPaused(true))
    }, { rootMargin: '25% 0px' })
    io.observe(v)
    return () => io.disconnect()
  }, [film.src])

  const toggle = () => {
    const v = video.current!
    if (v.paused) {
      held.current = false
      if (!v.getAttribute('src')) v.src = film.src
      v.play().then(() => setPaused(false), () => setPaused(true))
    } else {
      held.current = true
      v.pause()
      setPaused(true)
    }
  }

  return (
    <div className={`relative overflow-hidden bg-surface ${frameClassName} ${className}`}>
      <video ref={video} muted loop playsInline preload="none" poster={film.poster} aria-label={film.alt} className="size-full object-cover" />
      <button type="button" onClick={toggle} aria-label={`${paused ? 'Play' : 'Pause'} film: ${film.caption}`}
        className="absolute bottom-3 right-3 grid size-11 place-items-center border border-line-strong bg-bg/75 text-fg transition-colors hover:border-accent hover:text-accent">
        {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
      </button>
    </div>
  )
}
