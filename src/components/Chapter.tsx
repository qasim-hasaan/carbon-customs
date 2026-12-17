import type { CSSProperties, ReactNode } from 'react'

/** Section index: a red number, a drawn rule and a short name, e.g. "03 —— The collection". */
export function ChapterMark({ n, children, className = '' }: { n: string; children: ReactNode; className?: string }) {
  return (
    <p className={`label flex items-center gap-3 text-muted ${className}`}>
      <span className="text-accent">{n}</span>
      <span aria-hidden className="draw h-px w-10 bg-line-strong" />
      {children}
    </p>
  )
}

/** Headline split into masked lines that rise in turn when scrolled into view (below the fold only). */
export function MaskedLines({ lines, className = '' }: { lines: ReactNode[]; className?: string }) {
  return (
    <>
      {lines.map((l, i) => (
        <span key={i} className={`line ${className}`} style={{ '--l': i } as CSSProperties}><span>{l}</span></span>
      ))}
    </>
  )
}
