import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiArrowRight, FiSearch, FiGrid, FiSmartphone, FiShield, FiClock, FiMapPin,
  FiWifi, FiZap, FiHeadphones, FiCheckCircle, FiNavigation,
} from 'react-icons/fi';
import { FaTicket } from 'react-icons/fa6';
import SearchForm from '../../components/SearchForm';
import { useToast } from '../../components/ui';
import usePageTitle from '../../hooks/usePageTitle';
import useLocations from '../../hooks/useLocations';
import { SITE } from '../../config/site';
import './index.css';

const POPULAR_ROUTES = [
  ['Nairobi', 'Mombasa'], ['Nairobi', 'Kisumu'], ['Nairobi', 'Eldoret'],
  ['Mombasa', 'Nairobi'], ['Nairobi', 'Nakuru'], ['Kisumu', 'Nairobi'],
  ['Nairobi', 'Malindi'], ['Nairobi', 'Kakamega'],
];

const steps = [
  { icon: <FiSearch size={20} />, title: 'Search your route', desc: 'Pick where you’re leaving from, where you’re going and when. We list every available departure.' },
  { icon: <FiGrid size={20} />, title: 'Choose your seat', desc: 'See the live seat map, pick window or aisle, and add passenger names for each seat.' },
  { icon: <FiSmartphone size={20} />, title: 'Pay with M-Pesa', desc: 'Approve the STK prompt on your phone. Your e-ticket with a QR code appears instantly.' },
];

const features = [
  { icon: <FiZap size={20} />, title: 'Instant e-tickets', desc: 'No queues at the stage. Show the QR code on your phone when boarding.' },
  { icon: <FiShield size={20} />, title: 'Secure checkout', desc: 'Payments go through Safaricom M-Pesa. We never see your PIN.' },
  { icon: <FiGrid size={20} />, title: 'Live seat maps', desc: 'Booked seats update in real time, so the seat you pick is yours.' },
  { icon: <FiClock size={20} />, title: 'Book 24/7', desc: 'Plan ahead or book last minute, from anywhere, at any hour.' },
  { icon: <FiWifi size={20} />, title: 'Know the amenities', desc: 'WiFi, charging, AC — see what each bus offers before you book.' },
  { icon: <FiHeadphones size={20} />, title: 'Real human support', desc: `Call or WhatsApp us on ${SITE.phone} if anything goes wrong.` },
];

