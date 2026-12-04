import type { ReactNode } from 'react'

export function SectionHeading({ eyebrow, title, children, as: Tag = 'h2' }: { eyebrow?: string; title: ReactNode; children?: ReactNode; as?: 'h1' | 'h2' }) {
  return (
    <div className="max-w-2xl">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <Tag className={`mt-3 ${Tag === 'h1' ? 'text-5xl md:text-7xl' : 'text-4xl md:text-5xl'}`}>{title}</Tag>
      {children && <div className="mt-5 text-base leading-relaxed text-muted md:text-lg">{children}</div>}
    </div>
  )
}
