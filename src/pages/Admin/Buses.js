import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiCopy, FiEdit2, FiPause, FiPlay, FiPlusCircle, FiRefreshCw, FiSearch, FiTrash2, FiTruck, FiUsers } from 'react-icons/fi';
import { EmptyState, Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES, minutesFromTime } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import { LoadError, Modal, PageHead, kenyaToday, listOf, shortDate, takenSeats, useAdmin, useAdminData } from './shared';

const VIEWS = [['upcoming', 'Upcoming'], ['today', 'Today'], ['past', 'Past'], ['all', 'All']];

export const busState = (bus, today = kenyaToday()) => {
  const taken = takenSeats(bus).size;
  const seats = bus.numberOfSeats || 0;
  if (bus.journeyDate < today) return { key: 'past', label: 'Departed', cls: 'adm-badge-muted' };
  if (seats && taken >= seats) return { key: 'full', label: 'Sold out', cls: 'badge-dark' };
  if (!bus.isAvailable) return { key: 'paused', label: 'Sales paused', cls: 'badge-warning' };
  return { key: 'live', label: 'On sale', cls: 'badge-brand' };
};

const Buses = () => {
  usePageTitle('Buses & trips');
  const { api, isSuper } = useAdmin();
  const toast = useToast();
  const navigate = useNavigate();
  const { loading, error, data, reload, setData } = useAdminData(DataURLS.myBuses, { pick: listOf });
  const [params] = useSearchParams();
  const [view, setView] = useState(() => (['upcoming', 'today', 'past', 'all'].includes(params.get('view')) ? params.get('view') : 'upcoming'));
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(30);
  const [busy, setBusy] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const today = kenyaToday();

  const buses = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = (data || []).filter((b) => {
      if (view === 'upcoming' && b.journeyDate < today) return false;
      if (view === 'today' && b.journeyDate !== today) return false;
      if (view === 'past' && b.journeyDate >= today) return false;
      if (!needle) return true;
      return [b.name, b.busNumber, ...(b.boardingPoints || []), ...(b.droppingPoints || []), b.owner?.name].join(' ').toLowerCase().includes(needle);
    });
    const time = (b) => minutesFromTime(b.departure_time) ?? 0;
    const asc = (a, b) => String(a.journeyDate).localeCompare(String(b.journeyDate)) || time(a) - time(b);
    return list.sort(view === 'past' ? (a, b) => asc(b, a) : asc);
  }, [data, view, q, today]);

  const replaceBus = (updated) => setData((list) => list.map((b) => (b._id === updated._id ? { ...b, ...updated, owner: b.owner } : b)));

  const toggleSales = async (bus) => {
    setBusy(bus.slug);
    const res = await api(DataURLS.bus(bus.slug), { method: 'PUT', body: { isAvailable: !bus.isAvailable } });
    setBusy('');
    if (!res.ok) { toast.error(res.error); return; }
    replaceBus(res.data);
    toast.success(res.data.isAvailable ? `${bus.name} is on sale again.` : `Sales paused for ${bus.name}. Existing bookings are kept.`);
  };

  const remove = async () => {
    const bus = confirmDelete;
    setBusy(bus.slug);
    const res = await api(DataURLS.bus(bus.slug), { method: 'DELETE' });
    setBusy('');
    setConfirmDelete(null);
    if (!res.ok) { toast.error(res.error); return; }
    setData((list) => list.filter((b) => b._id !== bus._id));
    toast.success(`${bus.name} on ${shortDate(bus.journeyDate)} was deleted.`);
  };

  return (
    <>
      <PageHead
        title="Buses & trips"
        subtitle="Each departure is a bus on a date. Manage seats, passengers and sales here."
        actions={<>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => reload()} disabled={loading}><FiRefreshCw size={15} /> Refresh</button>
          <Link to="/admin/buses/new" className="btn btn-sm btn-primary"><FiPlusCircle size={15} /> Add departure</Link>
        </>}
      />

      <div className="card adm-toolbar">
        <div className="adm-segment" role="group" aria-label="Show">
          {VIEWS.map(([k, label]) => <button key={k} type="button" className={view === k ? 'active' : ''} onClick={() => { setView(k); setLimit(30); }}>{label}</button>)}
        </div>
        <div className="input-wrap adm-search">
          <span className="input-icon"><FiSearch size={16} /></span>
          <input className="input has-icon" placeholder={`Search bus, plate, town${isSuper ? ', operator' : ''}…`} value={q} onChange={(e) => { setQ(e.target.value); setLimit(30); }} aria-label="Search buses" />
        </div>
      </div>

      {error && <LoadError error={error} onRetry={reload} />}
      {loading && !data ? <div className="adm-loading"><Spinner large /></div> : data && (
        buses.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<FiTruck size={22} />}
              title={q ? 'No buses match your search' : view === 'past' ? 'No past departures' : 'No departures scheduled'}
              description={q ? 'Try another name, plate or town.' : 'Add a departure so passengers can book it.'}
              action={!q && <Link to="/admin/buses/new" className="btn btn-primary"><FiPlusCircle size={16} /> Add departure</Link>}
            />
          </div>
        ) : (
          <div className="adm-bus-list">
            {buses.slice(0, limit).map((b) => {
              const taken = takenSeats(b).size;
              const seats = b.numberOfSeats || 0;
              const st = busState(b, today);
              return (
                <article key={b._id} className="card adm-bus">
                  <div className="adm-bus-when">
                    <strong>{b.departure_time || '—'}</strong>
                    <span>{shortDate(b.journeyDate)}</span>
                  </div>
                  <div className="adm-bus-main">
                    <h3>{b.name} <span className="adm-mono">{b.busNumber}</span></h3>
                    <p>{(b.boardingPoints || []).join(', ') || '—'} → {(b.droppingPoints || []).join(', ') || '—'}</p>
                    <div className="adm-bus-meta">
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                      <span>{b.type}</span>
                      <span>{formatKES(b.fare)} per seat</span>
                      {isSuper && b.owner?.name && <span>by {b.owner.name}</span>}
                      {b.isDemo && <span className="badge adm-badge-muted">Demo</span>}
                    </div>
                  </div>
                  <div className="adm-bus-seats">
                    <div className="adm-meter" aria-hidden="true"><span style={{ width: `${seats ? (taken / seats) * 100 : 0}%` }} /></div>
                    <small><strong>{taken}</strong> of {seats} seats sold</small>
                    <small>{formatKES(taken * (b.fare || 0))} gross</small>
                  </div>
                  <div className="adm-bus-actions">
                    <Link to={`/admin/buses/${b.slug}`} className="btn btn-sm btn-primary"><FiUsers size={15} /> Passengers & seats</Link>
                    <div className="adm-bus-icons">
                      <button type="button" className="adm-icon-btn" title="Edit" aria-label={`Edit ${b.name}`} onClick={() => navigate(`/admin/buses/${b.slug}/edit`)}><FiEdit2 size={16} /></button>
                      <button type="button" className="adm-icon-btn" title="Duplicate to another date" aria-label={`Duplicate ${b.name}`} onClick={() => navigate(`/admin/buses/new?copy=${encodeURIComponent(b.slug)}`)}><FiCopy size={16} /></button>
                      {st.key !== 'past' && (
                        <button type="button" className="adm-icon-btn" disabled={busy === b.slug} title={b.isAvailable ? 'Pause sales' : 'Resume sales'} aria-label={b.isAvailable ? `Pause sales for ${b.name}` : `Resume sales for ${b.name}`} onClick={() => toggleSales(b)}>
                          {busy === b.slug ? <Spinner /> : b.isAvailable ? <FiPause size={16} /> : <FiPlay size={16} />}
                        </button>
                      )}
                      <button type="button" className="adm-icon-btn danger" title="Delete" aria-label={`Delete ${b.name}`} onClick={() => setConfirmDelete(b)}><FiTrash2 size={16} /></button>
                    </div>
                  </div>
                </article>
              );
            })}
            {buses.length > limit && (
              <button type="button" className="btn btn-outline adm-more-btn" onClick={() => setLimit((n) => n + 30)}>
                Show more ({buses.length - limit} left)
              </button>
            )}
          </div>
        )
      )}

      {confirmDelete && (
        <Modal
          title="Delete this departure?"
          onClose={() => setConfirmDelete(null)}
          footer={<>
            <button type="button" className="btn btn-outline" onClick={() => setConfirmDelete(null)}>Keep it</button>
            <button type="button" className="btn btn-danger" onClick={remove} disabled={busy === confirmDelete.slug}>{busy === confirmDelete.slug ? <Spinner /> : <FiTrash2 size={16} />} Delete</button>
          </>}
        >
          <p><strong>{confirmDelete.name}</strong> ({confirmDelete.busNumber}) on {shortDate(confirmDelete.journeyDate)} will be removed from search.</p>
          <p className="adm-muted">A departure with active bookings can’t be deleted. Pause its sales instead, or cancel its bookings first.</p>
        </Modal>
      )}
    </>
  );
};

export default Buses;
