// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
// One small wrapper for every call to the backend.
// - credentials: 'include' sends the httpOnly login cookie (JavaScript never sees the token)
// - X-Requested-With is the CSRF header the server insists on
async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'banana-quest' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Cannot reach the server. Check your connection.'), { status: 0 });
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const fallback = res.status >= 500 && !data
      ? 'Cannot reach the API server. Make sure the backend is running on port 4000.'
      : 'Something went wrong.';
    throw Object.assign(new Error(data?.error || fallback), { status: res.status });
  }
  return data;
}

export const api = {
  me: () => request('/auth/me'),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  startRound: () => request('/game/rounds', { method: 'POST' }),
  getRound: (id) => request(`/game/rounds/${id}`),
  hint: (id) => request(`/game/rounds/${id}/hint`, { method: 'POST' }),
  fiftyFifty: (id) => request(`/game/rounds/${id}/fifty-fifty`, { method: 'POST' }),
  answer: (id, digit) => request(`/game/rounds/${id}/answer`, { method: 'POST', body: { digit } }),

  leaderboard: (period) => request(`/leaderboard?period=${period}`),
  announcements: () => request('/announcements'),

  profile: () => request('/profile'),
  updateProfile: (body) => request('/profile', { method: 'PATCH', body }),
  changePassword: (body) => request('/profile/password', { method: 'POST', body }),

  adminOverview: () => request('/admin/overview'),
  adminUsers: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/admin/users${q ? `?${q}` : ''}`);
  },
  adminUpdateUser: (id, body) => request(`/admin/users/${id}`, { method: 'PATCH', body }),
  adminDeleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  adminAnnouncements: () => request('/admin/announcements'),
  adminCreateAnnouncement: (body) => request('/admin/announcements', { method: 'POST', body }),
  adminUpdateAnnouncement: (id, body) => request(`/admin/announcements/${id}`, { method: 'PATCH', body }),
  adminDeleteAnnouncement: (id) => request(`/admin/announcements/${id}`, { method: 'DELETE' }),
};
