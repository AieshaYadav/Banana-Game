// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', email: '', identifier: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await register({ username: form.username, email: form.email, password: form.password });
      else await login({ identifier: form.identifier, password: form.password });
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div className="auth-shell auth-layout" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
      <div className="auth-hero">
        <span className="auth-eyebrow">🍌 Arcade Number Puzzle</span>
        <h1>{isRegister ? 'Join Banana Quest' : 'Welcome back, player'}</h1>
        <p className="muted">
          {isRegister
            ? 'Spot the missing digit before the 90-second timer runs dry.'
            : 'Sign in to continue your streak and climb the leaderboard.'}
        </p>
        <div className="auth-features">
          <span>⚡ 90s Rounds</span>
          <span>💡 3 Smart Hints</span>
          <span>🏆 Weekly Ranks</span>
        </div>
      </div>

      <form className="card auth" onSubmit={onSubmit} noValidate>
        {location.state?.reason && !error && <p className="notice info">{location.state.reason}</p>}
        {error && <p className="notice error" role="alert">{error}</p>}

        {isRegister ? (
          <>
            <label className="field">Username
              <input value={form.username} onChange={set('username')} autoComplete="username" placeholder="banana_ace" required minLength={3} maxLength={20} />
              <small>3–20 letters, numbers or underscores.</small>
            </label>
            <label className="field">Email
              <input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" required />
              <small>Private. Never shown to other players.</small>
            </label>
          </>
        ) : (
          <label className="field">Username or email
            <input value={form.identifier} onChange={set('identifier')} autoComplete="username" placeholder="banana_ace or you@example.com" required />
          </label>
        )}

        <label className="field">Password
          <input type="password" value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder="••••••••" required minLength={isRegister ? 8 : 1} maxLength={72} />
          {isRegister && <small>At least 8 characters.</small>}
        </label>

        <button className="btn btn-primary" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
        <p className="small center muted">
          {isRegister ? <>Already playing? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
        </p>
      </form>
    </motion.div>
  );
}
