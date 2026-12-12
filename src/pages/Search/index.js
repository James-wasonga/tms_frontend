import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FiAlertCircle, FiArrowRight, FiCalendar, FiClock, FiFilter, FiMapPin, FiNavigation, FiRefreshCw, FiSearch, FiX, FiSunrise, FiSun, FiSunset, FiMoon } from 'react-icons/fi';
import SearchForm from '../../components/SearchForm';
import { EmptyState, PageHero, useToast } from '../../components/ui';
import { CartContext } from '../../contexts';
import { BASEURL, DataURLS } from '../../utils/DataURLS';
import { request } from '../../utils/api';
import { formatDate, formatKES, minutesFromTime, toDate, toISODay } from '../../utils/format';
import { EMPTY_CART } from '../../utils/storage';
import usePageTitle from '../../hooks/usePageTitle';
import './index.css';

const BUS_TYPES = ['AC', 'Delux', 'Normal', 'Suspense AC', 'Suspense Delux'];
const TIME_SLOTS = [
  { id: 'morning', label: 'Morning', hint: '5am–12pm', icon: <FiSunrise size={16} />, from: 300, to: 720 },
  { id: 'afternoon', label: 'Afternoon', hint: '12pm–5pm', icon: <FiSun size={16} />, from: 720, to: 1020 },
  { id: 'evening', label: 'Evening', hint: '5pm–9pm', icon: <FiSunset size={16} />, from: 1020, to: 1260 },
  { id: 'night', label: 'Night', hint: '9pm–5am', icon: <FiMoon size={16} />, from: 1260, to: 300 },
];
const SORTS = [
  { id: 'departure', label: 'Earliest departure' },
  { id: 'price', label: 'Lowest price' },
  { id: 'seats', label: 'Most seats left' },
];
const EMPTY_FILTER = { operators: [], types: [], slots: [], maxPrice: null };

const clean = (v) => (v && v !== 'all' && v !== 'undefined' ? v : '');
const matchesPlace = (points, place) =>
  (points || []).some((p) => {
    const a = String(p).toLowerCase();
    const b = place.toLowerCase();
    return a.includes(b) || b.includes(a);
  });
