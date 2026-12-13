const LABEL = { safe: 'Safe', suspicious: 'Suspicious', dangerous: 'Dangerous' };
const ADVICE = {
  safe: 'No strong threat signs. Stay alert anyway.',
  suspicious: 'Be careful. Verify the source before you continue.',
  dangerous: 'Do not open, reply or enter any details.',
};

export const Badge = ({ verdict }) => <span className={`badge ${verdict}`}>{LABEL[verdict]}</span>;

export default function Result({ scan }) {
  return (
    <section className="card result" aria-live="polite">
      <div className="result-head">
        <div className={`ring ${scan.verdict}`} style={{ '--score': scan.score }}>
          <div>
            <strong>{scan.score}</strong>
            <small>risk / 100</small>
          </div>
        </div>
        <div className="grow">
          <Badge verdict={scan.verdict} />
          <h2>{ADVICE[scan.verdict]}</h2>
          <p className="muted break">{scan.target}</p>
          {scan.aiProbability != null && <p>AI model threat probability: <strong>{Math.round(scan.aiProbability * 100)}%</strong></p>}
        </div>
      </div>
      <h3>Findings</h3>
      <ul className="findings">
        {scan.findings.map((f, i) => (
          <li key={i} className={f.severity}>
            <span className="severity">{f.severity}</span>
            <div>
              <strong>{f.title}</strong>
              <p className="muted break">{f.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      {scan.meta && (
        <dl className="meta">
          {Object.entries(scan.meta).filter(([, v]) => v != null && v !== '').map(([k, v]) => (
            <div key={k}>
              <dt>{k.replace(/([A-Z])/g, ' $1').toLowerCase()}</dt>
              <dd className="break">{String(v)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
