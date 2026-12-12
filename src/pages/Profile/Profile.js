import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiAlertCircle, FiCalendar, FiEye, FiEyeOff, FiLock, FiLogOut, FiMail, FiPhone, FiRefreshCw, FiUser, FiArrowRight, FiHelpCircle } from 'react-icons/fi';
import { FaTicket } from 'react-icons/fa6';
import { UserContext } from '../../contexts';
import { EmptyState, Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { request } from '../../utils/api';
import { formatDate, formatKES, seatLabels, toDate } from '../../utils/format';
import { storage } from '../../utils/storage';
import { SITE } from '../../config/site';
import usePageTitle from '../../hooks/usePageTitle';
import { ticketNumber } from '../Ticket';
import { passwordProblem } from '../Auth/AuthLayout';
import './profile.css';

const TABS = [
  { id: 'trips', label: 'My trips', icon: <FaTicket size={15} /> },
  { id: 'account', label: 'Account details', icon: <FiUser size={15} /> },
  { id: 'security', label: 'Password', icon: <FiLock size={15} /> },
];

const Profile = () => {
  const [userData, setUserData] = useContext(UserContext);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'trips';
  usePageTitle(TABS.find((t) => t.id === tab)?.label);

  const token = userData?.data?.token;
  const user = userData?.data?.user || {};

  const logout = useCallback((notice) => {
    storage.clearUser();
    setUserData({ loggedIn: false, data: {} });
    navigate('/login', { state: notice ? { notice } : undefined });
  }, [navigate, setUserData]);
  const onUnauthorized = useCallback(() => logout('Your session has expired. Please sign in again.'), [logout]);

  return (
    <div className="profile-page">
      <section className="profile-hero">
        <div className="container-x profile-hero-inner">
          <span className="avatar xl">{user.name?.[0]?.toUpperCase() || <FiUser />}</span>
          <div className="profile-id">
            <h1>{user.name || 'Your account'}</h1>
            <p>
              {user.email && <span><FiMail size={13} /> {user.email}</span>}
              {user.phone && <span><FiPhone size={13} /> {user.phone}</span>}
            </p>
          </div>
          <button className="btn btn-light btn-sm profile-logout" onClick={() => logout()}><FiLogOut size={15} /> Sign out</button>
        </div>
      </section>

      <div className="container-x profile-body">
        <nav className="profile-tabs" aria-label="Account sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`ptab${tab === t.id ? ' active' : ''}`}
              onClick={() => setParams(t.id === 'trips' ? {} : { tab: t.id })}
              aria-current={tab === t.id ? 'page' : undefined}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </nav>

        <div className="profile-panel">
          {tab === 'trips' && <Trips token={token} onUnauthorized={onUnauthorized} />}
          {tab === 'account' && <EditProfile user={user} token={token} userData={userData} setUserData={setUserData} />}
          {tab === 'security' && <ChangePassword token={token} />}
        </div>
      </div>
    </div>
  );
};

/* ── Trips ─────────────────────────────────────────────── */
// Builds the ticket shown on the ticket page from a booking returned by the
// server, filling gaps from the copy saved on this device at checkout.
const toTicket = (b, extra = {}) => {
  const seats = Array.isArray(b.seats) && b.seats.length ? b.seats : null;
  const fromServer = Array.isArray(b.passengersInfo) && b.passengersInfo.length
    ? b.passengersInfo.map((p) => ({ seat: Number(p.seat) + 1, name: p.name || '', id: p.idNumber || '' }))
    : null;
  const seatsInfo = fromServer || extra.seatsInfo
    || (seats ? seats.map((s) => ({ seat: s + 1, name: '', id: '' })) : seatLabels(b.seatNumber).map((s) => ({ seat: s, name: '', id: '' })));
  const total = Number(b.amount || b.price || extra.total || 0);
  return {
    ...extra,
    id: b._id || b.id || extra.id,
    reference: b.paymentRef || extra.reference,
    receipt: b.mpesaReceipt,
    createdAt: b.createdAt || extra.createdAt,
    pickupPoint: b.from || extra.pickupPoint || b.boardingPoints || '',
    destination: b.to || extra.destination || '',
    date: b.travelDate || extra.date || b.bus?.journeyDate,
    bus: b.busName || b.bus?.name || extra.bus || '',
    departureTime: b.departureTime || b.bus?.departure_time || extra.departureTime || '',
    fare: Number(b.bus?.fare || extra.fare || (seatsInfo.length ? total / seatsInfo.length : 0)),
    total,
    seatsInfo,
    bookedBy: extra.bookedBy || seatsInfo[0]?.name || '',
    paymentType: 'M-Pesa',
  };
};

const Trips = ({ token, onUnauthorized }) => {
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: '', list: [] });

  const load = useCallback(async (silent = false) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: '' }));
    const res = await request(DataURLS.userBookings, { token });
    if (res.status === 401) { onUnauthorized(); return; }
    if (res.ok) {
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setState({ loading: false, error: '', list });
    } else {
      setState((s) => ({ ...s, loading: false, error: res.error }));
    }
  }, [token, onUnauthorized]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onFocus = () => load(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  const trips = useMemo(() => {
    const local = storage.getTrips();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return state.list
      .map((b) => {
        const id = b._id || b.id;
        const extra = local[id] || {};
        const date = toDate(b.travelDate || extra.date || b.date || b.bus?.journeyDate);
        const ticket = toTicket(b, extra);
        return {
          id,
          raw: b,
          ticket,
          from: ticket.pickupPoint,
          to: ticket.destination,
          bus: ticket.bus,
          date,
          createdAt: toDate(b.createdAt),
          seats: ticket.seatsInfo.map((s) => s.seat),
          amount: ticket.total,
          upcoming: date ? date >= today : true,
        };
      })
      .sort((a, c) => (c.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }, [state.list]);

  const upcoming = trips.filter((t) => t.upcoming);
  const past = trips.filter((t) => !t.upcoming);

  const openTicket = (t) => navigate('/ticket-confirmation', { state: { booking: t.ticket } });

  const cancelHref = (t) =>
    `${SITE.emailHref}?subject=${encodeURIComponent(`Cancellation request ${ticketNumber(t.id)}`)}&body=${encodeURIComponent(
      `Hello ${SITE.name} team,\n\nI would like to cancel booking ${ticketNumber(t.id)} (${t.from}${t.to ? ` to ${t.to}` : ''}, seat ${t.seats.join(', ')}).\n\nThank you.`
    )}`;

  const card = (t) => (
    <article className={`trip${t.upcoming ? '' : ' is-past'}`} key={t.id}>
      <div className="trip-date">
        {t.date ? (
          <>
            <span className="td-mon">{t.date.toLocaleDateString('en-KE', { month: 'short' })}</span>
            <span className="td-day">{t.date.getDate()}</span>
          </>
        ) : <FaTicket size={18} />}
      </div>
      <div className="trip-info">
        <h3>{t.from || 'Trip'}{t.to && <> <FiArrowRight size={15} className="trip-arrow" /> {t.to}</>}</h3>
        <p>
          {t.bus && <span>{t.bus}</span>}
          {t.seats.length > 0 && <span>Seat {t.seats.join(', ')}</span>}
          {t.date
            ? <span><FiCalendar size={12} /> {formatDate(t.date)}</span>
            : t.createdAt && <span>Booked {formatDate(t.createdAt)}</span>}
        </p>
        <span className="trip-ref">{ticketNumber(t.id)}</span>
      </div>
      <div className="trip-side">
        <strong>{formatKES(t.amount)}</strong>
        <span className={`badge ${t.upcoming ? 'badge-brand' : ''}`}>{t.upcoming ? 'Upcoming' : 'Completed'}</span>
        <div className="trip-actions">
          {t.ticket.seatsInfo.length > 0 && <button className="btn btn-outline btn-sm" onClick={() => openTicket(t)}>View ticket</button>}
          {t.upcoming && <a className="btn btn-ghost btn-sm" href={cancelHref(t)}>Request cancellation</a>}
        </div>
      </div>
    </article>
  );

  return (
    <div>
      <div className="panel-head">
        <div>
          <h2>My trips</h2>
          <p>{trips.length ? `${upcoming.length} upcoming · ${past.length} past` : 'All your bookings in one place.'}</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => load()} disabled={state.loading}>
          {state.loading ? <Spinner /> : <FiRefreshCw size={15} />} Refresh
        </button>
      </div>

      {state.loading && !state.list.length ? (
        <div className="trip-list">
          {[0, 1].map((i) => <div key={i} className="trip skeleton" style={{ height: 112 }} />)}
        </div>
      ) : state.error && !state.list.length ? (
        <div className="card">
          <EmptyState tone="danger" icon={<FiAlertCircle size={26} />} title="Couldn’t load your trips" description={state.error}
            action={<button className="btn btn-primary" onClick={() => load()}><FiRefreshCw size={16} /> Try again</button>} />
        </div>
      ) : !trips.length ? (
        <div className="card">
          <EmptyState tone="brand" icon={<FaTicket size={24} />} title="No trips yet" description="When you book a bus, your tickets will show up here."
            action={<Link to="/tickets" className="btn btn-primary">Find a bus <FiArrowRight size={16} /></Link>} />
        </div>
      ) : (
        <>
          {upcoming.length > 0 && <div className="trip-group"><h4>Upcoming</h4><div className="trip-list">{upcoming.map(card)}</div></div>}
          {past.length > 0 && <div className="trip-group"><h4>Past trips</h4><div className="trip-list">{past.map(card)}</div></div>}
          <p className="trips-help"><FiHelpCircle size={14} /> Need help with a booking? Call <a href={SITE.phoneHref}>{SITE.phone}</a> or read our <Link to="/refund-policy">refund policy</Link>.</p>
        </>
      )}
    </div>
  );
};

/* ── Account details ───────────────────────────────────── */
const EditProfile = ({ user, token, userData, setUserData }) => {
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name || '', email: user.email || '', phone: user.phone || '', address: user.address || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Please enter a valid email address.');
    setError('');
    setSaving(true);
    // The user is identified by the auth token; no user id is sent from the client.
    const res = await request(DataURLS.editProfile, {
      method: 'PUT',
      token,
      body: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), address: form.address.trim() },
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    const updated = { ...userData, data: { ...userData.data, user: { ...user, ...(res.data?.user || form) } } };
    setUserData(updated);
    storage.setUser(updated);
    toast.success('Your details have been updated.');
    return undefined;
  };

  return (
    <div>
      <div className="panel-head"><div><h2>Account details</h2><p>Used for your tickets and booking receipts.</p></div></div>
      <form className="card form-card" onSubmit={submit} noValidate>
        {error && <div className="alert alert-error"><FiAlertCircle size={16} /> {error}</div>}
        <div className="form-grid">
          <div className="field"><label htmlFor="pf-name">Full name</label><input id="pf-name" className="input" value={form.name} onChange={set('name')} autoComplete="name" /></div>
          <div className="field"><label htmlFor="pf-email">Email</label><input id="pf-email" type="email" className="input" value={form.email} onChange={set('email')} autoComplete="email" /></div>
          <div className="field"><label htmlFor="pf-phone">Phone <span className="opt">(for M-Pesa)</span></label><input id="pf-phone" type="tel" className="input" value={form.phone} onChange={set('phone')} placeholder="0712 345 678" autoComplete="tel" /></div>
          <div className="field"><label htmlFor="pf-city">City <span className="opt">(optional)</span></label><input id="pf-city" className="input" value={form.address} onChange={set('address')} placeholder="Nairobi" autoComplete="address-level2" /></div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? <><Spinner /> Saving…</> : 'Save changes'}</button>
        </div>
      </form>
    </div>
  );
};

