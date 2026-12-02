// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
const B = process.env.API_URL || 'http://localhost:4000/api';
const jar = {};

async function call(who, method, path, body) {
  const res = await fetch(B + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'banana-quest',
      ...(jar[who] ? { Cookie: jar[who] } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const sc = res.headers.get('set-cookie');
  if (sc) jar[who] = sc.split(';')[0];
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, text };
}

let pass = 0;
let fail = 0;
const ok = (name, cond, extra = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${cond ? '' : extra}`);
};

// Player registration & RBAC isolation
let r = await call('dave', 'POST', '/auth/register', { username: 'dave', email: 'dave@example.com', password: 'correct horse 42' });
ok('player defaults to role player', r.status === 201 && r.data.user.role === 'player', JSON.stringify(r.data));

r = await call('dave', 'PATCH', '/profile', { displayName: 'Dave', bio: 'hi', avatar: 'monkey', role: 'admin' });
ok('profile update cannot escalate role', r.status === 200 && r.data.user.role === 'player');

r = await call('dave', 'GET', '/admin/overview');
ok('player blocked from admin overview (403)', r.status === 403);
r = await call('dave', 'GET', '/admin/users');
ok('player blocked from admin users (403)', r.status === 403);
r = await call('dave', 'POST', '/admin/announcements', { title: 'Test', body: 'Should fail', level: 'info' });
ok('player blocked from creating announcement (403)', r.status === 403);
r = await call('x', 'POST', '/auth/login', { identifier: 'dave', password: 'correct horse 42', portal: 'admin' });
ok('player blocked from Admin portal login (403)', r.status === 403);

// Login as seeded admin via Admin portal
r = await call('boss', 'POST', '/auth/login', { identifier: process.env.TEST_ADMIN_USER || 'boss', password: process.env.TEST_ADMIN_PASS || 'admin pass 42', portal: 'admin' });
ok('admin portal login succeeds with admin role', r.status === 200 && r.data.user.role === 'admin', JSON.stringify(r.data));

r = await call('boss', 'GET', '/admin/overview');
ok('admin overview returns stats & activity without solution leaks', r.status === 200 && typeof r.data.stats.totalUsers === 'number' && !/solution|decoy/i.test(r.text));

r = await call('boss', 'GET', '/admin/users?search=dave');
const daveRow = r.data.users?.find((u) => u.username === 'dave');
ok('admin search finds dave without passwordHash', r.status === 200 && Boolean(daveRow) && !/passwordHash/i.test(r.text));

const bossRow = (await call('boss', 'GET', '/admin/users?role=admin')).data.users?.find((u) => u.username === (process.env.TEST_ADMIN_USER || 'boss'));
r = await call('boss', 'PATCH', `/admin/users/${bossRow.id}`, { role: 'player' });
ok('admin cannot self-demote (400)', r.status === 400);
r = await call('boss', 'DELETE', `/admin/users/${bossRow.id}`);
ok('admin cannot self-delete (400)', r.status === 400);

// Suspend & restore
r = await call('boss', 'PATCH', `/admin/users/${daveRow.id}`, { disabled: true, displayName: 'Dave Suspended' });
ok('admin can suspend player', r.status === 200 && r.data.user.disabled === true);
r = await call('dave', 'GET', '/profile');
ok('suspended player blocked from profile (403)', r.status === 403);
r = await call('x', 'POST', '/auth/login', { identifier: 'dave', password: 'correct horse 42' });
ok('suspended player blocked from login (403)', r.status === 403);

r = await call('boss', 'PATCH', `/admin/users/${daveRow.id}`, { disabled: false, displayName: 'Dave Restored' });
ok('admin can restore player', r.status === 200 && r.data.user.disabled === false && r.data.user.displayName === 'Dave Restored');
r = await call('dave', 'POST', '/auth/login', { identifier: 'dave', password: 'correct horse 42' });
ok('restored player can log in again', r.status === 200);

// Announcements CRUD + public feed
r = await call('boss', 'POST', '/admin/announcements', { title: 'Tournament Live', body: 'Double focus this weekend!', level: 'event' });
const annId = r.data.announcement?.id;
ok('admin creates announcement', r.status === 201 && Boolean(annId));
r = await call('x', 'GET', '/announcements');
ok('public announcements feed shows active announcement', r.status === 200 && r.data.announcements.some((a) => a.id === annId));
r = await call('boss', 'PATCH', `/admin/announcements/${annId}`, { active: false });
ok('admin pauses announcement', r.status === 200 && r.data.announcement.active === false);
r = await call('x', 'GET', '/announcements');
ok('paused announcement hidden from public feed', r.status === 200 && !r.data.announcements.some((a) => a.id === annId));
r = await call('boss', 'DELETE', `/admin/announcements/${annId}`);
ok('admin deletes announcement', r.status === 200);

// Delete user
r = await call('boss', 'DELETE', `/admin/users/${daveRow.id}`);
ok('admin deletes test user', r.status === 200);
r = await call('dave', 'GET', '/profile');
ok('deleted user cookie no longer valid (401)', r.status === 401);

console.log(`\nAdmin suite: ${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
