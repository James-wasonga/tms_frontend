import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiCreditCard, FiLock, FiMail, FiPhone, FiUser } from 'react-icons/fi';
import { Spinner } from '../../../components/ui';
import { DataURLS } from '../../../utils/DataURLS';
import { request } from '../../../utils/api';
import usePageTitle from '../../../hooks/usePageTitle';
import { AuthLayout, Field, PasswordField, passwordProblem } from '../AuthLayout';
import { normalisePhone } from '../../Payment/payment_methods/MPesaPayment';

// Bus companies apply for an operator account; an admin approves it before
// they can publish departures.
const OwnerRegister = () => {
  usePageTitle('Become an operator');
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', citizenshipNumber: '', password: '' });
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    if (form.name.trim().length < 2) return 'Enter your company or full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Enter a valid email address.';
    if (!normalisePhone(form.phone)) return 'Enter a valid Kenyan phone number, e.g. 0712 345 678.';
    if (form.citizenshipNumber.trim().length < 5) return 'Enter your national ID or company registration number.';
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
    const res = await request(DataURLS.ownerSignUp, {
      method: 'POST',
      body: {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        citizenshipNumber: form.citizenshipNumber.trim(),
        password: form.password,
      },
    });
    setLoading(false);
    if (!res.ok) return setError(res.error);
    navigate('/owner-login', {
      replace: true,
      state: { notice: 'Application received. Sign in to set up your account; you can publish departures once an admin approves it.' },
    });
    return undefined;
  };

  return (
    <AuthLayout
      title="Become an operator"
      subtitle="Sell seats on your buses through MoveLink."
      aside={{
        photo: 'coach',
        title: 'Reach passengers across Kenya.',
        text: 'Apply in a minute. Our team checks every operator before their buses go live, so passengers can book with confidence.',
        points: ['Publish departures and fares', 'Live seat map and passenger lists', 'M-Pesa payments and counter sales'],
      }}
      footer={<>Already an operator? <Link to="/owner-login">Sign in</Link></>}
    >
      {error && <div className="alert alert-error" role="alert"><FiAlertCircle size={16} /> {error}</div>}
      <form onSubmit={submit} noValidate>
        <Field id="op-name" label="Company or full name" icon={<FiUser size={16} />} placeholder="Coastline Shuttles Ltd" autoComplete="organization" value={form.name} onChange={set('name')} maxLength={60} autoFocus />
        <Field id="op-email" label="Work email" type="email" icon={<FiMail size={16} />} placeholder="bookings@company.co.ke" autoComplete="email" value={form.email} onChange={set('email')} />
        <Field id="op-phone" label="Phone number" type="tel" inputMode="tel" icon={<FiPhone size={16} />} placeholder="0712 345 678" autoComplete="tel" value={form.phone} onChange={set('phone')} />
        <Field id="op-id" label="National ID or company registration no." icon={<FiCreditCard size={16} />} placeholder="e.g. PVT-ABC1234" value={form.citizenshipNumber} onChange={set('citizenshipNumber')} maxLength={40} />
        <PasswordField id="op-password" label="Password" icon={<FiLock size={16} />} placeholder="At least 8 characters" autoComplete="new-password" value={form.password} onChange={set('password')}
          hint="Use 8+ characters including a number." />
        <label className="checkbox auth-terms">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>I agree to the <Link to="/terms" target="_blank">Terms of Service</Link> and <Link to="/privacy" target="_blank">Privacy Policy</Link>.</span>
        </label>
        <button type="submit" className="btn btn-dark btn-lg btn-block" disabled={loading}>
          {loading ? <><Spinner /> Sending application…</> : 'Apply for an operator account'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default OwnerRegister;
