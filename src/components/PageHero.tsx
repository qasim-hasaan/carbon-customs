import type { ReactNode } from 'react'
import type { SiteImage } from '../config/images'

/** Inner-page header. The photo, when there is one, sits beside the title at full brightness; text never runs over it. */
export function PageHero({ title, children, image, ruled = true }: { title: string; children?: ReactNode; image?: SiteImage; /** Hairline under the header; off when the next block belongs to it. */ ruled?: boolean }) {
  return (
    <section className={ruled ? 'border-b border-line' : ''}>
      <div className={`container-page ${image ? 'grid gap-10 py-10 md:py-14 lg:grid-cols-2 lg:items-end lg:gap-16' : 'py-12 md:py-16'}`}>
        <div>
          <h1 className="max-w-3xl text-5xl md:text-7xl">{title}</h1>
          {children && <div className="mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg">{children}</div>}
        </div>
        {image && (
          <img src={image.src} srcSet={image.srcSet} sizes="(min-width: 1280px) 576px, (min-width: 1024px) 45vw, 100vw" alt={image.alt} width={image.width} height={image.height}
            fetchPriority="high" className="aspect-[16/10] w-full border border-line object-cover" />
        )}
      </div>
    </section>
  )
}
