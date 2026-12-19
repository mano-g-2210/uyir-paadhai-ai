# Uyir Paadhai AI — Road Safety & Emergency Care

**Created by TEAM CRYSTA**

> "Every second saves a life."

## Run
Extract zip → open inner `uyir-paadhai` folder in VS Code → `index.html` → Go Live. No npm, no terminal.
Hard-refresh `Ctrl + Shift + R` if an old version shows.
Note: Go Live runs the front-end only. The backend (below) runs on Netlify.

## Backend — Netlify Functions + database storage
- `netlify/functions/login.mjs` — `POST /api/login`: checks the admin login
  on the server and stores **every login attempt** (user ID, success/failed,
  date-time, city/country, hashed IP, browser) in **Netlify Blobs** storage
  (store name: `uyir-paadhai-logins`). Records persist across deploys.
- `netlify/functions/login-records.mjs` — `GET /api/login-records`: returns
  the stored records to the dashboard's "Login Records — Backend Database"
  panel. Requires the session token issued at login.
- `netlify/functions/health.mjs` — `GET /api/health`: backend status check.
- `netlify.toml` — publish + functions config and `/api/*` routes.
- `package.json` — `@netlify/blobs` dependency (installed by Netlify at build).
- The password is never stored in code — only its SHA-256 hash. To change
  credentials, set Netlify environment variables `ADMIN_USER_ID`,
  `ADMIN_PASSWORD_HASH` (SHA-256 hex of the new password) and
  `SESSION_SECRET` in Site settings → Environment variables.

### Deploy the backend to Netlify
The backend needs a Netlify **build** so functions + dependencies install:
connect the GitHub repo to the Netlify site (continuous deployment), or run
`netlify deploy --prod --build` with the Netlify CLI from this folder.
A plain anonymous drag-and-drop publishes files as-is and will not run the
functions; in that case login still works via the browser fallback and
records mirror to that browser's localStorage only.

## Login (Admin Dashboard — front screen)
Flow: **Arrival animation (English quote) → Admin Login → Admin Dashboard → Project**


## Features
- Cinematic arrival animation with English quote, giant UYIR PAADHAI typography, 3D floating ambulance orb, multi-colour design (maroon / emerald / gold / coral / pink / lime — no blue)
- Admin login gate in front, then dashboard with live stats, 7-day emergency chart, live alert log, live clock
- One-tap SOS with 5-second cancel window, location sharing (real browser geolocation when permitted), Call 108 / 112
- Nearest hospitals (prefilled Coimbatore trauma centres) with distance, ETA, free trauma beds, search, sort by distance, call + route
- Ambulance live tracking map (animated route from accident spot to hospital) with dispatch + ETA
- Crash detection: speed monitor, overspeed warning, impact test → 10-second countdown → auto SOS if no response, "I Am Safe" cancel
- Emergency contacts: prefilled, add/delete/call, saved in localStorage
- Ask Uyir Paadhai AI chat (English + Tanglish answers) with quick questions
- Tamil voice alerts (browser speech, ta-IN)

## System architecture & integration
Front-end command centre + Netlify Functions backend: admin login is verified
server-side and every login is stored in the Netlify Blobs database (see
Backend section above). SOS countdown, geolocation, contacts, chat, Tamil
voice, charts and live map animation run in the browser. Production
integration points: phone accelerometer/gyroscope (DeviceMotion) or vehicle
sensors for crash detection, ambulance GPS feeds, hospital bed APIs, and an
SMS/push backend to alert contacts and dispatch services. Call 108/112
buttons dial the real emergency numbers.
