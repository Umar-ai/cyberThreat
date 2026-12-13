import { useState } from 'react';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import Result from '../components/Result.jsx';

const TABS = {
  url: { label: 'URL', icon: 'link', help: 'Checks the address itself. The page is not opened.', placeholder: 'http://paypa1-secure-login.tk/verify' },
  message: { label: 'Message', icon: 'message', help: 'Paste an email, SMS or WhatsApp message (English).', placeholder: 'Your account is blocked. Share your OTP to reactivate…' },
  file: { label: 'File', icon: 'file', help: 'Up to 5 MB. The file is analysed in memory and never stored or run.' },
  website: { label: 'Website', icon: 'website', help: 'Checks HTTPS, the certificate and security headers of a public site.', placeholder: 'example.com' },
};

export default function Scanner() {
  const [tab, setTab] = useState('url');
  const [value, setValue] = useState('');
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = TABS[tab];

  function switchTab(key) {
    setTab(key);
    setValue('');
    setFile(null);
    setResult(null);
    setError('');
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      let body = tab === 'message' ? { message: value } : { url: value };
      if (tab === 'file') {
        if (!file) throw new Error('Choose a file to scan.');
        if (file.size > 5 * 1024 * 1024) throw new Error('File is too large. The limit is 5 MB.');
        body = new FormData();
        body.append('file', file);
      }
      setResult(await api(`/scans/${tab}`, { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Scan for threats</h1>
          <p className="muted">Pick what you want to check.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {Object.entries(TABS).map(([key, x]) => (
          <button key={key} role="tab" aria-selected={tab === key} disabled={busy} onClick={() => switchTab(key)}>
            <Icon name={x.icon} />
            {x.label}
          </button>
        ))}
      </div>
      <form className="card" onSubmit={submit}>
        <p className="muted">{t.help}</p>
        {tab === 'message' && <textarea rows={7} maxLength={10000} value={value} onChange={(e) => setValue(e.target.value)} placeholder={t.placeholder} aria-label="Message" required />}
        {(tab === 'url' || tab === 'website') && <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={t.placeholder} aria-label="Address" autoCapitalize="none" spellCheck="false" required />}
        {tab === 'file' && (
          <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => (e.preventDefault(), setFile(e.dataTransfer.files[0]))}>
            <Icon name="file" />
            <span className="break">{file ? file.name : 'Drop a file here, or tap to choose'}</span>
            <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Scanning…' : 'Scan now'}</button>
      </form>
      {result && <Result scan={result} />}
    </>
  );
}
