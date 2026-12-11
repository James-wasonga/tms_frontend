import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiCheck, FiEye, FiShield, FiSmartphone, FiUsers } from 'react-icons/fi';
import { PageHero } from '../../components/ui';
import { SITE } from '../../config/site';
import usePageTitle from '../../hooks/usePageTitle';
import '../content.css';

const values = [
  { icon: <FiShield size={20} />, title: 'Safety first', desc: 'We work with registered operators and show you exactly which bus and seat you’re getting.' },
  { icon: <FiEye size={20} />, title: 'Total transparency', desc: 'The fare you see is the fare you pay. No surprise charges at checkout.' },
  { icon: <FiSmartphone size={20} />, title: 'Mobile-first', desc: 'Designed for the phone in your pocket — fast on any network, paid with M-Pesa.' },
  { icon: <FiUsers size={20} />, title: 'People-first support', desc: 'Real people on the phone and WhatsApp when you need help.' },
];

const About = () => {
  usePageTitle('About us');
  return (
    <div className="content-page">
      <PageHero
        eyebrow={`About ${SITE.name}`}
        title={<>Making intercity travel <em>simple</em> for every Kenyan.</>}
        subtitle="No more queues at the stage, guessing which seats are free, or paper tickets that get lost. Just search, pick a seat, pay and go."
      />

      <section className="section">
        <div className="container-x about-grid">
          <div className="about-copy">
            <span className="eyebrow">Our mission</span>
            <h2>Bus travel deserves a better booking experience.</h2>
            <p>Millions of journeys happen between Kenyan towns every month, yet booking a seat often still means a trip to the stage, cash in hand and hope that a seat is left.</p>
            <p>{SITE.name} brings operators’ schedules and live seat availability online, so passengers can plan with confidence and operators can fill more seats with less effort.</p>
          </div>
          <div className="about-visual">
            {['Live seat availability', 'Secure M-Pesa checkout', 'Instant QR e-tickets', 'All trips in one account'].map((t) => (
              <div className="about-check" key={t}><span><FiCheck size={14} strokeWidth={3} /></span>{t}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container-x">
          <div className="section-head">
            <span className="eyebrow">What we stand for</span>
            <h2>Our principles</h2>
          </div>
          <div className="values-grid">
            {values.map((v) => (
              <div className="value" key={v.title}>
                <span className="value-icon">{v.icon}</span>
                <h3>{v.title}</h3>
                <p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container-x">
          <div className="operator-band">
            <div>
              <h3>Run a bus company?</h3>
              <p>List your departures on {SITE.name} and sell seats online.</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/contact" className="btn btn-primary">Partner with us <FiArrowRight size={16} /></Link>
              <Link to="/owner-login" className="btn btn-outline">Operator sign in</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
