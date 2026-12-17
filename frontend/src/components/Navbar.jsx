import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getImageUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import FloralCrest from './FloralCrest';

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const { itemCount, clearCartState } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const onLogout = () => {
    clearCartState();
    logout();
    setMenuOpen(false);
    navigate('/login', { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-top-row">
          <NavLink to="/products" className="navbar-brand" onClick={closeMenu}>
            <FloralCrest />
            Maison <span>Pétale</span>
          </NavLink>

          <button
            type="button"
            className="hamburger-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="hamburger-line" />
            <span className="hamburger-line" />
            <span className="hamburger-line" />
          </button>
        </div>

        <nav className={`navbar-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink
            to="/products"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Boutique
          </NavLink>
          <NavLink
            to="/cart"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Cart
            {itemCount > 0 && (
              <span className="nav-badge" aria-label={`${itemCount} items in cart`}>
                {itemCount}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/orders"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Orders
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Profile
          </NavLink>
          {role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              Atelier Admin
            </NavLink>
          )}

          {user && (
            <div className="nav-user">
              {user.profilePic ? (
                <img
                  src={getImageUrl(user.profilePic)}
                  alt={user.name || 'User avatar'}
                  className="nav-avatar"
                />
              ) : (
                <span className="nav-avatar-fallback" aria-hidden="true">
                  {(user.name || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="nav-username">{user.name}</span>
            </div>
          )}

          <button type="button" onClick={onLogout} className="nav-logout">
            Sign Out
          </button>
        </nav>
      </div>
    </header>
  );
}
