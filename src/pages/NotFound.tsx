import { Link } from 'react-router'
import { Seo } from '../components/Seo'

export default function NotFound() {
  return (
    <section className="container-page section flex min-h-[60vh] flex-col items-center justify-center text-center">
      <Seo title="Page not found" description="The page you are looking for does not exist or has moved." noindex />
      <p className="font-display text-8xl font-bold text-line-strong md:text-9xl">404</p>
      <h1 className="mt-4 text-4xl md:text-5xl">Page not found</h1>
      <p className="mt-4 max-w-md text-muted">The page you are looking for does not exist or has moved.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-primary">Back to home</Link>
        <Link to="/showroom" className="btn btn-secondary">Browse showroom</Link>
      </div>
    </section>
  )
}
