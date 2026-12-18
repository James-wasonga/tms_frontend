import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FiBarChart2, FiCheckSquare, FiClipboard, FiCreditCard, FiExternalLink, FiLogOut, FiMenu, FiPlusCircle, FiTruck, FiUsers, FiBriefcase, FiX, FiAlertTriangle,
} from 'react-icons/fi';
import { UserContext } from '../../contexts';
import { Logo } from '../../components/ui';
import { request } from '../../utils/api';
import { storage } from '../../utils/storage';
import { AdminContext } from './shared';
import './admin.css';

const NAV = [
  { to: '/admin', label: 'Overview', icon: FiBarChart2, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: FiClipboard },
  { to: '/admin/buses', label: 'Buses & trips', icon: FiTruck },
  { to: '/admin/check-in', label: 'Check-in', icon: FiCheckSquare },
  { to: '/admin/payments', label: 'Payments', icon: FiCreditCard, superOnly: true },
  { to: '/admin/operators', label: 'Operators', icon: FiBriefcase, superOnly: true },
  { to: '/admin/customers', label: 'Customers', icon: FiUsers, superOnly: true },
];

const AdminLayout = () => {
  const [userData, setUserData] = useContext(UserContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const user = useMemo(() => userData?.data?.user || {}, [userData]);
  const token = userData?.data?.token;
  const isSuper = user.role === 'superadmin';

  useEffect(() => { setNavOpen(false); }, [location.pathname]);

  const signOut = useCallback((notice) => {
    storage.clearUser();
    setUserData({ loggedIn: false, data: {} });
    navigate('/owner-login', { replace: true, state: notice ? { notice, from: location } : undefined });
  }, [navigate, setUserData, location]);

  // Every console request goes through here so an expired session signs out once.
  const api = useCallback(async (url, opts = {}) => {
    const res = await request(url, { ...opts, token });
    if (res.status === 401) signOut('Your session expired. Please sign in again.');
    return res;
  }, [token, signOut]);

  const ctx = useMemo(() => ({ api, user, isSuper, token }), [api, user, isSuper, token]);
  const pending = !isSuper && user.isVerified === false;

  return (
    <AdminContext.Provider value={ctx}>
      <div className={`adm${navOpen ? ' nav-open' : ''}`}>
        <aside className="adm-side" aria-label="Console navigation">
          <div className="adm-side-top">
            <Logo to="/admin" light />
            <button type="button" className="adm-icon-btn adm-close" onClick={() => setNavOpen(false)} aria-label="Close menu"><FiX size={20} /></button>
          </div>
          <span className="adm-side-label">{isSuper ? 'Admin console' : 'Operator console'}</span>
          <nav className="adm-nav">
            {NAV.filter((n) => !n.superOnly || isSuper).map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `adm-nav-link${isActive ? ' active' : ''}`}>
                <Icon size={18} /> {label}
              </NavLink>
            ))}
          </nav>
          <Link to="/admin/buses/new" className="btn btn-primary btn-block adm-new"><FiPlusCircle size={17} /> Add departure</Link>
          <div className="adm-side-foot">
            <div className="adm-me">
              <span className="adm-avatar">{(user.name || 'A')[0].toUpperCase()}</span>
              <span className="adm-me-text">
                <strong>{user.name || 'Operator'}</strong>
                <small>{isSuper ? 'Superadmin' : 'Operator'}</small>
              </span>
            </div>
            <Link to="/" className="adm-nav-link"><FiExternalLink size={17} /> View website</Link>
            <button type="button" className="adm-nav-link" onClick={() => signOut()}><FiLogOut size={17} /> Sign out</button>
          </div>
        </aside>
        <div className="adm-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />

        <div className="adm-body">
          <header className="adm-topbar">
            <button type="button" className="adm-icon-btn" onClick={() => setNavOpen(true)} aria-label="Open menu"><FiMenu size={20} /></button>
            <Logo to="/admin" />
          </header>
          {pending && (
            <div className="alert alert-warning adm-banner">
              <FiAlertTriangle size={16} />
              <span>Your operator account is awaiting approval. You can look around, but new departures can be published once an admin approves you.</span>
            </div>
          )}
          <div className="adm-main">
            <Outlet />
          </div>
        </div>
      </div>
    </AdminContext.Provider>
  );
};

export default AdminLayout;
