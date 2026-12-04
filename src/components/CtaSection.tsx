import { ArrowRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { images, type SiteImage } from '../config/images'
import { SplitText } from './SplitText'

/** Closing call to action: large headline over a slowly drifting photo. */
export function CtaSection({
  title = 'Looking for something specific?',
  text = 'Tell us what you drive, or what you want to drive next. We will help with sourcing, servicing or a custom build.',
  image = images.facilityExterior,
}: { title?: string; text?: string; image?: SiteImage }) {
  return (
    <section className="relative overflow-hidden border-t border-line">
      <img src={image.src} srcSet={image.srcSet} sizes="100vw" alt="" width={image.width} height={image.height} loading="lazy" decoding="async" className="parallax absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(11_11_12/0.95)_0%,rgb(11_11_12/0.85)_55%,rgb(11_11_12/0.6)_100%)]" aria-hidden />
      <div className="container-page relative py-24 md:py-40" data-reveal="heading">
        <p className="eyebrow">Next step</p>
        <h2 className="mt-5 max-w-4xl text-5xl leading-[0.95] md:text-7xl lg:text-8xl"><SplitText text={title} /></h2>
        <p className="lede mt-6 max-w-xl leading-relaxed text-fg/80 md:text-lg">{text}</p>
        <div className="lede mt-10 flex flex-wrap gap-3" style={{ '--l': 1 } as CSSProperties}>
          <Link to="/contact" className="btn btn-primary">Contact us <ArrowRight className="size-4" aria-hidden /></Link>
          <Link to="/showroom" className="btn btn-secondary">Browse showroom</Link>
        </div>
      </div>
    </section>
  )
}
