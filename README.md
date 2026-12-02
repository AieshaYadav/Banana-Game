<!-- Documentation generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief. -->
# Banana Quest

A public landing page and login-protected puzzle game built on Marc Conrad's **Banana API**. Find the missing digit, use up to 3 hints, earn points, climb the leaderboard. The signed-in dashboard highlights each player's points, rounds played, win rate and best streak; the landing page explains the gameplay and maps it to the four CIS046-3 software engineering themes.

**Stack:** React (Vite) · Node + Express · MongoDB

## 1. Install the tools (once)
- Node.js **22 LTS** (minimum 20.19): https://nodejs.org
- MongoDB Community Server 7/8+ (running locally on `127.0.0.1:27017` or MongoDB Atlas)
- Git + VS Code

## 2. Database setup
No SQL script is required: on startup, `server/src/db.js` connects to MongoDB and automatically creates the `users`, `rounds`, and `announcements` collections along with their unique, partial, and leaderboard indexes in `banana_quest`.

## 3. Configure the server (automatic in dev)
In development, starting the server automatically creates `server/.env` from `.env.example` with a fresh `JWT_SECRET` if one does not exist yet. To configure values manually:
```bash
cd server
cp .env.example .env          # Windows: copy .env.example .env
```
Open `.env` and set `MONGODB_URI` (defaults to `mongodb://127.0.0.1:27017`), `DB_NAME`, and `JWT_SECRET`. Generate a secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
**Never commit `.env` to GitHub** (`.gitignore` already excludes it).

## 4. Run it (two terminals)
```bash
# Terminal 1
cd server && npm install && npm run dev      # API on http://localhost:4000

# Terminal 2
cd client && npm install && npm run dev      # Game on http://localhost:5173
```
Open http://localhost:5173, create an account and play.

> **VS Code shortcut:** If you open the `Banana-Game-main` repository folder (containing `.vscode/tasks.json`) in VS Code, press `Ctrl+Shift+B` to run **Run Banana Quest (Server + Client)** in one step.

To promote an account to administrator (for `/admin`):
```bash
cd server
npm run make-admin -- <username-or-email>
```

## How the game works
- You must be logged in to play. Every `/api/game` route is protected.
- 90 seconds per puzzle, 3 tries. Wrong answer = the puzzle card shakes, the **whole screen shakes** (laptops), and Android phones also vibrate.
- Hints (key **H**): 1) even/odd, 2) which half (0-4 / 5-9), 3) two candidates. Each costs 15 points.
- 50-50 option (key **F**): narrows the keypad down to 2 possible answers once per round (costs 25 points).
- Points = 100 − 15 per hint − 25 if 50-50 used − 10 per wrong try (minimum 10) + speed bonus (up to 25) + streak bonus (+5 per win in a row, up to 25).
- Keyboard: **0-9** choose, **Enter** check, **H** hint, **F** 50-50.

## Security design (explain this in your video)
| Risk | What the code does |
|---|---|
| **Answer leak.** The Banana API sends the solution with the image | The server calls the API and keeps the solution in MongoDB. The browser only gets the image. The answer is revealed only when the round is finished. |
| Cheating on points | Points, hints and timing are all calculated on the server using server timestamps (`Date.now()`). |
| Stolen passwords | bcrypt hashes (12 rounds). The hash never leaves the server. |
| Token theft (XSS) | JWT lives in an **httpOnly** cookie, so JavaScript cannot read it. |
| CSRF | `SameSite=Strict` cookie plus a required custom header. |
| Injection | Strict input validation with zod, typed `ObjectId` checks, and structured MongoDB queries (no raw `$where` or user-controlled operators). |
| Brute force / spam | Rate limits on all routes, tighter on login and guesses. |
| Account probing | Same error for unknown user and wrong password. Round IDs are random UUIDs and other players' rounds return 404. |
| Leaderboard privacy | Shows only display name, avatar and points. Never email, username or id. |
| Information leaks | Helmet security headers, no stack traces to the browser, request size limit, least-privilege DB user. |

## Tests
Run all automated **8 unit tests + 50 core E2E checks + 23 admin/RBAC checks (81 total)** in one command (starts an isolated mock Banana API, test API server, and temporary MongoDB test database automatically):
```bash
cd server
npm run test:auto
```
Or run the unit tests alone (`npm run test:unit`) or run the 3 terminals manually:
```bash
cd server
npm run test:mock     # terminal A: fake Banana API on port 5055 (MOCK_MODE=link imitates the real API)
# in .env set  BANANA_API_URLS=http://127.0.0.1:5055/api.php  (and BANANA_IMAGE_HOSTS=127.0.0.1 for link mode)
npm run dev           # terminal B
npm test              # terminal C
```
Also run `npm audit` in `server/` and `client/` before you submit (0 known vulnerabilities when this was built).

## Production
`cd client && npm run build`, then `cd server && npm start` serves everything on one port.
- Real deployments must use HTTPS (e.g. behind a reverse proxy) and set `TRUST_PROXY=1`.
- To demo the production build over plain `http://localhost`, add `COOKIE_SECURE=false` to `.env` (otherwise the login cookie is HTTPS-only and some browsers refuse it).

## Mapping to the four assignment themes
- **Version control:** commit after every feature (see `docs/GIT_WORKFLOW.md`).
- **Event-driven:** keypad clicks, keyboard listener, `setInterval` countdown, shake/vibrate on wrong answer, hint button (`client/src/pages/Game.jsx`). Server side: each HTTP request is an event handled by Express routes.
- **Interoperability:** `server/src/services/banana.js` calls the Banana API (HTTP, JSON) server-to-server.
- **Virtual identity:** register/login, bcrypt, JWT in httpOnly cookie, protected routes (`server/src/middleware/auth.js`, `server/src/routes/auth.js`).

## Third-party software (credit these in your video and documentation)
Banana API (Marc Conrad) · Node.js · Express · mongodb · bcryptjs · jsonwebtoken · helmet · cors · cookie-parser · express-rate-limit · zod · dotenv · cross-env · React · React Router · framer-motion · Vite · Google Fonts (Bricolage Grotesque, Figtree, JetBrains Mono) · MongoDB. Each is also listed in a comment at the top of `server/src/index.js` and `client/src/main.jsx`.

## Supporting documents (in `docs/`)
`DESIGN.md` (architecture, decisions, alternatives, limitations) · `TESTING.md` (tests and an evidence table to fill in yourself) · `GIT_WORKFLOW.md` (real Git workflow: branches, pull requests, tags) · `RUBRIC_CHECK.md` (self-check against the marking criteria).

## Important notes for your submission
- The brief allows AI for code but **not for the video**. Every source file carries a comment declaring AI assistance. Keep those comments, and make sure you understand each file well enough to explain it in your own words.
- Only describe features that exist in the code when you fill in the Week 8 form. The tutor checks the form against the running app.
- The Banana API's real response was checked: it returns `{ "question": <image link>, "solution": <digit> }`. The server downloads the image itself (only from allow-listed hosts) so the browser never sees the link or the solution. If puzzles ever fail to load, see `server/src/services/banana.js` and the `BANANA_IMAGE_HOSTS` setting.
- Phone vibration only works on Android phones, so on a laptop the game shakes the whole screen instead. Both are triggered by the same wrong-answer event in `client/src/pages/Game.jsx` (function `shake`). Users with the "reduce motion" accessibility setting get no shaking.
