<!-- Documentation generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief. -->
# Testing

## Automated tests (included)
`server/test/e2e.mjs`: 45 checks against a running API and a fake Banana API (`server/test/mock-banana.mjs`):
registration and login rules, duplicate accounts, identical login error messages, SQL-injection-style input, the CSRF header, the cookie flags (HttpOnly, SameSite=Strict), game start/resume, no solution in active responses, the 3 hints, wrong and right answers, server-calculated points, no double scoring, other users cannot touch your round, losing a round, the streak bonus, leaderboard correctness and privacy, profile update, extra fields ignored, password change, logout, security headers.

Run them yourself (see README "Tests") and keep the output as your evidence:
```
cd server
npm run test:mock    # terminal A (set MOCK_MODE=link to imitate the real API)
npm run dev          # terminal B
npm test             # terminal C
```
Also run `npm audit` in `server/` and `client/` and keep the output.

## Manual test table (fill this in yourself, with your own screenshots)
| # | Test | Steps | Expected | Result | Screenshot |
|---|---|---|---|---|---|
| 1 | Login required | Open `/` while logged out | Redirect to login | | |
| 2 | Register | Sign up with a valid account | Game opens | | |
| 3 | Weak password | Register with `short` | Error message | | |
| 4 | Hints | Press Hint 3 times | 3 hints, then "No hints left", points drop | | |
| 5 | Wrong answer | Submit a wrong digit | Card and whole screen shake, message, 1 pip used | | |
| 6 | Right answer | Submit the correct digit | Points shown with breakdown | | |
| 7 | Timer | Wait for 0 (or shorten it) | "Time is up", digit revealed | | |
| 8 | Leaderboard | Open Leaderboard, switch tabs | Your name and points, no email | | |
| 9 | Profile | Change avatar, name, bio, reload | Changes persist | | |
| 10 | Logout | Log out, open `/` | Redirected to login | | |
| 11 | Answer not leaked | DevTools > Network during a puzzle | No `solution` field in any response | | |

Note: tests the AI ran during development are not your evidence. Run the tests yourself.
