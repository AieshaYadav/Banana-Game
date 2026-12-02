// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { avatarFor } from '../avatars.js';

const PERIODS = [
  { key: 'all', label: 'All time' },
  { key: 'week', label: 'This week' },
];

export default function Leaderboard() {
  const [period, setPeriod] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    api.leaderboard(period).then((d) => active && setData(d)).catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [period]);

  const lastRank = data?.entries.length ?? 0;
  const topThree = data?.entries.slice(0, 3) ?? [];
  const rest = data?.entries.slice(3) ?? [];

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Leaderboard</h1>
          <p className="muted small">Top banana puzzle solvers ranked by score.</p>
        </div>
        <div className="tabs" role="tablist" aria-label="Time period">
          {PERIODS.map((p) => (
            <button key={p.key} role="tab" aria-selected={period === p.key} className={`tab${period === p.key ? ' on' : ''}`} onClick={() => setPeriod(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="notice error">{error}</p>}
      {!data && !error && <p className="muted">Loading scores…</p>}

      {data && data.entries.length === 0 && (
        <div className="card center">
          <p className="muted">No scores yet. <Link to="/">Win a puzzle</Link> to claim the crown.</p>
        </div>
      )}

      {topThree.length > 0 && (
        <div className="podium">
          {topThree.map((e, i) => (
            <motion.div
              key={`${period}-top-${e.rank}`}
              className={`podium-card r${e.rank}${e.isYou ? ' you' : ''}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <span className="podium-medal">#{e.rank}</span>
              <span className="podium-avatar" aria-hidden="true">{avatarFor(e.avatar)}</span>
              <div className="podium-name">
                {e.displayName}{e.isYou && <span className="muted small"> (you)</span>}
              </div>
              <div className="podium-pts">{e.points.toLocaleString()} pts</div>
              <small className="muted">{e.wins} {e.wins === 1 ? 'win' : 'wins'} · 🔥 {e.bestStreak}</small>
            </motion.div>
          ))}
        </div>
      )}

      {rest.length > 0 && (
        <ol className="board">
          {rest.map((e, i) => (
            <motion.li
              key={`${period}-${e.rank}`}
              className={`row${e.isYou ? ' you' : ''}`}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i, 10) * 0.04 }}
            >
              <span className={`rank r${e.rank}`}>{e.rank}</span>
              <span className="avatar" aria-hidden="true">{avatarFor(e.avatar)}</span>
              <span className="who">
                <span className="name"><strong>{e.displayName}</strong>{e.isYou && <em> (you)</em>}</span>
                <small>{e.wins} {e.wins === 1 ? 'win' : 'wins'} · best streak {e.bestStreak}</small>
              </span>
              <span className="pts">{e.points.toLocaleString()}</span>
            </motion.li>
          ))}
        </ol>
      )}

      {data?.me && data.me.rank > lastRank && (
        <p className="card center small">You are ranked <strong>#{data.me.rank}</strong> with {data.me.points.toLocaleString()} points.</p>
      )}
    </section>
  );
}
