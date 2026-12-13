import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Result from '../components/Result.jsx';

export default function Report() {
  const { id } = useParams();
  const [scan, setScan] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/scans/${id}`).then(setScan).catch((e) => setError(e.message));
  }, [id]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Scan report</h1>
          {scan && <p className="muted">{scan.type.toUpperCase()} scan, {new Date(scan.createdAt).toLocaleString()}</p>}
        </div>
        <div className="filters no-print">
          <Link className="btn ghost" to="/history">Back</Link>
          <button className="btn" onClick={() => window.print()} disabled={!scan}>Print or save PDF</button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {scan && <Result scan={scan} />}
    </>
  );
}
