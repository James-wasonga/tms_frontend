import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiEye, FiEyeOff } from 'react-icons/fi';
import { Logo } from '../../components/ui';
import './auth.css';

// Full-screen backgrounds. Photographers are credited on /photo-credits.
const PHOTOS = { road: 'mara-road', coach: 'coach' };

export const AuthLayout = ({ title, subtitle, photo = 'road', children, footer }) => {
  const bg = PHOTOS[photo];
  return (
    <div className="auth">
      <picture className="auth-bg">
        <source media="(max-width: 700px)" srcSet={`/images/auth/${bg}-sm.webp`} />
        <img src={`/images/auth/${bg}.webp`} alt="" />
      </picture>

      <div className="auth-top">
        <Logo light />
        <Link to="/" className="btn btn-light btn-sm"><FiArrowLeft size={15} /> Back to site</Link>
      </div>

      <section className="auth-card">
        {title && <h1>{title}</h1>}
        {subtitle && <p className="auth-sub">{subtitle}</p>}
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
      </section>

      <p className="auth-copy">© {new Date().getFullYear()} MoveLink</p>
    </div>
  );
};

export const Field = ({ id, label, icon, hint, error, ...input }) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="input-wrap">
      {icon && <span className="input-icon">{icon}</span>}
      <input id={id} className={`input${icon ? ' has-icon' : ''}${error ? ' is-invalid' : ''}`} aria-invalid={!!error} {...input} />
    </div>
    {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
  </div>
);

export const PasswordField = ({ id, label, icon, hint, ...input }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        {icon && <span className="input-icon">{icon}</span>}
        <input id={id} type={show ? 'text' : 'password'} className={`input has-action${icon ? ' has-icon' : ''}`} {...input} />
        <button type="button" className="input-action" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <FiEyeOff size={16} /> : <FiEye size={16} />}
        </button>
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
};

export const passwordProblem = (pw) => {
  if (!pw || pw.length < 8) return 'Use at least 8 characters for your password.';
  if (!/\d/.test(pw)) return 'Include at least one number in your password.';
  return null;
};
