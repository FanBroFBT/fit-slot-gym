# GitHub-қа дұрыс жүктеу (Windows PowerShell)

Сен ZIP-ті шығарып, **кәдімгі папка** ретінде VS Code-та ашасың. Бұл ZIP-де `.git` жоқ. Ескі репозиторий тарихын жоймау үшін төмендегі тәсілді таңда.

## 1. Тексер

Алдымен [README.md](README.md) бойынша backend/Angular тесттері мен build-ті жүргіз. Ескі дерекқорды өшірме.

## 2. GitHub-ты бөлек папкаға clone жасау

PowerShell-де жаңа жұмыс папкасында:

```powershell
git clone https://github.com/FanBroFBT/fit-slot-gym.git FitSlot-Repo
cd FitSlot-Repo
git switch -c feature/fitslot-final-latest
```

## 3. Жаңа жоба кодын көшір

File Explorer арқылы ZIP-тен шығарылған **FitSlot-Final** ішіндегі `backend`, `frontend`, `.github`, `README.md`, `.gitignore` және қалған жаңартылған файлдарды `FitSlot-Repo` ішіне көшір. Windows «Replace files» сұраса, тек сенің өз жоба нұсқаңмен салыстырғаннан кейін ауыстыр. `.git` папкасын көшіруге немесе өшіруге болмайды.

Егер сенің командаң бір уақытта репозиторийге commit қосса, алдымен `git fetch origin` жасап, өзгерістерді қарап біріктір.

## 4. Push

`FitSlot-Repo` ішінде:

```powershell
git status
git add -A
git diff --cached --stat
git diff --cached --check
git commit -m "Integrate latest FitSlot features and Week 14 fixes"
git push -u origin feature/fitslot-final-latest
```

GitHub → **Pull requests → Compare & pull request**. GitHub Actions-те Django мен Angular checks **жасыл болғанда ғана** main-ге merge жаса.

> `git push --force` және `git init` қажет емес. `.env`, `gym.sqlite3`, `.venv`, `node_modules` файлдарын GitHub-қа жүктеме.
