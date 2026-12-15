import type { ReactNode } from 'react'

export function SectionHeading({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="max-w-2xl" data-reveal="up">
      <h2 className="text-4xl md:text-5xl">{title}</h2>
      {children && <div className="mt-5 text-base leading-relaxed text-muted md:text-lg">{children}</div>}
    </div>
  )
}
