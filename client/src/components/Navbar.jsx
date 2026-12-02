// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { avatarFor } from '../avatars.js';
import CountUp from './CountUp.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="nav-wrap">
      <header className="nav">
        <Link to="/" className="brand">
          <span className="brand-badge" aria-hidden="true">🍌</span>
          <span className="brand-text">Banana <span>Quest</span></span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end>{user ? 'Dashboard' : 'Home'}</NavLink>
          <NavLink to="/leaderboard">Leaderboard</NavLink>
          {user && <NavLink to="/profile">Profile</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              {user.currentStreak > 0 && (
                <span className="streak-pill" title="Current win streak">
                  🔥 {user.currentStreak}
                </span>
              )}
              <Link to="/profile" className="chip" title="Your total points">
                <span aria-hidden="true">{avatarFor(user.avatar)}</span>
                <strong><CountUp value={user.totalPoints} /></strong> pts
              </Link>
              <button className="btn btn-small btn-ghost" onClick={async () => { await logout(); navigate('/'); }}>Log out</button>
            </>
          ) : (
            <>
              <Link className="btn btn-small btn-ghost" to="/login">Log in</Link>
              <Link className="btn btn-small btn-primary" to="/register">Sign up</Link>
            </>
          )}
        </div>
      </header>
    </div>
  );
}
