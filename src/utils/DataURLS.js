// API base URL. Override with REACT_APP_API_URL in a .env file; otherwise
// development talks to the local backend and production builds to the hosted one.
const DEFAULT_URL =
  process.env.NODE_ENV === 'production'
    ? 'https://tms-backend-a6kg.onrender.com'
    : 'http://localhost:8085';

export const BASEURL = (process.env.REACT_APP_API_URL || DEFAULT_URL).replace(/\/$/, '');

export const DataURLS = {
  // Auth - User
  userSignUp: `${BASEURL}/api/auth-user/signup`,
  userSignIn: `${BASEURL}/api/auth-user/signin`,
  userForgotPassword: `${BASEURL}/api/auth-user/forgot-password`,
  userResetPassword: `${BASEURL}/api/auth-user/reset-password`,
  editProfile: `${BASEURL}/api/api-user/update`,
  editPassword: `${BASEURL}/api/api-user/change-password`,

  // Auth - Owner/Admin
  ownerSignUp: `${BASEURL}/api/auth-owner/signup`,
  ownerSignIn: `${BASEURL}/api/auth-owner/signin`,
  ownerForgotPassword: `${BASEURL}/api/auth-owner/forgot-password`,
  ownerResetPassword: `${BASEURL}/api/auth-owner/reset-password`,

  // Buses
  buses: `${BASEURL}/api/bus`,
  allBusesAvailable: `${BASEURL}/api/bus/all-bus-available`,
  search: `${BASEURL}/api/bus/search`,
  filter: `${BASEURL}/api/bus/filter`,

  // Locations
  locations: `${BASEURL}/api/locations`,

  // Travels
  travels: `${BASEURL}/api/travels`,

  // Bookings
  userBookings: `${BASEURL}/api/bookings/my`,
  createBooking: `${BASEURL}/api/bookings`,
  editBooking: `${BASEURL}/api/bookings/`,
  deleteBooking: `${BASEURL}/api/bookings/`,

  // Admin & operator console
  adminStats: `${BASEURL}/api/admin/stats`,
  adminPayments: `${BASEURL}/api/admin/payments`,
  myBuses: `${BASEURL}/api/bus/mine`,
  allBookings: `${BASEURL}/api/bookings/all`,
  ownerBookings: `${BASEURL}/api/bookings/owner`,
  busManifest: (slug) => `${BASEURL}/api/bookings/bus/${encodeURIComponent(slug)}`,
  counterSale: (slug) => `${BASEURL}/api/bookings/sold/${encodeURIComponent(slug)}`,
  bookingLookup: (code) => `${BASEURL}/api/bookings/lookup/${encodeURIComponent(code)}`,
  booking: (id) => `${BASEURL}/api/bookings/${id}`,
  cancelBooking: (id) => `${BASEURL}/api/bookings/${id}/cancel`,
  bus: (slug) => `${BASEURL}/api/bus/${encodeURIComponent(slug)}`,
  owners: `${BASEURL}/api/owners`,
  ownerStatus: (id) => `${BASEURL}/api/owners/${id}/status`,
  users: `${BASEURL}/api/users`,

  // Payments
  mpesaSTK: `${BASEURL}/api/payments/mpesa-stk`,
  mpesaStatus: `${BASEURL}/api/payments/mpesa-status`,
};
