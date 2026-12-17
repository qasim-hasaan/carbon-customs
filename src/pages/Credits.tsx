import { Link } from 'react-router'
import { DocPage } from '../components/DocPage'
import { LoadError, Loading } from '../components/StatusMessage'
import { carModel, films, images, serviceImages } from '../config/images'
import { useAsync } from '../hooks/useAsync'
import { vehicleTitle } from '../lib/format'
import { getVehicles } from '../services/vehicleService'
import { getWorkshopServices } from '../services/workshopService'
import type { PhotoCredit } from '../types'

const sections = [
  { id: 'vehicles', title: 'Vehicle photos' },
  { id: 'services', title: 'Service photos' },
  { id: 'facility', title: 'Facility photos' },
  { id: 'films', title: 'Films' },
  { id: 'other', title: 'Other assets' },
]

function Credit({ label, c }: { label: string; c: PhotoCredit }) {
  return (
    <li className="border-t border-line py-4 text-sm">
      <p className="text-fg">{label}</p>
      <p className="mt-1 text-muted">
        <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-link">{c.title}</a> by {c.author},{' '}
        {c.licenseUrl ? <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer license" className="text-link">{c.license}</a> : c.license}. Cropped and color-graded.
      </p>
    </li>
  )
}

export default function Credits() {
  const vehicles = useAsync(getVehicles, [])
  const services = useAsync(getWorkshopServices, [])
  return (
    <DocPage title="Image and asset credits" description="Sources and licenses for the photos, 3D model, fonts and icons used on the Carbon Customs concept website."
      intro="Every photo, model, font and icon on this site that we did not make ourselves, with its source and license." sections={sections}>
      <section id="vehicles" className="mb-16 scroll-mt-24">
        <h2 className="text-3xl md:text-4xl">Vehicle photos</h2>
        <p className="mt-3 text-muted">Representative photos of each model from Wikimedia Commons. They are not photos of the listed vehicles.</p>
        {vehicles.loading ? <Loading label="Loading credits" /> : vehicles.error ? <LoadError /> : (
          <ul className="mt-6 border-b border-line">
            {vehicles.data!.flatMap((v) => (v.photos ?? []).flatMap((p, i) => (p.credit ? [<Credit key={p.src} label={`${vehicleTitle(v)}, photo ${i + 1} (${p.view})`} c={p.credit} />] : [])))}
          </ul>
        )}
      </section>
      <section id="services" className="mb-16 scroll-mt-24">
        <h2 className="text-3xl md:text-4xl">Service photos</h2>
        {services.loading ? <Loading label="Loading credits" /> : services.error ? <LoadError /> : (
          <ul className="mt-6 border-b border-line">
            {services.data!.map((s) => serviceImages[s.id] && <Credit key={s.id} label={s.name} c={serviceImages[s.id].credit} />)}
          </ul>
        )}
      </section>
      <section id="facility" className="mb-16 scroll-mt-24">
        <h2 className="text-3xl md:text-4xl">Facility photos</h2>
        <p className="mt-3 text-muted">Illustrative photos of real showrooms and workshops from Wikimedia Commons. They are not the concept facility.</p>
        <ul className="mt-6 border-b border-line">
          {Object.values(images).flatMap((i) => ('credit' in i ? [<Credit key={i.src} label={i.alt} c={i.credit} />] : []))}
        </ul>
      </section>
      <section id="films" className="mb-16 scroll-mt-24">
        <h2 className="text-3xl md:text-4xl">Films</h2>
        <ul className="mt-6">
          {Object.values(films).map((f) => <Credit key={f.src} label={f.caption} c={f.credit} />)}
        </ul>
      </section>
      <section id="other" className="scroll-mt-24">
        <h2 className="text-3xl md:text-4xl">Other assets</h2>
        <ul className="mt-6 space-y-3 text-sm leading-relaxed text-muted">
          <li><span className="text-fg">Facility exterior, showroom and team photos:</span> generated images supplied by the site owner for this concept. The people shown are not real staff.</li>
          <li><span className="text-fg">3D model:</span> {carModel.name}, {carModel.credit}. Its license could not be confirmed; replace it before any commercial use. Not affiliated with Ferrari S.p.A.</li>
          <li><span className="text-fg">Studio renders:</span> the homepage car and paint swatches are rendered from that same model in the site's own 3D studio, so the same license note applies.</li>
          <li><span className="text-fg">3D textures:</span> leather grain from <a href="https://polyhaven.com/a/leather_white" target="_blank" rel="noopener noreferrer" className="text-link">Leather White</a> by Rob Tuytel, Poly Haven, <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer license" className="text-link">CC0</a>. Carbon-fiber weave, paint flakes, studio lighting and brake calipers are generated in code.</li>
          <li><span className="text-fg">Fonts:</span> Barlow Condensed, Inter and IBM Plex Mono, SIL Open Font License, self-hosted.</li>
          <li><span className="text-fg">Icons:</span> Lucide (ISC license); social network logos from Simple Icons (CC0). Trademarks belong to their owners.</li>
          <li><span className="text-fg">Map:</span> Google Maps embed, shown on the <Link to="/contact" className="text-link">contact page</Link>.</li>
        </ul>
      </section>
    </DocPage>
  )
}
