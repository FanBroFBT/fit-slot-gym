# FitSlot — Architecture

![FitSlot architecture](architecture.png)

The browser runs the Angular frontend. Angular sends authenticated requests to the Django REST API. Django uses its ORM with SQLite in the development environment. AI calls are optional and server-side; no provider key is placed in the Angular code.

Main backend: `backend/bookings`, `backend/config`  
Main frontend: `frontend/src`  
API routes: `backend/bookings/urls.py`  
Frontend routes: `frontend/src/app/app.routes.ts`
