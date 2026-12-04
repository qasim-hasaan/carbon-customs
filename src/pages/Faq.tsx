import { Link } from 'react-router'
import { DocPage } from '../components/DocPage'
import { FaqList } from '../components/Faq'
import { faqGroups } from '../content/faq'

export default function Faq() {
  return (
    <DocPage eyebrow="Help" title="Frequently asked questions" description="Answers about buying a vehicle, workshop servicing, customization, warranties, financing and courtesy cars at Carbon Customs."
      intro="Buying, servicing and building with Carbon Customs, answered."
      sections={faqGroups.map((g) => ({ id: g.id, title: g.title }))}>
      {faqGroups.map((g) => (
        <section key={g.id} id={g.id} className="mb-16 scroll-mt-24 last:mb-0">
          <h2 className="mb-6 text-3xl md:text-4xl">{g.title}</h2>
          <FaqList items={g.items} />
        </section>
      ))}
      <p className="mt-12 text-muted">
        Looking for warranty, payment or cancellation details? Read the <Link to="/policies" className="link-line text-fg">policies</Link>, or <Link to="/contact" className="link-line text-fg">send us a message</Link>.
      </p>
    </DocPage>
  )
}
