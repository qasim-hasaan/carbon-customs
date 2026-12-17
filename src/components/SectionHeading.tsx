import type { ReactNode } from 'react'

export function SectionHeading({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="max-w-3xl" data-reveal="up">
      <h2 className="display text-[clamp(2.75rem,5vw,4.75rem)]">{title}</h2>
      {children && <div className="mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">{children}</div>}
    </div>
  )
}
