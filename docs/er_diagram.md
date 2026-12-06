# ER diagram

![FitSlot ER](er_diagram.png)

**Entity keys and relationships:**

- `Member(member_id PK)` → `Booking(member_id FK)` : one member to many bookings.
- `Trainer(trainer_id PK)` → `Booking(trainer_id FK)` : one trainer to many bookings.
- `Booking(booking_id PK)` → `Payment(booking_id FK, unique)` : one booking to one payment.
- `Booking(booking_id PK)` → `Attendance(booking_id FK, unique)` : one booking to zero/one attendance record.
- `Member(member_id PK)` → `WaitlistEntry(member_id FK)` : one to many.
- `Trainer(trainer_id PK)` → `WaitlistEntry(trainer_id FK)` : one to many.
- `Member(member_id PK)` → `Notification(member_id FK)` : one to many.
- `Member(member_id PK)` → `FitnessPlan(member_id FK)` : one to many.

**Source of truth:** `backend/bookings/models.py`. This is a simplified end-term diagram; other tables exist in the real schema.
