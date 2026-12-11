import { useContext, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../contexts';
import { storage } from '../utils/storage';

const INACTIVITY_LIMIT_MS = 20 * 60 * 1000; // 20 minutes

// Reads the `exp` claim of a JWT without verifying it (verification is the server's job).
const tokenExpiry = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload?.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

export const useAutoLogout = () => {
  const [userData, setUserData] = useContext(UserContext);
  const navigate = useNavigate();
  const lastActivity = useRef(Date.now());

  useEffect(() => {
    if (!userData?.loggedIn) return undefined;

    const logout = (reason) => {
      storage.clearUser();
      setUserData({ loggedIn: false, data: {} });
      navigate('/login', { state: { notice: reason } });
    };

    const exp = tokenExpiry(userData?.data?.token);
    if (exp && exp <= Date.now()) {
      logout('Your session has expired. Please sign in again.');
      return undefined;
    }

    lastActivity.current = Date.now();
    const updateActivity = () => { lastActivity.current = Date.now(); };
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, updateActivity, { passive: true }));

    const interval = setInterval(() => {
      if (Date.now() - lastActivity.current >= INACTIVITY_LIMIT_MS) {
        logout('You were signed out after 20 minutes of inactivity.');
      } else if (exp && exp <= Date.now()) {
        logout('Your session has expired. Please sign in again.');
      }
    }, 10000);

    return () => {
      clearInterval(interval);
      events.forEach((e) => window.removeEventListener(e, updateActivity));
    };
  }, [userData?.loggedIn, userData?.data?.token, setUserData, navigate]);
};
