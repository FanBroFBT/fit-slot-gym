# FitSlot Week 14 — толық жоба, Backend + Frontend

**Негіз:** FitSlot GitHub `FanBroFBT/fit-slot-gym`, `main` (2026-11-30 күні қаралған `1c08075e8ebdecde78c0f00e6bba264b2067e752`).
Жинақ алдыңғы FitSlot 2.0 жұмыс көшірмесіне Week 14 функцияларын біріктіру арқылы жасалды. Соңғы GitHub нұсқасындағы `0006` / `0007` migration тарихымен үйлестірілді; жаңа migration — `0008`. Бұл GitHub-тың байт-байт дәл архиві емес, **жаңартылған жеке толық бастапқы код жинағы**.

## 1. Орнату — VS Code / Windows PowerShell

ZIP-ті толық шығарып, `FitSlot_Week14_Complete` папкасын VS Code арқылы ашыңыз.

**Бірінші терминал — Backend:**

```powershell
.\SETUP_BACKEND.ps1
.\RUN_BACKEND.ps1
```

Егер PowerShell скриптке рұқсат бермесе, VS Code терминалында бір рет `Set-ExecutionPolicy -Scope Process Bypass` орындаңыз. Бұл тек ағымдағы терминалға қолданылады.

**Екінші терминал — Frontend:**

```powershell
.\RUN_FRONTEND.ps1
```

Сайт: http://localhost:4200, Django API: http://localhost:8000/api/

**Ескерту:** дайын ZIP-те `.env`, SQLite базасы, `node_modules`, `.venv` жоқ. Скрипт backend/.env файлын үлгіден жасайды және локал `SECRET_KEY` қосады. Groq AI қолдану үшін `backend/.env` ішіндегі `GROQ_API_KEY` мәніне өз кілтіңді енгізіп, backend-ті қайта қос. Кілтті GitHub-қа қоспа!

## 2. Жаңа демо деректер

Жаңа бос базаға ғана:

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py seed
```

`seed` бұрыннан деректері бар базада қолданылмасын. Member: `member@gym.kz` / `member123`; Admin: `admin@gym.kz` / `admin123` — оқу демонстрациясына ғана.

Trainer аккаунты (әр тренерге жеке):

```powershell
.\.venv\Scripts\python.exe manage.py create_trainer_login --trainer T-01 --email trainer-demo@example.com
```

Команда қауіпсіз парольді терминал арқылы сұрайды. Басқа база болса `T-01` ID-сін өз базасындағы тренер ID-сіне ауыстыр.

## 3. Команда функциялары

- Azamat: `/fitness-plan` — мақсат бойынша 2–5 күндік жаттығу жоспары + 7 күндік нақты статистика + optional Groq AI қорытындысы.
- Tomiris: `/exercises` — 24 жаттығудан тұратын Exercise Library, muscle/level сүзгілері.
- Esra: `/waitlist` — бос орын жоқ кезде кезекке тұру, booking cancellation/reschedule кейін хабарлама алу, автоматты төлем жасалмайды.
- Aruzhan: `My Bookings -> Show Secure QR`, `Trainer Workspace -> Check-in` — серверде қол қойылған QR, өзге тренердің кіруіне тыйым, бір рет check-in.
- Rollan: `/trainer-workspace` — trainer рөлі, жеке кесте, күндерді бұғаттау, клиенттер, жұмыс сағаттары, photo/experience, certificate upload, QR scan.

**Техникалық шектеулер:**

- QR check-in жаттығудан 60 минут бұрыннан 90 минут кейінге дейін рұқсат. 7 күндік криптографиялық қолтаңба мерзімі де тексеріледі.
- Камера сканері браузердің BarcodeDetector мүмкіндігіне тәуелді, localhost-та немесе HTTPS арқылы; демо үшін QR token көшіру нұсқасы бар. Нақты турникетке қоспайды.
- Waiting List хабарлама жібереді, бірақ орынға резерв жасамайды: клиент әдеттегі booking жасауы керек.
- Жоспар таңдалған мақсат пен күнге негізделген алгоритмнен жасалады (Groq тек Weekly Report мәтінін қосымша жаза алады).
- Trainer certificate файлдары localhost-та `backend/media/` ішіне сақталады; production үшін қорғалған сақтау/жеткізу қажет.
- Шынайы банк төлем шлюзі енгізілмеген, жоба demo төлем логикасын сақтайды.

## 4. Тексеру

Backend терминалында (серверден бөлек):

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py test bookings
```

Frontend терминалында:

```powershell
cd frontend
npm ci
npm run build
```

**Осы ортада Python және TypeScript файлдарының синтаксисі тексерілді, бірақ Django пакеттері мен Angular node_modules болмағандықтан толық Django runtime тесттері және Angular production build орындалмады.** Өз компьютеріңде оларды орындамайынша толық runtime тұрақтылығы 100% расталмайды.

## 5. GitHub-қа қауіпсіз қосу

Бұл ZIP `.git` папкасын қамтымайды. Жоба жұмыс істегенін тексерген соң, GitHub clone-ға қажетті файлдарды көшіріп, жаңа feature branch-та commit/push жаса. Ешқашан `.env`, дерекқор, `media`, `node_modules`, `.venv` commit жасама. Қазіргі жоба базасын жаппай алмастырудың орнына git diff арқылы өзгерістерді қара.
