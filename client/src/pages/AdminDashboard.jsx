// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { avatarFor } from '../avatars.js';
import CountUp from '../components/CountUp.jsx';

const TABS = [
  { key: 'players', label: 'Players & Roles' },
  { key: 'announcements', label: 'Announcements' },
  { key: 'activity', label: 'Recent Activity' },
];

const STATUS_LABEL = {
  won: 'Won',
  lost: 'Lost',
  expired: 'Timed out',
  active: 'Active',
};

export default function AdminDashboard() {
  const { user: me } = useAuth();
  const [tab, setTab] = useState('players');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState({ search: '', role: 'all', status: 'all', sort: 'newest' });
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [annForm, setAnnForm] = useState({ title: '', body: '', level: 'info' });
  const [busyId, setBusyId] = useState(null);

  const loadOverview = useCallback(async () => {
    const [ov, ann] = await Promise.all([api.adminOverview(), api.adminAnnouncements()]);
    setOverview(ov);
    setAnnouncements(ann.announcements || []);
  }, []);

  const loadUsers = useCallback(async (q) => {
    const res = await api.adminUsers(q);
    setUsers(res.users || []);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadOverview(), loadUsers(query)]);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [loadOverview, loadUsers, query]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const id = setTimeout(() => {
      loadUsers(query).catch((err) => setNotice({ type: 'error', text: err.message }));
    }, 180);
    return () => clearTimeout(id);
  }, [query, loadUsers]);

  const updateUser = async (target, patch, successText) => {
    setBusyId(target.id);
    setNotice(null);
    try {
      const { user: updated } = await api.adminUpdateUser(target.id, patch);
      setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));
      await loadOverview();
      setNotice({ type: 'info', text: successText });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const saveDisplayName = async (target) => {
    await updateUser(target, { displayName: editName }, `Updated display name for @${target.username}.`);
    setEditingId(null);
  };

  const deleteUser = async (target) => {
    if (!window.confirm(`Delete user "${target.username}" and all their rounds? This cannot be undone.`)) return;
    setBusyId(target.id);
    setNotice(null);
    try {
      await api.adminDeleteUser(target.id);
      setUsers((list) => list.filter((u) => u.id !== target.id));
      await loadOverview();
      setNotice({ type: 'info', text: `Deleted account @${target.username}.` });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const createAnnouncement = async (e) => {
    e.preventDefault();
    setNotice(null);
    setBusyId('new-ann');
    try {
      const { announcement } = await api.adminCreateAnnouncement({ ...annForm, active: true });
      setAnnouncements((list) => [announcement, ...list]);
      setAnnForm({ title: '', body: '', level: 'info' });
      await loadOverview();
      setNotice({ type: 'info', text: 'Announcement published.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const toggleAnnouncement = async (ann) => {
    setBusyId(ann.id);
    setNotice(null);
    try {
      const { announcement } = await api.adminUpdateAnnouncement(ann.id, { active: !ann.active });
      setAnnouncements((list) => list.map((a) => (a.id === ann.id ? announcement : a)));
      await loadOverview();
      setNotice({ type: 'info', text: announcement.active ? 'Announcement activated.' : 'Announcement paused.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const deleteAnnouncement = async (ann) => {
    setBusyId(ann.id);
    setNotice(null);
    try {
      await api.adminDeleteAnnouncement(ann.id);
      setAnnouncements((list) => list.filter((a) => a.id !== ann.id));
      await loadOverview();
      setNotice({ type: 'info', text: 'Announcement deleted.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const stats = overview?.stats;

  return (
    <section className="admin-page" aria-label="Admin dashboard">
      <div className="page-head">
        <div>
          <p className="eyebrow">ADMINISTRATOR CONSOLE</p>
          <h1>Admin Dashboard</h1>
          <p className="muted small">Manage players, roles, platform announcements, and live round activity.</p>
        </div>
        <button className="btn btn-small" onClick={refreshAll} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh data'}
        </button>
      </div>

      {notice && <p className={`notice ${notice.type}`} role="status">{notice.text}</p>}

      {stats && (
        <div className="admin-stats">
          <div className="dashboard-stat">
            <span>Total players</span>
            <strong><CountUp value={stats.totalUsers} /></strong>
            <small>{stats.adminUsers} admin · {stats.suspendedUsers} suspended</small>
          </div>
          <div className="dashboard-stat">
            <span>Rounds played</span>
            <strong><CountUp value={stats.totalRounds} /></strong>
            <small>{stats.activeRounds} active right now</small>
          </div>
          <div className="dashboard-stat">
            <span>Global win rate</span>
            <strong>{stats.winRate}%</strong>
            <small>{stats.wonRounds} rounds won</small>
          </div>
          <div className="dashboard-stat stat-points">
            <span>Total points</span>
            <strong><CountUp value={stats.totalPointsAwarded} /></strong>
            <small>{stats.activeAnnouncements} live announcements</small>
          </div>
        </div>
      )}

      <div className="admin-bar">
        <div className="tabs" role="tablist" aria-label="Admin sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              className={`tab${tab === t.key ? ' on' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'players' && (
        <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="admin-filters">
            <input
              type="search"
              placeholder="Search username, email, or name…"
              aria-label="Search players"
              value={query.search}
              onChange={(e) => setQuery((q) => ({ ...q, search: e.target.value }))}
            />
            <select aria-label="Filter by role" value={query.role} onChange={(e) => setQuery((q) => ({ ...q, role: e.target.value }))}>
              <option value="all">All roles</option>
              <option value="player">Players only</option>
              <option value="admin">Admins only</option>
            </select>
            <select aria-label="Filter by status" value={query.status} onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value }))}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
            <select aria-label="Sort players" value={query.sort} onChange={(e) => setQuery((q) => ({ ...q, sort: e.target.value }))}>
              <option value="newest">Newest first</option>
              <option value="points">Highest points</option>
              <option value="wins">Most wins</option>
              <option value="username">Username (A–Z)</option>
            </select>
          </div>

          {users.length === 0 ? (
            <p className="muted center">No matching player accounts found.</p>
          ) : (
            <ul className="admin-list">
              {users.map((u) => {
                const isSelf = u.username === me?.username;
                const isBusy = busyId === u.id;
                return (
                  <li key={u.id} className={`admin-user-row${u.disabled ? ' suspended' : ''}`}>
                    <div className="admin-user-main">
                      <span className="avatar" aria-hidden="true">{avatarFor(u.avatar)}</span>
                      <div className="admin-user-meta">
                        <div className="admin-user-title">
                          {editingId === u.id ? (
                            <span className="admin-inline-edit">
                              <input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                minLength={2}
                                maxLength={30}
                                aria-label="Edit display name"
                              />
                              <button className="btn btn-small btn-primary" disabled={isBusy} onClick={() => saveDisplayName(u)}>Save</button>
                              <button className="btn btn-small btn-ghost" onClick={() => setEditingId(null)}>Cancel</button>
                            </span>
                          ) : (
                            <>
                              <strong>{u.displayName}</strong>
                              <span className="mono small muted">@{u.username}</span>
                              {u.role === 'admin' && <span className="role-pill admin">Admin</span>}
                              {u.disabled && <span className="role-pill suspended">Suspended</span>}
                              {isSelf && <span className="role-pill self">You</span>}
                            </>
                          )}
                        </div>
                        <small className="muted">
                          {u.email} · {u.totalPoints.toLocaleString()} pts · {u.roundsWon}/{u.roundsPlayed} wins · best streak {u.bestStreak}
                        </small>
                      </div>
                    </div>

                    <div className="admin-user-actions">
                      <button
                        className="btn btn-small btn-ghost"
                        disabled={isBusy}
                        onClick={() => { setEditingId(u.id); setEditName(u.displayName); }}
                      >
                        Rename
                      </button>
                      {!isSelf && (
                        <>
                          <button
                            className="btn btn-small"
                            disabled={isBusy}
                            onClick={() => updateUser(u, { role: u.role === 'admin' ? 'player' : 'admin' }, `${u.username} is now ${u.role === 'admin' ? 'a player' : 'an admin'}.`)}
                          >
                            {u.role === 'admin' ? 'Demote' : 'Make admin'}
                          </button>
                          <button
                            className="btn btn-small"
                            disabled={isBusy}
                            onClick={() => updateUser(u, { disabled: !u.disabled }, `${u.username} ${u.disabled ? 'restored' : 'suspended'}.`)}
                          >
                            {u.disabled ? 'Restore' : 'Suspend'}
                          </button>
                          <button
                            className="btn btn-small btn-danger"
                            disabled={isBusy}
                            onClick={() => deleteUser(u)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.div>
      )}

      {tab === 'announcements' && (
        <motion.div className="admin-two-col" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <form className="card" onSubmit={createAnnouncement}>
            <h2>New announcement</h2>
            <label className="field">Title
              <input
                value={annForm.title}
                onChange={(e) => setAnnForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Weekend Double-Speed Challenge"
                minLength={3}
                maxLength={80}
                required
              />
            </label>
            <label className="field">Type
              <select value={annForm.level} onChange={(e) => setAnnForm((f) => ({ ...f, level: e.target.value }))}>
                <option value="info">Info</option>
                <option value="event">Event / Tournament</option>
                <option value="warning">Notice / Maintenance</option>
              </select>
            </label>
            <label className="field">Message
              <textarea
                rows={3}
                value={annForm.body}
                onChange={(e) => setAnnForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Visible on the home page and live game dashboard."
                minLength={5}
                maxLength={280}
                required
              />
              <small>{annForm.body.length}/280</small>
            </label>
            <button className="btn btn-primary" disabled={busyId === 'new-ann'}>
              {busyId === 'new-ann' ? 'Publishing…' : 'Publish announcement'}
            </button>
          </form>

          <div className="card">
            <h2>All announcements</h2>
            {announcements.length === 0 ? (
              <p className="muted">No announcements yet.</p>
            ) : (
              <ul className="admin-list">
                {announcements.map((a) => (
                  <li key={a.id} className="admin-ann-row">
                    <div>
                      <div className="admin-user-title">
                        <strong>{a.title}</strong>
                        <span className={`role-pill ${a.active ? 'admin' : 'suspended'}`}>
                          {a.active ? 'Live' : 'Paused'}
                        </span>
                      </div>
                      <p className="small muted" style={{ margin: '0.25rem 0' }}>{a.body}</p>
                      <small className="muted">{a.level} · {new Date(a.createdAt).toLocaleString()}</small>
                    </div>
                    <div className="admin-user-actions">
                      <button className="btn btn-small" disabled={busyId === a.id} onClick={() => toggleAnnouncement(a)}>
                        {a.active ? 'Pause' : 'Activate'}
                      </button>
                      <button className="btn btn-small btn-danger" disabled={busyId === a.id} onClick={() => deleteAnnouncement(a)}>
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.div>
      )}

      {tab === 'activity' && (
        <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h2>Recent puzzle activity</h2>
          {!overview?.activity?.length ? (
            <p className="muted">No rounds recorded yet.</p>
          ) : (
            <ul className="history">
              {overview.activity.map((r) => (
                <li key={r.id}>
                  <span className={`badge ${r.status}`}>{STATUS_LABEL[r.status] ?? r.status}</span>
                  <span>
                    <strong>{r.displayName}</strong> <span className="muted small">@{r.username}</span> ·{' '}
                    {r.pointsAwarded > 0 ? `+${r.pointsAwarded} pts` : '0 pts'}
                  </span>
                  <small>
                    {r.hintsUsed} hints · {r.attempts} tries · {new Date(r.finishedAt || r.startedAt).toLocaleString()}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      )}
    </section>
  );
}
