import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiMail, FiSend } from 'react-icons/fi';
import { Spinner } from '../../../components/ui';
import { DataURLS } from '../../../utils/DataURLS';
import { request } from '../../../utils/api';
import usePageTitle from '../../../hooks/usePageTitle';
import { AuthLayout, Field } from '../AuthLayout';

const aside = {
  title: 'Locked out? It happens.',
  text: 'Enter the email you signed up with and we’ll send you a secure link to choose a new password.',
  points: ['Secure, single-use reset link', 'Your bookings stay safe', 'Back on the road in minutes'],
};

const ForgotPassword = () => {
  usePageTitle('Reset password');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    setError('');
    setLoading(true);
    const res = await request(DataURLS.userForgotPassword, { method: 'PUT', body: { email: email.trim() } });
    setLoading(false);
    // Don't reveal whether an account exists; only surface connection problems.
    if (!res.ok && res.status === 0) return setError(res.error);
    setSent(true);
    return undefined;
  };

  if (sent) {
    return (
      <AuthLayout aside={aside}>
        <div className="auth-done">
          <div className="done-icon"><FiSend size={26} /></div>
          <h1>Check your inbox</h1>
          <p>If an account exists for <strong>{email}</strong>, we’ve sent a link to reset your password. It may take a minute to arrive — check your spam folder too.</p>
          <Link to="/login" className="btn btn-primary btn-block">Back to sign in</Link>
          <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => setSent(false)}>Use a different email</button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="We’ll email you a link to reset it."
      aside={aside}
      footer={<>Remembered it? <Link to="/login">Sign in</Link></>}
    >
      {error && <div className="alert alert-error" role="alert"><FiAlertCircle size={16} /> {error}</div>}
      <form onSubmit={submit} noValidate>
        <Field id="email" label="Email" type="email" icon={<FiMail size={16} />} placeholder="you@example.com" autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)} autoFocus />
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? <><Spinner /> Sending link…</> : 'Send reset link'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ForgotPassword;
