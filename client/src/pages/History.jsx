import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Badge } from '../components/Result.jsx';
import Icon from '../components/Icon.jsx';

export default function History() {
  const [query, setQuery] = useState({ type: '', verdict: '', page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    api(`/scans?${new URLSearchParams(query)}`).then((d) => active && setData(d)).catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [query, version]);

  async function remove(id) {
    if (!confirm('Delete this scan?')) return;
    try {
      await api(`/scans/${id}`, { method: 'DELETE' });
      if (data.items.length === 1 && query.page > 1) setQuery({ ...query, page: query.page - 1 });
      else setVersion((v) => v + 1);
    } catch (e) {
      setError(e.message);
    }
  }

  const filter = (key, label, options) => (
    <select aria-label={label} value={query[key]} onChange={(e) => setQuery({ ...query, [key]: e.target.value, page: 1 })}>
      <option value="">{label}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>History</h1>
          <p className="muted">{data ? `${data.total} scans` : 'Loading…'}</p>
        </div>
        <div className="filters">
          {filter('type', 'All types', ['url', 'message', 'file', 'website'])}
          {filter('verdict', 'All results', ['safe', 'suspicious', 'dangerous'])}
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {data && (
        <section className="card">
          {!data.items.length && <p className="muted">Nothing to show.</p>}
          {data.items.map((s) => (
            <div className="row history" key={s._id}>
              <Icon name={s.type === 'url' ? 'link' : s.type} />
              <Link className="grow truncate" to={`/report/${s._id}`}>
                <span>{s.target}</span>
                <small className="muted">{new Date(s.createdAt).toLocaleString()}</small>
              </Link>
              <strong>{s.score}</strong>
              <Badge verdict={s.verdict} />
              <button className="link-btn" onClick={() => remove(s._id)}>Delete</button>
            </div>
          ))}
          <div className="pager">
            <button className="btn ghost" disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
            <span className="muted">Page {data.page} of {data.pages}</span>
            <button className="btn ghost" disabled={query.page >= data.pages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
          </div>
        </section>
      )}
    </>
  );
}
