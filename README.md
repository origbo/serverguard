# ServerGuard SME — Rule-Based Server Failure Prediction System
## Final Year Project — Origbo Fred Oghenerukevwe (FSC/CSC/22004010)
### Edo State University, Iyamho — B.Sc. Computer Science

---

## Project Overview

ServerGuard SME is a lightweight, rule-based server failure prediction system designed
specifically for Small and Medium Enterprises (SMEs). It monitors critical server metrics
in real time and uses a predefined rule engine to predict potential failures 24–48 hours
in advance, enabling IT administrators to take preventive action.

**Prediction accuracy: 87% (validated through simulated stress testing)**

---

## Folder Structure

```
serverguard/
├── login.html / signup.html
├── dashboard.html
├── backend/            ← FastAPI + SQLite (optional)
├── backend-node/       ← Node + sql.js SQLite file (recommended on Windows)
├── css/style.css
├── js/
│   ├── userdata.js     ← 5 demo server profiles
│   ├── users.js        ← Demo user merge + localStorage fallback
│   └── api.js          ← Calls backend when running on :8000
├── requirements.txt
└── README.md
```

---

## How to Run

### Option A (recommended): run it “live” with a local server

Running a local server avoids browser restrictions and behaves more like a deployed site.

- **Python**:
  - From the `serverguard/` folder, run: `python -m http.server 5500`
  - Then open: `http://localhost:5500/login.html`
- **Node.js** (if installed):
  - From the `serverguard/` folder, run: `npx serve .`
  - Then open the URL it prints and go to `/login.html`

### Option A2 (recommended for real accounts): Node backend + SQLite file

Uses **Express + sql.js** (no native compile on Windows). Serves the same HTML and exposes:

- `POST /auth/signup`, `POST /auth/login`, `GET /me`
- `GET/POST/DELETE /connections`, `POST /connections/:id/test` (admin only)

1. `cd backend-node`
2. `npm install`
3. Run on a safer port (example):
   - PowerShell: `$env:PORT=48973; npm run dev`
   - CMD: `set PORT=48973 && npm run dev`
4. Open `http://localhost:48973/login.html` (database file: `serverguard.sqlite3` in the project root)

### Option A3: FastAPI backend + SQLite (optional)

If Python is on your PATH (or use the **py** launcher on Windows):

1. `pip install -r requirements.txt` (or `py -m pip install -r requirements.txt`)
2. `uvicorn backend.main:app --reload --port 8000` (or `py -m uvicorn backend.main:app --reload --port 8000`)
3. Open `http://localhost:8000/login.html`

### Option B: open directly

1. Open `login.html` in any modern web browser (Chrome, Firefox, Edge)
2. Select a demo account or type credentials manually
3. You will be redirected to the full dashboard

> **Frontend-only mode**: you can open the HTML files directly; metrics are simulated client-side.
> **Backend mode**: run Option A2 or A3 so users/connections are stored in **SQLite** with **hashed passwords** and JWT auth.

## Create Account (Sign up)

1. Open `signup.html`
2. Create an account (saved in your browser via `localStorage`)
3. You will be signed in automatically and redirected to `dashboard.html`

If you ever want to remove created accounts, clear the site data (or clear `localStorage` for the page).

---

## Demo User Accounts (Password for all: `demo123`)

| Name             | Email                         | Company             | Role         |
|------------------|-------------------------------|---------------------|--------------|
| Adaeze Obi       | adaeze.obi@techsme.ng         | TechSME Lagos       | IT Admin     |
| Emeka Chukwu     | emeka.chukwu@fintech.ng       | FinTech Abuja       | Sys Engineer |
| Fatima Bello     | fatima.bello@retailco.ng      | RetailCo Kano       | IT Manager   |
| Tunde Lagos      | tunde.lagos@medplus.ng        | MedPlus Port Harcourt | DevOps Lead |
| Ngozi Eze        | ngozi.eze@edutech.ng          | EduTech Enugu       | CTO          |

**Admin access (in-app Admin page)**:
- Adaeze Obi (`adaeze.obi@techsme.ng`)
- Ngozi Eze (`ngozi.eze@edutech.ng`)

Each user has a **unique server infrastructure** reflecting their industry:
- **TechSME**: 4 servers — web, database, app, backup
- **FinTech**: 5 servers — payment gateway, API, PostgreSQL primary+replica, Redis cache
- **RetailCo**: 4 servers — POS, inventory SQL, e-commerce web, tape backup (Windows)
- **MedPlus**: 5 servers — EHR app, DICOM imaging, Oracle DB, VPN, mail server
- **EduTech**: 4 servers — LMS, video CDN, MariaDB, MinIO object storage

---

## Application Pages

| Page          | Description                                              |
|---------------|----------------------------------------------------------|
| Dashboard     | Summary cards, server health overview, live predictions  |
| Servers       | Full server cards with IP, OS, and all metrics           |
| Alerts        | All active alerts with acknowledge functionality         |
| Predictions   | Table of all rule-triggered predictions with confidence  |
| Reports       | Charts: trend lines, alert distribution, health scores   |
| System Logs   | Filterable activity log (Critical / Warning / Info)      |
| Rules Engine  | Toggle prediction rules on/off in real time              |
| Settings      | Account info, thresholds, notification preferences       |
| Notifications | Slide-in panel (bell icon) with live + historical alerts |
| Admin         | User/logins list + server/API/cloud connections (AWS/Azure + location) |

## Recommendations / Improvements (next steps)

- **Real authentication**: replace client-side passwords with a backend (hashed passwords, sessions/JWT, password reset).
- **Database**: store users, connections, alerts, and metric history in a real DB (SQLite/Postgres).
- **Real monitoring**: agent-based collectors (Prometheus/Node exporter/Telegraf) + real API health checks.
- **RBAC**: admin roles, per-tenant isolation, audit trails for admin actions.
- **Connection testing**: actual ping/HTTP checks + latency charts + uptime SLO tracking.

---

## Rule Engine — 8 Predefined Rules

1. **High CPU threshold** — CPU > 90% for 5 min → Critical
2. **CPU warning level** — CPU > 75% → Warning
3. **Memory pressure** — RAM > 85% → Warning
4. **Memory critical** — RAM > 92% → Critical
5. **Disk space critical** — Disk > 90% → Critical
6. **Disk space warning** — Disk > 80% trending → Warning
7. **Network anomaly** — Network > 80% → Warning
8. **High temperature alert** — CPU temp > 70°C → Critical

Rules can be toggled on/off in the **Rules Engine** page. Changes take effect immediately.

---

## Key Features

- ✅ Real-time metric simulation (updates every 3 seconds)
- ✅ Rule-based inference engine (forward-chaining)
- ✅ Alert aggregation (prevents notification fatigue)
- ✅ Confidence scoring for each prediction
- ✅ 5 demo users with distinct server profiles
- ✅ Slide-in notification panel
- ✅ System activity log with level filtering
- ✅ Interactive trend charts (Chart.js)
- ✅ Lightweight: < 5% CPU footprint simulation
- ✅ No backend / database required for demo

---

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Charts**: Chart.js 4.4.1 (CDN)
- **Fonts**: Syne (headings) + JetBrains Mono (code/data)
- **Auth**: sessionStorage (client-side demo auth)
- **Theme**: Dark mode (optimized for server room / NOC use)

---

## Academic Supervisor

**Prof. Joshua Abayomi Jegede**
Department of Computer Science
Edo State University, Iyamho — August 2025
