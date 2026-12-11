import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiCalendar, FiClock, FiMapPin, FiNavigation, FiPlusCircle } from 'react-icons/fi';
import { UserContext } from '../../contexts';
import { PageHero, Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { request } from '../../utils/api';
import { formatDate, formatKES } from '../../utils/format';
import { storage } from '../../utils/storage';
import usePageTitle from '../../hooks/usePageTitle';
import './createBus.css';

const BUS_TYPES = ['AC', 'Delux', 'Normal', 'Suspense AC', 'Suspense Delux'];
const EMPTY = {
  name: '', busNumber: '', type: 'Normal', fare: '', numberOfSeats: '44',
  journeyDate: '', departure: '', boardingPoints: '', droppingPoints: '',
  features: '', description: '', image: '', left: 2, right: 2,
};
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const to12h = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const slugify = (name) => `${name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36).slice(-4)}`;

const CreateBus = () => {
  usePageTitle('Add a departure');
  const navigate = useNavigate();
  const toast = useToast();
  const [userData, setUserData] = useContext(UserContext);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const user = userData?.data?.user || {};
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Required';
    else if (form.name.trim().length > 32) e.name = 'Max 32 characters';
    if (!form.busNumber.trim()) e.busNumber = 'Required';
    if (!(Number(form.fare) > 0)) e.fare = 'Enter a fare above 0';
    const seats = Number(form.numberOfSeats);
    if (!Number.isInteger(seats) || seats < 1 || seats > 90) e.numberOfSeats = '1–90 seats';
    if (!form.journeyDate) e.journeyDate = 'Required';
    if (!form.departure) e.departure = 'Required';
    if (!list(form.boardingPoints).length) e.boardingPoints = 'Add at least one boarding point';
    if (!list(form.droppingPoints).length) e.droppingPoints = 'Add at least one dropping point';
    if (form.image && !/^https?:\/\//i.test(form.image.trim())) e.image = 'Must be a full https:// link';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { toast.error('Please fix the highlighted fields.'); return; }
    setSaving(true);
    const seats = Number(form.numberOfSeats);
    const res = await request(DataURLS.buses, {
      method: 'POST',
      token: userData?.data?.token,
      body: {
        name: form.name.trim(),
        slug: slugify(form.name),
        type: form.type,
        busNumber: form.busNumber.trim().toUpperCase(),
        fare: Number(form.fare),
        numberOfSeats: seats,
        seatsAvailable: seats,
        departure_time: to12h(form.departure),
        journeyDate: form.journeyDate,
        boardingPoints: list(form.boardingPoints),
        droppingPoints: list(form.droppingPoints),
        features: list(form.features),
        description: form.description.trim(),
        image: form.image.trim(),
        isAvailable: true,
        bookedSeat: [],
        soldSeat: [],
        seatsConfiguration: { left: Number(form.left), right: Number(form.right) },
      },
    });
    setSaving(false);
    if (res.status === 401) {
      storage.clearUser();
      setUserData({ loggedIn: false, data: {} });
      navigate('/owner-login', { replace: true, state: { notice: 'Your session expired. Please sign in again.' } });
      return;
    }
    if (!res.ok) { toast.error(res.error); return; }
    toast.success(`${form.name.trim()} on ${formatDate(form.journeyDate)} is now live.`);
    setForm((f) => ({ ...EMPTY, boardingPoints: f.boardingPoints, droppingPoints: f.droppingPoints, features: f.features }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const err = (k) => errors[k] && <span className="field-error">{errors[k]}</span>;
  const cls = (k, base = 'input') => `${base}${errors[k] ? ' is-invalid' : ''}`;

  return (
    <div className="op-page">
      <PageHero compact eyebrow={`Operator console · ${user.name || 'Operator'}`} title="Add a departure" subtitle="Publish a bus, its schedule and route so passengers can book seats." />

      <div className="container-x op-container">
        <form className="op-layout" onSubmit={submit} noValidate>
          <div className="op-main">
            <section className="card op-section">
              <h2>Bus details</h2>
              <div className="op-grid">
                <div className="field"><label htmlFor="b-name">Bus / service name</label><input id="b-name" className={cls('name')} placeholder="e.g. Coastline Express" maxLength={32} value={form.name} onChange={set('name')} />{err('name')}</div>
                <div className="field"><label htmlFor="b-plate">Registration plate</label><input id="b-plate" className={cls('busNumber')} placeholder="KCB 123A" value={form.busNumber} onChange={set('busNumber')} />{err('busNumber')}</div>
                <div className="field"><label htmlFor="b-type">Class</label><select id="b-type" className="select" value={form.type} onChange={set('type')}>{BUS_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
                <div className="field"><label htmlFor="b-fare">Fare per seat (KES)</label><input id="b-fare" type="number" min="1" inputMode="numeric" className={cls('fare')} placeholder="1500" value={form.fare} onChange={set('fare')} />{err('fare')}</div>
              </div>
            </section>

            <section className="card op-section">
              <h2>Schedule</h2>
              <div className="op-grid">
                <div className="field"><label htmlFor="b-date">Travel date</label><input id="b-date" type="date" className={cls('journeyDate')} min={new Date().toISOString().split('T')[0]} value={form.journeyDate} onChange={set('journeyDate')} />{err('journeyDate')}</div>
                <div className="field"><label htmlFor="b-time">Departure time</label><input id="b-time" type="time" className={cls('departure')} value={form.departure} onChange={set('departure')} />{err('departure')}</div>
              </div>
            </section>

            <section className="card op-section">
              <h2>Route</h2>
              <div className="field"><label htmlFor="b-from">Boarding points <span className="opt">(comma-separated)</span></label><input id="b-from" className={cls('boardingPoints')} placeholder="Nairobi, Mlolongo, Athi River" value={form.boardingPoints} onChange={set('boardingPoints')} />{err('boardingPoints')}</div>
              <div className="field"><label htmlFor="b-to">Dropping points <span className="opt">(comma-separated)</span></label><input id="b-to" className={cls('droppingPoints')} placeholder="Voi, Mombasa" value={form.droppingPoints} onChange={set('droppingPoints')} />{err('droppingPoints')}</div>
              <p className="field-hint">Use the same town names passengers search for (e.g. “Nairobi”, “Mombasa”) so your bus shows up in results.</p>
            </section>

            <section className="card op-section">
              <h2>Seating</h2>
              <div className="op-grid three">
                <div className="field"><label htmlFor="b-seats">Total seats</label><input id="b-seats" type="number" min="1" max="90" className={cls('numberOfSeats')} value={form.numberOfSeats} onChange={set('numberOfSeats')} />{err('numberOfSeats')}</div>
                <div className="field"><label htmlFor="b-left">Seats left of aisle</label><select id="b-left" className="select" value={form.left} onChange={set('left')}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></div>
                <div className="field"><label htmlFor="b-right">Seats right of aisle</label><select id="b-right" className="select" value={form.right} onChange={set('right')}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></div>
              </div>
            </section>

            <section className="card op-section">
              <h2>Amenities & media <span className="opt">(optional)</span></h2>
              <div className="field"><label htmlFor="b-feat">Amenities <span className="opt">(comma-separated)</span></label><input id="b-feat" className="input" placeholder="WiFi, USB charging, Reclining seats" value={form.features} onChange={set('features')} /></div>
              <div className="field"><label htmlFor="b-img">Photo URL</label><input id="b-img" type="url" className={cls('image')} placeholder="https://…" value={form.image} onChange={set('image')} />{err('image')}</div>
              <div className="field"><label htmlFor="b-desc">Description</label><textarea id="b-desc" className="textarea" rows={3} maxLength={2000} value={form.description} onChange={set('description')} placeholder="Anything passengers should know about this service." /></div>
            </section>
          </div>

          <aside className="card op-preview">
            <span className="eyebrow">Preview</span>
            <h3>{form.name || 'Bus name'}</h3>
            <p className="op-plate">{form.busNumber.toUpperCase() || 'KXX 000X'} · {form.type}</p>
            <ul className="op-facts">
              <li><FiNavigation size={14} /> {list(form.boardingPoints).join(', ') || 'Boarding points'}</li>
              <li><FiMapPin size={14} /> {list(form.droppingPoints).join(', ') || 'Dropping points'}</li>
              <li><FiCalendar size={14} /> {form.journeyDate ? formatDate(form.journeyDate) : 'Travel date'}</li>
              <li><FiClock size={14} /> {to12h(form.departure) || 'Departure time'}</li>
            </ul>
            <div className="op-fare"><span>{form.numberOfSeats || 0} seats · {form.left}+{form.right} layout</span><strong>{formatKES(form.fare)}</strong></div>
            {Object.keys(errors).some((k) => errors[k]) && <div className="alert alert-error"><FiAlertCircle size={16} /> Some fields need attention.</div>}
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={saving}>
              {saving ? <><Spinner /> Publishing…</> : <><FiPlusCircle size={18} /> Publish departure</>}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
};

export default CreateBus;
