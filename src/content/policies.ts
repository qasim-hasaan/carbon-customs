/**
 * Business policies for the Carbon Customs concept site. Fictional
 * demonstration policies, not commercial commitments; the Policies page says so.
 */
export interface Policy {
  id: string
  title: string
  summary: string
  points: string[]
}

export const policies: Policy[] = [
  { id: 'vehicle-warranty', title: 'Vehicle warranty', summary: 'Every car and motorcycle we sell includes a warranty, with longer cover available.',
    points: [
      'Cars: 12 months or 12,000 miles, whichever comes first, covering engine, transmission, drivetrain and electrical components.',
      'Motorcycles: 6 months or 6,000 miles, with the same component cover.',
      'Vehicles still under manufacturer warranty keep it; our cover starts when the manufacturer warranty ends.',
      'Extended cover of up to 36 months can be added at purchase.',
      'Wear items (tires, brake pads and discs, clutches, wiper blades, bulbs) and damage from misuse, racing or unapproved modification are excluded.',
    ] },
  { id: 'service-warranty', title: 'Service and workmanship warranty', summary: 'Workshop and studio work is guaranteed for parts and labor.',
    points: [
      'Mechanical work: 24 months or 24,000 miles on parts we supply and the labor to fit them.',
      'Performance upgrades and ECU calibrations: 12 months on parts and workmanship.',
      'Paint protection film: 5 years against yellowing, cracking and lifting. Ceramic coatings: 3 years with the recommended annual inspection.',
      'Parts supplied by the customer are fitted with a labor-only warranty of 90 days.',
    ] },
  { id: 'financing', title: 'Financing options', summary: 'Finance is arranged through third-party lenders and is subject to status.',
    points: [
      'Terms from 24 to 72 months, with deposits from 10% of the vehicle price.',
      'Quotes show the APR, total amount payable and any fees before you commit.',
      'Applying for a quote uses a soft credit check that does not affect your credit score.',
      'Carbon Customs introduces lenders and is not itself a lender.',
    ] },
  { id: 'part-exchange', title: 'Part-exchange', summary: 'We accept cars and motorcycles in part-exchange against any vehicle we sell.',
    points: [
      'Valuations are based on an inspection and road test, and are valid for 7 days or 250 miles.',
      'Outstanding finance can be settled as part of the deal.',
      'We may decline a part-exchange we cannot resell responsibly, and will tell you why.',
    ] },
  { id: 'payment', title: 'Accepted payment methods', summary: 'Pay the way that suits you, with a few limits for security.',
    points: [
      'Bank transfer, debit and credit cards (Visa, Mastercard, American Express) and approved finance.',
      'Card payments for vehicle purchases are accepted up to $10,000; the balance is paid by transfer or finance.',
      'Cash is accepted up to $5,000 per transaction.',
      'Workshop invoices are payable on collection.',
    ] },
  { id: 'turnaround', title: 'Typical service turnaround', summary: 'Most work is completed in the times below; we confirm a date with your quote.',
    points: [
      'Annual service or oil service: same day when booked before 10:00.',
      'Diagnostics: same day for an initial report, with repairs quoted separately.',
      'Exhaust, suspension or brake upgrades: 1 to 3 working days.',
      'ECU calibration with dyno validation: 1 to 2 working days.',
      'Ceramic coating: 2 to 3 days. Full paint protection film: 4 to 5 days. Full wrap: 5 to 7 days.',
    ] },
  { id: 'courtesy-vehicles', title: 'Courtesy vehicles', summary: 'A small fleet of courtesy cars is available for longer jobs.',
    points: [
      'Available free of charge for work expected to take more than one day, subject to availability.',
      'Request one when you book: the fleet is allocated first come, first served.',
      'Drivers must be 25 or over, hold a full license and provide proof of insurance.',
      'Fuel is returned at the level supplied; tolls and fines are the driver\'s responsibility.',
    ] },
  { id: 'inspection', title: 'Vehicle inspection', summary: 'Every vehicle we sell passes our 120-point inspection and a road test.',
    points: [
      'The inspection covers mechanical, electrical, bodywork, paint depth, tires and interior.',
      'Any issue found is repaired before sale or disclosed in writing on the listing.',
      'You can read the full report before buying, and book an independent inspection at your own cost.',
      'Pre-purchase inspections for vehicles bought elsewhere are available as a workshop service.',
    ] },
  { id: 'appointments', title: 'Appointments and cancellations', summary: 'Plan ahead, and let us know if your plans change.',
    points: [
      'Viewings, services and studio work are by appointment.',
      'Free cancellation or rescheduling up to 24 hours before your appointment.',
      'Studio bookings of more than one day need a 20% deposit, refundable up to 72 hours before the start date.',
      'Late cancellations or missed appointments may be charged a $75 fee, waived for genuine emergencies.',
    ] },
  { id: 'refunds', title: 'Refunds and returns', summary: 'Our approach to returning vehicles, parts and services.',
    points: [
      'Vehicles: return within 7 days or 250 miles for a full refund, provided the vehicle is in the condition it was sold in.',
      'Unused parts in original packaging: returnable within 30 days. Special-order and electrical parts cannot be returned once fitted.',
      'Services: if work is not right we will put it right first; where we cannot, we refund the affected labor.',
      'Deposits on custom orders are refundable until parts are ordered.',
    ] },
]
