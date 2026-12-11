import React, { useEffect, useMemo, useState } from 'react';
import { FiArrowRight, FiClock, FiSearch, FiX, FiSmartphone, FiBriefcase, FiMap, FiRefreshCcw, FiGrid, FiShield } from 'react-icons/fi';
import { EmptyState, PageHero } from '../../components/ui';
import { SITE } from '../../config/site';
import usePageTitle from '../../hooks/usePageTitle';
import '../content.css';

const guides = [
  {
    tag: 'Payments', read: '3 min', icon: FiSmartphone, image: 'mpesa', alt: 'Woman smiling while checking her phone', credit: ['JEaLiFe Pictures', 'jealife_pictures'],
    title: 'How paying with M-Pesa works',
    excerpt: 'What happens after you tap “Send payment request” — and what to do if the prompt doesn’t show up.',
    body: (
      <>
        <p>When you check out, we send an STK push to your Safaricom number. A prompt appears on your phone asking you to confirm the amount and enter your M-Pesa PIN.</p>
        <h3>Step by step</h3>
        <ol>
          <li>Enter the Safaricom number you want to pay from.</li>
          <li>Tap <strong>Send payment request</strong> and keep your phone unlocked.</li>
          <li>Check the amount on the prompt, then enter your PIN.</li>
          <li>Your ticket appears automatically once Safaricom confirms the payment.</li>
        </ol>
        <h3>No prompt?</h3>
        <p>Make sure your phone has network and isn’t on a call. Wait about a minute, then tap “Start again”. If money left your account but no ticket appeared, don’t pay again — tap “Check again” or call us on {SITE.phone}.</p>
      </>
    ),
  },
  {
    tag: 'Booking', read: '2 min', icon: FiGrid, image: 'seat', alt: 'Passengers seated inside a coach, looking out of the windows', credit: ['Speedy Sandy', 'fiftymm'],
    title: 'Choosing the best seat',
    excerpt: 'Window or aisle, front or back? A few tips for picking the seat that suits your trip.',
    body: (
      <>
        <p>The seat map shows the bus layout from the driver’s end. Grey seats are already taken; white seats are free.</p>
        <ul>
          <li><strong>Prone to motion sickness?</strong> Pick a seat towards the front, where the ride is smoother.</li>
          <li><strong>Want to sleep?</strong> A window seat gives you something to lean on.</li>
          <li><strong>Long legs or frequent stops?</strong> An aisle seat makes it easier to stretch and step out.</li>
          <li><strong>Travelling together?</strong> Seats with the same row number sit side by side.</li>
        </ul>
      </>
    ),
  },
  {
    tag: 'Travel tips', read: '4 min', icon: FiBriefcase, image: 'packing', alt: 'Person packing a suitcase for a trip', credit: ['Surface', 'surface'],
    title: 'What to pack for a long-distance bus trip',
    excerpt: 'A short checklist so you arrive rested, charged and ready to go.',
    body: (
      <>
        <ul>
          <li>Your national ID or passport — operators may check it against your ticket.</li>
          <li>A charged phone with your e-ticket ready, plus a power bank.</li>
          <li>Water and light snacks for the road.</li>
          <li>A light jacket — air-conditioned buses can get cold at night.</li>
          <li>Keep valuables in a small bag on your lap, not in the luggage hold.</li>
        </ul>
        <p>Arrive at the boarding point at least 30 minutes before departure to load luggage and board calmly.</p>
      </>
    ),
  },
  {
    tag: 'Help', read: '2 min', icon: FiRefreshCcw, image: 'cancel', alt: 'Calendar open on a phone screen', credit: ['Behnam Norouzi', 'behy_studio'],
    title: 'Changing or cancelling a booking',
    excerpt: 'Plans change. Here’s how to request a cancellation and what to expect.',
    body: (
      <>
        <p>Open <strong>My trips</strong>, find the booking and tap <strong>Request cancellation</strong>. This sends our team your ticket number so we can process it quickly.</p>
        <p>Whether you get a full or partial refund depends on how close to departure you cancel. See our Refund Policy for the details.</p>
      </>
    ),
  },
  {
    tag: 'Booking', read: '2 min', icon: FiMap, image: 'boarding', alt: 'Traveller walking towards a bus in Nairobi', credit: ['Kyle Kioko', 'kylekioko'],
    title: 'Boarding with your e-ticket',
    excerpt: 'No printing needed. Here’s what happens at the boarding point.',
    body: (
      <>
        <p>Each passenger on your booking has their own QR code with their seat number. At boarding, show the code on your phone to the conductor.</p>
        <p>Turn your screen brightness up so the code scans easily, and keep your ID handy. You can also print the ticket from the ticket page if you prefer paper.</p>
      </>
    ),
  },
  {
    tag: 'Safety', read: '3 min', icon: FiShield, image: 'safety', alt: 'Hand holding a smartphone showing a lock screen', credit: ['Tech Daily', 'techdailyca'],
    title: 'Staying safe when booking online',
    excerpt: 'How to spot scams and keep your M-Pesa and account secure.',
    body: (
      <>
        <ul>
          <li>We will <strong>never</strong> ask for your M-Pesa PIN by phone, SMS or WhatsApp.</li>
          <li>Only enter your PIN on the official Safaricom prompt on your own phone.</li>
          <li>Check the amount on the M-Pesa prompt matches your booking total.</li>
          <li>Use a strong password for your account and don’t share it.</li>
        </ul>
        <p>If something looks suspicious, contact us on {SITE.phone} before paying.</p>
      </>
    ),
  },
];

