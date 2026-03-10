# Seven — Deployment Guide

## Architecture
- **Backend** → Railway (Node.js + Express + Socket.io + Daily.co API)
- **Frontend** → Vercel (React + Vite)
- **Video** → Daily.co (embedded iframe via daily-js)

---

## Step 1 — Deploy Backend to Railway

1. Go to https://railway.app → **New Project → Deploy from GitHub repo**
2. Point it to the `backend/` folder (or push backend as its own repo)
3. Railway will auto-detect Node.js and run `npm start`

### Set these Environment Variables in Railway:
```
DAILY_API_KEY=9cb175d74c4e587c87ef1bc011d8af41f94eeecb164c7b49c1261813985c162c
DAILY_DOMAIN=seven.daily.co
FRONTEND_URL=https://YOUR-APP.vercel.app    ← fill in after Vercel deploy
PORT=3001
```

4. Copy your Railway URL (looks like `https://seven-xxx.up.railway.app`)

---

## Step 2 — Deploy Frontend to Vercel

1. Go to https://vercel.com → **New Project → Import GitHub repo**
2. Point it to the `frontend/` folder
3. Framework: **Vite**

### Set this Environment Variable in Vercel:
```
VITE_BACKEND_URL=https://YOUR-RAILWAY-URL.up.railway.app   ← NO trailing slash
```

4. Deploy. Copy your Vercel URL.

---

## Step 3 — Update FRONTEND_URL in Railway

Go back to Railway → Variables → update:
```
FRONTEND_URL=https://YOUR-APP.vercel.app   ← NO trailing slash
```

Then **redeploy** the Railway service (it needs to restart with the new CORS origin).

---

## Testing

### Queue match (two real users)
1. Open the app in two different browser windows / devices
2. Both sign in with any `.edu` email and go through onboarding
3. Both tap into the queue — they should match within seconds
4. Accept the match → Daily.co video call starts

### Invite link (send to a friend)
1. In the queue screen, tap **"Invite a Friend Instead"**
2. Copy the generated link and send it
3. Friend opens the link → goes through onboarding → lands directly in the call with you

---

## Daily.co Notes
- Rooms are created automatically when a match is made — no manual setup needed
- Each room expires after 1 hour and is deleted after the call ends
- Max 2 participants per room (enforced server-side)
- If you need to check rooms: https://dashboard.daily.co/rooms

---

## Troubleshooting

| Problem | Fix |
|---|---|
| CORS error in console | Make sure `FRONTEND_URL` in Railway has NO trailing slash |
| Video not loading | Check `DAILY_API_KEY` in Railway env vars |
| Socket not connecting | Make sure `VITE_BACKEND_URL` starts with `https://` |
| Match never found | Check Railway logs — backend may have crashed |
| Invite link 404 | Redeploy backend after setting `FRONTEND_URL` |
