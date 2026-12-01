# FitSlot Final Integration — 1 December 2026

**Latest upstream main inspected**: `d1316aff586565328608c65b81639765218f4dcb` — merge of `new-version` into main.

## Existing Week 14 features preserved

- AI Coach, user goals and plan generation, weekly attendance report (Groq optional).
- Exercise Library, 24 exercises and preference ordering.
- Smart Waiting List, server-backed join/leave (no automatic reservations or charges).
- QR attendance token creation, trainer/admin verification and replay prevention.
- Trainer Workspace, certificates, bookings, client QR scanning, day off management.
- Booking, membership, wallet, group sessions, notifications, themes and mascot assets.

## Latest upstream new-version features integrated

- New `0009_trainer_availability_leave.py` migration **identical** to latest upstream migration contents.
- `TrainerAvailability` weekly schedules, `TrainerLeave` vacation and sick leave requests.
- Trainer account demo in `seed` on newly initialized demo DB.
- Trainer portal `/trainer`, admin trainer/leave management `/admin/team`.
- Trainer/admin REST endpoints at `/api/trainers/me/*`, `/api/admin/trainers/`, `/api/admin/time-off/`.
- Media proxy for uploaded certificates.

## Additional robustness fixes

- Bookings / visible slots follow trainer weekly availability and approved vacation or sick leave.
- Admin cannot approve leave overlapping confirmed appointments until the bookings are handled.
- Prevent overlapping weekly schedule intervals and require 30h minimum weekly availability.
- Preserve local WorkingHours fallback for trainers that do not have a recurring schedule.
- Reject weak trainer passwords at account creation and apply basic certificate upload size/file-type checks.
- Keep server-backed Waiting List implementation rather than relying on client-only joined state.
- CI workflow for Django system checks, migrations, test suite and Angular production build on push/PR.
- Added trainer/admin API regression tests in `tests_latest.py`.

## Verification honesty

Python source compiled and TypeScript syntax transpilation produced zero diagnostics. Automated Django tests and Angular build were **not run** in the artifact creation environment because Django / Angular packages could not be downloaded. Please run commands in README before merging.
