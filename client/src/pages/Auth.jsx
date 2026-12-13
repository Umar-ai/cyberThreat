import { useState } from 'react';
import { api, token } from '../api.js';
import Icon from '../components/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), required: true });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: form });
      token.set(data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-hero">
        <div className="brand"><span className="logo"><Icon name="shield" /></span>ThreatLens</div>
        <h1>Check it before you click it.</h1>
        <p>AI-assisted scanning for links, messages, files and websites, with a plain explanation for every score.</p>
      </div>
      <div className="auth-panel">
        <div className="auth-toggle"><ThemeToggle /></div>
        <form className="card" onSubmit={submit}>
          <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
          {register && <label>Name<input {...field('name')} maxLength={60} autoComplete="name" /></label>}
          <label>Email<input type="email" {...field('email')} autoComplete="email" /></label>
          <label>Password<input type="password" {...field('password')} minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Please wait…' : register ? 'Sign up' : 'Log in'}</button>
          <p className="muted">
            {register ? 'Already have an account?' : 'New here?'}{' '}
            <button type="button" className="link-btn" onClick={() => (setMode(register ? 'login' : 'register'), setError(''))}>
              {register ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
