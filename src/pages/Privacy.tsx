import { DocPage } from '../components/DocPage'
import { siteConfig } from '../config/site'

const sections = [
  { id: 'this-demo', title: 'This demonstration site' },
  { id: 'what-we-collect', title: 'What we would collect' },
  { id: 'how-we-use-it', title: 'How we would use it' },
  { id: 'sharing', title: 'Who we would share it with' },
  { id: 'retention', title: 'How long we would keep it' },
  { id: 'your-rights', title: 'Your rights' },
  { id: 'third-parties', title: 'Third-party content' },
  { id: 'contact', title: 'Contact' },
]

export default function Privacy() {
  const { contact } = siteConfig
  return (
    <DocPage eyebrow="Legal" title="Privacy policy" description="How Carbon Customs would handle customer information in a real deployment, and what this demonstration site does and does not collect."
      intro="How customer information would be handled, and what this demonstration site actually does."
      notice={<><strong className="text-fg">Demonstration site.</strong> {siteConfig.conceptNotice} The contact form does not send or store anything.</>}
      sections={sections}>
      <div className="space-y-12 leading-relaxed text-muted [&_h2]:mb-4 [&_h2]:text-3xl [&_h2]:text-fg [&_li]:ml-5 [&_li]:list-disc [&_section]:scroll-mt-24 [&_ul]:mt-3 [&_ul]:space-y-2">
        <section id="this-demo">
          <h2>This demonstration site</h2>
          <p>This site has no backend. Form entries are checked in your browser and then discarded: nothing is sent, stored or shared. The site sets no cookies and uses no analytics or advertising trackers. Fonts and images are served from this site.</p>
        </section>
        <section id="what-we-collect">
          <h2>What we would collect</h2>
          <p>In a real deployment, Carbon Customs would collect only what is needed to answer you and look after your vehicle:</p>
          <ul>
            <li>Contact details you give us: name, email address and phone number.</li>
            <li>Your inquiry: topic, message, preferred appointment date and the vehicle you ask about.</li>
            <li>Vehicle details for workshop work: make, model, registration, VIN and mileage.</li>
            <li>Records of the work we carry out, invoices and payments.</li>
          </ul>
        </section>
        <section id="how-we-use-it">
          <h2>How we would use it</h2>
          <ul>
            <li>To reply to your inquiry and arrange viewings, test drives and appointments.</li>
            <li>To carry out and document work on your vehicle, and to honor warranties.</li>
            <li>To arrange finance or part-exchange when you ask us to.</li>
            <li>To send service reminders, only if you opt in. You can opt out at any time.</li>
          </ul>
          <p className="mt-4">We would never sell your information or use it for unrelated marketing.</p>
        </section>
        <section id="sharing">
          <h2>Who we would share it with</h2>
          <p>Only with the services needed to do the job: our email and booking providers, finance lenders you choose to apply to, and manufacturers for warranty claims. Each would be bound by a data processing agreement.</p>
        </section>
        <section id="retention">
          <h2>How long we would keep it</h2>
          <p>Inquiries that do not lead to a sale or booking would be deleted after 12 months. Vehicle, service and payment records would be kept for 7 years to meet tax and warranty obligations.</p>
        </section>
        <section id="your-rights">
          <h2>Your rights</h2>
          <p>You could ask to see the information we hold about you, correct it, have it deleted, or object to how it is used. Requests would be answered within 30 days, free of charge.</p>
        </section>
        <section id="third-parties">
          <h2>Third-party content</h2>
          <p>The Contact page embeds a Google Map, which loads from Google when you scroll to it and is covered by Google's own privacy policy. Vehicle photos credited to Wikimedia Commons are hosted on this site and do not contact Wikimedia when viewed.</p>
        </section>
        <section id="contact">
          <h2>Contact</h2>
          <p>Privacy questions would go to {contact.email} or {contact.addressLine1}, {contact.addressLine2}. Both are fictional demonstration details.</p>
        </section>
      </div>
    </DocPage>
  )
}
