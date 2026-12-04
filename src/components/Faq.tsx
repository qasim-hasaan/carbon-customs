import { Plus } from 'lucide-react'
import type { CSSProperties } from 'react'

/** Accordion of questions using native <details>, so it works without JavaScript and with the keyboard. */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="border-t border-line">
      {items.map((f, i) => (
        <details key={f.q} data-reveal="up" style={{ '--i': i % 4 } as CSSProperties} className="group border-b border-line">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-xl font-semibold uppercase leading-tight transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
            {f.q}
            <Plus className="size-5 shrink-0 text-accent transition-transform duration-300 group-open:rotate-45" aria-hidden />
          </summary>
          <p className="max-w-2xl pb-6 leading-relaxed text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  )
}
