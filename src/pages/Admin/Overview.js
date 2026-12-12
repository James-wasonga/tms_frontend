import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertTriangle, FiArrowRight, FiRefreshCw } from 'react-icons/fi';
import { EmptyState, Spinner } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES, minutesFromTime } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import { LoadError, PageHead, StatusBadge, bookingView, compactKES, dateTime, useAdmin, useAdminData } from './shared';

const Stat = ({ label, value, note }) => (
  <div className="card adm-stat">
    <span className="adm-stat-label">{label}</span>
    <strong className="adm-stat-value">{value}</strong>
    {note && <span className="adm-stat-note">{note}</span>}
  </div>
);

const dayLabel = (iso, opts = { day: 'numeric', month: 'short' }) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-KE', { ...opts, timeZone: 'UTC' });

// Revenue per day for the last 14 days: one series, so no legend; values on hover,
// the peak and today labelled directly, and a table view for screen readers.
const RevenueChart = ({ days }) => {
  const [hover, setHover] = useState(null);
  const [asTable, setAsTable] = useState(false);
  const W = 640; const H = 220; const padL = 8; const padR = 8; const padT = 26; const padB = 26;
  const max = Math.max(...days.map((d) => d.revenue), 0);
  const top = max > 0 ? max * 1.12 : 1;
  const plotW = W - padL - padR; const plotH = H - padT - padB;
  const slot = plotW / days.length;
  const barW = Math.min(28, slot - 6);
  const peak = max > 0 ? days.reduce((a, d, i) => (d.revenue > days[a].revenue ? i : a), 0) : -1;
  const last = days.length - 1;
  const total = days.reduce((n, d) => n + d.revenue, 0);
  const bookings = days.reduce((n, d) => n + d.bookings, 0);

  return (
    <section className="card adm-panel">
      <div className="adm-panel-head">
        <div>
          <h2>Revenue, last 14 days</h2>
          <p>{formatKES(total)} from {bookings} booking{bookings === 1 ? '' : 's'}</p>
        </div>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setAsTable((v) => !v)}>{asTable ? 'Show chart' : 'Show table'}</button>
      </div>
      {asTable ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Date</th><th className="num">Bookings</th><th className="num">Revenue</th></tr></thead>
            <tbody>{days.map((d) => <tr key={d.date}><td>{dayLabel(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td className="num">{d.bookings}</td><td className="num">{formatKES(d.revenue)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="adm-chart" onMouseLeave={() => setHover(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Daily revenue for the last 14 days, total ${formatKES(total)}`}>
            <line x1={padL} x2={W - padR} y1={padT + plotH} y2={padT + plotH} className="adm-chart-base" />
            {days.map((d, i) => {
              const h = d.revenue > 0 ? Math.max(3, (d.revenue / top) * plotH) : 0;
              const x = padL + i * slot + (slot - barW) / 2;
              const y = padT + plotH - h;
              const r = Math.min(4, barW / 2, h);
              const showLabel = d.revenue > 0 && (i === peak || i === last);
              const showTick = i === 0 || i === last || i === Math.floor(last / 2);
              return (
                <g key={d.date}>
                  {h > 0 && (
                    <path
                      className={`adm-bar${hover === i ? ' is-hover' : ''}`}
                      d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${y + h} Z`}
                    />
                  )}
                  {showLabel && <text x={x + barW / 2} y={y - 8} textAnchor="middle" className="adm-chart-label">{compactKES(d.revenue)}</text>}
                  {showTick && <text x={x + barW / 2} y={H - 6} textAnchor="middle" className="adm-chart-tick">{i === last ? 'Today' : dayLabel(d.date)}</text>}
                  <rect x={padL + i * slot} y={padT} width={slot} height={plotH} fill="transparent"
                    onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
                    aria-label={`${dayLabel(d.date)}: ${formatKES(d.revenue)}, ${d.bookings} bookings`} />
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div className="adm-tooltip" style={{ left: `${((padL + hover * slot + slot / 2) / W) * 100}%` }}>
              <strong>{dayLabel(days[hover].date, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
              <span>{formatKES(days[hover].revenue)}</span>
              <span>{days[hover].bookings} booking{days[hover].bookings === 1 ? '' : 's'}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

const Overview = () => {
  usePageTitle('Console overview');
  const { user, isSuper } = useAdmin();
  const { loading, error, data, reload } = useAdminData(DataURLS.adminStats);
  const recent = useMemo(() => (data?.recent || []).map(bookingView), [data]);
  // Departures still to leave today (plus the last hour), soonest first.
  const departures = useMemo(() => {
    const now = new Date(Date.now() + 3 * 3600 * 1000);
    const nowMins = now.getUTCHours() * 60 + now.getUTCMinutes();
    return [...(data?.todaysDepartures || [])]
      .map((b) => ({ ...b, mins: minutesFromTime(b.departure_time) }))
      .filter((b) => b.mins >= nowMins - 60)
      .sort((a, b) => a.mins - b.mins);
  }, [data]);

  const greeting = (() => {
    const h = Number(new Date().toLocaleString('en-KE', { hour: 'numeric', hour12: false, timeZone: 'Africa/Nairobi' }));
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  })();

  return (
    <>
      <PageHead
        title={`${greeting}, ${(user.name || '').split(' ')[0] || 'there'}`}
        subtitle={isSuper ? 'Everything happening across MoveLink today.' : 'How your buses are selling today.'}
        actions={<button type="button" className="btn btn-sm btn-outline" onClick={() => reload()} disabled={loading}><FiRefreshCw size={15} /> Refresh</button>}
      />

      {error && <LoadError error={error} onRetry={reload} />}
      {loading && !data && <div className="adm-loading"><Spinner large /></div>}

      {data && (
        <>
          {(data.pendingRefunds > 0 || data.payments?.unbooked > 0) && (
            <div className="adm-attention">
              {data.pendingRefunds > 0 && (
                <Link to="/admin/bookings?refund=pending" className="alert alert-warning">
                  <FiAlertTriangle size={16} /> <span><strong>{data.pendingRefunds}</strong> cancelled booking{data.pendingRefunds === 1 ? ' needs' : 's need'} an M-Pesa refund.</span> <FiArrowRight size={15} />
                </Link>
              )}
              {data.payments?.unbooked > 0 && (
                <Link to="/admin/payments?view=unbooked" className="alert alert-warning">
                  <FiAlertTriangle size={16} /> <span><strong>{data.payments.unbooked}</strong> paid M-Pesa payment{data.payments.unbooked === 1 ? ' has' : 's have'} no booking. Refund or book manually.</span> <FiArrowRight size={15} />
                </Link>
              )}
            </div>
          )}

          <div className="adm-stats">
            <Stat label="Bookings today" value={data.today.bookings} note={`${data.today.seats} seat${data.today.seats === 1 ? '' : 's'}`} />
            <Stat label="Revenue today" value={formatKES(data.today.revenue)} note="Paid bookings, excluding cancellations" />
            <Stat
              label="Upcoming seats sold"
              value={`${Math.round(data.upcoming.occupancy * 100)}%`}
              note={`${data.upcoming.seatsTaken} of ${data.upcoming.seatsTotal} seats on ${data.upcoming.departures} departure${data.upcoming.departures === 1 ? '' : 's'}`}
            />
            <Stat label="All-time revenue" value={formatKES(data.totals.revenue)} note={`${data.totals.bookings} bookings · ${data.totals.seats} seats`} />
          </div>

          <div className="adm-grid-2">
            <RevenueChart days={data.days} />

            <section className="card adm-panel">
              <div className="adm-panel-head">
                <div><h2>Top routes</h2><p>By number of bookings</p></div>
              </div>
              {data.topRoutes.length === 0 ? (
                <p className="adm-muted">No bookings with route details yet.</p>
              ) : (
                <ol className="adm-routes">
                  {data.topRoutes.map((r) => {
                    const share = r.bookings / data.topRoutes[0].bookings;
                    return (
                      <li key={`${r.from}-${r.to}`}>
                        <div className="adm-route-row"><span>{r.from} → {r.to}</span><strong>{r.bookings}</strong></div>
                        <div className="adm-meter" aria-hidden="true"><span style={{ width: `${Math.max(4, share * 100)}%` }} /></div>
                        <small>{formatKES(r.revenue)}</small>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>

          <div className="adm-grid-2">
            <section className="card adm-panel">
              <div className="adm-panel-head">
                <div><h2>Next departures today</h2><p>{departures.length} still to leave · {data.todaysDepartures.length} today in total</p></div>
                <Link to="/admin/buses" className="btn btn-sm btn-ghost">All buses <FiArrowRight size={14} /></Link>
              </div>
              {departures.length === 0 ? (
                <p className="adm-muted">No more departures today.</p>
              ) : (
                <ul className="adm-departures">
                  {departures.slice(0, 8).map((b) => (
                    <li key={b.slug}>
                      <Link to={`/admin/buses/${b.slug}`}>
                        <span className="adm-dep-time">{b.departure_time || '—'}</span>
                        <span className="adm-dep-main">
                          <strong>{b.name} <small>{b.busNumber}</small></strong>
                          <small>{b.from || '—'} → {b.to || '—'}</small>
                        </span>
                        <span className="adm-dep-seats">
                          <span className="adm-meter" aria-hidden="true"><span style={{ width: `${b.seats ? (b.taken / b.seats) * 100 : 0}%` }} /></span>
                          <small>{b.taken}/{b.seats} seats</small>
                        </span>
                      </Link>
                    </li>
                  ))}
                  {departures.length > 8 && <li className="adm-more"><Link to="/admin/buses?view=today">+ {departures.length - 8} more today</Link></li>}
                </ul>
              )}
            </section>

            <section className="card adm-panel">
              <div className="adm-panel-head">
                <div><h2>Latest bookings</h2></div>
                <Link to="/admin/bookings" className="btn btn-sm btn-ghost">All bookings <FiArrowRight size={14} /></Link>
              </div>
              {recent.length === 0 ? (
                <EmptyState title="No bookings yet" description="New bookings appear here as soon as they’re paid." />
              ) : (
                <ul className="adm-recent">
                  {recent.map((b) => (
                    <li key={b.id}>
                      <span className="adm-recent-main">
                        <strong>{b.passenger}</strong>
                        <small>{b.from}{b.to ? ` → ${b.to}` : ''} · seat {b.seats.join(', ')} · {dateTime(b.createdAt)}</small>
                      </span>
                      <span className="adm-recent-side">
                        <strong>{formatKES(b.amount)}</strong>
                        <StatusBadge view={b} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
};

export default Overview;
