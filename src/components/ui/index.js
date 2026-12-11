import React from 'react';
import { Link } from 'react-router-dom';
import { FiCheck } from 'react-icons/fi';
import { FaBus } from 'react-icons/fa';
import { SITE } from '../../config/site';
import './ui.css';

export { ToastProvider, useToast } from './Toast';

export const Logo = ({ to = '/', light = false, onClick }) => (
  <Link to={to} className={`brand-logo${light ? ' is-light' : ''}`} onClick={onClick} aria-label={`${SITE.name} home`}>
    <span className="brand-mark"><FaBus size={15} /></span>
    <span className="brand-word">Move<span>Link</span></span>
  </Link>
);

export const Spinner = ({ large = false, label }) => (
  <span className={`spinner${large ? ' spinner-lg' : ''}`} role="status" aria-label={label || 'Loading'} />
);

export const EmptyState = ({ icon, title, description, action, tone = 'neutral' }) => (
  <div className={`empty-state tone-${tone}`}>
    {icon && <div className="empty-icon">{icon}</div>}
    {title && <h3>{title}</h3>}
    {description && <p>{description}</p>}
    {action && <div className="empty-actions">{action}</div>}
  </div>
);

export const PageHero = ({ eyebrow, title, subtitle, children, compact = false }) => (
  <section className={`page-hero${compact ? ' is-compact' : ''}`}>
    <div className="page-hero-glow" aria-hidden="true" />
    <div className="container-x page-hero-inner">
      {eyebrow && <span className="eyebrow eyebrow-light">{eyebrow}</span>}
      {title && <h1>{title}</h1>}
      {subtitle && <p className="page-hero-sub">{subtitle}</p>}
      {children}
    </div>
  </section>
);

const STEPS = ['Search', 'Seats', 'Payment', 'Ticket'];

export const BookingSteps = ({ current = 0 }) => (
  <ol className="booking-steps" aria-label="Booking progress">
    {STEPS.map((label, i) => {
      const state = i < current ? 'done' : i === current ? 'current' : 'todo';
      return (
        <li key={label} className={`bs-step is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
          <span className="bs-dot">{state === 'done' ? <FiCheck size={13} strokeWidth={3} /> : i + 1}</span>
          <span className="bs-label">{label}</span>
        </li>
      );
    })}
  </ol>
);
