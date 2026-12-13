import { useEffect, useState } from 'react';
import { api } from '../api.js';

const pct = (v) => `${(v * 100).toFixed(1)}%`;

export default function About() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/scans/model').then(setData).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>AI model</h1>
          <p className="muted">How well the two classifiers do on data held back from training (80/20 split).</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="grid two">
        {data && Object.entries(data).map(([key, m]) => (
          <section className="card" key={key}>
            <h3>{key === 'url' ? 'URL classifier' : 'Message classifier'}</h3>
            <p className="muted">{m.algorithm}</p>
            <div className="grid four">
              {['accuracy', 'precision', 'recall', 'f1'].map((n) => (
                <div key={n}><small className="muted">{n}</small><strong className="big">{pct(m[n])}</strong></div>
              ))}
            </div>
            <table>
              <thead><tr><th /><th>Predicted threat</th><th>Predicted safe</th></tr></thead>
              <tbody>
                <tr><th>Actual threat</th><td>{m.confusion.tp}</td><td>{m.confusion.fn}</td></tr>
                <tr><th>Actual safe</th><td>{m.confusion.fp}</td><td>{m.confusion.tn}</td></tr>
              </tbody>
            </table>
            <p className="muted">{m.samples} samples, {m.testSamples} used for testing.</p>
          </section>
        ))}
      </div>
      <section className="card">
        <h3>Limits of these results</h3>
        <p>The included datasets are small sample data written for this project. The link data is generated from patterns, so its scores are much higher than you should expect on real traffic. File and website scans use rules, not machine learning.</p>
      </section>
    </>
  );
}
