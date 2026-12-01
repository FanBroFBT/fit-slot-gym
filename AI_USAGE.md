# AI Usage — Gym Booking System (`fit-slot-gym`)

This document summarizes the AI tools used during the development of **Gym Booking System (`fit-slot-gym`)**, what they were used for, and how our team reviewed, tested, and modified the generated outputs.

## Summary of AI Tools Used

| AI Tool | Area / Feature | What AI Provided | What We Checked or Changed |
| :--- | :--- | :--- | :--- |
| **Claude** | Frontend Auth, Registration & Booking Flow (`book.ts`, `waitlist.ts`, auth components) | Initial structure for authentication/registration logic, form validation patterns, individual vs. group training selection, post-booking ID display, and waiting list enrollment logic. | Tested end-to-end against live backend endpoints, adjusted state transitions and error/empty/loading states, and refined edge cases (such as missing booking IDs and full-slot waiting list fallbacks). |
| **Claude** | Backend Trainer Profiles & Admin Management | Draft logic for trainer weekly availability, vacation and sick leave requests, and administrator trainer management endpoints. | Verified API permissions, database models/migrations, and business rules for overlapping schedules and leave approval states before integrating into the backend. |
| **Claude / ChatGPT** | AI Fitness Coach & Attendance/Chat Integration | Initial prompt handling, chat history structure, and integration patterns connecting the AI assistant with trainer and booking context. | Connected responses to real trainer and booking records, verified chat history persistence, reviewed weekly attendance report logic, and documented test cases for remaining edge cases. |
| **Gemini** | Multi-Language Support (`i18n.service.ts`), Usability Testing & Documentation | Localization setup ideas, usability testing checklists for the booking workflow, and documentation/README drafting. | Adapted translation keys and reactive locale switching to `i18n.service.ts`, fixed inconsistent label updates on language switches, executed manual browser usability checks, and tailored all docs to match the actual codebase. |

## Verification & Quality Assurance Principles

* **No Blind Copy-Paste:** All AI-generated code and text were reviewed by team members and adapted to the project's Angular and Python/Django architecture.
* **Functional & Edge-Case Testing:** Core user journeys (registration/login, individual and group bookings, exact booking ID confirmation, cancellations/time changes, waiting list, search, QR attendance, multi-language switching, and admin panel actions) were manually verified against the running application.
* **Bug Fixes & Cleanup:** Identified and resolved UI reactivity issues (such as language switching across views), API integration mismatches, and unused boilerplate before final submission.