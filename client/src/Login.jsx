import { useState } from 'react';
import { api } from './api.js';

export default function Login({ onSignIn }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try { onSignIn(await api(`/auth/${mode}`, { method: 'POST', body: f })); }
    catch (x) { setErr(x.message); }
  };

  return (
    <div className="login">
      <form onSubmit={submit}>
        <h1>IT Help Desk</h1>
        <p className="muted">{mode === 'login' ? 'Sign in to track your requests.' : 'Create an employee account.'}</p>
        {mode === 'register' && <input placeholder="Full name" value={f.name} onChange={set('name')} required />}
        <input type="email" placeholder="Work email" value={f.email} onChange={set('email')} required />
        <input type="password" placeholder="Password (6+ characters)" value={f.password} onChange={set('password')} required />
        {err && <p className="error" role="alert">{err}</p>}
        <button type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign in'}
        </button>
      </form>
    </div>
  );
}
