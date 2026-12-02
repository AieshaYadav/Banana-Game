<!-- Documentation generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief. -->
# Self-assessment against the CIS046-3 marking criteria (70%+ column)

This is a study aid. Your video must be in your own words (the brief forbids generative AI for the video), so use this to find what you still need to understand.

| Theme | What the 70%+ band asks for | Where in your code | Can you answer? |
|---|---|---|---|
| 1. Version control | Critically evaluate how the code is organised into components and consider alternative approaches; reflect on branching, tagging and code reviews and how they improve quality, scalability and maintainability | `server/src/{routes,services,middleware}`, `client/src/{pages,components}`, your GitHub history, PRs, tags | Why this folder structure? What is the alternative? What did a branch or PR actually do for you? |
| 2. Events | Justify the approach taken when implementing events and event handlers | `client/src/pages/Game.jsx` (click, keydown, setInterval, shake), Express routes | Why a global key listener? Why does the server own the timer? What if events fire twice? |
| 3. Interoperability | Critically justify the approaches taken to include third-party software, such as a web service | `server/src/services/banana.js` | Why does the server call Banana, not the browser? What protocol and data format? What if the service is down? |
| 4. Virtual identity | Critically discuss the authentication mechanisms and their role in security, considering alternatives | `server/src/routes/auth.js`, `routes/admin.js`, `middleware/auth.js`, `middleware/security.js` | Why bcrypt? Why an httpOnly cookie, not localStorage? How does RBAC (`player`/`admin`) enforce authorization? What are the limits of JWT? What would OAuth change? |

Threshold (must be met): a distributed architecture (browser, API, database, external service) and explanations of all four concepts based on your own code.

## Things that cap your grade at 58 (or 48 for two or more)
- [ ] Presented your code to the tutor in or before Week 8, with evidence (signed form)
- [ ] Code meets the case study requirements (game using the Banana API, plus the four themes in code)
- [ ] Source code submitted as its own file, not only shown in the video
- [ ] The video is in your own voice

## Also required
- [ ] Video of at most 10 minutes: short demo first, then the four themes, authentic, little editing
- [ ] AI-generated and third-party code referenced in comments (done in this project; keep the comments)
- [ ] Submitted before 10 a.m. on 04/12/2026
