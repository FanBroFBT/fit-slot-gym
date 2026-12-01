# FitSlot — Final Week 14 + Trainer Management

**Full source project** — Django REST Framework backend and Angular frontend.

- Upstream repository: https://github.com/FanBroFBT/fit-slot-gym
- Upstream commit checked: `d1316aff586565328608c65b81639765218f4dcb` (2026-12-01)
- This ZIP is **not** a git clone and intentionally contains no `.git` directory, `.env` secrets, database, node_modules or `.venv`.
- This is an integrated source release with additional fixes; some new modules are organized differently than on `main`.
- Python/TypeScript parsing was checked. Full Django integration test and Angular production build **must be run on your machine** because package downloads were unavailable in the creation environment.

## Features

**Member:** authentication, profile, booking / cancellation / rescheduling, group and individual sessions, wallet & memberships, subscriptions, trainers, reviews, notifications, AI Coach, exercise library, goal-based fitness plans, weekly report, waitlist, signed QR booking passes.

**Trainer:** trainer account, profile, certificate uploads, booking list, QR attendance verification, one-off days off, recurring weekly availability (30h minimum), vacation/sick-leave requests.

**Admin:** bookings, members, trainer account creation, approve/decline vacation or sick leave. An approval is blocked while future paid/confirmed appointments overlap the requested leave; reschedule/cancel those appointments first.

## Start on Windows — normal commands (no .ps1 required)

Open the folder in VS Code. In **Terminal 1**:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py runserver
```

In **Terminal 2** (from the project root):

```powershell
cd frontend
npm ci
npm start
```

Open http://localhost:4200 (backend: http://localhost:8000/api/).

**New database demo only:** from `backend` run `.\.venv\Scripts\python.exe manage.py seed` before starting the server. **Do not seed an existing database containing data you want to keep.** Demo: `member@gym.kz` / `member123`, `admin@gym.kz` / `admin123`, `trainer@gym.kz` / `trainer123`. Change demo passwords when using beyond a local demo.

AI is optional. Add your provider API key only to `backend/.env`, never GitHub.

## Full validation before GitHub upload

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py test bookings --noinput
cd ..\frontend
npm run build
```

These commands should pass **before merging into `main`**. If the checks fail, review the error rather than overriding it.

## Routes added

- Member: `/exercises`, `/fitness-plan`, `/waitlist`, `/my-bookings`
- Trainer: `/trainer` (weekly schedule and leave plus full workspace), `/trainer-workspace`
- Admin: `/admin`, `/admin/team`

Week 14 APIs and new Trainer Management API routes are defined in `backend/bookings/urls.py`. New portal views are in `backend/bookings/latest_views.py`. Keep **all** migration files through `0009_trainer_availability_leave.py` unchanged after applying them to a database.

## GitHub integration

This package has no `.git`. **Do not run `git init` in this extracted folder and push over an existing repo history.** Clone the original repository and copy the updated source files into a feature branch. The steps are in [PUSH_GUIDE_KK.md](PUSH_GUIDE_KK.md).

## Limitations

- This is a university MVP, not a bank payment integration. Wallet demo top-ups must not be represented as real charges.
- Weekly workout plans are rule-based; Groq is optional for report text.
- QR camera scanning uses the browser's BarcodeDetector and may need manual token entry on unsupported browsers.
- Waiting-list notifications do **not** hold a place or charge a user automatically.
- SQLite booking concurrency needs production-level load testing if moving beyond a demo.
- For production use, configure a real Django SECRET_KEY, `DEBUG=0`, secure cookies and database, server-side file scanning, persistent cloud storage and HTTPS.
