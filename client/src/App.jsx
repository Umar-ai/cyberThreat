import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { api, token } from './api.js';
import Icon from './components/Icon.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Scanner from './pages/Scanner.jsx';
import History from './pages/History.jsx';
import Report from './pages/Report.jsx';
import About from './pages/About.jsx';

const LINKS = [
  ['/', 'dashboard', 'Dashboard'],
  ['/scan', 'scan', 'Scan'],
  ['/history', 'history', 'History'],
  ['/model', 'cpu', 'AI model'],
];

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token.get()));
  const logout = () => {
    token.clear();
    setUser(null);
  };

  useEffect(() => {
    window.addEventListener('logout', logout);
    if (token.get()) api('/auth/me').then((d) => setUser(d.user)).catch(() => {}).finally(() => setLoading(false));
    return () => window.removeEventListener('logout', logout);
  }, []);

  if (loading) return <div className="center muted">Loading…</div>;
  if (!user) return <Auth onLogin={setUser} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="logo"><Icon name="shield" /></span>
          ThreatLens
        </div>
        <nav>
          {LINKS.map(([to, icon, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="account">
          <strong>{user.name}</strong>
          <small className="muted">{user.email}</small>
        </div>
      </aside>
      <header className="topbar">
        <div className="brand mobile-only">
          <span className="logo"><Icon name="shield" /></span>
          ThreatLens
        </div>
        <div className="actions">
          <ThemeToggle />
          <button className="icon-btn" onClick={logout} aria-label="Log out" title="Log out"><Icon name="logout" /></button>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/scan" element={<Scanner />} />
          <Route path="/history" element={<History />} />
          <Route path="/report/:id" element={<Report />} />
          <Route path="/model" element={<About />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
