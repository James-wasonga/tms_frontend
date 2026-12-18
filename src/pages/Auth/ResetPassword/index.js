import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiAlertCircle, FiLock } from 'react-icons/fi';
import { Spinner } from '../../../components/ui';
import { DataURLS } from '../../../utils/DataURLS';
import { request } from '../../../utils/api';
import usePageTitle from '../../../hooks/usePageTitle';
import { AuthLayout, PasswordField, passwordProblem } from '../AuthLayout';

// Landing page for the emailed link: {CLIENT_URL}/reset-password/:token, or /owner-reset-password/:token for operators
const ResetPassword = ({ operator = false }) => {
  usePageTitle('Choose a new password');
  const { token } = useParams();
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const problem = passwordProblem(pw);
    if (problem) return setError(problem);
    if (pw !== confirm) return setError('The passwords don’t match.');
    setError('');
    setLoading(true);
    const res = await request(operator ? DataURLS.ownerResetPassword : DataURLS.userResetPassword, { method: 'PUT', body: { resetPasswordLink: token, newPassword: pw } });
    setLoading(false);
    if (!res.ok) return setError(res.status === 401 ? 'This reset link is invalid or has already been used. Request a new one.' : res.error);
    navigate(operator ? '/owner-login' : '/login', { replace: true, state: { notice: 'Password updated. Sign in with your new password.' } });
    return undefined;
  };

  return (
    <AuthLayout
      photo={operator ? 'coach' : 'road'}
      title="Choose a new password"
      subtitle="Make it something you haven’t used before."
      footer={<><Link to={operator ? '/owner-forgot-password' : '/forgot-password'}>Request a new link</Link></>}
    >
      {error && <div className="alert alert-error" role="alert"><FiAlertCircle size={16} /> {error}</div>}
      <form onSubmit={submit} noValidate>
        <PasswordField id="new-pw" label="New password" icon={<FiLock size={16} />} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)}
          hint="Use 8+ characters including a number." autoFocus />
        <PasswordField id="confirm-pw" label="Confirm new password" icon={<FiLock size={16} />} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? <><Spinner /> Saving…</> : 'Update password'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;
