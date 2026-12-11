import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FiAlertCircle, FiArrowLeft, FiArrowRight, FiCalendar, FiClock, FiRefreshCw, FiUser, FiX, FiCreditCard } from 'react-icons/fi';
import { GiSteeringWheel } from 'react-icons/gi';
import { CartContext, UserContext } from '../../contexts';
import { BookingSteps, EmptyState, PageHero, Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { request } from '../../utils/api';
import { formatDate, formatKES } from '../../utils/format';
import { storage } from '../../utils/storage';
import { MAX_SEATS_PER_BOOKING } from '../../config/site';
import usePageTitle from '../../hooks/usePageTitle';
import './index.css';

const SelectSeat = () => {
  const params = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [cart, setCart] = useContext(CartContext);
  const [userData] = useContext(UserContext);
  usePageTitle('Choose your seats');

  const pickupPoint = params.pickupPoint;
  const destination = params.destinationPoint;
  const travelDate = params.date;

  const [bus, setBus] = useState({ loading: true, error: '', data: null });
  // Restore an in-progress selection for this same bus/date (e.g. after signing in).
  const [passengers, setPassengers] = useState(() =>
    cart.busSlug === params.slug && String(cart.date) === String(travelDate) && Array.isArray(cart.seatsInfo)
      ? cart.seatsInfo.map((s) => ({ index: s.seat - 1, name: s.name || '', id: s.id || '' }))
      : []
  );
  const [mobileStep, setMobileStep] = useState('map');
  const [showErrors, setShowErrors] = useState(false);

  const fetchBus = useCallback(async () => {
    setBus({ loading: true, error: '', data: null });
    const res = await request(`${DataURLS.buses}/${params.slug}`);
    if (res.ok && res.data && typeof res.data === 'object') setBus({ loading: false, error: '', data: res.data });
    else setBus({ loading: false, error: res.error || 'This bus could not be found.', data: null });
  }, [params.slug]);

  useEffect(() => { fetchBus(); }, [fetchBus]);

  const b = bus.data || {};
  const fare = Number(b.fare) || 0;
  const left = Number(b.seatsConfiguration?.left) || 2;
  const right = Number(b.seatsConfiguration?.right) || 2;
  const totalSeats = Number(b.numberOfSeats) || 0;
  const taken = useMemo(
    () => new Set([...(b.bookedSeat || []), ...(b.soldSeat || [])].flatMap((s) => String(s).split(',')).map((s) => Number(s))),
    [b.bookedSeat, b.soldSeat]
  );

  // Drop any restored seat that has since been taken by someone else.
  useEffect(() => {
    if (!bus.data) return;
    setPassengers((list) => {
      const valid = list.filter((p) => !taken.has(p.index) && p.index < totalSeats);
      if (valid.length !== list.length) toast.info('Some seats you picked earlier have just been booked by someone else.');
      return valid.length !== list.length ? valid : list;
    });
  }, [bus.data, taken, totalSeats, toast]);

  const rows = useMemo(() => {
    const perRow = left + right;
    const out = [];
    for (let i = 0; i < totalSeats; i += perRow) {
      out.push(Array.from({ length: Math.min(perRow, totalSeats - i) }, (_, k) => i + k));
    }
    return out;
  }, [left, right, totalSeats]);

  const selectedSet = useMemo(() => new Set(passengers.map((p) => p.index)), [passengers]);
  const total = fare * passengers.length;

  // Persist selection so a refresh or sign-in detour doesn't lose it.
  useEffect(() => {
    if (!bus.data) return;
    const next = {
      seats: passengers.map((p) => p.index),
      seatsInfo: passengers.map((p) => ({ seat: p.index + 1, name: p.name, id: p.id })),
      fare,
      bus: b.name || '',
      busSlug: params.slug,
      pickupPoint,
      destination,
      date: travelDate,
      departureTime: b.departure_time || '',
    };
    setCart(next);
    storage.setCart(next);
  }, [passengers, bus.data, fare, b.name, b.departure_time, params.slug, pickupPoint, destination, travelDate, setCart]);

  useEffect(() => {
    if (passengers.length === 0 && mobileStep === 'details') setMobileStep('map');
  }, [passengers.length, mobileStep]);

  const toggleSeat = (index) => {
    if (taken.has(index)) return;
    if (selectedSet.has(index)) {
      setPassengers((list) => list.filter((p) => p.index !== index));
      return;
    }
    if (passengers.length >= MAX_SEATS_PER_BOOKING) {
      toast.info(`You can book up to ${MAX_SEATS_PER_BOOKING} seats at a time.`);
      return;
    }
    const isFirst = passengers.length === 0;
    const me = userData?.loggedIn ? userData.data?.user?.name || '' : '';
    setPassengers((list) => [...list, { index, name: isFirst ? me : '', id: '' }].sort((a, c) => a.index - c.index));
  };

  const updatePassenger = (index, key, value) =>
    setPassengers((list) => list.map((p) => (p.index === index ? { ...p, [key]: value } : p)));

  const goToDetails = () => {
    if (!passengers.length) { toast.error('Select at least one seat first.'); return; }
    setMobileStep('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const proceed = () => {
    if (!passengers.length) { toast.error('Select at least one seat first.'); return; }
    const missing = passengers.find((p) => !p.name.trim());
    if (missing) {
      setShowErrors(true);
      toast.error(`Add the passenger name for seat ${missing.index + 1}.`);
      setMobileStep('details');
      return;
    }
    navigate('/payment-gateway');
  };

  const seatState = (i) => (taken.has(i) ? 'taken' : selectedSet.has(i) ? 'selected' : 'free');

  return (
    <div className="seat-page">
      <PageHero compact eyebrow={formatDate(travelDate, { weekday: 'long', day: 'numeric', month: 'long' })} title={<>{pickupPoint} <FiArrowRight className="hero-arrow" /> {destination}</>}>
        <div className="hero-steps"><BookingSteps current={1} /></div>
      </PageHero>

      <div className="container-x seat-container">
        {bus.loading ? (
          <div className="card seat-loading"><Spinner large /><p>Loading seat map…</p></div>
        ) : bus.error ? (
          <div className="card">
            <EmptyState
              tone="danger"
              icon={<FiAlertCircle size={28} />}
              title="We couldn’t load this bus"
              description={bus.error}
              action={<>
                <button className="btn btn-primary" onClick={fetchBus}><FiRefreshCw size={16} /> Retry</button>
                <button className="btn btn-outline" onClick={() => navigate(-1)}>Back to results</button>
              </>}
            />
          </div>
        ) : (
          <div className="seat-layout">
            {/* Seat map */}
            <section className={`card seat-map-card${mobileStep === 'details' ? ' m-hidden' : ''}`} aria-label="Seat map">
              <div className="bus-strip">
                <div>
                  <h2>{b.name}</h2>
                  <p>
                    {b.type && <span className="badge">{b.type}</span>}
                    {b.departure_time && <span><FiClock size={13} /> {b.departure_time}</span>}
                    <span>{formatKES(fare)} / seat</span>
                  </p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}><FiArrowLeft size={15} /> Change bus</button>
              </div>

              <div className="legend" aria-hidden="true">
                <span><i className="lg free" /> Available</span>
                <span><i className="lg selected" /> Your pick</span>
                <span><i className="lg taken" /> Booked</span>
              </div>

              <div className="coach">
                <div className="coach-front">
                  <span className="door">Door</span>
                  <span className="driver" title="Driver"><GiSteeringWheel size={26} /></span>
                </div>
                <div className="coach-body" role="group" aria-label={`${totalSeats} seats`}>
                  {rows.map((row, ri) => (
                    <div className="seat-row" key={ri}>
                      {row.map((i, k) => {
                        const state = seatState(i);
                        return (
                          <React.Fragment key={i}>
                            {k === left && <span className="aisle" aria-hidden="true" />}
                            <button
                              type="button"
                              className={`seat ${state}`}
                              onClick={() => toggleSeat(i)}
                              disabled={state === 'taken'}
                              aria-pressed={state === 'selected'}
                              aria-label={`Seat ${i + 1}, ${state === 'taken' ? 'booked' : state === 'selected' ? 'selected' : 'available'}`}
                            >
                              {i + 1}
                            </button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <p className="seat-hint">Tap a seat to select it. You can book up to {MAX_SEATS_PER_BOOKING} seats.</p>
            </section>

            {/* Summary */}
            <aside className={`card summary-card${mobileStep === 'map' ? ' m-hidden' : ''}`} aria-label="Booking summary">
              <button className="btn btn-ghost btn-sm m-back" onClick={() => setMobileStep('map')}>
                <FiArrowLeft size={15} /> Back to seat map
              </button>

              <div className="summary-head">
                <h3>Your trip</h3>
                {passengers.length > 0 && <span className="badge badge-brand">{passengers.length} seat{passengers.length > 1 ? 's' : ''}</span>}
              </div>

              <dl className="trip-facts">
                <div><dt>Route</dt><dd>{pickupPoint} → {destination}</dd></div>
                <div><dt><FiCalendar size={13} /> Date</dt><dd>{formatDate(travelDate) || '—'}</dd></div>
                {b.departure_time && <div><dt><FiClock size={13} /> Departs</dt><dd>{b.departure_time}</dd></div>}
              </dl>

              {passengers.length === 0 ? (
                <div className="no-seats">
                  <span className="no-seats-icon"><FiUser size={20} /></span>
                  <p>Pick one or more seats on the map to add passengers.</p>
                </div>
              ) : (
                <div className="passengers">
                  <h4>Passenger details</h4>
                  {passengers.map((p, n) => {
                    const invalid = showErrors && !p.name.trim();
                    return (
                      <div className={`passenger${invalid ? ' invalid' : ''}`} key={p.index}>
                        <div className="passenger-head">
                          <span className="seat-tag">Seat {p.index + 1}</span>
                          <span className="p-fare">{formatKES(fare)}</span>
                          <button className="icon-btn" onClick={() => toggleSeat(p.index)} aria-label={`Remove seat ${p.index + 1}`}>
                            <FiX size={15} />
                          </button>
                        </div>
                        <input
                          className={`input${invalid ? ' is-invalid' : ''}`}
                          placeholder={`Passenger ${n + 1} full name`}
                          value={p.name}
                          onChange={(e) => updatePassenger(p.index, 'name', e.target.value)}
                          aria-label={`Full name for seat ${p.index + 1}`}
                          aria-invalid={invalid}
                          autoComplete={n === 0 ? 'name' : 'off'}
                        />
                        <input
                          className="input"
                          placeholder="ID / passport no. (optional)"
                          value={p.id}
                          onChange={(e) => updatePassenger(p.index, 'id', e.target.value)}
                          aria-label={`ID or passport number for seat ${p.index + 1}`}
                        />
                        {invalid && <span className="field-error">Name is required</span>}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="summary-total">
                <span>Total</span>
                <strong>{formatKES(total)}</strong>
              </div>
              <button className="btn btn-primary btn-lg btn-block" onClick={proceed} disabled={!passengers.length}>
                <FiCreditCard size={18} /> Continue to payment
              </button>
              {!userData?.loggedIn && passengers.length > 0 && (
                <p className="signin-hint">You’ll be asked to sign in before paying. Your seats are saved.</p>
              )}
            </aside>
          </div>
        )}
      </div>

      {!bus.loading && !bus.error && mobileStep === 'map' && (
        <div className="m-bar">
          <div>
            <small>{passengers.length ? `${passengers.length} seat${passengers.length > 1 ? 's' : ''} · ${passengers.map((p) => p.index + 1).join(', ')}` : 'No seats selected'}</small>
            <strong>{formatKES(total)}</strong>
          </div>
          <button className="btn btn-primary" onClick={goToDetails} disabled={!passengers.length}>
            Continue <FiArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default SelectSeat;
