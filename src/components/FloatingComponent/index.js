import React, { useEffect, useState } from 'react';
import { FiArrowUp } from 'react-icons/fi';

const FloatingComponent = () => {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const handler = () => setShown(window.scrollY >= 600);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  if (!shown) return null;
  return (
    <button
      className="back-to-top no-print"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      style={{
        position: 'fixed', right: 20, bottom: 'calc(var(--bottom-nav-h) + 20px)', zIndex: 800,
        width: 44, height: 44, borderRadius: '50%', border: '1px solid var(--ink-200)',
        background: 'var(--surface)', color: 'var(--ink-800)', cursor: 'pointer',
        display: 'grid', placeItems: 'center', boxShadow: 'var(--shadow-md)',
        animation: 'fadeIn 0.2s ease both',
      }}
    >
      <FiArrowUp size={18} />
    </button>
  );
};

export default FloatingComponent;
