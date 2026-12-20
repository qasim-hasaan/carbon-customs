import type { ReactNode } from 'react'
import type { SiteImage } from '../config/images'

/**
 * Inner-page opening: an index label, the oversized title with the intro beside it, and the
 * photo (when there is one) running the full width underneath at full brightness. Text never sits on the photo.
 */
export function PageHero({ title, children, image, ruled = true, index }: { title: string; children?: ReactNode; image?: SiteImage; /** Hairline under the header; off when the next block belongs to it. */ ruled?: boolean; /** Short label above the title, e.g. "Showroom". */ index?: string }) {
  return (
    <section className={ruled ? 'border-b border-line' : ''}>
      <div className="container-page grid gap-8 pb-10 pt-8 md:pb-14 md:pt-12 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div className="lg:col-span-8">
          {index && <p className="label mb-6 flex items-center gap-3 text-muted"><span className="size-1.5 bg-accent" aria-hidden />{index}</p>}
          <h1 className="display max-w-5xl text-[clamp(3.25rem,7.4vw,7.75rem)]">{title}</h1>
        </div>
        {children && <div className="max-w-xl text-base leading-relaxed text-muted md:text-lg lg:col-span-4">{children}</div>}
      </div>
      {image && (
        <div className="container-page pb-10 md:pb-14">
          {/* The frame clips the entrance motion; phones get the image's own 16:9 crop when it has one. */}
          <picture className="block overflow-hidden">
            {image.mobileSrcSet && <source media="(max-width: 767px)" srcSet={image.mobileSrcSet} sizes="100vw" />}
            <img src={image.src} srcSet={image.srcSet} sizes="(min-width: 1440px) 1360px, 100vw" alt={image.alt} width={image.width} height={image.height}
              fetchPriority="high" style={{ objectPosition: image.position }} className="intro-settle aspect-[16/9] w-full object-cover md:aspect-[21/8]" />
          </picture>
        </div>
      )}
    </section>
  )
}
