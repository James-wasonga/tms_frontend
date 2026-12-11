const CART_KEY = 'seatsData';
const USER_KEY = 'app_user';
const LAST_BOOKING_KEY = 'movelink_last_booking';
const TRIPS_KEY = 'movelink_trips';

const read = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode / quota) */
  }
};

export const EMPTY_CART = {
  seats: [], fare: 0, bus: '', seatsInfo: [],
  pickupPoint: '', destination: '', date: null, busSlug: '', departureTime: '',
};

export const storage = {
  getCart: () => read(CART_KEY),
  setCart: (cart) => write(CART_KEY, cart),
  clearCart: () => write(CART_KEY, null),
  getUser: () => read(USER_KEY),
  setUser: (user) => write(USER_KEY, user),
  // Signing out wipes personal data (passenger names, IDs, tickets) from shared devices.
  clearUser: () => [USER_KEY, LAST_BOOKING_KEY, TRIPS_KEY, CART_KEY].forEach((k) => write(k, null)),
  getLastBooking: () => read(LAST_BOOKING_KEY),
  setLastBooking: (b) => {
    write(LAST_BOOKING_KEY, b);
    // Keep full trip details per booking id; the API currently doesn't store route/date.
    if (b?.id) {
      const trips = read(TRIPS_KEY) || {};
      trips[b.id] = b;
      write(TRIPS_KEY, trips);
    }
  },
  getTrips: () => read(TRIPS_KEY) || {},
};
