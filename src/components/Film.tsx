import { useEffect, useRef, useState } from 'react'
import type { Film as FilmData } from '../config/images'
import { reducedMotion } from '../hooks/useMotion'

/**
 * Silent looping film. The file loads only when the frame nears the viewport and plays only while it is
 * on screen; with reduced motion it stays on its poster until played. The whole frame is an unmarked play/pause
 * button (click, tap, Enter or Space), so it can always be paused (WCAG 2.2.2) with no control over the picture.
 */
export function Film({ film, className = '', frameClassName = 'aspect-video' }: { film: FilmData; className?: string; frameClassName?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [still] = useState(reducedMotion)
  const held = useRef(still)
  // The label follows the video's own play and pause events, so an interrupted or blocked play can't leave it stale.
  const [paused, setPaused] = useState(true)

  useEffect(() => {
    const v = video.current!
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { v.pause(); return }
      if (!v.getAttribute('src')) v.src = film.src
      if (!held.current) v.play().catch(() => {})
    }, { rootMargin: '25% 0px' })
    io.observe(v)
    return () => io.disconnect()
  }, [film.src])

  const toggle = () => {
    const v = video.current!
    if (v.paused) {
      held.current = false
      if (!v.getAttribute('src')) v.src = film.src
      v.play().catch(() => {})
    } else {
      held.current = true
      v.pause()
    }
  }

  return (
    <div className={`relative overflow-hidden bg-surface ${frameClassName} ${className}`}>
      <video ref={video} muted loop playsInline preload="none" poster={film.poster} aria-label={film.alt} className="size-full object-cover"
        onPlay={() => setPaused(false)} onPause={() => setPaused(true)} />
      <button type="button" onClick={toggle} aria-label={`${paused ? 'Play' : 'Pause'} film: ${film.caption}`}
        className="absolute inset-0 focus-visible:outline-offset-[-3px]" />
    </div>
  )
}
