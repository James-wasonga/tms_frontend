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

  // Payments
  mpesaSTK: `${BASEURL}/api/payments/mpesa-stk`,
  mpesaStatus: `${BASEURL}/api/payments/mpesa-status`,
};
