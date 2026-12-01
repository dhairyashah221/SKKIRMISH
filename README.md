# SKRRIMISH

Tiny 1v1 / 2v2 top-down arena shooter. Vite + React + Phaser 3 frontend and an authoritative **PartyKit** WebSocket server
(GitHub Pages and Vercel only host static files, so the realtime server must live on PartyKit).

Controls: WASD move · mouse aim · click shoot · SHIFT dash · R reload · 1-4 emotes. First to 3 round wins.

## Local dev
```bash
npm install
npm run dev     # Vite :5173 + PartyKit :1999
```
Open http://localhost:5173 in two windows (normal + incognito).

## Deploy
### 1. Backend (always first)
```bash
npx partykit login
npm run deploy:party
```
Copy the printed host WITHOUT https://, e.g. `skrrimish.yourname.partykit.dev`.

### 2a. Frontend on GitHub Pages
1. Push this folder to the `main` branch of your repo (the workflow is in `.github/workflows/deploy.yml`).
2. Repo **Settings → Pages → Source: GitHub Actions**.
3. Repo **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   `VITE_PARTYKIT_HOST` = your PartyKit host.
4. Open the **Actions** tab, wait for the green check (re-run the workflow if you added the variable afterwards).
5. Visit `https://YOURNAME.github.io/REPO/`.

### 2b. Frontend on Vercel (alternative)
Import the repo at vercel.com/new, add env var `VITE_PARTYKIT_HOST`, deploy. (`vercel.json` is included.)

## Troubleshooting
- Blank page on GitHub Pages: Pages source must be **GitHub Actions**, not "Deploy from a branch" (that serves raw source).
- Menu loads but rooms never connect: `VITE_PARTYKIT_HOST` missing/wrong. Fix it, then re-run the build.
- Check the backend with `npx partykit tail`.

## Known limits
No client-side prediction; keyboard + mouse only; leaderboard/streaks live in server memory per room.
