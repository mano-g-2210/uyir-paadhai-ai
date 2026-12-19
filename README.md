# Uyir Paadhai AI — Road Safety & Emergency Care

**Created by TEAM CRYSTA**

> "Every second saves a life."

## Run
Extract zip → open inner `uyir-paadhai` folder in VS Code → `index.html` → Go Live. No npm, no terminal.
Hard-refresh `Ctrl + Shift + R` if an old version shows.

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
Front-end command centre: SOS countdown, geolocation, contacts, chat, Tamil voice, charts and live map animation run in the browser. Production integration points: phone accelerometer/gyroscope (DeviceMotion) or vehicle sensors for crash detection, ambulance GPS feeds, hospital bed APIs, and an SMS/push backend to alert contacts and dispatch services. Call 108/112 buttons dial the real emergency numbers.
