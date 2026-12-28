import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { NotificationBell } from '../components/NotificationBell';
import { useAuth } from '../hooks/useAuth';

const links = [
  { to: '/', label: 'خانه' },
  { to: '/products', label: 'محصولات' },
  { to: '/services', label: 'خدمات' },
  { to: '/blog', label: 'وبلاگ' },
  { to: '/about', label: 'درباره ما' },
  { to: '/contact', label: 'تماس با ما' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="logo" to="/" aria-label="ElemenHost خانه">
          <span className="logo-mark">E</span>
          <span>ElemenHost</span>
        </Link>
        <button
          className="menu-button"
          type="button"
          aria-label="منوی سایت"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          ☰
        </button>
        <nav
          className={`main-nav ${open ? 'is-open' : ''}`}
          aria-label="ناوبری اصلی"
        >
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <NotificationBell />
              {user.role === 'ADMIN' && (
                <Link className="text-link" to="/admin">
                  مدیریت
                </Link>
              )}
              <Link className="button button-small" to="/account/dashboard">
                حساب کاربری
              </Link>
              <button
                className="text-button"
                type="button"
                onClick={() => void logout().then(() => navigate('/'))}
              >
                خروج
              </button>
            </>
          ) : (
            <>
              <Link className="text-link" to="/login">
                ورود
              </Link>
              <Link className="button button-small" to="/register">
                ثبت‌نام
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