const coverSrc = (g) => `${process.env.PUBLIC_URL}/images/blog/${g.image}.jpg`;
const unsplash = (path) => `https://unsplash.com${path}?utm_source=movelink&utm_medium=referral`;

const tags = ['All', ...Array.from(new Set(guides.map((g) => g.tag)))];

const Blogs = () => {
  usePageTitle('Travel guides');
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('All');
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => e.key === 'Escape' && setActive(null);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [active]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guides.filter((g) => (tag === 'All' || g.tag === tag) && (!q || g.title.toLowerCase().includes(q) || g.excerpt.toLowerCase().includes(q)));
  }, [search, tag]);

  return (
    <div className="content-page">
      <PageHero eyebrow="Travel guides" title={<>Travel <em>smarter</em> across Kenya.</>} subtitle="Practical tips for booking, paying and boarding — so your trip goes smoothly.">
        <div className="hero-search">
          <FiSearch size={18} />
          <input className="input" placeholder="Search guides…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search guides" />
        </div>
      </PageHero>

      <div className="container-x section" style={{ paddingTop: 48 }}>
        <div className="pill-row">
          {tags.map((t) => <button key={t} className={`pill${tag === t ? ' active' : ''}`} onClick={() => setTag(t)} aria-pressed={tag === t}>{t}</button>)}
        </div>
        {list.length === 0 ? (
          <div className="card">
            <EmptyState icon={<FiSearch size={24} />} title="No guides found" description="Try a different search term."
              action={<button className="btn btn-outline" onClick={() => { setSearch(''); setTag('All'); }}>Clear filters</button>} />
          </div>
        ) : (
          <div className="guides-grid">
            {list.map((g) => {
              const Icon = g.icon;
              return (
                <button className="guide" key={g.title} onClick={() => setActive(g)}>
                  <div className="guide-cover">
                    <img src={coverSrc(g)} alt={g.alt} loading="lazy" decoding="async" width="1200" height="675" />
                    <span className="guide-icon" aria-hidden="true"><Icon /></span>
                  </div>
                  <div className="guide-body">
                    <div className="guide-meta"><span className="badge">{g.tag}</span><span><FiClock size={12} /> {g.read} read</span></div>
                    <h3>{g.title}</h3>
                    <p>{g.excerpt}</p>
                    <span className="guide-more">Read guide <FiArrowRight size={14} /></span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {active && (
        <div className="modal-overlay" onClick={() => setActive(null)}>
          <article className="modal" role="dialog" aria-modal="true" aria-labelledby="guide-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-cover">
              <img src={coverSrc(active)} alt={active.alt} width="1200" height="675" />
              <button className="modal-close" onClick={() => setActive(null)} aria-label="Close guide" autoFocus><FiX size={18} /></button>
            </div>
            <div className="modal-body prose">
              <div className="guide-meta" style={{ marginBottom: 10 }}><span className="badge">{active.tag}</span><span><FiClock size={12} /> {active.read} read</span></div>
              <h2 id="guide-title">{active.title}</h2>
              {active.body}
              <p className="photo-credit">
                Photo by <a href={unsplash(`/@${active.credit[1]}`)} target="_blank" rel="noopener noreferrer">{active.credit[0]}</a> on{' '}
                <a href={unsplash('/')} target="_blank" rel="noopener noreferrer">Unsplash</a>
              </p>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};

export default Blogs;
