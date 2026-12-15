import { Link } from 'react-router'
import { Seo } from '../components/Seo'

export default function NotFound() {
  return (
    <section className="container-page section flex min-h-[60vh] flex-col items-start justify-center">
      <Seo title="Page not found" description="The page you are looking for does not exist or has moved." noindex />
      <h1 className="text-5xl md:text-7xl">Page not found</h1>
      <p className="mt-6 max-w-md text-muted md:text-lg">Error 404. The page you are looking for does not exist or has moved.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className="btn btn-primary">Back to home</Link>
        <Link to="/showroom" className="btn btn-secondary">Browse showroom</Link>
      </div>
    </section>
  )
}
