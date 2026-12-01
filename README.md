* **Lecture time:** Tuesday 17:00
* **Group number and name:** Fit-Slot-Gym
* **Team number:** Team 1
* **Project name:** Gym Booking System

| Student ID | GitHub username | My contribution |
| :--- | :--- | :--- |
| `21B030856` | `aruzhankudaikul` | Built 5 frontend pages (Login/Entry, Trainers Catalog, Booking, My Bookings, Admin Panel), client/trainer profiles, notifications, unique feature (Function 1) UI, and attendance QR code; integrated REST APIs and loading/empty/error states. |
| `24B031626` | `tomattoma` | Test cases, bug fixes, mascot implementation, exercise sections. |
| `24B031622` | `azamat973` | Led the AI Fitness Coach and Week 14 final integration: connected AI features to live trainer and booking data, verified chat history and attendance reports, integrated project files and GitHub CI, and reviewed AI-assisted code while documenting remaining tests. |
| `24B031722` | `FanBroFBT` | Backend developer (co-built initial backend, views, and API with Azamat): created trainer accounts, dashboard, and certificate uploads, then completed trainer profiles with Claude (weekly availability, vacation/sick leave requests, and admin trainer management). |
| `24B030312` | `esrarustemoglu` | Tested usability of the booking flow; implemented frontend authorization and registration; added exact booking ID display/handling after booking; added multi-language support; added individual or group training selection; implemented waiting list functionality. |

## What the System Does

Gym Booking System (`fit-slot-gym`) is a comprehensive gym and training management platform covering user authentication and registration, trainer and exercise browsing, individual and group training bookings, exact booking ID tracking upon confirmation, booking cancellation/rescheduling flows, waiting list enrollment for full sessions, personalized workout plans, an AI fitness assistant, notifications, attendance QR codes, multi-language support, search functionality, and trainer/leave/system management through an admin panel.

## How to Run It

### Prerequisites
* Node.js (LTS), npm, and Angular CLI
* Python 3, `pip`, and `venv`

### Run Frontend
```bash
cd frontend
npm install
npm start
```

### Run Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```
## Status of the 4 Demo Components

| Demo Component | Status | Notes |
| :--- | :--- | :--- |
| **5+ functions** | Completed | Full booking workflow, individual/group training selection, post-booking ID handling, auth/registration, waiting list, profiles, notifications, QR attendance, and exercise sections are implemented. |
| **Multi-language** | Completed | Language switching and localization are implemented and verified (`i18n.service.ts`). |
| **Search** | Completed | Search functionality is implemented and ready for demo. |
| **Admin panel** | Completed | Admin panel is implemented and ready for demo. |
