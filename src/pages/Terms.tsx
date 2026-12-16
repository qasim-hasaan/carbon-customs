import { Link } from 'react-router'
import { DocPage } from '../components/DocPage'
import { siteConfig } from '../config/site'

const sections = [
  { id: 'about', title: 'About this site' },
  { id: 'listings', title: 'Vehicle listings and prices' },
  { id: 'configurator', title: '3D configurator' },
  { id: 'bookings', title: 'Bookings and quotes' },
  { id: 'content', title: 'Photos and trademarks' },
  { id: 'liability', title: 'Liability' },
]

export default function Terms() {
  return (
    <DocPage title="Terms & conditions" description="Terms for using the Carbon Customs concept website, including vehicle listings, the 3D configurator, bookings and photo credits."
      intro="The terms that apply when you use this website."
      notice={<><strong className="text-fg">Demonstration site.</strong> {siteConfig.conceptNotice}</>}
      sections={sections}>
      <div className="space-y-12 leading-relaxed text-muted [&_h2]:mb-4 [&_h2]:text-3xl [&_h2]:text-fg [&_section]:scroll-mt-24">
        <section id="about">
          <h2>About this site</h2>
          <p>This website presents Carbon Customs, a fictional automotive business created to demonstrate a dealership, workshop and customization website. By using it you agree to these terms.</p>
        </section>
        <section id="listings">
          <h2>Vehicle listings and prices</h2>
          <p>The vehicles, prices, mileages and histories shown are invented. Specifications describe the real model and year but not a real vehicle. Photos show the same model and are credited to their photographers; they are not photos of the listed vehicle. Nothing on this site is an offer to sell.</p>
        </section>
        <section id="configurator">
          <h2>3D configurator</h2>
          <p>The configurator is a visual planning tool. Colors on screen vary with displays and lighting, and options shown may not be available for every vehicle. A build is never ordered online: any real work would be agreed in a written quote.</p>
        </section>
        <section id="bookings">
          <h2>Bookings and quotes</h2>
          <p>In a real deployment, appointments and quotes would be confirmed in writing, and the <Link to="/policies" className="text-link">policies</Link> on warranties, cancellations and refunds would apply. On this concept site the forms work and what you send is stored, but no real appointment, sale or work follows from it.</p>
        </section>
        <section id="content">
          <h2>Photos and trademarks</h2>
          <p>Vehicle and service photos come from Wikimedia Commons under Creative Commons licenses; each is credited where it appears. Vehicle makes and model names are trademarks of their owners and are used only to describe the vehicles. Carbon Customs is not affiliated with, or endorsed by, any manufacturer.</p>
        </section>
        <section id="liability">
          <h2>Liability</h2>
          <p>This site is provided as it is, for demonstration. Do not rely on it for purchasing, financial or technical decisions.</p>
        </section>
      </div>
    </DocPage>
  )
}
