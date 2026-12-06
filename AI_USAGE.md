# AI Usage — Gym Booking System (`fit-slot-gym`)

This document explains which AI tools assisted with the FitSlot gym booking system, which outputs were adapted, and how our team reviewed the work. **AI assistance does not replace code review, manual testing, or GitHub evidence.**

## AI tools and reviewed contributions

| AI tool | Area / feature | What AI provided | What we checked or changed |
| :--- | :--- | :--- | :--- |
| **Claude** | Frontend authentication, registration and booking (`book.ts`, `waitlist.ts`, auth components) | Initial authentication/registration structures, form validation ideas, individual/group booking selection, booking-ID display and waiting-list UI. | Connected the pages to real Django endpoints; adapted state transitions, loading/error/empty states and full-slot conditions. |
| **Claude** | Backend trainer profiles and admin management | Drafts for weekly trainer availability, vacation/sick-leave requests, and admin trainer-management endpoints. | Reviewed role-based permissions, Django models and migrations, schedule overlap validation, and leave approval behavior. |
| **Claude / ChatGPT** | AI Fitness Coach, chat context and attendance reporting | Suggestions for prompt construction, validated chat history, trainer/booking context, signed QR attendance and weekly-report integration. | Used actual database records rather than invented attendance, limited chat history and sensitive content, separated trainer ID from response text, and reviewed error handling and related tests. |
| **Gemini** | Multilingual UI (`i18n.service.ts`), usability and documentation | Suggestions for EN/KK/RU localization, usability checklists and draft descriptions. | Adapted dictionary keys, language switching and labels; reviewed terminology and made documentation consistent with the Angular/Django implementation. |

## Verification and quality assurance

- **No blind copy-paste.** AI suggestions were reviewed and adapted to the existing Angular and Django architecture before integration.
- **Manual testing.** The team reports testing registration/login, member and trainer booking journeys, waitlists, search, language switching, QR check-in and admin actions. **Real demo screenshots still need to be attached** to the End-term report.
- **Automated checks — 1 December 2026.** GitHub Actions ran `python manage.py check` and `makemigrations --check --dry-run` successfully, and the Angular production build completed successfully.
- **Remaining backend tests.** The latest observed CI run executed **60 Django tests**: **55 passed; 4 failed and 1 errored**, associated with outdated AI integration test expectations (provider choice, Groq payload, invalid history, trainer tag). These tests must be fixed and rerun before the final demonstration. We do not claim all tests passed.
- **Security.** API keys are stored only in private local environment variables; no real tokens or personal passwords belong in the repository. Hard-coded demo credentials in the seed script are for local demo only and should be removed or generated dynamically before public-facing deployment.

## Limitations

The training plan is rule-based, while the AI Coach can call a configured external provider or use a local fallback. Waiting-list notifications do not reserve a seat. QR scanning needs compatible browser support (manual token entry is available). This is a university MVP, not a real bank payment service.

## Evidence in the public repository

- [Django API routes](https://github.com/FanBroFBT/fit-slot-gym/blob/main/backend/bookings/urls.py)
- [AI Coach implementation](https://github.com/FanBroFBT/fit-slot-gym/blob/main/backend/bookings/ai_coach.py)
- [Week 14 API/report/attendance](https://github.com/FanBroFBT/fit-slot-gym/blob/main/backend/bookings/week14.py)
- [Training booking interface](https://github.com/FanBroFBT/fit-slot-gym/blob/main/frontend/src/app/pages/book.ts)
- [Localization service](https://github.com/FanBroFBT/fit-slot-gym/blob/main/frontend/src/app/core/i18n.service.ts)
- [GitHub Actions CI](https://github.com/FanBroFBT/fit-slot-gym/actions)

*This document should be reviewed and accepted by the team before submission; each student must cite only the work they personally contributed.*
