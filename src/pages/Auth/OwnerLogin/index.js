import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiInfo, FiLock, FiMail, FiShield } from 'react-icons/fi';
import { UserContext } from '../../../contexts';
import { Spinner } from '../../../components/ui';
import { DataURLS } from '../../../utils/DataURLS';
import { request } from '../../../utils/api';
import { storage } from '../../../utils/storage';
import usePageTitle from '../../../hooks/usePageTitle';
import { AuthLayout, Field, PasswordField } from '../AuthLayout';
import { redirectTarget } from '../LoginPage';

const OwnerLogin = () => {
  usePageTitle('Operator sign in');
  const navigate = useNavigate();
  const location = useLocation();
  const [, setUserData] = useContext(UserContext);
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) return setError('Enter your email address.');
    if (!form.password) return setError('Enter your password.');
    setError('');
    setLoading(true);
    const res = await request(DataURLS.ownerSignIn, { method: 'POST', body: { email: form.email.trim(), password: form.password } });
    setLoading(false);
    if (!res.ok || !res.data?.token) return setError(res.status === 401 ? 'That email and password combination is incorrect.' : res.error || 'Sign in failed.');
    const o = res.data.owner || res.data.user || {};
    const auth = { loggedIn: true, data: { token: res.data.token, user: { _id: o._id, name: o.name, email: o.email, phone: o.phone, role: o.role || 'owner', isVerified: Boolean(o.isVerified) } } };
    storage.setUser(auth);
    setUserData(auth);
    navigate(redirectTarget(location, '/admin'), { replace: true });
    return undefined;
  };

  return (
    <AuthLayout
      title="Operator sign in"
      subtitle="Manage your fleet, routes and departures."
      aside={{
        photo: 'coach',
        title: 'Fill more seats, with less effort.',
        text: 'List departures in minutes and let passengers book and pay online.',
        points: ['Publish buses and schedules', 'Live seat inventory', 'Payments via M-Pesa'],
      }}
      footer={<>New operator? <Link to="/owner-register">Apply for an account</Link><br />Travelling? <Link to="/login">Passenger sign in</Link></>}
    >
      <span className="badge badge-dark auth-badge"><FiShield size={12} /> Operators & admins only</span>
      {location.state?.notice && <div className="alert alert-info"><FiInfo size={16} /> {location.state.notice}</div>}
      {error && <div className="alert alert-error" role="alert"><FiAlertCircle size={16} /> {error}</div>}
      <form onSubmit={submit} noValidate>
        <Field id="op-email" label="Work email" type="email" icon={<FiMail size={16} />} placeholder="you@company.co.ke" autoComplete="username" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} autoFocus />
        <PasswordField id="op-password" label="Password" icon={<FiLock size={16} />} autoComplete="current-password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button type="submit" className="btn btn-dark btn-lg btn-block" disabled={loading} style={{ marginTop: 8 }}>
          {loading ? <><Spinner /> Signing in…</> : 'Sign in to console'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default OwnerLogin;
