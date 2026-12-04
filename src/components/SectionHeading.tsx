import type { ReactNode } from 'react'
import { SplitText } from './SplitText'

/** Eyebrow, then the title word by word, then the intro text, as the heading scrolls into view. */
export function SectionHeading({ eyebrow, title, children, as: Tag = 'h2' }: { eyebrow?: string; title: ReactNode; children?: ReactNode; as?: 'h1' | 'h2' }) {
  return (
    <div className="max-w-2xl" data-reveal="heading">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <Tag className={`mt-3 ${Tag === 'h1' ? 'text-5xl md:text-7xl' : 'text-4xl md:text-5xl'}`}>
        {typeof title === 'string' ? <SplitText text={title} /> : title}
      </Tag>
      {children && <div className="lede mt-5 text-base leading-relaxed text-muted md:text-lg">{children}</div>}
    </div>
  )
}
