import React, { useMemo, useState } from 'react';
import { FiBriefcase, FiCheck, FiRefreshCw, FiSearch, FiSlash } from 'react-icons/fi';
import { EmptyState, Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import { LoadError, Modal, PageHead, listOf, shortDate, useAdmin, useAdminData } from './shared';

// Superadmin: approve new bus companies and suspend operators.
const Operators = () => {
  usePageTitle('Operators');
  const { api } = useAdmin();
  const toast = useToast();
  const { loading, error, data, reload, setData } = useAdminData(DataURLS.owners, { pick: listOf });
  const [q, setQ] = useState('');
  const [view, setView] = useState('all');
  const [busy, setBusy] = useState('');
  const [confirm, setConfirm] = useState(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data || []).filter((o) => {
      if (view === 'pending' && (o.isVerified || o.role === 'superadmin')) return false;
      if (view === 'approved' && !o.isVerified && o.role !== 'superadmin') return false;
      return !needle || [o.name, o.email, o.phone, o.citizenshipNumber].join(' ').toLowerCase().includes(needle);
    });
  }, [data, q, view]);
  const pending = (data || []).filter((o) => !o.isVerified && o.role !== 'superadmin').length;

  const setStatus = async (owner, isVerified) => {
    setBusy(owner._id);
    const res = await api(DataURLS.ownerStatus(owner._id), { method: 'PATCH', body: { isVerified } });
    setBusy('');
    setConfirm(null);
    if (!res.ok) { toast.error(res.error); return; }
    setData((rows) => rows.map((o) => (o._id === owner._id ? { ...o, isVerified } : o)));
    toast.success(isVerified ? `${owner.name} is approved and can publish departures.` : `${owner.name} is suspended. Their buses stay listed; pause them under Buses if needed.`);
  };

  return (
    <>
      <PageHead
        title="Operators"
        subtitle="Bus companies selling on MoveLink. New operators need your approval before they can publish departures."
        actions={<button type="button" className="btn btn-sm btn-outline" onClick={() => reload()} disabled={loading}><FiRefreshCw size={15} /> Refresh</button>}
      />
      <div className="card adm-toolbar">
        <div className="adm-segment" role="group" aria-label="Show">
          {[['all', 'All'], ['pending', `Awaiting approval${pending ? ` (${pending})` : ''}`], ['approved', 'Approved']].map(([k, label]) => (
            <button key={k} type="button" className={view === k ? 'active' : ''} onClick={() => setView(k)}>{label}</button>
          ))}
        </div>
        <div className="input-wrap adm-search">
          <span className="input-icon"><FiSearch size={16} /></span>
          <input className="input has-icon" placeholder="Search name, email, phone, ID…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search operators" />
        </div>
      </div>
      {error && <LoadError error={error} onRetry={reload} />}
      {loading && !data ? <div className="adm-loading"><Spinner large /></div> : data && (
        <section className="card adm-panel adm-panel-flush">
          {list.length === 0 ? (
            <EmptyState icon={<FiBriefcase size={22} />} title={view === 'pending' ? 'No one is waiting for approval' : 'No operators found'} description="Operators apply at /owner-register." />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Operator</th><th>Phone</th><th>ID / Reg. no.</th><th className="num">Buses</th><th className="num">Bookings</th><th className="num">Revenue</th><th>Joined</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {list.map((o) => (
                    <tr key={o._id}>
                      <td><strong>{o.name}</strong><small>{o.email}</small></td>
                      <td>{o.phone ? <a href={`tel:${o.phone}`}>{o.phone}</a> : '—'}</td>
                      <td><span className="adm-mono">{o.citizenshipNumber || '—'}</span></td>
                      <td className="num">{o.buses}</td>
                      <td className="num">{o.bookings}</td>
                      <td className="num">{formatKES(o.revenue)}</td>
                      <td>{shortDate(o.createdAt)}</td>
                      <td>
                        {o.role === 'superadmin' ? <span className="badge badge-dark">Superadmin</span>
                          : o.isVerified ? <span className="badge badge-brand">Approved</span> : <span className="badge badge-warning">Awaiting approval</span>}
                      </td>
                      <td className="adm-row-actions">
                        {o.role !== 'superadmin' && (o.isVerified ? (
                          <button type="button" className="btn btn-sm btn-danger-ghost" onClick={() => setConfirm(o)} disabled={busy === o._id}><FiSlash size={14} /> Suspend</button>
                        ) : (
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => setStatus(o, true)} disabled={busy === o._id}>{busy === o._id ? <Spinner /> : <FiCheck size={14} />} Approve</button>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {confirm && (
        <Modal
          title={`Suspend ${confirm.name}?`}
          onClose={() => setConfirm(null)}
          footer={<>
            <button type="button" className="btn btn-outline" onClick={() => setConfirm(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => setStatus(confirm, false)} disabled={busy === confirm._id}>{busy === confirm._id ? <Spinner /> : <FiSlash size={16} />} Suspend</button>
          </>}
        >
          <p>They won’t be able to publish new departures until you approve them again. Their existing buses and bookings are not changed.</p>
        </Modal>
      )}
    </>
  );
};

export default Operators;
