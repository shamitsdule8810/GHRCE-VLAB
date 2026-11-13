import React, { useState, useRef, useEffect } from 'react';

export default function UserMenu({ user }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = (user?.name || '?')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const firstName = (user?.name || 'Student').split(' ')[0];

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  return (
    <div className="user-menu" ref={menuRef}>
      <button className="user-menu-trigger" onClick={() => setOpen(!open)}>
        <span className="user-menu-avatar">{initials}</span>
        <span className="user-menu-name">{firstName}</span>
        <span className={`user-menu-chevron ${open ? 'open' : ''}`}>▾</span>
      </button>

      {open && (
        <div className="user-menu-dropdown">
          <a href="/dashboard" className="user-menu-item">
            <span className="user-menu-item-icon">📊</span> Student Dashboard
          </a>
          <a href="/edit-profile" className="user-menu-item">
            <span className="user-menu-item-icon">✏️</span> Edit Profile
          </a>
          <div className="user-menu-divider" />
          <button className="user-menu-item user-menu-logout" onClick={handleLogout}>
            <span className="user-menu-item-icon">🚪</span> Logout
          </button>
        </div>
      )}
    </div>
  );
}
