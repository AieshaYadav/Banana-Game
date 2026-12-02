// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
const B = process.env.API_URL || 'http://localhost:4000/api';
const M = process.env.MOCK_URL || 'http://127.0.0.1:5055';
const jar = {};
async function call(who, method, path, body, extraHeaders = {}) {
  const res = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'banana-quest', ...(jar[who] ? { Cookie: jar[who] } : {}), ...extraHeaders },
    body: body ? JSON.stringify(body) : undefined,
  });
  const sc = res.headers.get('set-cookie');
  if (sc) jar[who] = sc.split(';')[0];
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers, text };
}
const last = async () => (await (await fetch(`${M}/last`)).json()).solution;
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${cond ? '' : extra}`); };

// --- auth ---
let r = await call('a', 'POST', '/game/rounds');
ok('game requires login (401)', r.status === 401);
r = await call('a', 'POST', '/auth/register', { username: 'alice', email: 'alice@example.com', password: 'short' });
ok('weak password rejected', r.status === 400, JSON.stringify(r.data));
r = await call('a', 'POST', '/auth/register', { username: 'alice', email: 'Alice@Example.com', password: 'correct horse 42' });
ok('register ok', r.status === 201 && r.data.user.username === 'alice', JSON.stringify(r.data));
ok('response has no password hash', !r.text.includes('password') && !r.text.includes('$2'), r.text);
ok('cookie is HttpOnly + SameSite=Strict', /HttpOnly/i.test(r.headers.get('set-cookie')) && /SameSite=Strict/i.test(r.headers.get('set-cookie')));
r = await call('x', 'POST', '/auth/register', { username: 'alice', email: 'other@example.com', password: 'correct horse 42' });
ok('duplicate username -> 409', r.status === 409);
r = await call('x', 'POST', '/auth/login', { identifier: 'alice', password: 'wrong password' });
const wrongPwMsg = r.data.error;
r = await call('x', 'POST', '/auth/login', { identifier: 'nobody', password: 'wrong password' });
ok('login failure message identical for unknown user/wrong password', r.status === 401 && r.data.error === wrongPwMsg);
r = await call('a', 'POST', '/auth/register', { username: "bob';DROP TABLE users;--", email: 'b@b.com', password: 'whatever123' });
ok('SQL-injection style username rejected by validation', r.status === 400);
r = await call('a', 'GET', '/auth/me');
ok('/me returns logged-in user', r.data.user?.username === 'alice');
r = await call('x', 'POST', '/game/rounds', null, { 'X-Requested-With': '' });
ok('missing CSRF header blocked', r.status === 403);

// --- game ---
r = await call('a', 'POST', '/game/rounds');
ok('start round', r.status === 200 && r.data.round.image.startsWith('data:image/png;base64,'), JSON.stringify(r.data).slice(0, 200));
const round = r.data.round;
const sol = await last();
ok('round view does NOT leak solution/decoy', !('solution' in round) && !('decoy' in round) && !JSON.stringify(round).includes('"solution"'));
const again = await call('a', 'POST', '/game/rounds');
ok('POST /rounds again resumes same round', again.data.round.id === round.id);

// concurrent starts for a fresh user must produce exactly one round
await call('c', 'POST', '/auth/register', { username: 'carol', email: 'c@example.com', password: 'correct horse 42' });
const [c1, c2, c3] = await Promise.all([1, 2, 3].map(() => call('c', 'POST', '/game/rounds')));
ok('concurrent starts -> single round', c1.data.round.id === c2.data.round.id && c2.data.round.id === c3.data.round.id);

// hints
let h = await call('a', 'POST', `/game/rounds/${round.id}/hint`);
ok('hint 1', h.data.level === 1 && /even|odd/.test(h.data.hint) && h.data.basePoints === 85, JSON.stringify(h.data));
ok('hint 1 correct', h.data.hint.includes(sol % 2 === 0 ? 'even' : 'odd'));
h = await call('a', 'POST', `/game/rounds/${round.id}/hint`);
ok('hint 2 correct', h.data.level === 2 && h.data.hint.includes(sol < 5 ? '0 and 4' : '5 and 9'), h.data.hint);
h = await call('a', 'POST', `/game/rounds/${round.id}/hint`);
const m = h.data.hint.match(/either (\d) or (\d)/);
ok('hint 3 contains the solution + 1 decoy', m && [Number(m[1]), Number(m[2])].includes(sol) && m[1] !== m[2], h.data.hint);
const decoy = m ? [Number(m[1]), Number(m[2])].find((d) => d !== sol) : -1;
ok('decoy is consistent with hint 1 & 2', decoy % 2 === sol % 2 && (decoy < 5) === (sol < 5));
h = await call('a', 'POST', `/game/rounds/${round.id}/hint`);
ok('4th hint refused', h.status === 409);

// wrong then right
const wrong = (sol + 1) % 10;
let a = await call('a', 'POST', `/game/rounds/${round.id}/answer`, { digit: wrong });
ok('wrong answer -> status wrong, 2 left, no solution', a.data.status === 'wrong' && a.data.attemptsLeft === 2 && !('solution' in a.data), JSON.stringify(a.data));
a = await call('a', 'POST', `/game/rounds/${round.id}/answer`, { digit: 12 });
ok('digit out of range rejected', a.status === 400);
a = await call('a', 'POST', `/game/rounds/${round.id}/answer`, { digit: '5' });
ok('string digit rejected', a.status === 400);
a = await call('a', 'POST', `/game/rounds/${round.id}/answer`, { digit: sol });
// base = 100 - 3*15 - 1*10 = 45 ; speed 25 (fast); streak bonus 0
ok('correct answer -> won with server-computed points', a.data.status === 'won' && a.data.points.base === 45 && a.data.points.speed === 25 && a.data.points.total === 70 && a.data.user.totalPoints === 70, JSON.stringify(a.data));
a = await call('a', 'POST', `/game/rounds/${round.id}/answer`, { digit: sol });
ok('cannot answer a finished round twice (no double points)', a.status === 409);

// other user cannot touch alice's round
await call('b', 'POST', '/auth/register', { username: 'bobby', email: 'bobby@example.com', password: 'correct horse 42' });
a = await call('b', 'POST', `/game/rounds/${round.id}/answer`, { digit: sol });
ok("another user can't access someone's round (404)", a.status === 404);
a = await call('b', 'GET', `/game/rounds/${round.id}`);
ok("another user can't read someone's round (404)", a.status === 404);
a = await call('b', 'GET', `/game/rounds/not-a-uuid`);
ok('bad round id rejected', a.status === 400);

// bob loses a round (3 wrong)
r = await call('b', 'POST', '/game/rounds'); const bround = r.data.round; const bsol = await last();
let st;
for (let i = 0; i < 3; i++) st = await call('b', 'POST', `/game/rounds/${bround.id}/answer`, { digit: (bsol + 1 + i) % 10 === bsol ? (bsol + 5) % 10 : (bsol + 1 + i) % 10 });
ok('3 wrong -> lost, solution revealed only now', st.data.status === 'lost' && st.data.solution === bsol, JSON.stringify(st.data));

// streak: alice wins a second quick round with no hints -> base 100 + speed 25 + streak 5
r = await call('a', 'POST', '/game/rounds'); const s2 = await last();
a = await call('a', 'POST', `/game/rounds/${r.data.round.id}/answer`, { digit: s2 });
ok('second win: 100 + 25 speed + 5 streak = 130', a.data.points?.total === 130 && a.data.user.currentStreak === 2 && a.data.user.totalPoints === 200, JSON.stringify(a.data));

// 50-50 lifeline: narrows choices to 2 digits (solution + decoy), deducts 25 base points, works once per round
await call('e', 'POST', '/auth/register', { username: 'eve', email: 'eve@example.com', password: 'correct horse 42' });
r = await call('e', 'POST', '/game/rounds'); const esol = await last(); const eround = r.data.round;
ok('fresh round starts with fiftyFiftyUsed false', eround.fiftyFiftyUsed === false && eround.fiftyFiftyOptions === null);
let ff = await call('e', 'POST', `/game/rounds/${eround.id}/fifty-fifty`);
ok('50-50 returns 2 options containing solution and lowers basePoints to 75',
  ff.status === 200 && ff.data.fiftyFiftyUsed === true && Array.isArray(ff.data.fiftyFiftyOptions)
  && ff.data.fiftyFiftyOptions.length === 2 && ff.data.fiftyFiftyOptions.includes(esol) && ff.data.basePoints === 75,
  JSON.stringify(ff.data));
const resumed = await call('e', 'POST', '/game/rounds');
ok('resuming round persists 50-50 options',
  resumed.data.round.fiftyFiftyUsed === true && JSON.stringify(resumed.data.round.fiftyFiftyOptions) === JSON.stringify(ff.data.fiftyFiftyOptions));
ff = await call('e', 'POST', `/game/rounds/${eround.id}/fifty-fifty`);
ok('second 50-50 refused (409)', ff.status === 409);
a = await call('e', 'POST', `/game/rounds/${eround.id}/answer`, { digit: esol });
ok('win after 50-50 computes 75 base + 25 speed = 100', a.data.status === 'won' && a.data.points.base === 75 && a.data.points.total === 100, JSON.stringify(a.data));

// --- leaderboard ---
r = await call('a', 'GET', '/leaderboard?period=all');
ok('leaderboard sorted from DB, alice first with 200', r.data.entries[0].displayName === 'alice' && r.data.entries[0].points === 200 && r.data.entries[0].isYou === true, JSON.stringify(r.data));
ok('leaderboard leaks no email/username/id/hash', !/email|password|username|"id"/i.test(r.text), r.text);
r = await call('x', 'GET', '/leaderboard?period=week');
ok('weekly leaderboard works for anonymous visitors', r.status === 200 && r.data.entries[0].points === 200 && r.data.entries[0].isYou === false);
r = await call('a', 'GET', '/leaderboard?period=week&limit=9999');
ok('limit capped by validation', r.status === 400);
r = await call('a', 'GET', "/leaderboard?period=all'%20OR%201=1--");
ok('injection in query param rejected', r.status === 400);

// --- profile ---
r = await call('a', 'PATCH', '/profile', { displayName: 'Alice <script>', bio: 'hi', avatar: 'monkey' });
ok('markup in display name rejected', r.status === 400);
r = await call('a', 'PATCH', '/profile', { displayName: 'Alice the Great', bio: 'banana fan', avatar: 'monkey', isAdmin: true, totalPoints: 99999 });
ok('profile update works, extra fields ignored', r.status === 200 && r.data.user.displayName === 'Alice the Great' && r.data.user.totalPoints === 200, JSON.stringify(r.data));
r = await call('a', 'PATCH', '/profile', { displayName: 'Alice', bio: '', avatar: 'not-allowed' });
ok('unknown avatar rejected', r.status === 400);
r = await call('a', 'GET', '/profile');
ok('profile returns rank + history', r.data.rank === 1 && r.data.history.length === 2, JSON.stringify(r.data).slice(0, 300));
r = await call('a', 'POST', '/profile/password', { currentPassword: 'nope nope nope', newPassword: 'brand new pass 1' });
ok('change password needs correct current password', r.status === 400);
r = await call('a', 'POST', '/profile/password', { currentPassword: 'correct horse 42', newPassword: 'brand new pass 1' });
ok('change password ok', r.status === 200);
r = await call('x', 'POST', '/auth/login', { identifier: 'alice@example.com', password: 'brand new pass 1' });
ok('login with email + new password', r.status === 200 && r.data.user.username === 'alice');
r = await call('a', 'POST', '/auth/logout');
r = await call('a', 'GET', '/profile');
ok('after logout cookie cleared (profile 401)', r.status === 401);

// --- misc security ---
r = await fetch(`${B}/health`);
ok('no X-Powered-By header, helmet headers present', !r.headers.get('x-powered-by') && !!r.headers.get('content-security-policy'));
r = await call('x', 'GET', '/nope');
ok('unknown API route -> JSON 404', r.status === 404);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
