import React from 'react';
import { FiCalendar, FiClock } from 'react-icons/fi';
import { formatDate, formatKES } from '../../utils/format';

const OrderSummary = ({ cart }) => {
  const seats = cart.seatsInfo || [];
  const total = (Number(cart.fare) || 0) * seats.length;

  return (
    <aside className="card order-summary" aria-label="Order summary">
      <h3>Order summary</h3>
      <div className="os-route">
        <strong>{cart.pickupPoint}</strong>
        <span className="os-line" aria-hidden="true" />
        <strong>{cart.destination}</strong>
      </div>
      <div className="os-meta">
        <span><FiCalendar size={13} /> {formatDate(cart.date) || '—'}</span>
        {cart.departureTime && <span><FiClock size={13} /> {cart.departureTime}</span>}
      </div>
      <p className="os-bus">{cart.bus}</p>

      <ul className="os-lines">
        {seats.map((s) => (
          <li key={s.seat}>
            <span><b>Seat {s.seat}</b> · {s.name || 'Passenger'}</span>
            <span>{formatKES(cart.fare)}</span>
          </li>
        ))}
      </ul>
      <div className="os-total">
        <span>Total to pay</span>
        <strong>{formatKES(total)}</strong>
      </div>
    </aside>
  );
};

export default OrderSummary;
