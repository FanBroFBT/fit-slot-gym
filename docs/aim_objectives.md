# FitSlot — Aim and Objectives

**Project:** FitSlot — Gym and Trainer Booking System  
**Target users:** Gym members, trainers, gym administrators  
**Technology:** Angular 20, Django REST Framework, SQLite (demo), optional Groq AI  
**Code evidence:** https://github.com/FanBroFBT/fit-slot-gym

## Problem

Members may find it difficult to find trainers and book a time. Trainers need a clear timetable and a way to manage their profiles and leave. Administrators need an overview of members, trainers, bookings and business activity.

## Aim

Build a simple web-based gym booking and management system for members, trainers and administrators.

## Measurable objectives

1. Members can search trainers, see profiles and book, cancel or reschedule a training session.
2. The app supports member, trainer and admin roles with different actions and permissions.
3. Members can switch the interface between English, Kazakh and Russian.
4. The app provides a demo wallet, notifications, waiting list, and server-validated QR attendance.
5. The app displays an exercise library, goal-based fitness plan, and attendance-based weekly report.

## Important limitations

- Bank payments are simulated in the course demo.
- Weekly workout plans use rules; optional AI is used for text suggestions, not a medical prescription.
- QR camera availability depends on browser support; QR checking is server-side.
- A waiting-list notification does not reserve or pay for an empty spot.
