import { Link } from 'react-router'
import { DocPage } from '../components/DocPage'
import { siteConfig } from '../config/site'

const sections = [
  { id: 'this-site', title: 'This concept site' },
  { id: 'what-we-collect', title: 'What the forms store' },
  { id: 'how-we-use-it', title: 'How it is used' },
  { id: 'sharing', title: 'Who it is shared with' },
  { id: 'cookies', title: 'Cookies and tracking' },
  { id: 'retention', title: 'How long it is kept' },
  { id: 'your-rights', title: 'Your rights' },
  { id: 'third-parties', title: 'Third-party content' },
  { id: 'contact', title: 'Contact' },
]

export default function Privacy() {
  const { contact } = siteConfig
  return (
    <DocPage title="Privacy policy" description="What the Carbon Customs concept site stores when you use its forms, how it is used and protected, and how to have it deleted."
      intro="What this site stores when you contact us, book or request a build, and how to have it deleted."
      notice={<><strong className="text-fg">Concept site.</strong> {siteConfig.conceptNotice} The forms work: what you send is stored and can be read by the site's operator.</>}
      sections={sections}>
      <div className="space-y-12 leading-relaxed text-muted [&_h2]:mb-4 [&_h2]:text-3xl [&_h2]:text-fg [&_li]:ml-5 [&_li]:list-disc [&_section]:scroll-mt-24 [&_ul]:mt-3 [&_ul]:space-y-2">
        <section id="this-site">
          <h2>This concept site</h2>
          <p>Carbon Customs does not exist as a business, but this website is a working system. Messages, booking requests and build requests are saved in its database, and the person operating the site can read them. Please do not send sensitive information, such as payment details or identity documents. The site never asks for card details.</p>
        </section>
        <section id="what-we-collect">
          <h2>What the forms store</h2>
          <ul>
            <li>Your name, email address and, if you give it, your phone number. One customer record is kept per email address.</li>
            <li>What you send: the message and topic, the vehicle you ask about, booking times and services, vehicle make, model and year, and build descriptions, budget ranges and dates.</li>
            <li>Reference photos you attach to a build request. They are resized in your browser before upload, which also removes camera location data, and are kept in private storage that only signed-in staff can open.</li>
            <li>A record of emails sent to you (subject and status).</li>
          </ul>
        </section>
        <section id="how-we-use-it">
          <h2>How it is used</h2>
          <p>Only to answer your request and keep a history of it for staff. Your details are never sold or used for marketing. If email sending is switched on, you receive a confirmation of what you sent; otherwise no email is sent.</p>
        </section>
        <section id="sharing">
          <h2>Who it is shared with</h2>
          <p>The service providers that run the site: Vercel (hosting and file storage), Neon (database) and, when email is switched on, Resend (email delivery). They process data only to provide their service.</p>
        </section>
        <section id="cookies">
          <h2>Cookies and tracking</h2>
          <p>Visitors get no cookies, analytics or advertising trackers. Staff who sign in to the admin get one essential session cookie. To stop form spam, the site counts submissions per network address for a few minutes; it stores only a one-way hash of the address, and deletes these counts within a day.</p>
        </section>
        <section id="retention">
          <h2>How long it is kept</h2>
          <p>Requests are kept while they are handled and for the history of your customer record, until you ask for them to be deleted.</p>
        </section>
        <section id="your-rights">
          <h2>Your rights</h2>
          <p>You can ask what is stored about you, have it corrected, or have it deleted. Send the request through the contact form from the email address you used. Deleting erases your customer record with every message, booking, build request, quote and photo linked to it.</p>
        </section>
        <section id="third-parties">
          <h2>Third-party content</h2>
          <p>The Contact page embeds a Google Map, which loads from Google when you scroll to it and is covered by Google's own privacy policy. Vehicle photos credited to Wikimedia Commons are hosted on this site and do not contact Wikimedia when viewed.</p>
        </section>
        <section id="contact">
          <h2>Contact</h2>
          <p>Use the <Link to="/contact" className="text-link">contact form</Link>. The email address and street address shown on this site ({contact.email}, {contact.addressLine1}) are fictional and do not receive mail.</p>
        </section>
      </div>
    </DocPage>
  )
}
