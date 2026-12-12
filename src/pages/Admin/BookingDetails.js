import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCheck, FiExternalLink, FiRotateCcw, FiSlash } from 'react-icons/fi';
import { Spinner, useToast } from '../../components/ui';
import { DataURLS } from '../../utils/DataURLS';
import { formatKES } from '../../utils/format';
import { toTicket } from '../../utils/ticket';
import { Modal, RefundBadge, StatusBadge, bookingView, dateTime, shortDate, useAdmin } from './shared';

const Row = ({ label, children }) => (
  <div className="adm-dl-row"><dt>{label}</dt><dd>{children || '—'}</dd></div>
);

// Details and actions for one booking. onChange receives the updated booking.
const BookingDetails = ({ booking, onClose, onChange }) => {
  const { api } = useAdmin();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [refundNote, setRefundNote] = useState(booking.refundNote || '');
  const v = bookingView(booking);

  const run = async (key, url, opts, done) => {
    setBusy(key);
    const res = await api(url, opts);
    setBusy('');
    if (!res.ok) { toast.error(res.error); return; }
    const updated = res.data?.data || res.data;
    onChange(updated);
    toast.success(done);
  };

  const checkIn = (value) => run('checkin', DataURLS.booking(v.id), { method: 'PATCH', body: { checkedIn: value } },
    value ? `${v.passenger} marked as boarded.` : 'Check-in undone.');
  const cancel = () => run('cancel', DataURLS.cancelBooking(v.id), { method: 'POST', body: { reason: reason.trim() } },
    v.method === 'M-Pesa' ? 'Booking cancelled and seats released. Refund marked as due.' : 'Booking cancelled and seats released.')
    .then(() => setCancelling(false));
  const markRefunded = () => run('refund', DataURLS.booking(v.id), { method: 'PATCH', body: { refundStatus: 'refunded', refundNote: refundNote.trim() } },
    'Refund recorded.');

  const footer = cancelling ? (
    <>
      <button type="button" className="btn btn-outline" onClick={() => setCancelling(false)} disabled={busy === 'cancel'}>Keep booking</button>
      <button type="button" className="btn btn-danger" onClick={cancel} disabled={busy === 'cancel'}>
        {busy === 'cancel' ? <><Spinner /> Cancelling…</> : <><FiSlash size={16} /> Cancel booking</>}
      </button>
    </>
  ) : (
    <>
      {v.status !== 'cancelled' && (
        <button type="button" className="btn btn-outline" onClick={() => navigate('/ticket-confirmation', { state: { booking: toTicket(booking) } })}>
          <FiExternalLink size={16} /> View ticket
        </button>
      )}
      {v.status !== 'cancelled' && (
        <>
          <button type="button" className="btn btn-danger-ghost" onClick={() => setCancelling(true)}><FiSlash size={16} /> Cancel</button>
          {v.checkedIn ? (
            <button type="button" className="btn btn-outline" onClick={() => checkIn(false)} disabled={!!busy}>
              {busy === 'checkin' ? <Spinner /> : <FiRotateCcw size={16} />} Undo boarding
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => checkIn(true)} disabled={!!busy}>
              {busy === 'checkin' ? <Spinner /> : <FiCheck size={16} />} Mark boarded
            </button>
          )}
        </>
      )}
    </>
  );

  return (
    <Modal title={`Booking ${v.ref}`} onClose={onClose} footer={footer}>
      <div className="adm-detail-badges">
        <StatusBadge view={v} />
        <RefundBadge value={v.refund} />
        <span className="badge adm-badge-muted">{v.method}</span>
      </div>

      {cancelling ? (
        <div className="adm-cancel-box">
          <p>
            This frees seat{v.seats.length === 1 ? '' : 's'} <strong>{v.seats.join(', ')}</strong> on {v.bus} so they can be sold again.
            {v.method === 'M-Pesa' && <> The passenger paid <strong>{formatKES(v.amount)}</strong> by M-Pesa; the booking will be marked as needing a refund, which you send from your M-Pesa business account.</>}
          </p>
          <div className="field">
            <label htmlFor="cancel-reason">Reason <span className="opt">(optional, kept with the booking)</span></label>
            <textarea id="cancel-reason" className="textarea" rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Passenger requested, bus breakdown" autoFocus />
          </div>
        </div>
      ) : (
        <>
          <dl className="adm-dl">
            <Row label="Passenger">{v.passenger}</Row>
            <Row label="Phone">{v.phone && <a href={`tel:${v.phone}`}>{v.phone}</a>}</Row>
            <Row label="Email">{v.email && <a href={`mailto:${v.email}`}>{v.email}</a>}</Row>
            <Row label="Trip">{v.from}{v.to ? ` → ${v.to}` : ''}</Row>
            <Row label="Bus">{v.bus}{v.plate ? ` · ${v.plate}` : ''}</Row>
            <Row label="Travel date">{shortDate(v.travelDate)}{v.departure ? ` · ${v.departure}` : ''}</Row>
            <Row label="Seats">{v.seats.join(', ')}</Row>
            <Row label="Amount">{formatKES(v.amount)}</Row>
            <Row label="Payment">{v.method}{v.receipt ? ` · receipt ${v.receipt}` : ''}{v.soldBy && v.method === 'Counter' ? ` · sold by ${v.soldBy}` : ''}</Row>
            <Row label="Booked">{dateTime(v.createdAt)}</Row>
            {v.checkedIn && <Row label="Boarded">{dateTime(booking.checkedInAt)}{booking.checkedInBy?.name ? ` · by ${booking.checkedInBy.name}` : ''}</Row>}
            {v.status === 'cancelled' && (
              <Row label="Cancelled">{dateTime(booking.cancelledAt)}{booking.cancelledBy?.name ? ` · by ${booking.cancelledBy.name}` : ''}{booking.cancelReason ? ` · “${booking.cancelReason}”` : ''}</Row>
            )}
          </dl>
          {booking.passengersInfo?.length > 1 && (
            <div className="adm-passengers">
              <h3>Passengers</h3>
              <ul>{booking.passengersInfo.map((p) => <li key={p.seat}><span>Seat {Number(p.seat) + 1}</span><span>{p.name || '—'}</span><span>{p.idNumber || ''}</span></li>)}</ul>
            </div>
          )}
          {v.refund === 'pending' && (
            <div className="adm-refund-box">
              <h3>Refund due · {formatKES(v.amount)} to {v.phone || 'the passenger'}</h3>
              <p>Send the refund from your M-Pesa business account, then record it here.</p>
              <div className="adm-inline-form">
                <input className="input" maxLength={300} value={refundNote} onChange={(e) => setRefundNote(e.target.value)} placeholder="M-Pesa reversal code or note" aria-label="Refund note" />
                <button type="button" className="btn btn-primary" onClick={markRefunded} disabled={!!busy}>{busy === 'refund' ? <Spinner /> : <FiCheck size={16} />} Mark refunded</button>
              </div>
            </div>
          )}
          {v.refund === 'refunded' && booking.refundNote && <p className="adm-muted">Refund note: {booking.refundNote}</p>}
        </>
      )}
    </Modal>
  );
};

export default BookingDetails;
