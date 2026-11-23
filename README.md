# SKRRIMISH

Tiny 1v1 / 2v2 top-down arena shooter. Vite + React + Phaser 3 frontend (Vercel) and an authoritative **PartyKit** WebSocket server (persistent rooms; Vercel serverless can't host these).

**Controls:** WASD move · mouse aim · click shoot · SHIFT dash · R reload · 1-4 emotes.
First to 3 round wins. Modes (random per match): Classic, Gun Game, One Shot, Chaos, Shotgun Only, Dodge. Maps: Neon Arena, Office Chaos, Tiny Warehouse, Classroom Arena.

## Local dev
```bash
npm install
npm run dev        # Vite on :5173 + PartyKit on :1999 (falls back to localhost:1999 automatically)
```
Open http://localhost:5173 in two different browsers (or one normal + one incognito window; each tab has its own player id). PLAY WITH FRIEND → copy link → paste in the other window → START.

## Deploy (do the backend FIRST)
1. **Backend (PartyKit):** `npx partykit login` then `npm run deploy:party`. Note the host it prints, e.g. `skrrimish.yourname.partykit.dev`.
2. **Frontend (Vercel):** push this folder to GitHub → Vercel → *Add New Project* → import it (framework auto-detected as Vite via `vercel.json`).
   Add environment variable **`VITE_PARTYKIT_HOST`** = the PartyKit host from step 1 (no `https://`). Deploy.
   CLI alternative: `npx vercel --prod` (set the env var with `vercel env add VITE_PARTYKIT_HOST`).
3. Open the Vercel URL on two devices → PLAY WITH FRIEND → share the link (`https://your-site/#1234`) → START.

If you change `VITE_PARTYKIT_HOST`, redeploy the frontend (Vite bakes it in at build time). Production never uses localhost unless the variable is missing.

## How it works
- Room code = 4-digit PartyKit room id. QUICK PLAY uses rooms `Q1`, `Q2`… and moves on if one is full.
- Server runs the game at 30 Hz (movement, bullets, damage, rounds, scoring); clients only send inputs and render snapshots.
- Reconnect: a per-tab token in `sessionStorage` + the `#code` in the URL means a refresh rejoins your slot mid-match.
- Leaderboard and win streaks are per room and live in server memory (reset when a room sits empty for 30 s).

## Known limits
No client-side prediction (your own movement has ~1 round-trip latency); keyboard + mouse only (no touch controls); one PartyKit region.
