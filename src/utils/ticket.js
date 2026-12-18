import { seatLabels } from './format';

// Builds the ticket shown on the ticket page from a booking returned by the
// server, filling gaps from the copy saved on this device at checkout.
export const toTicket = (b, extra = {}) => {
  const seats = Array.isArray(b.seats) && b.seats.length ? b.seats : null;
  const fromServer = Array.isArray(b.passengersInfo) && b.passengersInfo.length
    ? b.passengersInfo.map((p) => ({ seat: Number(p.seat) + 1, name: p.name || '', id: p.idNumber || '' }))
    : null;
  const seatsInfo = fromServer || extra.seatsInfo
    || (seats ? seats.map((s) => ({ seat: s + 1, name: '', id: '' })) : seatLabels(b.seatNumber).map((s) => ({ seat: s, name: '', id: '' })));
  const total = Number(b.amount || b.price || extra.total || 0);
  return {
    ...extra,
    id: b._id || b.id || extra.id,
    reference: b.paymentRef || extra.reference,
    receipt: b.mpesaReceipt,
    createdAt: b.createdAt || extra.createdAt,
    pickupPoint: b.from || extra.pickupPoint || b.boardingPoints || '',
    destination: b.to || extra.destination || '',
    date: b.travelDate || extra.date || b.bus?.journeyDate,
    bus: b.busName || b.bus?.name || extra.bus || '',
    departureTime: b.departureTime || b.bus?.departure_time || extra.departureTime || '',
    fare: Number(b.bus?.fare || extra.fare || (seatsInfo.length ? total / seatsInfo.length : 0)),
    total,
    seatsInfo,
    bookedBy: extra.bookedBy || seatsInfo[0]?.name || '',
    paymentType: 'M-Pesa',
  };
};
