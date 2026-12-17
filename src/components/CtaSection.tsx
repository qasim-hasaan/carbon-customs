import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { inquiryTopics } from '../lib/validation'
import { MaskedLines } from './Chapter'

/** Closing call to action. `topic` names the main button and preselects that category in the contact form ('Book a service' opens the booking page). */
export function CtaSection({
  title = 'Looking for something specific?',
  text = 'Tell us what you drive, or what you want to drive next. We will help with sourcing, servicing or a custom build.',
  topic,
}: { title?: string; text?: string; topic?: (typeof inquiryTopics)[number] }) {
  return (
    <section className="theme-paper">
      <div className="container-page grid gap-10 py-20 md:py-28 lg:grid-cols-12 lg:items-end" data-reveal="mask">
        <h2 className="display max-w-4xl text-[clamp(3rem,7vw,7rem)] lg:col-span-8"><MaskedLines lines={[title]} /></h2>
        <div className="lg:col-span-4" data-reveal="up" style={{ '--i': 2 } as React.CSSProperties}>
          <p className="max-w-xl leading-relaxed text-muted md:text-lg">{text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={topic === 'Book a service' ? '/book' : topic ? `/contact?${new URLSearchParams({ topic })}` : '/contact'} className="btn btn-primary">{topic ?? 'Contact us'} <ArrowRight className="size-4" aria-hidden /></Link>
            <Link to="/showroom" className="btn btn-secondary">Browse the showroom</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
