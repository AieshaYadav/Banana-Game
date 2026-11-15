<!-- Documentation generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief. -->
# Git workflow (do this for real, as you work)
Your history must reflect your actual work. Never backdate commits or invent history.

## One-time setup
```
git init
git branch -M main
git add .
git commit -m "Initial commit: project structure and database schema"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<your-username>/banana-quest.git
git push -u origin main
```
Check `git status` first: `.env` and `node_modules` must NOT be listed (they are in `.gitignore`).

## Feature branch + pull request (this is your "code review" evidence)
```
git switch -c feature/<name>          # e.g. feature/leaderboard
# ...work...
git add <files>
git commit -m "Add weekly leaderboard query"
git push -u origin feature/<name>
```
On GitHub: open a Pull Request, read the changes tab as a reviewer, write a review comment, then merge. Back locally: `git switch main && git pull`.

## Tags (releases)
```
git tag -a v1.0.0 -m "Working version shown to tutor"
git push origin v1.0.0
```

## Commit message habits
Short, in the imperative, one change per commit: `Add hint endpoint`, `Fix timer drift`, `Hash passwords with bcrypt`.

## Useful commands to show history
`git log --oneline --graph --decorate` and `git branch -a`