const inSlot = (mins, slot) => (slot.from < slot.to ? mins >= slot.from && mins < slot.to : mins >= slot.from || mins < slot.to);
const seatsLeft = (bus) => {
  const total = Number(bus.numberOfSeats) || 0;
  const taken = new Set([...(bus.bookedSeat || []), ...(bus.soldSeat || [])].map(String)).size;
  return total ? Math.max(0, total - taken) : Number(bus.seatsAvailable) || 0;
};
// Operator uploads are served by the backend; other images are paths in this app.
const busImage = (bus) => {
  if (!bus.image) return `/images/buses/${bus.slug}.jpg`;
  if (/^https?:\/\//.test(bus.image) || bus.image.startsWith('/')) return bus.image;
  return `${BASEURL}/${bus.image}`;
};

const Search = () => {
  const params = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [, setCart] = useContext(CartContext);

  const from = clean(params.pickupPoint);
  const to = clean(params.destinationPoint);
  const date = toDate(params.date);

  usePageTitle(from && to ? `${from} to ${to}` : 'Find buses');

  const [allBuses, setAllBuses] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: '' });
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [sort, setSort] = useState('departure');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchBuses = useCallback(async () => {
    setStatus({ loading: true, error: '' });
    const res = await request(DataURLS.buses);
    if (res.ok) {
      setAllBuses(Array.isArray(res.data) ? res.data : res.data?.data || []);
      setStatus({ loading: false, error: '' });
    } else {
      setStatus({ loading: false, error: res.error });
    }
  }, []);

  useEffect(() => { fetchBuses(); }, [fetchBuses]);
  useEffect(() => { setFilter(EMPTY_FILTER); }, [from, to, params.date]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  // Buses that match the route + date (before user filters).
  const routeBuses = useMemo(() => {
    const today = toISODay(new Date());
    const day = date ? toISODay(date) : null;
    return allBuses.filter((bus) => {
      if (from && !matchesPlace(bus.boardingPoints, from)) return false;
      if (to && !matchesPlace(bus.droppingPoints, to)) return false;
      const busDay = bus.journeyDate ? String(bus.journeyDate).substring(0, 10) : null;
      if (busDay && busDay < today) return false; // already departed
      if (day && busDay && busDay !== day) return false;
      return true;
    });
  }, [allBuses, from, to, date]);

  const operators = useMemo(() => Array.from(new Set(routeBuses.map((b) => b.name).filter(Boolean))).sort(), [routeBuses]);
  const types = useMemo(() => BUS_TYPES.filter((t) => routeBuses.some((b) => b.type === t)), [routeBuses]);
  const priceCeiling = useMemo(() => {
    const max = Math.max(0, ...routeBuses.map((b) => Number(b.fare) || 0));
    return Math.max(500, Math.ceil(max / 100) * 100);
  }, [routeBuses]);
  const maxPrice = filter.maxPrice ?? priceCeiling;

  const results = useMemo(() => {
    const list = routeBuses.filter((bus) => {
      if (filter.operators.length && !filter.operators.includes(bus.name)) return false;
      if (filter.types.length && !filter.types.includes(bus.type)) return false;
      if ((Number(bus.fare) || 0) > maxPrice) return false;
      if (filter.slots.length) {
        const mins = minutesFromTime(bus.departure_time);
        if (!filter.slots.some((id) => inSlot(mins, TIME_SLOTS.find((s) => s.id === id)))) return false;
      }
      return true;
    });
    const depart = (b) => (b.journeyDate ? new Date(String(b.journeyDate).substring(0, 10)).getTime() : 0) + minutesFromTime(b.departure_time) * 60000;
    return list.sort((a, b) => {
      if (sort === 'price') return (Number(a.fare) || 0) - (Number(b.fare) || 0);
      if (sort === 'seats') return seatsLeft(b) - seatsLeft(a);
      return depart(a) - depart(b);
    });
  }, [routeBuses, filter, maxPrice, sort]);

  const toggle = (key, value) =>
    setFilter((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value] }));
  const activeFilterCount = filter.operators.length + filter.types.length + filter.slots.length + (filter.maxPrice !== null && filter.maxPrice < priceCeiling ? 1 : 0);

  const onSearch = ({ from: f, to: t, date: d }) =>
    navigate(`/search/${encodeURIComponent(f)}/${encodeURIComponent(t)}/${d.getTime()}`);

  const selectBus = (bus) => {
    if (seatsLeft(bus) <= 0) return;
    const pickup = from || bus.boardingPoints?.[0];
    const drop = to || bus.droppingPoints?.[0];
    if (!pickup || !drop) { toast.error('This bus has no route information yet. Please choose another.'); return; }
    const travelDate = date?.getTime() || toDate(bus.journeyDate)?.getTime() || Date.now();
    setCart({ ...EMPTY_CART, pickupPoint: pickup, destination: drop, date: travelDate, busSlug: bus.slug, bus: bus.name, fare: bus.fare, departureTime: bus.departure_time || '' });
    navigate(`/select-seat/${bus.slug}/${encodeURIComponent(pickup)}/${encodeURIComponent(drop)}/${travelDate}`);
  };

  const filters = (
    <div className="filters">
      <div className="filters-head">
        <h3>Filters</h3>
        {activeFilterCount > 0 && (
          <button className="link-btn" onClick={() => setFilter(EMPTY_FILTER)}>Clear all</button>
        )}
      </div>

      <fieldset className="filter-group">
        <legend>Departure time</legend>
        <div className="slot-grid">
          {TIME_SLOTS.map((s) => (
            <button
              type="button"
              key={s.id}
              className={`slot${filter.slots.includes(s.id) ? ' active' : ''}`}
              onClick={() => toggle('slots', s.id)}
              aria-pressed={filter.slots.includes(s.id)}
            >
              {s.icon}
              <span>{s.label}</span>
              <small>{s.hint}</small>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="filter-group">
        <legend>Max price <span className="legend-val">{formatKES(maxPrice)}</span></legend>
        <input
          type="range"
          className="range"
          min={100}
          max={priceCeiling}
          step={100}
          value={maxPrice}
          onChange={(e) => setFilter((f) => ({ ...f, maxPrice: Number(e.target.value) }))}
          aria-label="Maximum price"
          style={{ '--pct': `${((maxPrice - 100) / Math.max(1, priceCeiling - 100)) * 100}%` }}
        />
        <div className="range-labels"><span>KES 100</span><span>{formatKES(priceCeiling)}</span></div>
      </fieldset>

      {operators.length > 0 && (
        <fieldset className="filter-group">
          <legend>Operators</legend>
          {operators.map((op) => (
            <label key={op} className="checkbox filter-check">
              <input type="checkbox" checked={filter.operators.includes(op)} onChange={() => toggle('operators', op)} />
              <span>{op}</span>
            </label>
          ))}
        </fieldset>
      )}

      {types.length > 0 && (
        <fieldset className="filter-group">
          <legend>Bus class</legend>
          <div className="chip-row">
            {types.map((t) => (
              <button type="button" key={t} className={`chip${filter.types.includes(t) ? ' active' : ''}`} onClick={() => toggle('types', t)} aria-pressed={filter.types.includes(t)}>
                {t}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );

  return (
    <div className="search-page">
      <PageHero
        compact
        eyebrow={date ? formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'All upcoming departures'}
        title={from && to ? <>{from} <FiArrowRight className="hero-arrow" /> {to}</> : 'Find your bus'}
      />

      <div className="container-x">
        <div className="search-bar card">
          <SearchForm
            key={`${from}|${to}|${params.date}`}
            variant="bar"
            initial={{ from, to, date }}
            onSubmit={onSearch}
            onError={toast.error}
            submitLabel="Search"
          />
        </div>

        <div className="search-layout">
          <aside className="filters-side" aria-label="Filters">{filters}</aside>

          <section className="results" aria-live="polite" aria-busy={status.loading}>
            <div className="results-toolbar">
              <p className="results-count">
                {status.loading ? 'Searching…' : <><strong>{results.length}</strong> {results.length === 1 ? 'bus' : 'buses'} available</>}
              </p>
              <div className="toolbar-actions">
                <button className="btn btn-outline btn-sm filters-toggle" onClick={() => setDrawerOpen(true)}>
                  <FiFilter size={15} /> Filters{activeFilterCount > 0 && <span className="count-dot">{activeFilterCount}</span>}
                </button>
                <label className="sort">
                  <span className="visually-hidden">Sort by</span>
                  <select className="select select-sm" value={sort} onChange={(e) => setSort(e.target.value)}>
                    {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </label>
              </div>
            </div>

            {status.loading ? (
              <div className="bus-list">
                {[0, 1, 2].map((i) => (
                  <div className="bus-card skeleton-card" key={i}>
                    <div className="skeleton sk-img" />
                    <div className="sk-body">
                      <div className="skeleton" style={{ width: '45%', height: 20 }} />
                      <div className="skeleton" style={{ width: '70%', height: 14 }} />
                      <div className="skeleton" style={{ width: '55%', height: 14 }} />
                    </div>
                    <div className="sk-side"><div className="skeleton" style={{ width: 110, height: 26 }} /><div className="skeleton" style={{ width: 130, height: 44, borderRadius: 10 }} /></div>
                  </div>
                ))}
              </div>
            ) : status.error ? (
              <div className="card">
                <EmptyState
                  tone="danger"
                  icon={<FiAlertCircle size={28} />}
                  title="We couldn’t load buses"
                  description={status.error}
                  action={<button className="btn btn-primary" onClick={fetchBuses}><FiRefreshCw size={16} /> Try again</button>}
                />
              </div>
            ) : results.length === 0 ? (
              <div className="card">
                <EmptyState
                  icon={<FiSearch size={26} />}
                  title={activeFilterCount ? 'No buses match your filters' : 'No buses on this route yet'}
                  description={
                    activeFilterCount
                      ? 'Try widening your filters to see more departures.'
                      : from && to
                        ? `We couldn't find departures from ${from} to ${to}${date ? ` on ${formatDate(date)}` : ''}. Try another date.`
                        : 'There are no upcoming departures right now. Please check back soon.'
                  }
                  action={activeFilterCount
                    ? <button className="btn btn-primary" onClick={() => setFilter(EMPTY_FILTER)}>Clear filters</button>
                    : <button className="btn btn-outline" onClick={() => navigate('/tickets')}>See all departures</button>}
                />
              </div>
            ) : (
              <div className="bus-list">
                {results.map((bus) => {
                  const left = seatsLeft(bus);
                  const soldOut = left <= 0;
                  return (
                    <article className={`bus-card${soldOut ? ' is-soldout' : ''}`} key={bus._id || bus.slug}>
                      <div className="bus-img">
                        <img
                          src={busImage(bus)}
                          alt=""
                          loading="lazy"
                          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/buses/default-bus.jpg'; }}
                        />
                        {bus.type && <span className="badge badge-dark bus-type">{bus.type}</span>}
                      </div>

                      <div className="bus-body">
                        <div className="bus-title">
                          <h3>{bus.name}</h3>
                          {bus.busNumber && <span className="plate">{bus.busNumber}</span>}
                        </div>

                        <div className="bus-timeline">
                          <div className="tl-point">
                            <span className="tl-time">{bus.departure_time || '—'}</span>
                            <span className="tl-place"><FiNavigation size={12} /> {(bus.boardingPoints || []).join(', ') || '—'}</span>
                          </div>
                          <div className="tl-track" aria-hidden="true"><span /></div>
                          <div className="tl-point end">
                            <span className="tl-time"><FiMapPin size={14} /></span>
                            <span className="tl-place">{(bus.droppingPoints || []).join(', ') || '—'}</span>
                          </div>
                        </div>

                        <div className="bus-meta">
                          {bus.journeyDate && <span><FiCalendar size={13} /> {formatDate(String(bus.journeyDate).substring(0, 10))}</span>}
                          {bus.departure_time && <span><FiClock size={13} /> Departs {bus.departure_time}</span>}
                        </div>

                        {bus.features?.length > 0 && (
                          <div className="bus-features">
                            {bus.features.slice(0, 4).map((f) => <span key={f} className="feature-chip">{f}</span>)}
                            {bus.features.length > 4 && <span className="feature-chip more">+{bus.features.length - 4}</span>}
                          </div>
                        )}
                      </div>

                      <div className="bus-side">
                        <div className="fare">
                          <span className="fare-amt">{formatKES(bus.fare)}</span>
                          <span className="fare-sub">per seat</span>
                        </div>
                        <span className={`seats-left${soldOut ? ' none' : left <= 5 ? ' low' : ''}`}>
                          {soldOut ? 'Sold out' : left <= 5 ? `Only ${left} seat${left === 1 ? '' : 's'} left` : `${left} seats available`}
                        </span>
                        <button className="btn btn-primary select-btn" onClick={() => selectBus(bus)} disabled={soldOut}>
                          {soldOut ? 'Unavailable' : <>Choose seats <FiArrowRight size={16} /></>}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Mobile filter drawer */}
      <div className={`filter-overlay${drawerOpen ? ' open' : ''}`} onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      <div className={`filter-drawer${drawerOpen ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Filters" aria-hidden={!drawerOpen}>
        <div className="drawer-handle" />
        <button className="drawer-x" onClick={() => setDrawerOpen(false)} aria-label="Close filters"><FiX size={20} /></button>
        <div className="drawer-scroll">{filters}</div>
        <div className="drawer-foot">
          <button className="btn btn-primary btn-block" onClick={() => setDrawerOpen(false)}>
            Show {results.length} {results.length === 1 ? 'bus' : 'buses'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Search;
