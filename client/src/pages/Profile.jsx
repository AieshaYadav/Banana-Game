// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { AVATARS, avatarFor } from '../avatars.js';
import CountUp from '../components/CountUp.jsx';

const RESULT_LABEL = { won: 'Won', lost: 'Lost', expired: 'Timed out' };

export default function Profile() {
  const { setUser } = useAuth();
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ displayName: '', bio: '', avatar: 'banana' });
  const [msg, setMsg] = useState(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState(null);

  useEffect(() => {
    api.profile().then((d) => {
      setData(d);
      setForm({ displayName: d.user.displayName, bio: d.user.bio, avatar: d.user.avatar });
    }).catch((e) => setMsg({ type: 'error', text: e.message }));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const { user } = await api.updateProfile(form);
      setUser(user);
      setData((d) => ({ ...d, user }));
      setMsg({ type: 'info', text: 'Profile saved.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      await api.changePassword(pw);
      setPw({ currentPassword: '', newPassword: '' });
      setPwMsg({ type: 'info', text: 'Password updated.' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.message });
    }
  };

  if (!data) return msg ? <p className="notice error">{msg.text}</p> : <p className="muted">Loading profile…</p>;

  const { user, rank, history } = data;
  const winRate = user.roundsPlayed ? Math.round((user.roundsWon / user.roundsPlayed) * 100) : 0;

  return (
    <section className="profile">
      <motion.div className="card hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <span className="avatar big" aria-hidden="true">{avatarFor(user.avatar)}</span>
        <div>
          <h1>{user.displayName}</h1>
          <p className="muted">{user.bio || 'No bio yet.'}</p>
          <p className="small muted">Playing since {new Date(user.createdAt).toLocaleDateString()}</p>
        </div>
      </motion.div>

      <dl className="stats">
        <div><dt>Points</dt><dd><CountUp value={user.totalPoints} from={0} /></dd></div>
        <div><dt>Rank</dt><dd>{rank ? `#${rank}` : '–'}</dd></div>
        <div><dt>Win rate</dt><dd>{winRate}%</dd></div>
        <div><dt>Best streak</dt><dd>{user.bestStreak}</dd></div>
        <div><dt>Played</dt><dd>{user.roundsPlayed}</dd></div>
      </dl>

      <div className="profile-grid">
        <form className="card" onSubmit={save}>
          <h2>Edit profile</h2>
          {msg && <p className={`notice ${msg.type}`} role="status">{msg.text}</p>}
          <fieldset className="avatar-pick">
            <legend>Avatar</legend>
            {Object.entries(AVATARS).map(([key, emoji]) => (
              <label key={key} className={form.avatar === key ? 'on' : ''}>
                <input type="radio" name="avatar" value={key} checked={form.avatar === key} onChange={() => setForm((f) => ({ ...f, avatar: key }))} />
                <span aria-hidden="true">{emoji}</span>
                <span className="sr-only">{key}</span>
              </label>
            ))}
          </fieldset>
          <label className="field">Display name
            <input value={form.displayName} onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))} minLength={2} maxLength={30} required />
            <small>Shown on the leaderboard.</small>
          </label>
          <label className="field">Bio
            <textarea rows={3} value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} maxLength={160} />
            <small>{form.bio.length}/160</small>
          </label>
          <p className="small muted">Account email: {user.email} (private)</p>
          <button className="btn btn-primary">Save changes</button>
        </form>

        <div>
          <form className="card" onSubmit={changePassword}>
            <h2>Change password</h2>
            {pwMsg && <p className={`notice ${pwMsg.type}`} role="status">{pwMsg.text}</p>}
            <label className="field">Current password
              <input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} required maxLength={72} />
            </label>
            <label className="field">New password
              <input type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} required minLength={8} maxLength={72} />
            </label>
            <button className="btn">Update password</button>
          </form>

          <div className="card">
            <h2>Recent puzzles</h2>
            {history.length === 0 ? <p className="muted">Nothing played yet.</p> : (
              <ul className="history">
                {history.map((h, i) => (
                  <li key={i}>
                    <span className={`badge ${h.result}`}>{RESULT_LABEL[h.result]}</span>
                    <span>{h.points > 0 ? `+${h.points} pts` : 'no points'}</span>
                    <small>{h.hintsUsed} {h.hintsUsed === 1 ? 'hint' : 'hints'} · {h.attempts} {h.attempts === 1 ? 'guess' : 'guesses'} · {new Date(h.finishedAt).toLocaleString()}</small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