const Home = () => {
  usePageTitle();
  const navigate = useNavigate();
  const toast = useToast();
  const { list: locations } = useLocations();

  const routes = POPULAR_ROUTES.filter(
    ([a, b]) => !locations.length || (locations.includes(a) && locations.includes(b))
  ).slice(0, 6);

  const goSearch = ({ from, to, date }) => navigate(`/search/${encodeURIComponent(from)}/${encodeURIComponent(to)}/${date.getTime()}`);

  return (
    <div className="home">
      {/* HERO */}
      <section className="home-hero">
        <div className="hero-bg" aria-hidden="true">
          <picture>
            <source media="(max-width: 700px)" srcSet="/images/hero/highway-sm.webp" />
            <img src="/images/hero/highway.webp" alt="" />
          </picture>
        </div>
        <div className="container-x hero-inner">
          <div className="hero-copy">
            <span className="hero-pill"><span className="pulse" /> Live seat availability across Kenya</span>
            <h1>
              Intercity travel,<br />
              <span className="grad">booked in seconds.</span>
            </h1>
            <p className="hero-sub">
              Compare buses, pick your exact seat and pay with M-Pesa. Your e-ticket lands on your phone instantly — no queues, no paper.
            </p>
            <ul className="hero-points">
              <li><FiCheckCircle size={16} /> No hidden booking fees</li>
              <li><FiCheckCircle size={16} /> Pay securely via M-Pesa</li>
              <li><FiCheckCircle size={16} /> QR e-ticket for boarding</li>
            </ul>
          </div>

          <div className="hero-card fade-up">
            <div className="hero-card-head">
              <h2>Where to next?</h2>
              <p>Find available buses on your route.</p>
            </div>
            <SearchForm onSubmit={goSearch} onError={toast.error} />
          </div>
        </div>
        <p className="hero-credit">
          Photo: <a href="https://commons.wikimedia.org/wiki/File:Highway_kenya.jpg" target="_blank" rel="noopener noreferrer">Mikenjau</a>{' / '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>
        </p>
      </section>

      {/* POPULAR ROUTES */}
      {routes.length > 0 && (
        <section className="section routes-section">
          <div className="container-x">
            <div className="routes-head">
              <div className="section-head">
                <span className="eyebrow">Popular routes</span>
                <h2>Where Kenya is travelling</h2>
              </div>
              <Link to="/tickets" className="btn btn-outline">View all buses <FiArrowRight size={16} /></Link>
            </div>
            <div className="routes-grid">
              {routes.map(([a, b]) => (
                <Link
                  key={`${a}-${b}`}
                  className="route-card"
                  to={`/search/${encodeURIComponent(a)}/${encodeURIComponent(b)}/${new Date().setHours(0, 0, 0, 0)}`}
                >
                  <div className="route-ends">
                    <span><FiNavigation size={13} /> {a}</span>
                    <span className="route-line" aria-hidden="true" />
                    <span><FiMapPin size={13} /> {b}</span>
                  </div>
                  <span className="route-go" aria-hidden="true"><FiArrowRight size={16} /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section className="section how-section" id="how-it-works">
        <div className="container-x">
          <div className="section-head center">
            <span className="eyebrow">How it works</span>
            <h2>From search to seat in three steps</h2>
            <p>The whole booking takes about two minutes.</p>
          </div>
          <ol className="steps">
            {steps.map((s, i) => (
              <li className="step" key={s.title}>
                <div className="step-top">
                  <span className="step-icon">{s.icon}</span>
                  <span className="step-num">0{i + 1}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section features-section">
        <div className="container-x features-inner">
          <div className="features-intro">
            <span className="eyebrow eyebrow-light">Why {SITE.name}</span>
            <h2>Built for the way Kenya travels.</h2>
            <p>Everything you need to get on the right bus, in the right seat, without the stress of the stage.</p>
            <Link to="/tickets" className="btn btn-primary btn-lg">Start booking <FiArrowRight size={18} /></Link>
          </div>
          <div className="features-grid">
            {features.map((f) => (
              <div className="feature" key={f.title}>
                <span className="feature-icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TICKET PREVIEW */}
      <section className="section preview-section">
        <div className="container-x preview-inner">
          <div className="preview-copy">
            <span className="eyebrow">Your e-ticket</span>
            <h2>Everything the conductor needs, on your phone.</h2>
            <p>Each passenger gets their own QR code with seat number and trip details. Find all your tickets any time under <strong>My trips</strong>.</p>
            <div className="preview-actions">
              <Link to="/tickets" className="btn btn-dark">Book a trip</Link>
              <Link to="/faqs" className="btn btn-ghost">Read the FAQs <FiArrowRight size={16} /></Link>
            </div>
          </div>
          <div className="mock-ticket" aria-hidden="true">
            <div className="mt-head">
              <FaTicket size={16} /> <span>E-ticket</span>
              <span className="badge badge-brand">Confirmed</span>
            </div>
            <div className="mt-route">
              <div><small>From</small><strong>Nairobi</strong></div>
              <span className="mt-bus" />
              <div className="right"><small>To</small><strong>Mombasa</strong></div>
            </div>
            <div className="mt-meta">
              <div><small>Date</small><strong>Fri, 12 Dec</strong></div>
              <div><small>Departs</small><strong>08:30 AM</strong></div>
              <div><small>Seat</small><strong>14</strong></div>
            </div>
            <div className="mt-perf" />
            <div className="mt-qr">
              {Array.from({ length: 49 }).map((_, i) => (
                <span key={i} className={(i * 7 + (i % 5)) % 3 === 0 || [0, 1, 7, 8, 5, 6, 12, 13, 35, 36, 42, 43].includes(i) ? 'on' : ''} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
