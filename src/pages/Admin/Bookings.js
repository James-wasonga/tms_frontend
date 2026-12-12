import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiDownload, FiRefreshCw, FiSearch, FiClipboard } from 'react-icons/fi';
import { EmptyState, Spinner } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES, toDate } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import BookingDetails from './BookingDetails';
import {
  LoadError, PageHead, RefundBadge, StatusBadge, bookingView, dateTime, downloadCSV, kenyaToday, listOf, shortDate, useAdmin, useAdminData,
} from './shared';

const PAGE = 25;
const STATUSES = [
  ['all', 'All'], ['confirmed', 'Confirmed'], ['boarded', 'Boarded'], ['cancelled', 'Cancelled'],
];

const dayKey = (value) => {
  const d = toDate(value);
  if (!d) return '';
  const k = new Date(d.getTime() + 3 * 3600 * 1000);
  return k.toISOString().slice(0, 10);
};

const Bookings = () => {
  usePageTitle('Bookings');
  const { isSuper } = useAdmin();
  const [params, setParams] = useSearchParams();
  const { loading, error, data, reload, setData } = useAdminData(isSuper ? DataURLS.allBookings : DataURLS.ownerBookings, { pick: listOf });
  const [openId, setOpenId] = useState(null);
  const [page, setPage] = useState(0);

  const q = params.get('q') || '';
  const status = params.get('status') || 'all';
  const refund = params.get('refund') || '';
  const method = params.get('method') || '';
  const when = params.get('when') || '';
  const travelDate = params.get('date') || '';
  const bus = params.get('bus') || '';

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  const views = useMemo(() => (data || []).map(bookingView), [data]);
  const today = kenyaToday();

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return views.filter((v) => {
      if (status === 'cancelled' && v.status !== 'cancelled') return false;
      if (status === 'confirmed' && (v.status !== 'confirmed' || v.checkedIn)) return false;
      if (status === 'boarded' && !v.checkedIn) return false;
      if (refund && v.refund !== refund) return false;
      if (method && v.method !== method) return false;
      if (bus && v.busSlug !== bus) return false;
      const travel = dayKey(v.travelDate);
      if (travelDate && travel !== travelDate) return false;
      if (when === 'upcoming' && !(travel >= today)) return false;
      if (when === 'past' && !(travel && travel < today)) return false;
      if (when === 'today-sales' && dayKey(v.createdAt) !== today) return false;
      if (needle) {
        const hay = [v.ref, v.passenger, v.phone, v.email, v.receipt, v.from, v.to, v.bus, v.plate].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [views, q, status, refund, method, bus, travelDate, when, today]);

  useEffect(() => { setPage(0); }, [q, status, refund, method, bus, travelDate, when]);

  const totals = useMemo(() => filtered.reduce((acc, v) => {
    if (v.status !== 'cancelled') { acc.revenue += v.amount; acc.seats += v.seats.length; }
    return acc;
  }, { revenue: 0, seats: 0 }), [filtered]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const open = openId ? (data || []).find((b) => b._id === openId) : null;
  const anyFilter = q || status !== 'all' || refund || method || when || travelDate || bus;

  const exportCSV = () => {
    downloadCSV(`movelink-bookings-${today}.csv`, [
      ['Ticket', 'Status', 'Boarded', 'Refund', 'Passenger', 'Phone', 'Email', 'From', 'To', 'Bus', 'Plate', 'Travel date', 'Departure', 'Seats', 'Amount (KES)', 'Payment', 'M-Pesa receipt', 'Booked at'],
      ...filtered.map((v) => [
        v.ref, v.status, v.checkedIn ? 'yes' : 'no', v.refund, v.passenger, v.phone, v.email, v.from, v.to, v.bus, v.plate,
        dayKey(v.travelDate), v.departure, v.seats.join(' '), v.amount, v.method, v.receipt, v.createdAt ? new Date(v.createdAt).toISOString() : '',
      ]),
    ]);
  };

  return (
    <>
      <PageHead
        title="Bookings"
        subtitle={isSuper ? 'Every booking on MoveLink.' : 'Bookings on your buses.'}
        actions={<>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => reload()} disabled={loading}><FiRefreshCw size={15} /> Refresh</button>
          <button type="button" className="btn btn-sm btn-dark" onClick={exportCSV} disabled={!filtered.length}><FiDownload size={15} /> Export CSV</button>
        </>}
      />

      <div className="card adm-toolbar">
        <div className="input-wrap adm-search">
          <span className="input-icon"><FiSearch size={16} /></span>
          <input className="input has-icon" placeholder="Search ticket no., name, phone, receipt, route…" value={q} onChange={(e) => setParam('q', e.target.value)} aria-label="Search bookings" />
        </div>
        <div className="adm-segment" role="group" aria-label="Status">
          {STATUSES.map(([k, label]) => (
            <button key={k} type="button" className={status === k ? 'active' : ''} onClick={() => setParam('status', k === 'all' ? '' : k)}>{label}</button>
          ))}
        </div>
        <select className="select" value={when} onChange={(e) => setParam('when', e.target.value)} aria-label="Travel period">
          <option value="">Any travel date</option>
          <option value="upcoming">Upcoming trips</option>
          <option value="past">Past trips</option>
          <option value="today-sales">Booked today</option>
        </select>
        <input type="date" className="input" value={travelDate} onChange={(e) => setParam('date', e.target.value)} aria-label="Travel date" />
        <select className="select" value={method} onChange={(e) => setParam('method', e.target.value)} aria-label="Payment method">
          <option value="">All payments</option>
          <option value="M-Pesa">M-Pesa</option>
          <option value="Counter">Counter</option>
        </select>
        <select className="select" value={refund} onChange={(e) => setParam('refund', e.target.value)} aria-label="Refunds">
          <option value="">Any refund state</option>
          <option value="pending">Refund due</option>
          <option value="refunded">Refunded</option>
        </select>
        {anyFilter && <button type="button" className="btn btn-sm btn-ghost" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
      </div>

      {error && <LoadError error={error} onRetry={reload} />}
      {loading && !data ? <div className="adm-loading"><Spinner large /></div> : data && (
        <section className="card adm-panel adm-panel-flush">
          <div className="adm-summary">
            <span><strong>{filtered.length}</strong> booking{filtered.length === 1 ? '' : 's'}{bus ? ' on this bus' : ''}</span>
            <span><strong>{totals.seats}</strong> seats</span>
            <span><strong>{formatKES(totals.revenue)}</strong> excluding cancellations</span>
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={<FiClipboard size={22} />} title={anyFilter ? 'No bookings match' : 'No bookings yet'} description={anyFilter ? 'Try a different search or clear the filters.' : 'Bookings show up here as soon as passengers pay.'} />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table adm-table-click">
                <thead>
                  <tr><th>Ticket</th><th>Passenger</th><th>Trip</th><th>Travel</th><th>Seats</th><th className="num">Amount</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {shown.map((v) => (
                    <tr key={v.id} onClick={() => setOpenId(v.id)} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setOpenId(v.id); }}>
                      <td><span className="adm-mono">{v.ref}</span><small>{dateTime(v.createdAt)}</small></td>
                      <td><strong>{v.passenger}</strong><small>{v.phone || v.email}</small></td>
                      <td>{v.from}{v.to ? ` → ${v.to}` : ''}<small>{v.bus}{v.plate ? ` · ${v.plate}` : ''}</small></td>
                      <td>{shortDate(v.travelDate)}<small>{v.departure}</small></td>
                      <td>{v.seats.join(', ')}</td>
                      <td className="num"><strong>{formatKES(v.amount)}</strong><small>{v.method}</small></td>
                      <td><div className="adm-badges"><StatusBadge view={v} /><RefundBadge value={v.refund} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 && (
            <div className="adm-pager">
              <button type="button" className="btn btn-sm btn-outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span>Page {page + 1} of {pages}</span>
              <button type="button" className="btn btn-sm btn-outline" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </section>
      )}

      {open && (
        <BookingDetails
          booking={open}
          onClose={() => setOpenId(null)}
          onChange={(updated) => setData((list) => list.map((b) => (b._id === updated._id ? updated : b)))}
        />
      )}
    </>
  );
};

export default Bookings;