/* ── Password ──────────────────────────────────────────── */
const PasswordInput = ({ id, label, value, onChange, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input id={id} type={show ? 'text' : 'password'} className="input has-action" value={value} onChange={onChange} autoComplete={autoComplete} />
        <button type="button" className="input-action" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <FiEyeOff size={16} /> : <FiEye size={16} />}
        </button>
      </div>
    </div>
  );
};

const ChangePassword = ({ token }) => {
  const toast = useToast();
  const [form, setForm] = useState({ old_password: '', new_password: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.old_password) return setError('Enter your current password.');
    const problem = passwordProblem(form.new_password);
    if (problem) return setError(problem);
    if (form.new_password !== form.confirm) return setError('The new passwords don’t match.');
    setError('');
    setSaving(true);
    const res = await request(DataURLS.editPassword, { method: 'PUT', token, body: { old_password: form.old_password, new_password: form.new_password } });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setForm({ old_password: '', new_password: '', confirm: '' });
    toast.success('Password updated.');
    return undefined;
  };

  return (
    <div>
      <div className="panel-head"><div><h2>Password</h2><p>Use at least 8 characters, including a number.</p></div></div>
      <form className="card form-card narrow" onSubmit={submit} noValidate>
        {error && <div className="alert alert-error"><FiAlertCircle size={16} /> {error}</div>}
        <PasswordInput id="pw-old" label="Current password" value={form.old_password} onChange={set('old_password')} autoComplete="current-password" />
        <PasswordInput id="pw-new" label="New password" value={form.new_password} onChange={set('new_password')} autoComplete="new-password" />
        <PasswordInput id="pw-confirm" label="Confirm new password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? <><Spinner /> Updating…</> : 'Update password'}</button>
        </div>
      </form>
    </div>
  );
};

export default Profile;
