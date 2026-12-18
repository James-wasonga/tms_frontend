import React from 'react';
import { NavLink } from 'react-router-dom';
import { PageHero } from '../../components/ui';
import { SITE } from '../../config/site';
import usePageTitle from '../../hooks/usePageTitle';
import '../content.css';

// NOTE: Starter policy text. Have it reviewed by a lawyer before launch and
// update LAST_UPDATED whenever the wording changes.
const LAST_UPDATED = '11 December 2026';

const DOCS = {
  terms: {
    path: '/terms',
    label: 'Terms of Service',
    body: (
      <>
        <p>These terms apply when you use {SITE.name} to search for and book intercity bus tickets. By creating an account or making a booking you agree to them.</p>
        <h3>1. Our role</h3>
        <p>{SITE.name} is a booking platform. The bus journey itself is provided by the transport operator shown on your ticket, who is responsible for the vehicle, crew, schedule and conduct of the trip.</p>
        <h3>2. Your account</h3>
        <ul>
          <li>Provide accurate details, including the names of the people travelling.</li>
          <li>Keep your password private. You are responsible for bookings made from your account.</li>
          <li>You must be 18 or older to create an account and pay for bookings.</li>
        </ul>
        <h3>3. Bookings and payment</h3>
        <p>A booking is confirmed only once payment has been received and an e-ticket has been issued. Fares are shown in Kenyan Shillings and include applicable taxes. If a payment succeeds but a ticket is not issued, contact us and we will either issue the ticket or refund you.</p>
        <h3>4. Travelling</h3>
        <ul>
          <li>Arrive at the boarding point at least 30 minutes before departure.</li>
          <li>Carry a valid ID matching the passenger name on the ticket.</li>
          <li>Operators may refuse travel to passengers who are disruptive or carry prohibited items.</li>
        </ul>
        <h3>5. Changes and cancellations</h3>
        <p>Cancellations and refunds are handled under our <NavLink to="/refund-policy">Refund Policy</NavLink>.</p>
        <h3>6. Liability</h3>
        <p>We work to keep schedules and seat availability accurate but cannot guarantee that operators will run on time. Our liability for any booking is limited to the amount you paid for it, except where the law says otherwise.</p>
        <h3>7. Contact</h3>
        <p>Questions about these terms: {SITE.email} or {SITE.phone}.</p>
      </>
    ),
  },
  privacy: {
    path: '/privacy',
    label: 'Privacy Policy',
    body: (
      <>
        <p>We take your privacy seriously and process personal data in line with the Kenya Data Protection Act, 2019.</p>
        <h3>What we collect</h3>
        <ul>
          <li><strong>Account details:</strong> name, email, phone number and, optionally, your city.</li>
          <li><strong>Booking details:</strong> trips, seats, passenger names and optional ID numbers.</li>
          <li><strong>Payment details:</strong> the M-Pesa number used and transaction references. We never see or store your M-Pesa PIN.</li>
        </ul>
        <h3>How we use it</h3>
        <ul>
          <li>To issue tickets and share passenger lists with the operator running your trip.</li>
          <li>To contact you about your booking, including delays or cancellations.</li>
          <li>To prevent fraud and meet legal obligations.</li>
        </ul>
        <h3>Sharing</h3>
        <p>We share booking details only with the operator of your trip, with Safaricom to process M-Pesa payments, and where required by law. We do not sell your personal data.</p>
        <h3>On your device</h3>
        <p>We store your sign-in session and recent tickets in your browser so you can use the app offline at boarding. Signing out removes this data from the device.</p>
        <h3>Your rights</h3>
        <p>You can ask to access, correct or delete your personal data at any time by emailing {SITE.email}.</p>
      </>
    ),
  },
  refunds: {
    path: '/refund-policy',
    label: 'Refund Policy',
    body: (
      <>
        <p>We want refunds to be simple and predictable. This policy applies unless your ticket shows a different operator policy.</p>
        <h3>Cancelling your booking</h3>
        <ul>
          <li><strong>24 hours or more before departure:</strong> full refund of the fare.</li>
          <li><strong>Less than 24 hours before departure:</strong> refund of the fare minus a 20% cancellation fee.</li>
          <li><strong>After departure / no-show:</strong> not refundable.</li>
        </ul>
        <h3>If the operator cancels</h3>
        <p>If your departure is cancelled by the operator, you can choose a full refund or a free transfer to another available departure.</p>
        <h3>How to request a refund</h3>
        <p>Go to <NavLink to="/profile">My trips</NavLink> and tap “Request cancellation”, or contact {SITE.email} with your ticket number. Approved refunds are sent back to the M-Pesa number used for payment, normally within 3 business days.</p>
        <h3>Duplicate or failed payments</h3>
        <p>If you were charged but did not receive a ticket, or were charged twice, contact us with your M-Pesa confirmation message and we will refund the extra amount in full.</p>
      </>
    ),
  },
  credits: {
    path: '/photo-credits',
    label: 'Photo Credits',
    body: (
      <>
        <p>Thank you to the photographers whose work appears on {SITE.name}. Photos are resized, cropped and shaded to fit the page.</p>
        <ul>
          <li><strong>Home page:</strong> <a href="https://commons.wikimedia.org/wiki/File:Highway_kenya.jpg" target="_blank" rel="noopener noreferrer">“Highway kenya”</a> by Mikenjau, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></li>
          <li><strong>Sign-in and account pages:</strong> <a href="https://commons.wikimedia.org/wiki/File:IMAGES-4451_39.jpg" target="_blank" rel="noopener noreferrer">“IMAGES-4451 39”</a> by Antony Trivet, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></li>
          <li><strong>Operator sign-in pages:</strong> photo by <a href="https://unsplash.com/@fiftymm?utm_source=movelink&utm_medium=referral" target="_blank" rel="noopener noreferrer">Speedy Sandy</a> on Unsplash</li>
        </ul>
      </>
    ),
  },
};

const Legal = ({ page = 'terms' }) => {
  const doc = DOCS[page] || DOCS.terms;
  usePageTitle(doc.label);

  return (
    <div className="content-page">
      <PageHero compact eyebrow="Legal" title={doc.label} />
      <div className="container-x section" style={{ paddingTop: 40 }}>
        <div className="legal-layout">
          <nav className="legal-nav" aria-label="Legal documents">
            {Object.values(DOCS).map((d) => (
              <NavLink key={d.path} to={d.path} className={({ isActive }) => (isActive ? 'active' : '')}>{d.label}</NavLink>
            ))}
          </nav>
          <article className="card legal-doc prose">
            <p className="updated">Last updated {LAST_UPDATED}</p>
            {doc.body}
          </article>
        </div>
      </div>
    </div>
  );
};

export default Legal;
