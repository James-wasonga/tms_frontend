import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { FiAlertCircle, FiArrowLeft, FiCalendar, FiClock, FiMapPin, FiNavigation, FiPlusCircle, FiSave } from 'react-icons/fi';
import { Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatDate, formatKES, minutesFromTime } from '../../utils/format';
import usePageTitle from '../../hooks/usePageTitle';
import { LoadError, PageHead, kenyaToday, takenSeats, useAdmin } from './shared';
import './busForm.css';

const BUS_TYPES = ['AC', 'Delux', 'Normal', 'Suspense AC', 'Suspense Delux'];
const EMPTY = {
  name: '', busNumber: '', type: 'Normal', fare: '', numberOfSeats: '44',
  journeyDate: '', departure: '', boardingPoints: '', droppingPoints: '',
  features: '', description: '', image: '', left: 2, right: 2, isAvailable: true,
};
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const to12h = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const to24h = (time) => {
  if (!time) return '';
  const mins = minutesFromTime(time);
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
};
const fromBus = (b) => ({
  name: b.name || '',
  busNumber: b.busNumber || '',
  type: b.type || 'Normal',
  fare: String(b.fare ?? ''),
  numberOfSeats: String(b.numberOfSeats ?? 44),
  journeyDate: b.journeyDate || '',
  departure: to24h(b.departure_time),
  boardingPoints: (b.boardingPoints || []).join(', '),
  droppingPoints: (b.droppingPoints || []).join(', '),
  features: (b.features || []).join(', '),
  description: b.description || '',
  image: b.image || '',
  left: Number(b.seatsConfiguration?.left) || 2,
  right: Number(b.seatsConfiguration?.right) || 2,
  isAvailable: b.isAvailable !== false,
});

