import React, { useMemo, useState } from 'react';
import { FiDownload, FiRefreshCw, FiSearch, FiUsers } from 'react-icons/fi';
import { EmptyState, Spinner } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import { LoadError, PageHead, downloadCSV, kenyaToday, listOf, shortDate, useAdminData } from './shared';

const PAGE = 30;

const Customers = () => {
  usePageTitle('Customers');
  const { loading, error, data, reload } = useAdminData(DataURLS.users, { pick: listOf });
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(0);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = (data || []).filter((u) => !needle || [u.name, u.email, u.phone].join(' ').toLowerCase().includes(needle));
    if (sort === 'spent') rows.sort((a, b) => b.spent - a.spent);
    if (sort === 'bookings') rows.sort((a, b) => b.bookings - a.bookings);
    return rows;
  }, [data, q, sort]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const shown = list.slice(page * PAGE, page * PAGE + PAGE);
  const active = (data || []).filter((u) => u.bookings > 0).length;

  const exportCSV = () => downloadCSV(`movelink-customers-${kenyaToday()}.csv`, [
    ['Name', 'Email', 'Phone', 'Joined', 'Bookings', 'Spent (KES)', 'Last booking'],
    ...list.map((u) => [u.name, u.email, u.phone || '', u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 10) : '', u.bookings, u.spent, u.lastBooking ? new Date(u.lastBooking).toISOString().slice(0, 10) : '']),
  ]);

  return (
    <>
      <PageHead
        title="Customers"
        subtitle={data ? `${data.length} registered passenger${data.length === 1 ? '' : 's'}, ${active} with bookings.` : 'Registered passengers.'}
        actions={<>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => reload()} disabled={loading}><FiRefreshCw size={15} /> Refresh</button>
          <button type="button" className="btn btn-sm btn-dark" onClick={exportCSV} disabled={!list.length}><FiDownload size={15} /> Export CSV</button>
        </>}
      />
      <div className="card adm-toolbar">
        <div className="input-wrap adm-search">
          <span className="input-icon"><FiSearch size={16} /></span>
          <input className="input has-icon" placeholder="Search name, email, phone…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} aria-label="Search customers" />
        </div>
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="recent">Newest first</option>
          <option value="bookings">Most bookings</option>
          <option value="spent">Highest spend</option>
        </select>
      </div>
      {error && <LoadError error={error} onRetry={reload} />}
      {loading && !data ? <div className="adm-loading"><Spinner large /></div> : data && (
        <section className="card adm-panel adm-panel-flush">
          {list.length === 0 ? (
            <EmptyState icon={<FiUsers size={22} />} title="No customers found" description={q ? 'Try a different search.' : 'Passengers appear here when they create an account.'} />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Customer</th><th>Phone</th><th>Joined</th><th className="num">Bookings</th><th className="num">Spent</th><th>Last booking</th></tr></thead>
                <tbody>
                  {shown.map((u) => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong><small><a href={`mailto:${u.email}`}>{u.email}</a></small></td>
                      <td>{u.phone ? <a href={`tel:${u.phone}`}>{u.phone}</a> : '—'}</td>
                      <td>{shortDate(u.createdAt)}</td>
                      <td className="num">{u.bookings}</td>
                      <td className="num">{formatKES(u.spent)}</td>
                      <td>{u.lastBooking ? shortDate(u.lastBooking) : '—'}</td>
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

export default Customers;
