import React, { useState } from 'react';
import { FiAlertCircle, FiMail, FiMessageCircle, FiPhone, FiSend } from 'react-icons/fi';
import { PageHero } from '../../components/ui';
import { SITE } from '../../config/site';
import usePageTitle from '../../hooks/usePageTitle';
import '../content.css';

const TOPICS = ['Booking issue', 'Payment problem', 'Refund or cancellation', 'Operator partnership', 'Feedback', 'Other'];

const Contact = () => {
  usePageTitle('Contact us');
  const [form, setForm] = useState({ name: '', email: '', phone: '', topic: TOPICS[0], ticket: '', message: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // There is no messaging endpoint yet, so the form opens the user's email app
  // with everything pre-filled instead of pretending to send.
  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Please tell us your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Please enter a valid email so we can reply.');
    if (form.message.trim().length < 10) return setError('Please add a few more details to your message.');
    setError('');
    const body = [
      form.message.trim(), '', '—',
      `Name: ${form.name.trim()}`, `Email: ${form.email.trim()}`,
      form.phone && `Phone: ${form.phone.trim()}`, form.ticket && `Ticket: ${form.ticket.trim()}`,
    ].filter(Boolean).join('\n');
    window.location.href = `${SITE.emailHref}?subject=${encodeURIComponent(`[${form.topic}] ${form.name.trim()}`)}&body=${encodeURIComponent(body)}`;
    return undefined;
  };

  return (
    <div className="content-page">
      <PageHero eyebrow="Contact" title={<>We’re here to <em>help.</em></>} subtitle="Questions about a booking, a payment or partnering with us? Reach out any way you like." />

      <div className="container-x section" style={{ paddingTop: 48 }}>
        <div className="contact-grid">
          <a className="card contact-card" href={SITE.phoneHref}>
            <span className="ci"><FiPhone size={20} /></span>
            <h3>Call us</h3><p>Fastest for urgent booking issues.</p><strong>{SITE.phone}</strong>
          </a>
          <a className="card contact-card" href={SITE.whatsappHref} target="_blank" rel="noreferrer">
            <span className="ci"><FiMessageCircle size={20} /></span>
            <h3>WhatsApp</h3><p>Send us a message any time.</p><strong>Chat with support</strong>
          </a>
          <a className="card contact-card" href={SITE.emailHref}>
            <span className="ci"><FiMail size={20} /></span>
            <h3>Email</h3><p>We reply within one business day.</p><strong>{SITE.email}</strong>
          </a>
        </div>

        <div className="contact-layout">
          <form className="card contact-form" onSubmit={submit} noValidate>
            <h2>Send us a message</h2>
            <p>Fill this in and we’ll open your email app with everything ready to send.</p>
            {error && <div className="alert alert-error" role="alert"><FiAlertCircle size={16} /> {error}</div>}
            <div className="two-col">
              <div className="field"><label htmlFor="c-name">Your name</label><input id="c-name" className="input" value={form.name} onChange={set('name')} autoComplete="name" /></div>
              <div className="field"><label htmlFor="c-email">Email</label><input id="c-email" type="email" className="input" value={form.email} onChange={set('email')} autoComplete="email" /></div>
              <div className="field"><label htmlFor="c-phone">Phone <span className="opt">(optional)</span></label><input id="c-phone" type="tel" className="input" value={form.phone} onChange={set('phone')} autoComplete="tel" /></div>
              <div className="field"><label htmlFor="c-ticket">Ticket number <span className="opt">(optional)</span></label><input id="c-ticket" className="input" placeholder="ML-XXXXXXXX" value={form.ticket} onChange={set('ticket')} /></div>
            </div>
            <div className="field">
              <label htmlFor="c-topic">Topic</label>
              <select id="c-topic" className="select" value={form.topic} onChange={set('topic')}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="c-msg">Message</label><textarea id="c-msg" className="textarea" rows={5} value={form.message} onChange={set('message')} placeholder="How can we help?" /></div>
            <button type="submit" className="btn btn-primary btn-lg"><FiSend size={16} /> Continue in email</button>
          </form>

          <aside className="card hours">
            <h3>Support hours</h3>
            <dl>
              <div><dt>Monday – Friday</dt><dd>6:00 am – 10:00 pm</dd></div>
              <div><dt>Saturday – Sunday</dt><dd>7:00 am – 9:00 pm</dd></div>
              <div><dt>Public holidays</dt><dd>8:00 am – 6:00 pm</dd></div>
            </dl>
            <hr style={{ border: 0, borderTop: '1px solid var(--ink-100)', margin: '20px 0' }} />
            <h3>Office</h3>
            <p style={{ color: 'var(--ink-600)', margin: 0 }}>{SITE.address}</p>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Contact;
