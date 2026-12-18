import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiCopy, FiEdit2, FiPrinter, FiRefreshCw, FiShoppingCart, FiX } from 'react-icons/fi';
import { Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import { normalisePhone } from '../Payment/payment_methods/MPesaPayment';
import BookingDetails from './BookingDetails';
import { busState } from './Buses';
import { LoadError, PageHead, RefundBadge, StatusBadge, bookingView, shortDate, takenSeats, useAdmin, useAdminData } from './shared';

const MAX_COUNTER = 6;

const Manifest = () => {
  const { slug } = useParams();
  const { api } = useAdmin();
  const toast = useToast();
  const { loading, error, data, reload, setData } = useAdminData(DataURLS.busManifest(slug));
  const [selected, setSelected] = useState([]);
  const [sale, setSale] = useState({ name: '', phone: '' });
  const [selling, setSelling] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState('');
  const [showCancelled, setShowCancelled] = useState(false);
  const bus = data?.bus;
  usePageTitle(bus ? `${bus.name} · passengers` : 'Passengers');

  const views = useMemo(() => (data?.bookings || []).map(bookingView), [data]);
  const active = views.filter((v) => v.status !== 'cancelled');
  const cancelled = views.filter((v) => v.status === 'cancelled');
  const bySeat = useMemo(() => {
    const m = new Map();
    active.forEach((v) => v.seats.forEach((s) => m.set(s - 1, v)));
    return m;
  }, [active]);

  const taken = useMemo(() => takenSeats(bus), [bus]);
  const total = bus?.numberOfSeats || 0;
  const left = Number(bus?.seatsConfiguration?.left) || 2;
  const right = Number(bus?.seatsConfiguration?.right) || 2;
  const rows = useMemo(() => {
    const out = [];
    for (let i = 0; i < total; i += left + right) out.push(Array.from({ length: Math.min(left + right, total - i) }, (_, k) => i + k));
    return out;
  }, [total, left, right]);

  const boarded = active.filter((v) => v.checkedIn).length;
  const seatsBooked = active.reduce((n, v) => n + v.seats.length, 0);
  const revenue = active.reduce((n, v) => n + v.amount, 0);
  const state = bus ? busState(bus) : null;
  const canSell = state && (state.key === 'live' || state.key === 'paused');

  const toggleSeat = (i) => {
    if (taken.has(i)) {
      const v = bySeat.get(i);
      if (v) setOpenId(v.id);
      return;
    }
    if (!canSell) return;
    setSelected((s) => {
      if (s.includes(i)) return s.filter((x) => x !== i);
      if (s.length >= MAX_COUNTER) { toast.info(`Sell up to ${MAX_COUNTER} seats at a time.`); return s; }
      return [...s, i].sort((a, b) => a - b);
    });
  };

  const sell = async (e) => {
    e.preventDefault();
    if (!selected.length) return;
    if (sale.phone && !normalisePhone(sale.phone)) { toast.error('Enter a valid Kenyan phone number, or leave it empty.'); return; }
    setSelling(true);
    const res = await api(DataURLS.counterSale(slug), {
      method: 'POST',
      body: { seats: selected, passengerName: sale.name.trim(), phone: sale.phone.trim() },
    });
    setSelling(false);
    if (!res.ok) { toast.error(res.error); reload(true); return; }
    toast.success(`Sold seat${selected.length === 1 ? '' : 's'} ${selected.map((s) => s + 1).join(', ')} for ${formatKES(selected.length * (bus.fare || 0))}.`);
    setSelected([]);
    setSale({ name: '', phone: '' });
    reload(true);
  };

  const quickBoard = async (v) => {
    setBusyId(v.id);
    const res = await api(DataURLS.booking(v.id), { method: 'PATCH', body: { checkedIn: !v.checkedIn } });
    setBusyId('');
    if (!res.ok) { toast.error(res.error); return; }
    const updated = res.data?.data || res.data;
    setData((d) => ({ ...d, bookings: d.bookings.map((b) => (b._id === updated._id ? updated : b)) }));
  };

  const onBookingChange = (updated) => {
    setData((d) => ({ ...d, bookings: d.bookings.map((b) => (b._id === updated._id ? updated : b)) }));
    if (updated.status === 'cancelled') reload(true);
  };

  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (loading && !data) return <div className="adm-loading"><Spinner large /></div>;
  if (!bus) return null;

  const open = openId ? data.bookings.find((b) => b._id === openId) : null;
  const list = [...active].sort((a, b) => (a.seats[0] || 0) - (b.seats[0] || 0));

  return (
    <>
      <Link to="/admin/buses" className="adm-back no-print"><FiArrowLeft size={15} /> Buses & trips</Link>
      <PageHead
        title={<>{bus.name} <span className="adm-mono adm-head-plate">{bus.busNumber}</span></>}
        subtitle={`${shortDate(bus.journeyDate)} · ${bus.departure_time || '—'} · ${(bus.boardingPoints || []).join(', ')} → ${(bus.droppingPoints || []).join(', ')}`}
        actions={<div className="no-print adm-head-actions">
          <button type="button" className="btn btn-sm btn-outline" onClick={() => reload()} disabled={loading}><FiRefreshCw size={15} /> Refresh</button>
          <Link to={`/admin/buses/${slug}/edit`} className="btn btn-sm btn-outline"><FiEdit2 size={15} /> Edit</Link>
          <Link to={`/admin/buses/new?copy=${encodeURIComponent(slug)}`} className="btn btn-sm btn-outline"><FiCopy size={15} /> Duplicate</Link>
          <button type="button" className="btn btn-sm btn-dark" onClick={() => window.print()}><FiPrinter size={15} /> Print manifest</button>
        </div>}
      />

      <div className="adm-stats adm-stats-sm no-print">
        <div className="card adm-stat"><span className="adm-stat-label">Status</span><strong className="adm-stat-value"><span className={`badge ${state.cls}`}>{state.label}</span></strong></div>
        <div className="card adm-stat"><span className="adm-stat-label">Seats sold</span><strong className="adm-stat-value">{taken.size}/{total}</strong></div>
        <div className="card adm-stat"><span className="adm-stat-label">Boarded</span><strong className="adm-stat-value">{boarded}/{active.length}</strong><span className="adm-stat-note">bookings checked in</span></div>
        <div className="card adm-stat"><span className="adm-stat-label">Takings</span><strong className="adm-stat-value">{formatKES(revenue)}</strong><span className="adm-stat-note">{formatKES(bus.fare)} per seat</span></div>
      </div>

      <div className="adm-manifest no-print">
        <section className="card adm-panel">
          <div className="adm-panel-head"><div><h2>Seat map</h2><p>{canSell ? 'Pick free seats to sell at the counter. Click a taken seat to see its booking.' : 'Click a taken seat to see its booking.'}</p></div></div>
          <div className="adm-seat-legend">
            <span><i className="s-free" /> Free</span><span><i className="s-online" /> Booked online</span><span><i className="s-counter" /> Sold at counter</span><span><i className="s-sel" /> Selected</span>
          </div>
          <div className="adm-seatmap" role="group" aria-label="Seats">
            <div className="adm-seat-front">Front · driver</div>
            {rows.map((row) => (
              <div className="adm-seat-row" key={row[0]}>
                {row.map((i, k) => {
                  const v = bySeat.get(i);
                  const isTaken = taken.has(i);
                  const kind = !isTaken ? (selected.includes(i) ? 's-sel' : 's-free') : (bus.soldSeat || []).map(Number).includes(i) ? 's-counter' : 's-online';
                  return (
                    <React.Fragment key={i}>
                      {k === left && <span className="adm-aisle" aria-hidden="true" />}
                      <button
                        type="button"
                        className={`adm-seat ${kind}${v?.checkedIn ? ' boarded' : ''}`}
                        onClick={() => toggleSeat(i)}
                        disabled={!isTaken && !canSell}
                        title={v ? `Seat ${i + 1}: ${v.passenger}${v.checkedIn ? ' (boarded)' : ''}` : `Seat ${i + 1}`}
                        aria-pressed={!isTaken ? selected.includes(i) : undefined}
                        aria-label={v ? `Seat ${i + 1}, ${v.passenger}` : `Seat ${i + 1}${isTaken ? ', taken' : ', free'}`}
                      >
                        {i + 1}{v?.checkedIn && <FiCheck size={10} className="adm-seat-tick" />}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <section className="card adm-panel adm-counter">
          <div className="adm-panel-head"><div><h2>Counter sale</h2><p>For passengers paying cash or M-Pesa at your office.</p></div></div>
          {!canSell ? (
            <p className="adm-muted">{state.key === 'full' ? 'This departure is sold out.' : 'This departure has left, so no more seats can be sold.'}</p>
          ) : (
            <form onSubmit={sell}>
              <div className="adm-counter-seats">
                {selected.length ? selected.map((s) => (
                  <button key={s} type="button" className="adm-chip" onClick={() => toggleSeat(s)} aria-label={`Remove seat ${s + 1}`}>Seat {s + 1} <FiX size={12} /></button>
                )) : <span className="adm-muted">No seats selected. Pick them on the seat map.</span>}
              </div>
              <div className="field"><label htmlFor="cs-name">Passenger name <span className="opt">(optional)</span></label><input id="cs-name" className="input" maxLength={60} value={sale.name} onChange={(e) => setSale((s) => ({ ...s, name: e.target.value }))} placeholder="Jane Wanjiku" /></div>
              <div className="field"><label htmlFor="cs-phone">Phone <span className="opt">(optional)</span></label><input id="cs-phone" type="tel" inputMode="tel" className="input" value={sale.phone} onChange={(e) => setSale((s) => ({ ...s, phone: e.target.value }))} placeholder="0712 345 678" /></div>
              <div className="adm-counter-total"><span>{selected.length} × {formatKES(bus.fare)}</span><strong>{formatKES(selected.length * (bus.fare || 0))}</strong></div>
              <button type="submit" className="btn btn-primary btn-block" disabled={!selected.length || selling}>
                {selling ? <><Spinner /> Recording…</> : <><FiShoppingCart size={16} /> Record sale</>}
              </button>
              <p className="field-hint">Collect payment first. The seats are marked sold immediately.</p>
            </form>
          )}
        </section>
      </div>

      <section className="card adm-panel adm-panel-flush adm-print-area">
        <div className="adm-panel-head adm-pad">
          <div>
            <h2>Passenger list</h2>
            <p>{active.length} booking{active.length === 1 ? '' : 's'} · {seatsBooked} seat{seatsBooked === 1 ? '' : 's'} · {boarded} boarded</p>
          </div>
          {cancelled.length > 0 && (
            <button type="button" className="btn btn-sm btn-ghost no-print" onClick={() => setShowCancelled((v) => !v)}>
              {showCancelled ? 'Hide' : 'Show'} {cancelled.length} cancelled
            </button>
          )}
        </div>
        <div className="adm-print-title">
          <h1>{bus.name} · {bus.busNumber}</h1>
          <p>{shortDate(bus.journeyDate)} · {bus.departure_time} · {(bus.boardingPoints || []).join(', ')} → {(bus.droppingPoints || []).join(', ')} · {seatsBooked} passengers</p>
        </div>
        {list.length === 0 && !showCancelled ? (
          <p className="adm-muted adm-pad">No passengers yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table adm-table-click">
              <thead><tr><th>Seat</th><th>Passenger</th><th>Phone</th><th>Ticket</th><th>Paid</th><th>Status</th><th className="no-print">Boarded</th><th className="print-only">Signature</th></tr></thead>
              <tbody>
                {[...list, ...(showCancelled ? cancelled : [])].map((v) => (
                  <tr key={v.id} className={v.status === 'cancelled' ? 'is-cancelled' : ''} onClick={() => setOpenId(v.id)}>
                    <td><strong>{v.seats.join(', ')}</strong></td>
                    <td>{v.passenger}{v.raw.passengersInfo?.length > 1 && <small>{v.raw.passengersInfo.slice(1).map((p) => p.name).filter(Boolean).join(', ')}</small>}</td>
                    <td>{v.phone || '—'}</td>
                    <td><span className="adm-mono">{v.ref}</span></td>
                    <td>{formatKES(v.amount)}<small>{v.method}</small></td>
                    <td><div className="adm-badges"><StatusBadge view={v} /><RefundBadge value={v.refund} /></div></td>
                    <td className="no-print" onClick={(e) => e.stopPropagation()}>
                      {v.status !== 'cancelled' && (
                        <label className="adm-switch" title={v.checkedIn ? 'Undo boarding' : 'Mark boarded'}>
                          <input type="checkbox" checked={v.checkedIn} disabled={busyId === v.id} onChange={() => quickBoard(v)} aria-label={`${v.passenger} boarded`} />
                          <span />
                        </label>
                      )}
                    </td>
                    <td className="print-only" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {open && <BookingDetails booking={open} onClose={() => setOpenId(null)} onChange={onBookingChange} />}
    </>
  );
};

export default Manifest;
