import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api } from './api';
import { useAuth } from './auth';
import { useLang } from './i18n';
import { Gear, ScrollProgress } from './ui';
import Home from './pages/Home';

const Login = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Register })));
const Directory = lazy(() => import('./pages/Directory'));
const Company = lazy(() => import('./pages/Company'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Requests = lazy(() => import('./pages/Requests'));
const Messages = lazy(() => import('./pages/Messages'));
const Assistant = lazy(() => import('./pages/Assistant'));
const Admin = lazy(() => import('./pages/Admin'));
const Profile = lazy(() => import('./pages/Profile'));
const Links = lazy(() => import('./pages/Links'));
const Shared = lazy(() => import('./pages/Shared'));
const PageFallback = () => <div className="page container text-center pt-5"><div className="spinner-border text-warning" /></div>;

function Bell() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const { t } = useLang();
  const nav = useNavigate();
  const load = () => api('/notifications').then(setData).catch(() => {});
  useEffect(() => {
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, 15000);
    return () => clearInterval(id);
  }, []);
  const readAll = async () => { await api('/notifications/read-all', { method: 'POST' }); load(); };
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <div className="position-relative" ref={box}>
      <button className="btn btn-outline-secondary position-relative" onClick={() => setOpen(!open)} aria-label={t('notifications')}>
        <i className={`bi bi-bell ${data.unread > 0 ? 'ring' : ''}`} />
        {data.unread > 0 && <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">{data.unread}</span>}
      </button>
      {open && (
        <div className="notif-menu card p-2 shadow">
          <div className="d-flex justify-content-between align-items-center px-2 pb-2">
            <strong>{t('notifications')}</strong>
            <button className="btn btn-sm btn-link" onClick={readAll}>{t('mark_read')}</button>
          </div>
          {data.items.length === 0 && <div className="text-secondary p-2">{t('no_results')}</div>}
          {data.items.map((n) => (
            <button key={n.id} className="btn text-start border-0 py-2" style={{ opacity: n.read ? 0.6 : 1 }}
              onClick={() => { setOpen(false); if (n.link) nav(n.link); }}>
              <small>{n.text}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Navbar() {
  const { user, logout } = useAuth();
  const { t, lang, toggle } = useLang();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [pathname]); // close the mobile menu after following a link
  const link = (to, label) => <li className="nav-item"><NavLink className="nav-link" to={to} end={to === '/'}>{label}</NavLink></li>;
  return (
    <nav className="navbar navbar-expand-xl fixed-top">
      <div className="container">
        <Link className="navbar-brand fw-bold d-flex align-items-center gap-2" to="/">
          <Gear size={30} className="brand-mark position-static" /> IndNet
        </Link>
        <button className="navbar-toggler" type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu"><span className="navbar-toggler-icon" /></button>
        <div className={`collapse navbar-collapse ${menu ? 'show' : ''}`} id="nav">
          <ul className="navbar-nav me-auto">
            {link('/', t('nav_home'))}
            {user && link('/directory', t('nav_directory'))}
            {user && link('/assistant', t('nav_assistant'))}
            {user && user.role !== 'admin' && link('/dashboard', t('nav_dashboard'))}
            {user && user.role !== 'admin' && link('/requests', t('nav_requests'))}
            {user && link('/messages', t('nav_messages'))}
            {user && link('/links', t('nav_links'))}
            {user?.role === 'admin' && link('/admin', t('nav_admin'))}
          </ul>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button className="btn btn-outline-secondary" onClick={toggle}>{lang === 'en' ? 'العربية' : 'EN'}</button>
            {user ? (
              <>
                <Bell />
                {user.role !== 'admin' && <Link className="btn btn-outline-secondary" to="/profile"><i className="bi bi-person" /></Link>}
                <button className="btn btn-outline-amber" onClick={() => { logout(); nav('/'); }}>{t('logout')}</button>
              </>
            ) : (
              <>
                <Link className="btn btn-outline-secondary" to="/login">{t('login')}</Link>
                <Link className="btn btn-amber" to="/register">{t('register')}</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

function Protected({ children, admin }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="page container text-center pt-5"><div className="spinner-border text-warning" /></div>;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

// Signed-in users have no use for the login and sign-up forms
function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  const { state } = useLocation();
  if (ready && user) return <Navigate to={state?.from || (user.role === 'admin' ? '/admin' : '/dashboard')} replace />;
  return children;
}

export default function App() {
  const { t } = useLang();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]); // braces: scrollTo may return a Promise
  return (
    <>
      <ScrollProgress />
      <Navbar />
      <div key={pathname} className="route-fade">
      <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/s/:token" element={<Shared />} />
        <Route path="/links" element={<Protected><Links /></Protected>} />
        <Route path="/directory" element={<Protected><Directory /></Protected>} />
        <Route path="/companies/:id" element={<Protected><Company /></Protected>} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/requests" element={<Protected><Requests /></Protected>} />
        <Route path="/messages" element={<Protected><Messages /></Protected>} />
        <Route path="/assistant" element={<Protected><Assistant /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/admin" element={<Protected admin><Admin /></Protected>} />
        <Route path="*" element={<div className="page container text-center"><h1 className="display-3 text-amber">404</h1><p>{t('not_found')}</p><Link className="btn btn-amber" to="/">{t('nav_home')}</Link></div>} />
      </Routes>
      </Suspense>
      </div>
      <footer className="footer py-4 text-center"><small>{t('footer')}</small></footer>
    </>
  );
}
