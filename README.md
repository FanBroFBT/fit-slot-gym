# FitSlot — Gym Booking System

**Lecture time:** Tuesday 17:00–20:00  
**Group:** 1 — Gym Booking System  
**Team:** 1  
**Project:** FitSlot — Gym Booking System  
**GitHub:** https://github.com/FanBroFBT/fit-slot-gym

| Student ID | GitHub username | Contribution |
| --- | --- | --- |
| `24B031622` | `azamat973` / `alipbekazamat412-ctrl` | Backend, security reviews, AI Fitness Coach, weekly performance reports, final integration and CI |
| `24B031626` | `tomattoma` | Frontend, QA, exercise library, mascot and automated test cases |
| `21B030856` | `aruzhankudaikul` | Frontend booking/trainer views, notifications and QR attendance UI |
| `24B031722` | `FanBroFBT` | Trainer accounts, backend APIs, weekly availability, vacation/sick-leave and admin trainer management |
| `24B030312` | `esrarustemoglu` | Frontend login/registration, multilingual UI, booking confirmation and waiting list |

## What it does

An Angular 20 + Django REST Framework + SQLite university MVP for **members, trainers and administrators**. Features: secure login, member profiles, individual/group booking, cancellations/rescheduling, demo wallet and subscriptions, searchable trainer catalogue, exercise library, AI Fitness Coach, rule-based personalized plans, weekly attendance report, waiting list, QR attendance, trainer workspace, notifications, admin staff management, and EN/KK/RU localization.

### Exam demo components (code implemented; verify live)

| Requirement | Code | Demo |
| --- | --- | --- |
| 5+ working functions | Booking, Wallet, Profile, AI Coach, Waiting List, Trainer Workspace, QR, Admin | `/book`, `/my-bookings`, `/wallet`, `/fitness-plan` |
| Languages EN/KK/RU | `frontend/src/app/core/i18n.service.ts` | Switch top navigation languages and inspect all demo pages |
| Search 2–3 data types | `backend/bookings/final_exam.py`, `frontend/src/app/pages/global-search.ts` | `/search` → `yoga`, `boxing` |
| Admin CRUD and roles | Admin-only News APIs and UI | `/admin/news` → Create → Read → Update → Delete; member must be denied |

## Requirements

Python 3.11+ (CI: 3.12), Node.js 22+, npm, Git, a modern browser. SQLite is included with Python. AI keys are optional and **must never be committed**.

## Start locally on Windows (VS Code PowerShell)

**Terminal 1 — backend** (from project root):

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py seed_final_news
.\.venv\Scripts\python.exe manage.py runserver
```

**For a brand-new empty demo database only:** run `.\.venv\Scripts\python.exe manage.py seed` once before the server starts. It creates sample trainers/members/bookings and calls the News seed. **Do not delete or reset an existing database.**

**Terminal 2 — frontend** (from project root):

```powershell
cd frontend
npm ci
npm start
```

Frontend: http://localhost:4200 · Backend API: http://127.0.0.1:8000/api/

Local demo users (created only by the `seed` command): `member@gym.kz` / `member123`, `trainer@gym.kz` / `trainer123`, `admin@gym.kz` / `admin123`. **Never use these demo passwords on a public deployment.** Change them for any non-local use.

## Verify before pushing / defense

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py test bookings --noinput
cd ..\frontend
npm run build
```

See [`docs/FINAL_EXAM_DEMO_RUNBOOK.md`](docs/FINAL_EXAM_DEMO_RUNBOOK.md), [`docs/FINAL_EXAM_AUDIT.md`](docs/FINAL_EXAM_AUDIT.md), diagrams in [`docs/`](docs/) and [`AI_USAGE.md`](AI_USAGE.md).

## Architecture and limitations

Angular sends authenticated HTTP requests to Django REST API; Django validates the token and role and reads/writes the SQLite database. Role-based authorization is enforced **server-side**. The Search endpoint queries 3 distinct models safely via ORM. Only admins may modify News. Passwords are hashed by Django's authentication system.

This is an **educational MVP**, not a production-ready commercial gym platform. Real payment processing is not integrated. Fitness plans are rule-based; external AI chat/report calls depend on provider availability. QR scanning has browser and check-in-window restrictions. Live CI/test status must be checked on GitHub before claiming all tests pass. Never commit `.env`, real API keys, database files, or uploaded private media.
