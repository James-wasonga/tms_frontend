import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { FiCheck, FiDownload, FiList, FiHome, FiCalendar, FiClock, FiUser } from 'react-icons/fi';
import { FaTicket } from 'react-icons/fa6';
import { BookingSteps, EmptyState, Logo } from '../../components/ui';
import { formatDate, formatKES } from '../../utils/format';
import { storage } from '../../utils/storage';
import usePageTitle from '../../hooks/usePageTitle';
import './index.css';

export const ticketNumber = (id) => `ML-${String(id || '').slice(-8).toUpperCase()}`;

const TicketConfirmation = () => {
  usePageTitle('Your e-ticket');
  const location = useLocation();
  const booking = location.state?.booking || storage.getLastBooking();

  if (!booking) {
    return (
      <div className="ticket-page">
        <div className="container-x ticket-empty">
          <div className="card">
            <EmptyState
              icon={<FaTicket size={24} />}
              title="No ticket to show"
              description="Tickets appear here right after a successful payment. You can find all your past bookings under My trips."
              action={<>
                <Link to="/profile" className="btn btn-primary">Go to My trips</Link>
                <Link to="/tickets" className="btn btn-outline">Book a trip</Link>
              </>}
            />
          </div>
        </div>
      </div>
    );
  }

  const number = ticketNumber(booking.id);
  const seats = booking.seatsInfo || [];

  return (
    <div className="ticket-page">
      <div className="container-x ticket-wrap">
        <div className="ticket-success no-print">
          <span className="success-mark"><FiCheck size={30} strokeWidth={3} /></span>
          <h1>You’re booked!</h1>
          <p>Show the QR code for each passenger when boarding. A copy is saved under <strong>My trips</strong>.</p>
          <div className="success-steps"><BookingSteps current={3} /></div>
        </div>

        <article className="boarding-pass" aria-label={`E-ticket ${number}`}>
          <header className="bp-head">
            <Logo light />
            <div className="bp-number">
              <small>Ticket no.</small>
              <strong>{number}</strong>
            </div>
          </header>

          <div className="bp-route">
            <div>
              <small>From</small>
              <strong>{booking.pickupPoint}</strong>
            </div>
            <div className="bp-track" aria-hidden="true"><span /></div>
            <div className="right">
              <small>To</small>
              <strong>{booking.destination}</strong>
            </div>
          </div>

          <dl className="bp-facts">
            <div><dt><FiCalendar size={12} /> Date</dt><dd>{formatDate(booking.date) || '—'}</dd></div>
            <div><dt><FiClock size={12} /> Departs</dt><dd>{booking.departureTime || '—'}</dd></div>
            <div><dt>Bus</dt><dd>{booking.bus || '—'}</dd></div>
            <div><dt><FiUser size={12} /> Booked by</dt><dd>{booking.bookedBy || '—'}</dd></div>
          </dl>

          <div className="bp-perf" aria-hidden="true" />

          <div className="bp-passes">
            {seats.map((s) => (
              <div className="bp-pass" key={s.seat}>
                <div className="bp-qr">
                  <QRCodeSVG
                    value={JSON.stringify({ t: number, b: booking.id, s: s.seat, n: s.name })}
                    size={112}
                    level="M"
                    fgColor="#0b1324"
                  />
                </div>
                <div className="bp-pass-info">
                  <span className="seat-big">Seat {s.seat}</span>
                  <strong>{s.name || 'Passenger'}</strong>
                  {s.id && <span className="muted">ID {s.id}</span>}
                  <span className="muted">{formatKES(booking.fare)}</span>
                </div>
              </div>
            ))}
          </div>

          <footer className="bp-foot">
            <div>
              <small>Paid via {booking.paymentType || 'M-Pesa'}</small>
              <strong>{formatKES(booking.total)}</strong>
            </div>
            <span className="badge badge-brand"><FiCheck size={12} /> Confirmed</span>
          </footer>
        </article>

        <div className="ticket-actions no-print">
          <button className="btn btn-primary" onClick={() => window.print()}><FiDownload size={16} /> Download / print</button>
          <Link to="/profile" className="btn btn-outline"><FiList size={16} /> My trips</Link>
          <Link to="/" className="btn btn-ghost"><FiHome size={16} /> Home</Link>
        </div>
        <p className="ticket-note no-print">Please arrive at the boarding point at least 30 minutes before departure with a valid ID.</p>
      </div>
    </div>
  );
};

export default TicketConfirmation;
