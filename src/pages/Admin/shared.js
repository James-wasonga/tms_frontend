import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { FiX } from 'react-icons/fi';
import { toDate } from '../../utils/format';

export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

const pad = (n) => String(n).padStart(2, '0');
// Today's date in Kenya as YYYY-MM-DD (departures are stored this way).
export const kenyaToday = () => {
  const d = new Date(Date.now() + 3 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

export const shortDate = (value) => {
  const d = toDate(value);
  return d ? d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
};
export const dateTime = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';
};

export const compactKES = (n) => {
  const v = Number(n || 0);
  if (v >= 1e6) return `KES ${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M`;
  if (v >= 1e4) return `KES ${(v / 1e3).toFixed(0)}k`;
  return `KES ${v.toLocaleString('en-KE')}`;
};

// Seats taken on a bus (booked online or sold at the counter).
export const takenSeats = (bus) => new Set([...(bus?.bookedSeat || []), ...(bus?.soldSeat || [])].map(Number));

// Normalised view of a booking for tables and details.
export const bookingView = (b) => {
  const seats = Array.isArray(b.seats) && b.seats.length
    ? b.seats
    : String(b.seatNumber || '').split(',').map((s) => parseInt(s, 10)).filter((n) => !Number.isNaN(n));
  const passenger = b.passengersInfo?.find((p) => p.name)?.name || b.user?.name || b.guest?.name || '';
  const counter = b.paymentMethod === 'COUNTER' || (!b.user && !b.guest && b.self);
  return {
    id: b._id,
    ref: `ML-${String(b._id || '').slice(-8).toUpperCase()}`,
    status: b.status === 'cancelled' ? 'cancelled' : 'confirmed',
    checkedIn: Boolean(b.checkedInAt),
    refund: b.refundStatus || 'none',
    seats: seats.map((s) => Number(s) + 1),
    passenger: passenger || (counter ? 'Walk-in passenger' : '—'),
    phone: b.phone || b.user?.phone || b.guest?.phone || '',
    email: b.user?.email || b.guest?.email || '',
    from: b.from || b.boardingPoints || '',
    to: b.to || '',
    travelDate: b.travelDate || b.bus?.journeyDate,
    departure: b.departureTime || b.bus?.departure_time || '',
    bus: b.busName || b.bus?.name || 'Bus removed',
    busSlug: b.bus?.slug,
    plate: b.bus?.busNumber || '',
    amount: Number(b.amount ?? b.price ?? 0) || 0,
    method: counter ? 'Counter' : 'M-Pesa',
    receipt: b.mpesaReceipt || '',
    createdAt: b.createdAt,
    soldBy: b.self?.name || '',
    raw: b,
  };
};

const csvCell = (v) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const downloadCSV = (filename, rows) => {
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Loads data from an admin endpoint and reloads on demand.
export const useAdminData = (url, { pick = (d) => d } = {}) => {
  const { api } = useAdmin();
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const pickRef = useRef(pick);
  pickRef.current = pick;

  const load = useCallback(async (silent = false) => {
    if (!url) return;
    if (!silent) setState((s) => ({ ...s, loading: true, error: '' }));
    const res = await api(url);
    if (res.ok) setState({ loading: false, error: '', data: pickRef.current(res.data) });
    else if (res.status !== 401) {
      // These replies mean the server is running an older backend without the console API.
      const msg = String(res.error || '').trim();
      // Older backends answer /api/bus/mine as if "mine" were a bus name.
      const outdated = (res.status === 404 && /^not found$/i.test(msg)) || (/\/api\/bus\/mine$/.test(url) && /^bus not found$/i.test(msg));
      const error = outdated
        ? 'The server is running an older version of the MoveLink backend that doesn’t have this console feature yet. Deploy the latest backend, then try again.'
        : res.error;
      setState((s) => ({ ...s, loading: false, error }));
    }
  }, [api, url]);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load, setData: (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })) };
};

export const listOf = (d) => (Array.isArray(d) ? d : d?.data || []);

export const Modal = ({ title, onClose, children, footer, wide = false }) => {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="adm-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`adm-modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="adm-modal-head">
          <h2>{title}</h2>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><FiX size={18} /></button>
        </header>
        <div className="adm-modal-body">{children}</div>
        {footer && <footer className="adm-modal-foot">{footer}</footer>}
      </div>
    </div>
  );
};

export const StatusBadge = ({ view }) => {
  if (view.status === 'cancelled') return <span className="badge badge-danger">Cancelled</span>;
  if (view.checkedIn) return <span className="badge badge-dark">Boarded</span>;
  return <span className="badge badge-brand">Confirmed</span>;
};

export const RefundBadge = ({ value }) => {
  if (value === 'pending') return <span className="badge badge-warning">Refund due</span>;
  if (value === 'refunded') return <span className="badge adm-badge-muted">Refunded</span>;
  return null;
};

export const PageHead = ({ title, subtitle, actions }) => (
  <div className="adm-head">
    <div>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {actions && <div className="adm-head-actions">{actions}</div>}
  </div>
);

export const LoadError = ({ error, onRetry }) => (
  <div className="alert alert-error adm-load-error">
    <span>{error}</span>
    <button type="button" className="btn btn-sm btn-outline" onClick={() => onRetry()}>Try again</button>
  </div>
);

