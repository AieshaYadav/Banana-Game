<!-- Documentation generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief. -->
# Testing

## Automated tests (included)
1. **One-command full suite (`npm run test:auto`)** runs **81 automated checks** across three stages:
   - `server/test/unit.mjs`: 8 unit tests for scoring (`basePoints`, `speedBonus`, `streakBonus`, `scoreWin`), hint generation (`pickDecoy`, `buildHint`, `buildHints`), and user DTO sanitization (`toOwnUser`, `toAdminUser`).
   - `server/test/e2e.mjs`: 50 core end-to-end integration and security checks against an isolated test Express server, MongoDB database (`banana_quest_test`), and mock Banana API (`server/test/mock-banana.mjs`) — covering registration/login validation, duplicate accounts, identical login errors, injection-style input, CSRF headers, cookie flags (`HttpOnly`, `SameSite=Strict`), round start/resume/concurrency, no solution leaks, all 3 hints, 50-50 lifeline, wrong/right answers, server-computed points, no double scoring, cross-user 404 isolation, losing a round, streak bonuses, leaderboard sorting/privacy, profile updates, extra fields ignored, password change, logout, and Helmet headers.
   - `server/test/admin-e2e.mjs`: 23 admin RBAC & dashboard checks — covering role assignment, self-escalation prevention via `/api/profile`, `403` blocking for players on `/api/admin`, announcements, and the Admin login portal, direct admin login, admin overview/activity without solution leaks, search, self-demotion/self-deletion guards, user suspend/restore enforcement, announcements create/pause/delete, and invalidated sessions after account deletion.

Run the full automated suite with one command and keep the output as your evidence:
```bash
cd server
npm run test:auto
```

Or run the mock Banana API and E2E checks in separate terminals:
```bash
cd server
npm run test:mock    # terminal A (set MOCK_MODE=link to imitate the real API)
npm run dev          # terminal B
npm test             # terminal C
```
Also run `npm audit` in `server/` and `client/` and keep the output.

## Manual test table (fill this in yourself, with your own screenshots)
| # | Test | Steps | Expected | Result | Screenshot |
|---|---|---|---|---|---|
| 1 | Public landing & protected route | Open `/` while logged out, then open `/profile` | `/` shows the public landing page; `/profile` redirects to `/login` (and `/api/game/rounds` returns 401) | | |
| 2 | Register | Sign up with a valid account | Game opens | | |
| 3 | Weak password | Register with `short` | Error message | | |
| 4 | Hints | Press Hint 3 times | 3 hints, then "No hints left", points drop | | |
| 5 | Wrong answer | Submit a wrong digit | Card and whole screen shake, message, 1 pip used | | |
| 6 | Right answer | Submit the correct digit | Points shown with breakdown | | |
| 7 | Timer | Wait for 0 (or shorten it) | "Time is up", digit revealed | | |
| 8 | Leaderboard | Open Leaderboard, switch tabs | Your name and points, no email | | |
| 9 | Profile | Change avatar, name, bio, reload | Changes persist | | |
| 10 | Logout | Log out, then open `/profile` | Redirected to `/login` | | |
| 11 | Answer not leaked | DevTools > Network during a puzzle | No `solution` field in any response | | |
| 12 | Admin RBAC & announcements | Promote an admin via `npm run make-admin`, open `/admin`, publish an announcement, suspend a test user | Admin sees stats/users/announcements; standard player cannot open `/admin` or call `/api/admin` (`403`) | | |

Note: tests the AI ran during development are not your evidence. Run the tests yourself.