// Add a departure, edit one (/admin/buses/:slug/edit) or copy one to a new date (?copy=slug).
const BusForm = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const copyFrom = params.get('copy');
  const editing = Boolean(slug);
  usePageTitle(editing ? 'Edit departure' : 'Add a departure');
  const navigate = useNavigate();
  const toast = useToast();
  const { api, user, isSuper } = useAdmin();
  const [form, setForm] = useState(EMPTY);
  const [original, setOriginal] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [load, setLoad] = useState({ loading: Boolean(slug || copyFrom), error: '' });
  const source = slug || copyFrom;
  const today = kenyaToday();

  useEffect(() => {
    if (!source) { setForm(EMPTY); setOriginal(null); return undefined; }
    let alive = true;
    (async () => {
      setLoad({ loading: true, error: '' });
      const res = await api(DataURLS.bus(source));
      if (!alive) return;
      if (!res.ok) { setLoad({ loading: false, error: res.error }); return; }
      const f = fromBus(res.data);
      setOriginal(res.data);
      setForm(editing ? f : { ...f, journeyDate: '', isAvailable: true });
      setLoad({ loading: false, error: '' });
    })();
    return () => { alive = false; };
  }, [api, source, editing]);

  const minSeats = useMemo(() => {
    if (!editing || !original) return 1;
    const taken = [...takenSeats(original)];
    return taken.length ? Math.max(...taken) + 1 : 1;
  }, [editing, original]);
  const sold = editing && original ? takenSeats(original).size : 0;

  const set = (k) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Required';
    else if (form.name.trim().length > 32) e.name = 'Max 32 characters';
    if (!form.busNumber.trim()) e.busNumber = 'Required';
    if (!(Number(form.fare) > 0)) e.fare = 'Enter a fare above 0';
    const seats = Number(form.numberOfSeats);
    if (!Number.isInteger(seats) || seats < 1 || seats > 90) e.numberOfSeats = '1–90 seats';
    else if (seats < minSeats) e.numberOfSeats = `Seat ${minSeats} is already booked, so keep at least ${minSeats} seats`;
    if (!form.journeyDate) e.journeyDate = 'Required';
    else if (!editing && form.journeyDate < today) e.journeyDate = 'Pick today or a later date';
    if (!form.departure) e.departure = 'Required';
    if (!list(form.boardingPoints).length) e.boardingPoints = 'Add at least one boarding point';
    if (!list(form.droppingPoints).length) e.droppingPoints = 'Add at least one dropping point';
    const imageChanged = !original || form.image.trim() !== (original.image || '');
    if (form.image && imageChanged && !/^https:\/\//i.test(form.image.trim())) e.image = 'Must be a full https:// link';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { toast.error('Please fix the highlighted fields.'); return; }
    setSaving(true);
    const body = {
      name: form.name.trim(),
      type: form.type,
      busNumber: form.busNumber.trim().toUpperCase(),
      fare: Number(form.fare),
      numberOfSeats: Number(form.numberOfSeats),
      departure_time: to12h(form.departure),
      journeyDate: form.journeyDate,
      boardingPoints: list(form.boardingPoints),
      droppingPoints: list(form.droppingPoints),
      features: list(form.features),
      description: form.description.trim(),
      image: form.image.trim(),
      seatsConfiguration: { left: Number(form.left), right: Number(form.right) },
    };
    if (editing) body.isAvailable = form.isAvailable;
    const res = await api(editing ? DataURLS.bus(slug) : DataURLS.buses, { method: editing ? 'PUT' : 'POST', body });
    setSaving(false);
    if (!res.ok) { toast.error(res.error); return; }
    if (editing) {
      toast.success('Departure updated.');
      navigate(`/admin/buses/${res.data.slug || slug}`, { replace: true });
    } else {
      toast.success(`${body.name} on ${formatDate(body.journeyDate)} is now on sale.`);
      navigate(`/admin/buses/${res.data.slug}`);
    }
  };

  const err = (k) => errors[k] && <span className="field-error">{errors[k]}</span>;
  const cls = (k, base = 'input') => `${base}${errors[k] ? ' is-invalid' : ''}`;
  const pending = !isSuper && user.isVerified === false && !editing;

  if (load.loading) return <div className="adm-loading"><Spinner large /></div>;
  if (load.error) return <LoadError error={load.error} onRetry={() => navigate(0)} />;

  return (
    <>
      <Link to={editing ? `/admin/buses/${slug}` : '/admin/buses'} className="adm-back"><FiArrowLeft size={15} /> {editing ? 'Back to departure' : 'Buses & trips'}</Link>
      <PageHead
        title={editing ? `Edit ${original?.name || 'departure'}` : copyFrom ? 'Duplicate departure' : 'Add a departure'}
        subtitle={editing
          ? `${sold} seat${sold === 1 ? ' is' : 's are'} already sold. Passengers keep their seats when you edit.`
          : copyFrom ? 'Same bus and route; pick the new date and time.' : 'Publish a bus, its schedule and route so passengers can book seats.'}
      />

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
            {editing && original && Number(form.fare) !== Number(original.fare) && sold > 0 && (
              <p className="field-hint">The new fare applies to new bookings. Passengers who already paid keep their price.</p>
            )}
          </section>

          <section className="card op-section">
            <h2>Schedule</h2>
            <div className="op-grid">
              <div className="field"><label htmlFor="b-date">Travel date</label><input id="b-date" type="date" className={cls('journeyDate')} min={editing ? undefined : today} value={form.journeyDate} onChange={set('journeyDate')} />{err('journeyDate')}</div>
              <div className="field"><label htmlFor="b-time">Departure time</label><input id="b-time" type="time" className={cls('departure')} value={form.departure} onChange={set('departure')} />{err('departure')}</div>
            </div>
            {editing && sold > 0 && original && (form.journeyDate !== original.journeyDate || to12h(form.departure) !== original.departure_time) && (
              <div className="alert alert-warning"><FiAlertCircle size={16} /> {sold} passenger{sold === 1 ? ' has' : 's have'} booked this departure. Let them know about the new date or time.</div>
            )}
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
              <div className="field"><label htmlFor="b-seats">Total seats</label><input id="b-seats" type="number" min={minSeats} max="90" className={cls('numberOfSeats')} value={form.numberOfSeats} onChange={set('numberOfSeats')} />{err('numberOfSeats')}</div>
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
          {editing && (
            <label className="checkbox adm-sales-toggle">
              <input type="checkbox" checked={form.isAvailable} onChange={set('isAvailable')} />
              <span><strong>Open for booking</strong><small>Untick to pause online sales. Existing bookings are kept.</small></span>
            </label>
          )}
          {pending && <div className="alert alert-warning"><FiAlertCircle size={16} /> Your account is awaiting approval, so publishing will be blocked until an admin approves it.</div>}
          {Object.keys(errors).some((k) => errors[k]) && <div className="alert alert-error"><FiAlertCircle size={16} /> Some fields need attention.</div>}
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={saving}>
            {saving
              ? <><Spinner /> {editing ? 'Saving…' : 'Publishing…'}</>
              : editing ? <><FiSave size={18} /> Save changes</> : <><FiPlusCircle size={18} /> Publish departure</>}
          </button>
        </aside>
      </form>
    </>
  );
};

export default BusForm;
