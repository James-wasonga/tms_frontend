import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiLock, FiMail, FiPhone, FiUser } from 'react-icons/fi';
import { UserContext } from '../../../contexts';
import { Spinner } from '../../../components/ui';
import { DataURLS } from '../../../utils/DataURLS';
import { request } from '../../../utils/api';
import { storage } from '../../../utils/storage';
import usePageTitle from '../../../hooks/usePageTitle';
import { AuthLayout, Field, PasswordField, passwordProblem } from '../AuthLayout';
import { redirectTarget } from '../LoginPage';
import { normalisePhone } from '../../Payment/payment_methods/MPesaPayment';

const RegisterPage = () => {
  usePageTitle('Create account');
  const navigate = useNavigate();
  const location = useLocation();
  const [, setUserData] = useContext(UserContext);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    if (form.name.trim().length < 2) return 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Enter a valid email address.';
    if (form.phone && !normalisePhone(form.phone)) return 'Enter a valid Kenyan mobile number, e.g. 0712 345 678.';
    const pw = passwordProblem(form.password);
    if (pw) return pw;
    if (!agreed) return 'Please accept the Terms and Privacy Policy to continue.';
    return null;
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setError('');
    setLoading(true);
    const res = await request(DataURLS.userSignUp, {
      method: 'POST',
      body: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password },
    });
    setLoading(false);
    if (!res.ok) return setError(res.error);

    if (res.data?.token) {
      const u = res.data.user || {};
      const auth = { loggedIn: true, data: { token: res.data.token, user: { _id: u._id, name: u.name, email: u.email, phone: u.phone, address: u.address } } };
      storage.setUser(auth);
      setUserData(auth);
      navigate(redirectTarget(location), { replace: true });
    } else {
      navigate('/login', { replace: true, state: { ...location.state, notice: 'Account created. Please sign in.' } });
    }
    return undefined;
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It’s free and takes less than a minute."
      aside={{
        title: 'Travel smarter across Kenya.',
        text: 'Create an account to book seats in seconds and keep every ticket on your phone.',
        points: ['Free to join — no card needed', 'Book in under two minutes', 'Your data stays private'],
      }}
      footer={<>Already have an account? <Link to="/login" state={location.state}>Sign in</Link></>}
    >
      {error && <div className="alert alert-error" role="alert"><FiAlertCircle size={16} /> {error}</div>}
      <form onSubmit={submit} noValidate>
        <Field id="name" label="Full name" icon={<FiUser size={16} />} placeholder="Jane Wanjiku" autoComplete="name" value={form.name} onChange={set('name')} autoFocus />
        <Field id="email" label="Email" type="email" icon={<FiMail size={16} />} placeholder="you@example.com" autoComplete="email" value={form.email} onChange={set('email')} />
        <Field id="phone" label={<>Phone number <span className="opt">(for M-Pesa)</span></>} type="tel" inputMode="tel" icon={<FiPhone size={16} />} placeholder="0712 345 678" autoComplete="tel" value={form.phone} onChange={set('phone')} />
        <PasswordField id="password" label="Password" icon={<FiLock size={16} />} placeholder="At least 8 characters" autoComplete="new-password" value={form.password} onChange={set('password')}
          hint="Use 8+ characters including a number." />
        <label className="checkbox auth-terms">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>I agree to the <Link to="/terms" target="_blank">Terms of Service</Link> and <Link to="/privacy" target="_blank">Privacy Policy</Link>.</span>
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? <><Spinner /> Creating account…</> : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;
