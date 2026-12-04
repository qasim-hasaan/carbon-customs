import { Link } from 'react-router'

export function CtaSection({ title = 'Looking for something specific?', text = 'Tell us what you drive, or what you want to drive next. We will help with sourcing, servicing or a custom build.' }: { title?: string; text?: string }) {
  return (
    <section className="section">
      <div className="container-page">
        <div className="flex flex-col gap-8 border border-line bg-surface p-8 md:flex-row md:items-center md:justify-between md:p-14">
          <div className="max-w-xl">
            <h2 className="text-4xl md:text-5xl">{title}</h2>
            <p className="mt-4 leading-relaxed text-muted">{text}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="btn btn-primary">Contact us</Link>
            <Link to="/showroom" className="btn btn-secondary">Browse showroom</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
