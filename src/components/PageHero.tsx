import type { ReactNode } from 'react'
import type { SiteImage } from '../config/images'

/** Inner-page header: optional photo band with title. */
export function PageHero({ eyebrow, title, children, image }: { eyebrow: string; title: string; children?: ReactNode; image?: SiteImage }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      {image && (
        <>
          <img src={image.src} srcSet={image.srcSet} sizes="100vw" alt="" width={image.width} height={image.height} fetchPriority="high" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-bg/70 md:bg-transparent md:bg-[linear-gradient(90deg,rgb(11_11_12/0.94)_0%,rgb(11_11_12/0.8)_45%,rgb(11_11_12/0.45)_100%)]" aria-hidden />
        </>
      )}
      <div className={`container-page relative ${image ? 'py-24 md:py-36' : 'pb-12 pt-16 md:pb-16 md:pt-24'}`}>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 max-w-3xl text-5xl md:text-7xl">{title}</h1>
        {children && <div className="mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg">{children}</div>}
      </div>
    </section>
  )
}
