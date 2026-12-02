<!-- Documentation generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief. Read it, check it against the code, and make sure you understand every statement. -->
# Banana Quest: design documentation

## 1. Architecture (distributed, 4 parts)
```
Browser (React SPA)  --HTTP/JSON, cookie-->  Express API  --MongoDB Driver (mongodb)-->  MongoDB
                                                  |
                                                  +--HTTP GET, JSON-->  Banana API (marcconrad.com, a different system)
```
| Part | Technology | Runs where |
|---|---|---|
| Client | React, Vite, React Router, framer-motion | user's browser |
| API server | Node.js, Express | our server |
| Database | MongoDB | our server |
| External service | Banana API (Marc Conrad) | University server, not ours |

## 2. Code organisation (components)
- `server/src/routes/` HTTP endpoints (auth, game, leaderboard, profile, admin, announcements): one file per feature.
- `server/src/services/` business logic with no HTTP knowledge (banana.js, hints.js, scoring.js, users.js).
- `server/src/middleware/` cross-cutting concerns (auth.js, security.js, validate.js).
- `server/src/config.js, db.js, errors.js, index.js` setup.
- `client/src/pages/` one component per screen (`LandingPage`, `AuthPage`, `Game`, `Leaderboard`, `Profile`, `AdminDashboard`); `client/src/components/` shared pieces (`Navbar`, `AnnouncementBanner`, `Burst`, `CountUp`); `api.js` is the only place that talks to the server; `auth.jsx` holds the logged-in user.

Why: each file has one job, so a change (e.g. a new scoring rule) touches one file, and two developers rarely edit the same file, which means fewer merge conflicts in Git.

## 3. Data model
- `users`: credentials (bcrypt hash only), role (`player` or `admin`), account status (`disabled`), profile (display name, avatar, bio) and running totals.
- `rounds`: one document per puzzle. It stores the **solution**, the decoy for hint 3, the image, attempts, hints used, status, timestamps and points awarded. A partial unique index on `{ userId: 1 }` where `status: 'active'` prevents concurrent active rounds.
- `announcements`: administrator notices (`title`, `message`, `tone`, `active`, `createdBy`, `createdAt`) shown as dismissible banners across the client when active.

## 4. Game flow (why the answer never reaches the browser)
1. `POST /api/game/rounds`: server calls the Banana API, stores image + solution in `rounds`, returns **image only**.
2. `POST .../hint`: server returns the next hint (parity, then half, then two candidates).
3. `POST .../fifty-fifty`: server marks `fiftyFiftyUsed` once per round and returns 2 sorted candidate digits (`solution` + `decoy`) without revealing which is right.
4. `POST .../answer`: server compares, computes points, updates totals atomically using conditional `findOneAndUpdate` transitions so a round can only finish once.
5. The solution is revealed only when the round is finished (won, lost or expired).

## 5. Design decisions and alternatives (theme by theme)

### Version control
- Used: Git + GitHub, one repository with two packages (`client/`, `server/`), `.gitignore` for `node_modules` and `.env`, `.env.example` as a safe template, lockfiles so everyone installs identical versions.
- Alternatives: two separate repositories (cleaner ownership, harder to keep API and client in sync); monorepo tooling such as npm workspaces (more convenient, more setup); one big file (simple, unmanageable).
- Practices worth discussing: feature branches, small commits with meaningful messages, tags for releases (`v1.0.0`), pull requests as code review, never committing secrets.

### Event-driven programming
- Client events: clicks on digits / Check / Hint / 50-50 (React `onClick`), form submit, global `keydown` (0-9, Enter, H, F), `setInterval` countdown (250 ms), route changes, and the "time reached zero" event, which asks the server to confirm.
- Server events: every HTTP request is an event handled by an Express route; async database and network calls run on Node's non-blocking event loop.
- Why this approach: React handlers keep UI and state together. `addEventListener` is used only for the keyboard because it is not tied to one element, and it is removed on cleanup. The server owns the real clock, so freezing the browser timer gains nothing.
- Alternatives: WebSockets / Server-Sent Events (push, e.g. a live leaderboard; more complex), `requestAnimationFrame` (smoother timer), polling (simple, wasteful).

### Interoperability
- Protocol: HTTP(S), REST style, JSON (`{"question": <image link>, "solution": <digit>}`). Client to server also uses HTTP/JSON.
- Our server calls the Banana API (server-to-server) instead of the browser doing it, because the response contains the solution. Doing it in the browser would let anyone read the answer in DevTools.
- Safeguards: 8 s timeout, https then http fallback, image downloaded only from an allow-list of hosts (stops SSRF), image size limit, solution validated as an integer 0-9.
- Alternatives: call the API directly from the browser (simplest, but leaks answers); pre-download puzzles in bulk (the API page offers a download of up to 1000 games) and store them in MongoDB, which gives resilience if the service is down; a message queue or cache layer (overkill here).

### Virtual identity
- Registration and login with username/email + password. Passwords hashed with **bcrypt** (12 rounds, salted). On success the server issues a signed **JWT** stored in an **httpOnly, SameSite=Strict cookie** (7 days). Every game, profile and admin route checks it (`requireAuth`), and `/api/admin` enforces role-based access control (`requireAdmin`, refusing non-admins with `403`, blocking suspended users, and preventing admins from demoting or deleting their own account).
- Role in security: httpOnly stops JavaScript (and therefore XSS) from stealing the token; SameSite plus a required custom header reduces CSRF; the same error message for unknown user and wrong password avoids revealing which accounts exist; rate limiting slows brute force.
- Alternatives: server-side sessions (easy to revoke, needs a session store); JWT in `localStorage` (easy but readable by XSS); OAuth / OpenID Connect (login with Google: no password handling, more setup); multi-factor authentication or passkeys (stronger, more work); Argon2 instead of bcrypt.

## 6. Known limitations (be honest about these)
- A JWT cannot be revoked before it expires (logout clears the cookie; changing the password does not invalidate other existing tokens).
- No email verification, password reset, or multi-factor authentication.
- Rate limiting is per IP address, so players sharing one IP share a limit.
- Leaderboard updates when the page is loaded (no live push).
- Production needs HTTPS, which the development setup does not have.
