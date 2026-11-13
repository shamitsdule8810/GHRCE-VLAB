import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function RequireAuth({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem('token');

  if (token) return children;

  const goToLogin = () => {
    // Remember where the user was trying to go, so Login.js can send them
    // back here after a successful login instead of just to the home page.
    sessionStorage.setItem('redirectAfterLogin', location.pathname);
    navigate('/login');
  };

  return (
    <div className="auth-popup-overlay">
      <div className="auth-popup-card">
        <div className="auth-popup-icon">🔒</div>
        <h3>Login Required</h3>
        <p>Is experiment ko start karne ke liye pehle login karna zaroori hai.</p>
        <div className="auth-popup-actions">
          <button className="auth-popup-btn-secondary" onClick={() => navigate('/')}>
            Cancel
          </button>
          <button className="auth-popup-btn-primary" onClick={goToLogin}>
            Login →
          </button>
        </div>
      </div>
    </div>
  );
}
