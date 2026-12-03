import { Suspense } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useOnline } from '../hooks/useOnline.js';
import { isDemo } from '../services/app.js';
import { Loader } from './ui.jsx';

export default function Layout() {
  const { t, lang, setLang } = useI18n();
  const { user, logout } = useAuth();
  const online = useOnline();
  const links = [
    ['/', 'home'],
    ['/restaurants', 'restaurants'],
    ['/dashboard', 'dashboard'],
    ['/profile', 'profile'],
  ];
  return (
    <>
      {!online && (
        <div className="bar bad" role="status">
          {t('offlineBar')}
        </div>
      )}
      <div className="bar">{t(isDemo ? 'demoBanner' : 'catalogDemo')}</div>
      <header>
        <Link to="/" className="logo">
          Toi<span>Planner</span>
        </Link>
        <nav className="top">
          {[...links, ['/staff', 'staff'], ['/about', 'about']].map(([to, k]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {t(k)}
            </NavLink>
          ))}
        </nav>
        <div className="row">
          <span className={`dot ${online ? '' : 'off'}`} title={online ? 'online' : 'offline'} />
          <button
            className="btn ghost"
            onClick={() => setLang(lang === 'kk' ? 'ru' : 'kk')}
            aria-label={t('language')}
          >
            {lang === 'kk' ? 'РУС' : 'ҚАЗ'}
          </button>
          {user ? (
            <>
              <span className="muted who">{user.name}</span>
              <button className="btn ghost" onClick={logout}>
                {t('logout')}
              </button>
            </>
          ) : (
            <Link className="btn" to="/login">
              {t('login')}
            </Link>
          )}
        </div>
      </header>
      <main>
        <Suspense fallback={<Loader />}>
          <Outlet />
        </Suspense>
      </main>
      <nav className="bottom">
        {links.map(([to, k]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {t(k)}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
export function Protected() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader />;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
