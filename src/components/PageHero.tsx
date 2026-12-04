import type { CSSProperties, ReactNode } from 'react'
import type { SiteImage } from '../config/images'
import { SplitText } from './SplitText'

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

/** Inner-page header: optional photo band with title. Photo settles in, then the text arrives line by line. */
export function PageHero({ eyebrow, title, children, image }: { eyebrow: string; title: string; children?: ReactNode; image?: SiteImage }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      {image && (
        <>
          <div className="hero-drift absolute inset-0">
            <img src={image.src} srcSet={image.srcSet} sizes="100vw" alt="" width={image.width} height={image.height} fetchPriority="high" className="intro-zoom size-full object-cover" />
          </div>
          <div className="intro-veil absolute inset-0" aria-hidden />
          <div className="absolute inset-0 bg-bg/70 md:bg-transparent md:bg-[linear-gradient(90deg,rgb(11_11_12/0.94)_0%,rgb(11_11_12/0.8)_45%,rgb(11_11_12/0.45)_100%)]" aria-hidden />
        </>
      )}
      <div className={`container-page relative ${image ? 'py-24 md:py-36' : 'pb-12 pt-16 md:pb-16 md:pt-24'}`}>
        <p className="eyebrow intro" style={delay(150)}>{eyebrow}</p>
        <h1 className="intro-split mt-4 max-w-3xl text-5xl md:text-7xl" style={delay(250)}><SplitText text={title} /></h1>
        {children && <div className="intro mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg" style={delay(650)}>{children}</div>}
      </div>
    </section>
  )
}
