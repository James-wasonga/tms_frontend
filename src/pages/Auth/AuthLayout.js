import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiEye, FiEyeOff } from 'react-icons/fi';
import { Logo } from '../../components/ui';
import './auth.css';

// Panel photos (Unsplash licence); the photographer is credited on the panel.
const PHOTOS = {
  traveller: { src: '/images/auth/traveller.webp', by: 'Kyle Kioko', handle: 'kylekioko' },
  coach: { src: '/images/auth/coach.webp', by: 'Speedy Sandy', handle: 'fiftymm' },
};

export const AuthLayout = ({ title, subtitle, aside, children, footer }) => {
  const photo = PHOTOS[aside?.photo] || PHOTOS.traveller;
  return (
    <div className="auth">
      <aside className="auth-aside">
        <div className="auth-aside-photo" aria-hidden="true"><img src={photo.src} alt="" /></div>
        <Logo light />
        <div className="auth-aside-body">
          <h2>{aside?.title}</h2>
          <p>{aside?.text}</p>
          {aside?.points && (
            <ul>
              {aside.points.map((p) => <li key={p}><span><FiCheck size={13} strokeWidth={3} /></span>{p}</li>)}
            </ul>
          )}
        </div>
        <p className="auth-aside-foot">
          <span>© {new Date().getFullYear()} MoveLink</span>
          <span>Photo: <a href={`https://unsplash.com/@${photo.handle}?utm_source=movelink&utm_medium=referral`} target="_blank" rel="noopener noreferrer">{photo.by}</a> / Unsplash</span>
        </p>
      </aside>

      <section className="auth-main">
        <div className="auth-top">
          <span className="auth-mobile-logo"><Logo /></span>
          <Link to="/" className="btn btn-ghost btn-sm"><FiArrowLeft size={15} /> Back to site</Link>
        </div>
        <div className="auth-form-wrap">
          <h1>{title}</h1>
          {subtitle && <p className="auth-sub">{subtitle}</p>}
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
        </div>
      </section>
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
