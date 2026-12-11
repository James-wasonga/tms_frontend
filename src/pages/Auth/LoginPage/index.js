import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiInfo, FiLock, FiMail } from 'react-icons/fi';
import { UserContext } from '../../../contexts';
import { Spinner } from '../../../components/ui';
import { DataURLS } from '../../../utils/DataURLS';
import { request } from '../../../utils/api';
import { storage } from '../../../utils/storage';
import usePageTitle from '../../../hooks/usePageTitle';
import { AuthLayout, Field, PasswordField } from '../AuthLayout';

export const redirectTarget = (location, fallback = '/') => {
  const from = location.state?.from;
  return from?.pathname ? `${from.pathname}${from.search || ''}` : fallback;
};

const LoginPage = () => {
  usePageTitle('Sign in');
  const navigate = useNavigate();
  const location = useLocation();
  const [, setUserData] = useContext(UserContext);
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const continuingBooking = location.state?.from?.pathname?.startsWith('/pay') || location.state?.from?.pathname === '/payment-gateway';
  const notice = location.state?.notice || (continuingBooking ? 'Sign in to finish your booking — your seats are saved.' : '');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) return setError('Enter your email address.');
    if (!form.password) return setError('Enter your password.');
    setError('');
    setLoading(true);
    const res = await request(DataURLS.userSignIn, { method: 'POST', body: { email: form.email.trim(), password: form.password } });
    setLoading(false);
    if (!res.ok || !res.data?.token) return setError(res.ok ? 'Sign in failed. Please try again.' : res.status === 401 ? 'That email and password combination is incorrect.' : res.error);
    const auth = { loggedIn: true, data: { token: res.data.token, user: res.data.user || {} } };
    storage.setUser(auth);
    setUserData(auth);
    navigate(redirectTarget(location), { replace: true });
    return undefined;
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to book seats and manage your trips."
      aside={{
        title: 'Your seat is waiting.',
        text: 'Pick up right where you left off — your bookings and e-tickets are all in one place.',
        points: ['Instant e-tickets with QR codes', 'Pay safely with M-Pesa', 'All your trips in one place'],
      }}
      footer={<>New to MoveLink? <Link to="/register" state={location.state}>Create an account</Link></>}
    >
      {notice && <div className="alert alert-info"><FiInfo size={16} /> {notice}</div>}
      {error && <div className="alert alert-error" role="alert"><FiAlertCircle size={16} /> {error}</div>}
      <form onSubmit={submit} noValidate>
        <Field id="email" label="Email" type="email" icon={<FiMail size={16} />} placeholder="you@example.com" autoComplete="email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} autoFocus />
        <PasswordField id="password" label="Password" icon={<FiLock size={16} />} placeholder="Your password" autoComplete="current-password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <div className="auth-row">
          <span />
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? <><Spinner /> Signing in…</> : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
