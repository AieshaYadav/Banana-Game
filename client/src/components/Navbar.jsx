// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { avatarFor } from '../avatars.js';
import CountUp from './CountUp.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="nav">
      <Link to="/" className="brand">Banana Quest</Link>
      <nav className="nav-links" aria-label="Main">
        <NavLink to="/" end>Play</NavLink>
        <NavLink to="/leaderboard">Leaderboard</NavLink>
        {user && <NavLink to="/profile">Profile</NavLink>}
      </nav>
      <div className="nav-user">
        {user ? (
          <>
            <Link to="/profile" className="chip" title="Your total points">
              <span aria-hidden="true">{avatarFor(user.avatar)}</span>
              <strong><CountUp value={user.totalPoints} /></strong> pts
            </Link>
            <button className="btn btn-small btn-ghost" onClick={async () => { await logout(); navigate('/login'); }}>Log out</button>
          </>
        ) : (
          <>
            <Link className="btn btn-small btn-ghost" to="/login">Log in</Link>
            <Link className="btn btn-small" to="/register">Sign up</Link>
          </>
        )}
      </div>
    </header>
  );
}
