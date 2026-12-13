import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Badge } from '../components/Result.jsx';
import Icon from '../components/Icon.jsx';

export default function Dashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/scans/stats').then(setStats).catch((e) => setError(e.message));
  }, []);
  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="muted">Loading…</p>;

  const max = Math.max(1, ...stats.days.map((d) => d.total));
  const cards = [
    ['Total scans', stats.total, ''],
    ['Safe', stats.verdicts.safe || 0, 'safe'],
    ['Suspicious', stats.verdicts.suspicious || 0, 'suspicious'],
    ['Dangerous', stats.verdicts.dangerous || 0, 'dangerous'],
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Hello {user.name.split(' ')[0]}, here is your security overview.</p>
        </div>
        <Link className="btn" to="/scan">New scan</Link>
      </div>
      <div className="grid stats">
        {cards.map(([label, value, tone]) => (
          <div className={`card stat ${tone}`} key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="grid two">
        <section className="card">
          <h3>Last 7 days</h3>
          <div className="chart">
            {stats.days.map((d) => (
              <div className="col" key={d.date} title={`${d.date}: ${d.total} scans, ${d.threats} flagged`}>
                <small>{d.total}</small>
                <div className="track">
                  <div className="bar" style={{ height: `${(d.total / max) * 100}%` }}>
                    <div className="flag" style={{ height: d.total ? `${(d.threats / d.total) * 100}%` : 0 }} />
                  </div>
                </div>
                <small className="muted">{new Date(d.date).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })}</small>
              </div>
            ))}
          </div>
          <p className="legend muted"><i className="swatch all" /> Safe <i className="swatch bad" /> Flagged</p>
        </section>
        <section className="card">
          <h3>Scans by type</h3>
          {['url', 'message', 'file', 'website'].map((t) => (
            <div className="type-row" key={t}>
              <Icon name={t === 'url' ? 'link' : t} />
              <span>{t === 'url' ? 'URL' : t}</span>
              <div className="meter"><div style={{ width: `${((stats.types[t] || 0) / (stats.total || 1)) * 100}%` }} /></div>
              <strong>{stats.types[t] || 0}</strong>
            </div>
          ))}
        </section>
      </div>
      <section className="card">
        <h3>Recent scans</h3>
        {!stats.recent.length && <p className="muted">No scans yet. Run your first scan to see it here.</p>}
        {stats.recent.map((s) => (
          <Link className="row" to={`/report/${s._id}`} key={s._id}>
            <Icon name={s.type === 'url' ? 'link' : s.type} />
            <span className="grow truncate">{s.target}</span>
            <Badge verdict={s.verdict} />
          </Link>
        ))}
      </section>
    </>
  );
}
