export const formatKES = (amount) => `KES ${Number(amount || 0).toLocaleString('en-KE')}`;

// Accepts a Date, an epoch-ms number/string or an ISO string.
export const toDate = (value) => {
  if (value === null || value === undefined || value === '' || value === 'null' || value === '0' || value === 0) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const asNum = Number(value);
  const d = !isNaN(asNum) && String(value).trim() !== '' ? new Date(asNum) : new Date(value);
  return isNaN(d.getTime()) ? null : d;
};

export const formatDate = (value, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => {
  const d = toDate(value);
  return d ? d.toLocaleDateString('en-KE', opts) : '';
};

export const toISODay = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Parses "08:30 PM" / "20:30" into minutes since midnight.
export const minutesFromTime = (timeStr) => {
  if (!timeStr) return 0;
  const match = String(timeStr).match(/(\d+):(\d+)\s*(AM|PM)?/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3];
  if (ampm) {
    if (ampm.toUpperCase() === 'PM' && hours < 12) hours += 12;
    if (ampm.toUpperCase() === 'AM' && hours === 12) hours = 0;
  }
  return hours * 60 + minutes;
};

// Seats are stored zero-based by the API; passengers see them one-based.
export const seatLabels = (seatNumber) =>
  String(seatNumber ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '' && !isNaN(Number(s)))
    .map((s) => Number(s) + 1);
