import { Link } from 'react-router'
import { DocPage } from '../components/DocPage'
import { FaqList } from '../components/Faq'
import { faqGroups } from '../content/faq'
import { useAsync } from '../hooks/useAsync'
import { getSiteContent } from '../services/contentService'

export default function Faq() {
  // Edited in the admin; the built-in copy shows until the live one arrives, so #anchors resolve at once.
  const groups = useAsync(getSiteContent, []).data?.faq ?? faqGroups
  return (
    <DocPage title="Frequently asked questions" description="Answers about buying a vehicle, workshop servicing, customization, warranties, financing and courtesy cars at Carbon Customs."
      intro="Buying, servicing and building with Carbon Customs, answered."
      sections={groups.map((g) => ({ id: g.id, title: g.title }))}>
      {groups.map((g) => (
        <section key={g.id} id={g.id} className="mb-16 scroll-mt-24 last:mb-0">
          <h2 className="mb-6 text-3xl md:text-4xl">{g.title}</h2>
          <FaqList items={g.items} />
        </section>
      ))}
      <p className="mt-12 text-muted">
        Looking for warranty, payment or cancellation details? Read the <Link to="/policies" className="text-link">policies</Link>, or <Link to="/contact" className="text-link">send us a message</Link>.
      </p>
    </DocPage>
  )
}
