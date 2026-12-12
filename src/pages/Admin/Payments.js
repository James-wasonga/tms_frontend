import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiCreditCard, FiDownload, FiRefreshCw, FiSearch } from 'react-icons/fi';
import { EmptyState, Spinner } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import { LoadError, PageHead, dateTime, downloadCSV, kenyaToday, listOf, shortDate, useAdminData } from './shared';

const PAGE = 30;
const STALE_MS = 10 * 60 * 1000;

const paymentState = (p) => {
  if (p.status === 'paid' && !p.booking && Date.now() - new Date(p.createdAt).getTime() > STALE_MS) {
    return { key: 'unbooked', label: 'Paid · no booking', cls: 'badge-warning' };
  }
  if (p.status === 'paid') return { key: 'paid', label: 'Paid', cls: 'badge-brand' };
  if (p.status === 'failed') return { key: 'failed', label: 'Failed', cls: 'badge-danger' };
  return { key: 'pending', label: 'Waiting', cls: 'adm-badge-muted' };
};

const VIEWS = [['all', 'All'], ['paid', 'Paid'], ['unbooked', 'Paid · no booking'], ['failed', 'Failed'], ['pending', 'Waiting']];

// Every M-Pesa prompt sent, so admins can reconcile against their M-Pesa statement.
const Payments = () => {
  usePageTitle('Payments');
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || 'all';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const { loading, error, data, reload } = useAdminData(DataURLS.adminPayments, { pick: listOf });

  const rows = useMemo(() => (data || []).map((p) => ({ ...p, st: paymentState(p) })), [data]);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((p) => {
      if (view !== 'all' && p.st.key !== view) return false;
      if (!needle) return true;
      return [p.receipt, p.phone, p.user?.name, p.user?.email, p.busSlug, p.bus?.name, p.bus?.from, p.bus?.to, p.checkoutRequestId].join(' ').toLowerCase().includes(needle);
    });
  }, [rows, view, q]);
  const paidTotal = filtered.filter((p) => p.status === 'paid').reduce((n, p) => n + (p.paidAmount || p.amount || 0), 0);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);

  const exportCSV = () => downloadCSV(`movelink-payments-${kenyaToday()}.csv`, [
    ['Time', 'Status', 'Receipt', 'Phone', 'Customer', 'Email', 'Amount (KES)', 'Paid (KES)', 'Bus', 'Seats', 'Booking', 'Result'],
    ...filtered.map((p) => [
      new Date(p.createdAt).toISOString(), p.st.label, p.receipt || '', p.phone, p.user?.name || '', p.user?.email || '', p.amount, p.paidAmount || '',
      p.busSlug || '', (p.seats || []).map((s) => s + 1).join(' '), p.booking ? `ML-${String(p.booking._id || p.booking).slice(-8).toUpperCase()}` : '', p.resultDesc || '',
    ]),
  ]);

  return (
    <>
      <PageHead
        title="Payments"
        subtitle="Every M-Pesa prompt sent from MoveLink. Use this to match your M-Pesa statement."
        actions={<>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => reload()} disabled={loading}><FiRefreshCw size={15} /> Refresh</button>
          <button type="button" className="btn btn-sm btn-dark" onClick={exportCSV} disabled={!filtered.length}><FiDownload size={15} /> Export CSV</button>
        </>}
      />
      <div className="card adm-toolbar">
        <div className="adm-segment" role="group" aria-label="Payment status">
          {VIEWS.map(([k, label]) => (
            <button key={k} type="button" className={view === k ? 'active' : ''} onClick={() => { setParams(k === 'all' ? {} : { view: k }, { replace: true }); setPage(0); }}>{label}</button>
          ))}
        </div>
        <div className="input-wrap adm-search">
          <span className="input-icon"><FiSearch size={16} /></span>
          <input className="input has-icon" placeholder="Search receipt, phone, customer…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} aria-label="Search payments" />
        </div>
      </div>
      {view === 'unbooked' && (
        <div className="alert alert-warning">These customers paid but their booking wasn’t completed (for example, the seat was taken while they paid). Refund them from your M-Pesa business account, or contact them to rebook.</div>
      )}
      {error && <LoadError error={error} onRetry={reload} />}
      {loading && !data ? <div className="adm-loading"><Spinner large /></div> : data && (
        <section className="card adm-panel adm-panel-flush">
          <div className="adm-summary">
            <span><strong>{filtered.length}</strong> payment{filtered.length === 1 ? '' : 's'}</span>
            <span><strong>{formatKES(paidTotal)}</strong> received</span>
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={<FiCreditCard size={22} />} title="No payments here" description="M-Pesa payments appear here as soon as a customer is prompted." />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Time</th><th>Customer</th><th>Phone</th><th>Receipt</th><th>Trip</th><th className="num">Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p._id}>
                      <td>{dateTime(p.createdAt)}</td>
                      <td><strong>{p.user?.name || '—'}</strong><small>{p.user?.email}</small></td>
                      <td>{p.phone}</td>
                      <td><span className="adm-mono">{p.receipt || '—'}</span></td>
                      <td>
                        {p.bus ? <Link to={`/admin/buses/${p.busSlug}`}>{p.bus.from} → {p.bus.to}</Link> : (p.busSlug || '—')}
                        <small>{p.bus ? `${p.bus.name} · ${shortDate(p.bus.journeyDate)} · ` : ''}{p.seats?.length ? `Seat ${p.seats.map((s) => s + 1).join(', ')}` : ''}</small>
                      </td>
                      <td className="num"><strong>{formatKES(p.paidAmount || p.amount)}</strong></td>
                      <td><span className={`badge ${p.st.cls}`}>{p.st.label}</span>{p.status === 'failed' && p.resultDesc && <small>{p.resultDesc}</small>}</td>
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
    </>
  );
};

export default Payments;
