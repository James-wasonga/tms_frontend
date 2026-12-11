import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSearch } from 'react-icons/fi';
import usePageTitle from '../../hooks/usePageTitle';
import '../content.css';

const NotFound = () => {
  usePageTitle('Page not found');
  const navigate = useNavigate();
  return (
    <div className="nf">
      <div>
        <div className="nf-code">404</div>
        <h1>This stop isn’t on our route</h1>
        <p>The page you’re looking for may have moved or no longer exists.</p>
        <div className="nf-actions">
          <Link to="/tickets" className="btn btn-primary"><FiSearch size={16} /> Find a bus</Link>
          <button className="btn btn-outline" onClick={() => navigate(-1)}><FiArrowLeft size={16} /> Go back</button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
