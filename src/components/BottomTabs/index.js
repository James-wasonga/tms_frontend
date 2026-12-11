import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { FiHome, FiSearch, FiCompass, FiUser } from 'react-icons/fi';
import { FaTicket } from 'react-icons/fa6';
import './index.css';

const tabs = [
  { to: '/', label: 'Home', icon: FiHome, end: true },
  { to: '/tickets', label: 'Search', icon: FiSearch, match: ['/tickets', '/search', '/select-seat'] },
  { to: '/profile', label: 'Trips', icon: FaTicket },
  { to: '/faqs', label: 'Help', icon: FiCompass },
  { to: '/profile?tab=account', label: 'Account', icon: FiUser, matchQuery: 'tab=account' },
];

// Mobile app-style bottom navigation. Hidden on pages that have their own sticky action bar.
const HIDE_ON = ['/select-seat', '/pay/', '/payment-gateway'];

const BottomTabs = () => {
  const { pathname, search } = useLocation();
  if (HIDE_ON.some((p) => pathname.startsWith(p))) return null;

  const isActive = (tab) => {
    if (tab.matchQuery) return pathname === '/profile' && search.includes(tab.matchQuery);
    if (tab.to === '/profile') return pathname === '/profile' && !search.includes('tab=account');
    if (tab.match) return tab.match.some((m) => pathname.startsWith(m));
    return tab.end ? pathname === tab.to : pathname.startsWith(tab.to);
  };

  return (
    <nav className="bottom-tabs no-print" aria-label="Quick navigation">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = isActive(tab);
        return (
          <NavLink key={tab.label} to={tab.to} className={`bt-item${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
            <Icon size={20} />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};

export default BottomTabs;
