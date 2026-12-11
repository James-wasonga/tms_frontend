import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { FiMenu, FiX, FiUser, FiLogOut, FiChevronDown, FiArrowRight, FiPhone, FiGrid } from 'react-icons/fi';
import { UserContext } from '../../contexts';
import { Logo } from '../ui';
import { storage } from '../../utils/storage';
import { SITE } from '../../config/site';
import './index.css';

const navLinks = [
  { to: '/tickets', label: 'Find buses' },
  { to: '/about', label: 'About' },
  { to: '/faqs', label: 'Help' },
  { to: '/blogs', label: 'Blog' },
  { to: '/contact', label: 'Contact' },
];

const OPERATOR_ROLES = ['owner', 'admin', 'superadmin'];

const Header = () => {
  const [userData, setUserData] = useContext(UserContext);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const user = userData?.data?.user || {};
  const isOperator = OPERATOR_ROLES.includes(user.role);
  const firstName = user.name?.split(' ')[0] || 'Account';
  const initial = user.name?.[0]?.toUpperCase() || 'U';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); setMenuOpen(false); }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  const logout = () => {
    storage.clearUser();
    setUserData({ loggedIn: false, data: {} });
    navigate('/');
  };

  const onDarkHero = location.pathname === '/' && !scrolled;

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className={`site-header${scrolled ? ' is-scrolled' : ''}${onDarkHero ? ' is-transparent' : ''}`}>
        <div className="container-x header-inner">
          <Logo light={onDarkHero} />

          <nav className="header-nav" aria-label="Main">
            {navLinks.map((link) => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {userData.loggedIn ? (
              <div className="account-menu" ref={menuRef}>
                <button
                  className="account-trigger"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <span className="avatar">{initial}</span>
                  <span className="account-name">{firstName}</span>
                  <FiChevronDown size={16} className={`chev${menuOpen ? ' open' : ''}`} />
                </button>
                {menuOpen && (
                  <div className="account-dropdown" role="menu">
                    <div className="dropdown-head">
                      <strong>{user.name || 'Your account'}</strong>
                      <span>{user.email}</span>
                    </div>
                    {isOperator ? (
                      <Link role="menuitem" to="/create-bus" className="dropdown-item"><FiGrid size={16} /> Operator console</Link>
                    ) : (
                      <Link role="menuitem" to="/profile" className="dropdown-item"><FiUser size={16} /> My trips & profile</Link>
                    )}
                    <button role="menuitem" className="dropdown-item danger" onClick={logout}><FiLogOut size={16} /> Sign out</button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="header-signin">Sign in</Link>
            )}
            <Link to="/tickets" className="btn btn-primary btn-sm header-cta">
              Book a ticket <FiArrowRight size={15} />
            </Link>
            <button
              className="hamburger"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
            >
              <FiMenu size={22} />
            </button>
          </div>
        </div>
      </header>

      <div className={`drawer-overlay${mobileOpen ? ' open' : ''}`} onClick={() => setMobileOpen(false)} aria-hidden="true" />
      <aside className={`mobile-drawer${mobileOpen ? ' open' : ''}`} aria-hidden={!mobileOpen} aria-label="Menu">
        <div className="drawer-top">
          <Logo onClick={() => setMobileOpen(false)} />
          <button className="drawer-close" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <FiX size={22} />
          </button>
        </div>

        {userData.loggedIn && (
          <div className="drawer-user">
            <span className="avatar lg">{initial}</span>
            <div>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
          </div>
        )}

        <nav className="drawer-nav" aria-label="Mobile">
          <NavLink to="/" end className={({ isActive }) => `drawer-link${isActive ? ' active' : ''}`}>Home</NavLink>
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `drawer-link${isActive ? ' active' : ''}`}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="drawer-footer">
          <Link to="/tickets" className="btn btn-primary btn-block">Book a ticket</Link>
          {userData.loggedIn ? (
            <>
              <Link to={isOperator ? '/create-bus' : '/profile'} className="btn btn-outline btn-block">
                {isOperator ? 'Operator console' : 'My trips & profile'}
              </Link>
              <button className="btn btn-danger-ghost btn-block" onClick={logout}><FiLogOut size={16} /> Sign out</button>
            </>
          ) : (
            <div className="drawer-auth">
              <Link to="/login" className="btn btn-outline">Sign in</Link>
              <Link to="/register" className="btn btn-dark">Create account</Link>
            </div>
          )}
          <a href={SITE.phoneHref} className="drawer-support"><FiPhone size={15} /> {SITE.phone}</a>
        </div>
      </aside>
    </>
  );
};

export default Header;
