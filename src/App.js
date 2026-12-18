import { useState, useMemo, useEffect, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CartContext, UserContext } from './contexts';
import { Footer, Header, FloatingComponent, BottomTabs } from './components';
import { ToastProvider } from './components/ui';
import { useAutoLogout } from './hooks/useAutoLogout';
import { storage, EMPTY_CART } from './utils/storage';
import Home from './pages/Home';
import About from './pages/About';
import FAQ from './pages/FAQ';
import Search from './pages/Search';
import Blogs from './pages/Blogs';
import Contact from './pages/Contact';
import SelectSeat from './pages/SelectSeat';
import Legal from './pages/Legal';
import * as PayMent from './pages/Payment';
import * as Admin from './pages/Admin';
import * as Profile from './pages/Profile';
import * as Auth from './pages/Auth';
import NotFound from './pages/NotFound';
import TicketConfirmation from './pages/Ticket';

// Full-screen pages that render without the site header, footer and bottom nav.
const CHROMELESS = ['/login', '/register', '/forgot-password', '/reset-password', '/owner-forgot-password', '/owner-reset-password', '/owner-login', '/owner-register', '/admin'];
const OPERATOR_ROLES = ['owner', 'admin', 'superadmin'];

const AutoLogoutWatcher = () => {
  useAutoLogout();
  return null;
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const RequireAuth = ({ children, operator = false }) => {
  const [userData] = useContext(UserContext);
  const location = useLocation();
  if (!userData?.loggedIn) {
    return <Navigate to={operator ? '/owner-login' : '/login'} replace state={{ from: location }} />;
  }
  if (operator && !OPERATOR_ROLES.includes(userData?.data?.user?.role)) {
    return <Navigate to="/owner-login" replace state={{ from: location, notice: 'An operator account is required for that page.' }} />;
  }
  if (operator === 'super' && userData?.data?.user?.role !== 'superadmin') {
    return <Navigate to="/admin" replace />;
  }
  return children;
};

const Shell = () => {
  const { pathname } = useLocation();
  const chromeless = CHROMELESS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  return (
    <>
      <AutoLogoutWatcher />
      <ScrollToTop />
      {!chromeless && <Header />}
      <main id="main" className={`app-main${chromeless ? ' no-chrome' : ''}`}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/faqs" element={<FAQ />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/terms" element={<Legal page="terms" />} />
          <Route path="/privacy" element={<Legal page="privacy" />} />
          <Route path="/refund-policy" element={<Legal page="refunds" />} />
          <Route path="/photo-credits" element={<Legal page="credits" />} />

          {/* Search & booking flow */}
          <Route path="/tickets" element={<Search />} />
          <Route path="/search/:pickupPoint/:destinationPoint/:date" element={<Search />} />
          <Route path="/select-seat/:slug/:pickupPoint/:destinationPoint/:date" element={<SelectSeat />} />
          <Route path="/payment-gateway" element={<RequireAuth><PayMent.SelectPayment /></RequireAuth>} />
          <Route path="/pay/:paymentType" element={<RequireAuth><PayMent.Pay /></RequireAuth>} />
          <Route path="/ticket-confirmation" element={<TicketConfirmation />} />

          {/* Auth */}
          <Route path="/login" element={<Auth.LoginPage />} />
          <Route path="/register" element={<Auth.RegisterPage />} />
          <Route path="/forgot-password" element={<Auth.ForgotPassword />} />
          <Route path="/reset-password/:token" element={<Auth.ResetPassword />} />
          <Route path="/owner-forgot-password" element={<Auth.ForgotPassword operator />} />
          <Route path="/owner-reset-password/:token" element={<Auth.ResetPassword operator />} />
          <Route path="/owner-login" element={<Auth.OwnerLogin />} />
          <Route path="/owner-register" element={<Auth.OwnerRegister />} />

          {/* Operator & admin console */}
          <Route path="/admin" element={<RequireAuth operator><Admin.AdminLayout /></RequireAuth>}>
            <Route index element={<Admin.Overview />} />
            <Route path="bookings" element={<Admin.Bookings />} />
            <Route path="buses" element={<Admin.Buses />} />
            <Route path="buses/new" element={<Admin.BusForm />} />
            <Route path="buses/:slug" element={<Admin.Manifest />} />
            <Route path="buses/:slug/edit" element={<Admin.BusForm />} />
            <Route path="check-in" element={<Admin.CheckIn />} />
            <Route path="payments" element={<RequireAuth operator="super"><Admin.Payments /></RequireAuth>} />
            <Route path="operators" element={<RequireAuth operator="super"><Admin.Operators /></RequireAuth>} />
            <Route path="customers" element={<RequireAuth operator="super"><Admin.Customers /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
          <Route path="/create-bus" element={<Navigate to="/admin/buses/new" replace />} />

          {/* Account */}
          <Route path="/profile" element={<RequireAuth><Profile.Profile /></RequireAuth>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!chromeless && <BottomTabs />}
      {!chromeless && <Footer />}
      {!chromeless && <FloatingComponent />}
    </>
  );
};

const App = () => {
  // Hydrate synchronously so guarded routes don't redirect before storage is read.
  const [cartData, setCartData] = useState(() => ({ ...EMPTY_CART, ...(storage.getCart() || {}) }));
  const cartDataProvider = useMemo(() => [cartData, setCartData], [cartData]);

  const [userData, setUserData] = useState(() => storage.getUser() || { loggedIn: false, data: {} });
  const userDataProvider = useMemo(() => [userData, setUserData], [userData]);

  return (
    <CartContext.Provider value={cartDataProvider}>
      <UserContext.Provider value={userDataProvider}>
        <ToastProvider>
          <Router>
            <Shell />
          </Router>
        </ToastProvider>
      </UserContext.Provider>
    </CartContext.Provider>
  );
};

export default App;
