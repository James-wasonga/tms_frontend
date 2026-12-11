import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiSearch, FiPhone, FiMail, FiMessageCircle } from 'react-icons/fi';
import { EmptyState, PageHero } from '../../components/ui';
import { SITE } from '../../config/site';
import usePageTitle from '../../hooks/usePageTitle';
import '../content.css';

const faqs = [
  { category: 'Booking', q: 'How do I book a bus ticket?', a: 'Choose where you’re travelling from and to, pick a date and tap Search. Select a bus, choose your seats on the seat map, add each passenger’s name, then pay with M-Pesa. Your e-ticket appears instantly.' },
  { category: 'Booking', q: 'Can I book for several people?', a: 'Yes. Select up to 6 seats in one booking and enter a name for each passenger. Every passenger gets their own QR code on the ticket.' },
  { category: 'Booking', q: 'Do I need an account to book?', a: 'Yes — an account keeps your tickets safe and lets you find them later under My trips. Creating one takes less than a minute.' },
  { category: 'Payment', q: 'Which payment methods do you accept?', a: 'We currently accept M-Pesa via STK push. Card and PayPal payments are coming soon.' },
  { category: 'Payment', q: 'I paid but didn’t get a ticket. What now?', a: `Don’t pay again. Open the payment page and tap “Check again”, or look under My trips. If the ticket still isn’t there, call ${SITE.phone} with your M-Pesa confirmation message and we’ll sort it out.` },
  { category: 'Payment', q: 'Are there booking fees?', a: 'No hidden fees. The price you see on the seat map is the price you pay.' },
  { category: 'Tickets', q: 'Do I need to print my ticket?', a: 'No. Show the QR code on your phone to the conductor. You can also download or print it from the ticket page if you prefer paper.' },
  { category: 'Tickets', q: 'Where can I find my tickets later?', a: 'Sign in and open My trips. Tickets booked on this device can be re-opened from there.' },
  { category: 'Changes', q: 'Can I cancel or change my trip?', a: 'Open My trips and tap “Request cancellation”, or contact support. Refunds and date changes follow the operator’s policy — see our Refund Policy for details.' },
  { category: 'Changes', q: 'What if my bus is delayed or cancelled?', a: 'If an operator cancels a departure, you’re entitled to a full refund or a free move to another departure. We’ll contact you using the phone number on your account.' },
  { category: 'Account', q: 'How do I reset my password?', a: 'Tap “Forgot password?” on the sign-in page and enter your email. We’ll send you a secure link to set a new password.' },
];
const categories = ['All', ...Array.from(new Set(faqs.map((f) => f.category)))];

const FAQ = () => {
  usePageTitle('Help centre');
  const [open, setOpen] = useState(0);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((f) => (cat === 'All' || f.category === cat) && (!q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)));
  }, [search, cat]);

  return (
    <div className="content-page">
      <PageHero eyebrow="Help centre" title={<>How can we <em>help?</em></>} subtitle="Answers to common questions about booking, payments and your trips.">
        <div className="hero-search">
          <FiSearch size={18} />
          <input className="input" placeholder="Search for answers…" value={search} onChange={(e) => { setSearch(e.target.value); setOpen(null); }} aria-label="Search the help centre" />
        </div>
      </PageHero>

      <div className="container-x section" style={{ paddingTop: 48 }}>
        <div className="faq-layout">
          <div>
            <div className="pill-row" role="tablist">
              {categories.map((c) => (
                <button key={c} role="tab" aria-selected={cat === c} className={`pill${cat === c ? ' active' : ''}`} onClick={() => { setCat(c); setOpen(null); }}>{c}</button>
              ))}
            </div>
            {filtered.length === 0 ? (
              <div className="card">
                <EmptyState icon={<FiSearch size={24} />} title="No matching questions" description={`We couldn't find anything for “${search}”.`}
                  action={<button className="btn btn-outline" onClick={() => { setSearch(''); setCat('All'); }}>Clear search</button>} />
              </div>
            ) : (
              <div className="faq-list">
                {filtered.map((f, i) => {
                  const isOpen = open === i;
                  return (
                    <div className={`faq-item${isOpen ? ' open' : ''}`} key={f.q}>
                      <button className="faq-q" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} aria-controls={`faq-${i}`}>
                        <span>{f.q}</span><FiPlus size={20} />
                      </button>
                      <div className="faq-a" id={`faq-${i}`} role="region"><div><p>{f.a}</p></div></div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="card help-card">
            <h3>Still need help?</h3>
            <p>Our support team is happy to help with bookings and payments.</p>
            <div className="help-links">
              <a className="help-link" href={SITE.phoneHref}><FiPhone size={18} /><span>Call us<small>{SITE.phone}</small></span></a>
              <a className="help-link" href={SITE.whatsappHref} target="_blank" rel="noreferrer"><FiMessageCircle size={18} /><span>WhatsApp<small>Chat with support</small></span></a>
              <a className="help-link" href={SITE.emailHref}><FiMail size={18} /><span>Email<small>{SITE.email}</small></span></a>
            </div>
            <p style={{ marginTop: 18, marginBottom: 0, fontSize: 14 }}><Link to="/refund-policy">Read our refund policy →</Link></p>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default FAQ;
