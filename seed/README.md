# FitSlot Demonstration Data

- `python manage.py seed` (run **once on a fresh, empty SQLite database**) creates demo trainers, member profiles, bookings and demo accounts and seeds news articles.
- `python manage.py seed_final_news` can safely run again on **any existing database**, adding six public demo news articles only when missing.
- `backend/bookings/week14.py` initializes/serves the exercise catalogue.
- No SQLite database files, passwords, private user records, or API keys belong in Git.

Demo account passwords are for localhost presentations only; do not use them for production or public hosting.
