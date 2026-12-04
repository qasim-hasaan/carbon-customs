import type { ReactNode } from 'react'
import { PageHero } from './PageHero'
import { Seo } from './Seo'

/** Shared layout for text pages (FAQ, policies, privacy, terms): hero, optional notice, then a section index beside the content. */
export function DocPage({ eyebrow, title, description, intro, notice, sections, children }: {
  eyebrow: string
  title: string
  description: string
  intro: ReactNode
  notice?: ReactNode
  sections?: { id: string; title: string }[]
  children: ReactNode
}) {
  return (
    <>
      <Seo title={title} description={description} />
      <PageHero eyebrow={eyebrow} title={title}><p>{intro}</p></PageHero>
      <section className="section">
        <div className={`container-page grid gap-12 ${sections ? 'lg:grid-cols-[16rem_1fr] lg:gap-20' : ''}`}>
          {sections && (
            <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
              <p className="eyebrow">On this page</p>
              <ul className="mt-4 space-y-1 border-l border-line text-sm">
                {sections.map((s) => (
                  <li key={s.id}><a href={`#${s.id}`} className="-ml-px flex min-h-10 items-center border-l border-transparent pl-4 text-muted transition-colors hover:border-accent hover:text-fg">{s.title}</a></li>
                ))}
              </ul>
            </nav>
          )}
          <div className="max-w-3xl">
            {notice && <p role="note" className="mb-12 border-l-2 border-accent bg-surface px-5 py-4 text-sm leading-relaxed text-muted">{notice}</p>}
            {children}
          </div>
        </div>
      </section>
    </>
  )
}
