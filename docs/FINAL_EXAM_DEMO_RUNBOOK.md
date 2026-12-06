# FitSlot Final Examination — 10-minute Runbook

**Lecture:** Tuesday 17:00–20:00 · **Team 1** · **Project:** FitSlot Gym Booking System.

## Score requirements and live routes

| Criterion | Live route | What to demonstrate |
|---|---|---|
| 5+ features | `/login`, `/book`, `/my-bookings`, `/wallet`, `/fitness-plan`, `/waitlist` | Log in → select trainer → book → booking ID → membership/wallet → personal plan |
| EN/KK/RU | Nav language selector | Change EN → KK → RU; inspect navigation, Search and Admin CRUD UI labels |
| Search across 3 models | `/search` | Search `yoga` (Trainer/Exercise/News), `boxing`, `fitness`; backend `/api/search/?q=yoga` |
| Admin CRUD | `/admin/news` | Admin: Create news → Read list → Update → Delete; member must get HTTP 403 |
| Trainer/QR | `/trainer` and `/trainer-workspace` | Weekly availability, leave request, QR check-in (valid window required) |

## Demo timeline (strict limit)

- **00:00–02:50**: 6 slides (topic, aim & objectives, competitors, SWOT+decision, use-case, ER).
- **02:50–06:30**: Live app: Member and language 30s; search 40s; booking 45s; AI 30s; trainer/QR 35s; admin CRUD 40s.
- **06:30–10:00**: All five students answer random questions; approx 21 seconds per answer.

**Keep a 2–3 minute real-screen recording as mandatory backup.** Screenshots or mockups cannot substitute for the demo.

## Test before presenting

1. Backend: `python manage.py check`, `python manage.py makemigrations --check --dry-run`, `python manage.py test bookings --noinput`.
2. Frontend: `npm ci`, `npm run build`, `npm start`.
3. On a new demo DB only: `python manage.py seed`; always allowed: `python manage.py seed_final_news`.
4. Search `yoga` and verify the trainer, exercise and news sections return server records.
5. Create/edit/delete a temporary news article as admin; verify member cannot access `/api/admin/news/`.
6. Switch EN, KK and RU on the exact pages included in the demo; translate any remaining hard-coded labels before claiming full coverage.

## Honest current limitations

- AI Fitness Plan is rule-based; the Groq provider is optional for weekly report generation and chat.
- News content and exercise descriptions are demo data; language switching translates the application UI, not every database record.
- Wallet is a demonstration balance, not a real financial payment provider.
- QR camera input depends on browser support; trainer can use manual token input where supported by the UI.
- Check-in must occur in the allowed time window; do not fabricate a successful live check-in.
- SQLite concurrency and live AI connectivity need additional production-grade testing.
