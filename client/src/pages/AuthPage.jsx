// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [portal, setPortal] = useState(() => (!isRegister && searchParams.get('role') === 'admin' ? 'admin' : 'player'));
  const [form, setForm] = useState({ username: '', email: '', identifier: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isRegister) {
      setPortal('player');
      return;
    }
    setPortal(searchParams.get('role') === 'admin' ? 'admin' : 'player');
  }, [isRegister, searchParams]);

  const isAdminPortal = !isRegister && portal === 'admin';
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const switchPortal = (nextPortal) => {
    setError('');
    setPortal(nextPortal);
    setSearchParams(nextPortal === 'admin' ? { role: 'admin' } : {}, { replace: true });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) {
        await register({ username: form.username, email: form.email, password: form.password });
        navigate(location.state?.from || '/', { replace: true });
      } else {
        await login({
          identifier: form.identifier,
          password: form.password,
          ...(isAdminPortal ? { portal: 'admin' } : {}),
        });
        navigate(location.state?.from || (isAdminPortal ? '/admin' : '/'), { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div className="auth-shell auth-layout" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
      <div className="auth-hero">
        <span className="auth-eyebrow">{isAdminPortal ? '🛡️ Administrator Portal' : '🍌 Arcade Number Puzzle'}</span>
        <h1>{isRegister ? 'Join Banana Quest' : isAdminPortal ? 'Admin Sign In' : 'Welcome back, player'}</h1>
        <p className="muted">
          {isRegister
            ? 'Spot the missing digit before the 90-second timer runs dry.'
            : isAdminPortal
              ? 'Administrators sign in directly with existing credentials — no account creation needed.'
              : 'Sign in to continue your streak and climb the leaderboard.'}
        </p>
        <div className="auth-features">
          {isAdminPortal ? (
            <>
              <span>🛡️ RBAC Controls</span>
              <span>👥 User Moderation</span>
              <span>📣 Announcements</span>
            </>
          ) : (
            <>
              <span>⚡ 90s Rounds</span>
              <span>💡 3 Hints + 50-50</span>
              <span>🏆 Weekly Ranks</span>
            </>
          )}
        </div>
      </div>

      <form className="card auth" onSubmit={onSubmit} noValidate>
        {!isRegister && (
          <div className="auth-role-wrap">
            <span className="role-chooser-label">Sign in as</span>
            <div className="role-chooser auth-role-chooser" role="tablist" aria-label="Account type" data-role={portal}>
              <span className="role-slider" aria-hidden="true" />
              <button
                type="button"
                role="tab"
                aria-selected={!isAdminPortal}
                className={`role-tab${!isAdminPortal ? ' on' : ''}`}
                onClick={() => switchPortal('player')}
              >
                🎮 Player
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isAdminPortal}
                className={`role-tab${isAdminPortal ? ' on' : ''}`}
                onClick={() => switchPortal('admin')}
              >
                🛡️ Admin
              </button>
            </div>
          </div>
        )}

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
          <label className="field">{isAdminPortal ? 'Admin username or email' : 'Username or email'}
            <input value={form.identifier} onChange={set('identifier')} autoComplete="username" placeholder={isAdminPortal ? 'admin username or email' : 'banana_ace or you@example.com'} required />
          </label>
        )}

        <label className="field">Password
          <input type="password" value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder="••••••••" required minLength={isRegister ? 8 : 1} maxLength={72} />
          {isRegister && <small>At least 8 characters.</small>}
        </label>

        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account' : isAdminPortal ? 'Sign in as Admin' : 'Log in'}
        </button>
        <p className="small center muted">
          {isRegister ? (
            <>Already playing? <Link to="/login">Log in</Link> · <Link to="/login?role=admin">Admin sign in</Link></>
          ) : isAdminPortal ? (
            <>No sign-up needed — admin accounts are provisioned directly. <button type="button" className="link-btn" onClick={() => switchPortal('player')}>Switch to Player</button></>
          ) : (
            <>New here? <Link to="/register">Create a player account</Link></>
          )}
        </p>
      </form>
    </motion.div>
  );
}
