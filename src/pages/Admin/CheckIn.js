import React, { useRef, useState } from 'react';
import { FiAlertTriangle, FiCheck, FiCheckCircle, FiSearch, FiXCircle } from 'react-icons/fi';
import { Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import BookingDetails from './BookingDetails';
import { PageHead, StatusBadge, bookingView, dateTime, kenyaToday, shortDate, useAdmin } from './shared';

const dayKey = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? new Date(d.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10) : '';
};

// Boarding check: staff type (or scan into the box) a ticket number and mark it boarded.
const CheckIn = () => {
  usePageTitle('Check-in');
  const { api } = useAdmin();
  const toast = useToast();
  const inputRef = useRef(null);
  const [code, setCode] = useState('');
  const [state, setState] = useState({ loading: false, error: '', results: null });
  const [busy, setBusy] = useState('');
  const [openId, setOpenId] = useState(null);

  const find = async (e) => {
    e?.preventDefault();
    const value = code.trim();
    if (!value) return;
    setState({ loading: true, error: '', results: null });
    const res = await api(DataURLS.bookingLookup(value));
    if (!res.ok) { setState({ loading: false, error: res.error, results: null }); return; }
    setState({ loading: false, error: '', results: res.data?.data || [] });
  };

  const replace = (updated) => setState((s) => ({ ...s, results: s.results.map((b) => (b._id === updated._id ? updated : b)) }));

  const board = async (v) => {
    setBusy(v.id);
    const res = await api(DataURLS.booking(v.id), { method: 'PATCH', body: { checkedIn: true } });
    setBusy('');
    if (!res.ok) { toast.error(res.error); return; }
    replace(res.data?.data || res.data);
    toast.success(`${v.passenger} boarded · seat ${v.seats.join(', ')}`);
    setCode('');
    inputRef.current?.focus();
  };

  const today = kenyaToday();
  const results = (state.results || []).map(bookingView);
  const open = openId ? state.results?.find((b) => b._id === openId) : null;

  return (
    <>
      <PageHead title="Check-in" subtitle="Confirm a passenger’s ticket at boarding. Type the ticket number (e.g. ML-1A2B3C4D) or M-Pesa receipt, or scan the ticket’s QR code with a USB scanner." />

      <form className="card adm-checkin-form" onSubmit={find}>
        <div className="input-wrap">
          <span className="input-icon"><FiSearch size={18} /></span>
          <input ref={inputRef} className="input has-icon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ML-1A2B3C4D" aria-label="Ticket number" autoFocus autoComplete="off" spellCheck={false} />
        </div>
        <button type="submit" className="btn btn-primary btn-lg" disabled={state.loading || !code.trim()}>{state.loading ? <Spinner /> : 'Find ticket'}</button>
      </form>

      {state.error && <div className="card adm-checkin-result is-bad"><FiXCircle size={28} /><div><h2>Ticket not found</h2><p>{state.error}</p></div></div>}

      {results.map((v) => {
        const travel = dayKey(v.travelDate);
        const warn = v.status === 'cancelled' ? 'This booking was cancelled. Do not board.'
          : travel && travel < today ? `This ticket was for ${shortDate(v.travelDate)}, which has passed.`
            : travel && travel > today ? `This ticket is for a later date: ${shortDate(v.travelDate)}.` : '';
        const ok = !warn && !v.checkedIn;
        return (
          <div key={v.id} className={`card adm-checkin-result ${v.status === 'cancelled' ? 'is-bad' : v.checkedIn ? 'is-done' : warn ? 'is-warn' : 'is-good'}`}>
            {v.status === 'cancelled' ? <FiXCircle size={28} /> : v.checkedIn ? <FiCheckCircle size={28} /> : warn ? <FiAlertTriangle size={28} /> : <FiCheckCircle size={28} />}
            <div className="adm-checkin-body">
              <div className="adm-checkin-top">
                <h2>{v.passenger}</h2>
                <StatusBadge view={v} />
              </div>
              <p className="adm-checkin-seat">Seat {v.seats.join(', ')}</p>
              <p>{v.from}{v.to ? ` → ${v.to}` : ''} · {v.bus}{v.plate ? ` (${v.plate})` : ''}</p>
              <p>{shortDate(v.travelDate)}{v.departure ? ` · ${v.departure}` : ''} · {formatKES(v.amount)} · {v.method} · <span className="adm-mono">{v.ref}</span></p>
              {v.checkedIn && <p><strong>Already boarded</strong> {dateTime(v.raw.checkedInAt)}{v.raw.checkedInBy?.name ? ` by ${v.raw.checkedInBy.name}` : ''}.</p>}
              {warn && <p className="adm-checkin-warn">{warn}</p>}
              <div className="adm-checkin-actions">
                {v.status !== 'cancelled' && !v.checkedIn && (
                  <button type="button" className={`btn ${ok ? 'btn-primary' : 'btn-outline'}`} onClick={() => board(v)} disabled={busy === v.id}>
                    {busy === v.id ? <Spinner /> : <FiCheck size={16} />} {ok ? 'Mark boarded' : 'Board anyway'}
                  </button>
                )}
                <button type="button" className="btn btn-ghost" onClick={() => setOpenId(v.id)}>Details</button>
              </div>
            </div>
          </div>
        );
      })}

      {open && <BookingDetails booking={open} onClose={() => setOpenId(null)} onChange={replace} />}
    </>
  );
};

export default CheckIn;
