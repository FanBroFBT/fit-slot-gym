import { Injectable, signal } from '@angular/core';
export type LangCode = 'kk' | 'ru' | 'en';

type Phrase = { kk: string; ru: string };
export const DICTIONARY: Record<string, Phrase> = {
  'LAST 7 DAYS': {kk: 'СОҢҒЫ 7 КҮН',ru: 'ПОСЛЕДНИЕ 7 ДНЕЙ'},
  '🔔 My active waiting list': {kk: '🔔 Менің күту тізімім',ru: '🔔 Мой список ожидания'},
  'Manage ↗': {kk: 'Басқару ↗',ru: 'Управление ↗'},

  'All trainers': {kk: 'Барлық жаттықтырушылар', ru: 'Все тренеры'},
  'All statuses': {kk: 'Барлық күйлер', ru: 'Все статусы'},
  'Bookings today': {kk: 'Бүгінгі брондаулар', ru: 'Записей сегодня'},
  'Active members': {kk: 'Белсенді мүшелер', ru: 'Активных клиентов'},
  'Revenue this month': {kk: 'Осы айдағы табыс', ru: 'Выручка за месяц'},
  'Cancellation rate': {kk: 'Бас тарту үлесі', ru: 'Процент отмен'},
  'Payment': {kk: 'Төлем', ru: 'Оплата'},
  'Member': {kk: 'Мүше', ru: 'Клиент'},
  'Trainer': {kk: 'Жаттықтырушы', ru: 'Тренер'},
  'Name': {kk: 'Аты', ru: 'Имя'},
  'Time': {kk: 'Уақыт', ru: 'Время'},
  'Status': {kk: 'Күйі', ru: 'Статус'},
  'Confirmed': {kk: 'Расталған', ru: 'Подтверждено'},
  'Cancelled': {kk: 'Жойылған', ru: 'Отменено'},
  'Completed': {kk: 'Аяқталған', ru: 'Завершено'},
  'Active': {kk: 'Белсенді', ru: 'Активен'},
  'Frozen': {kk: 'Мұздатылған', ru: 'Заморожен'},
  'Expired': {kk: 'Мерзімі өткен', ru: 'Истёк'},
  'Valid until': {kk: 'Мерзімі', ru: 'Действует до'},
  'Busiest trainers this month': {kk: 'Осы айдағы ең белсенді жаттықтырушылар', ru: 'Самые востребованные тренеры месяца'},
  'No confirmed bookings this month.': {kk: 'Бұл айда расталған брондау жоқ.', ru: 'В этом месяце нет подтверждённых записей.'},
  'Create trainer accounts and review vacation / sick-leave requests.': {kk: 'Жаттықтырушы аккаунттарын жасап, демалыс өтініштерін тексеріңіз.', ru: 'Создавайте аккаунты тренеров и проверяйте заявки на отпуск/больничный.'},
  'Years of experience': {kk: 'Жұмыс тәжірибесі (жыл)', ru: 'Опыт работы (лет)'},
  'Password': {kk: 'Құпиясөз', ru: 'Пароль'},
  'Email': {kk: 'Электрондық пошта', ru: 'Электронная почта'},
  'Declined': {kk: 'Қабылданбады', ru: 'Отклонено'},
  'Manage your recurring working hours, request vacation or sick leave, and check your bookings.': {kk: 'Жұмыс кестесін, демалыс өтініштерін және брондауларды басқарыңыз.', ru: 'Управляйте графиком, заявками на отпуск и бронированиями.'},
  'Each row is an available time window. Use whole hours. Minimum 30 hours per week.': {kk: 'Әр жол — қолжетімді уақыт аралығы. Аптасына кемінде 30 сағат болуы тиіс.', ru: 'Каждая строка — интервал доступности. Минимум 30 часов в неделю.'},
  'No weekly time ranges. Add an available time range.': {kk: 'Апталық кесте бос. Жұмыс уақытын қосыңыз.', ru: 'Нет рабочего графика. Добавьте рабочее время.'},
  '+ Add hours': {kk: '+ Сағат қосу', ru: '+ Добавить часы'},
  'Send a request to the administrator. Only approved requests block bookings.': {kk: 'Әкімшіге сұраныс жіберіңіз. Тек мақұлданған демалыс брондауды жабады.', ru: 'Отправьте заявку администратору. Бронирования блокирует только одобренный отпуск.'},
  'Leave type': {kk: 'Демалыс түрі', ru: 'Тип отпуска'},
  'Note': {kk: 'Ескерту', ru: 'Примечание'},
  'No leave requests yet.': {kk: 'Демалыс өтініштері әлі жоқ.', ru: 'Заявок на отпуск пока нет.'},
  'Find your coach. Choose a format. Lock in your training time — all in one place.': {kk: 'Жаттықтырушыны, жаттығу түрін және уақытын бір жерде таңдаңыз.', ru: 'Выберите тренера, тип тренировки и время — в одном месте.'},
  '✓ Smart AI coaching': {kk: '✓ Ақылды AI жаттықтырушы', ru: '✓ Умный ИИ-тренер'},
  '✓ Individual & group': {kk: '✓ Жеке және топтық жаттығулар', ru: '✓ Индивидуальные и групповые занятия'},
  '✓ Real available slots': {kk: '✓ Нақты бос орындар', ru: '✓ Реальные свободные слоты'},
  'STEP 02 · YOUR TRAINING DAY': {kk: '2-ҚАДАМ · ЖАТТЫҒУ КҮНІ', ru: 'ШАГ 02 · ДЕНЬ ТРЕНИРОВКИ'},
  'STEP 03 · READY TO TRAIN': {kk: '3-ҚАДАМ · ЖАТТЫҒУҒА ДАЙЫН', ru: 'ШАГ 03 · ГОТОВЫ К ТРЕНИРОВКЕ'},
  'Your membership has expired.': {kk: 'Абонемент мерзімі аяқталды.', ru: 'Срок абонемента истёк.'},
  'Your membership is frozen.': {kk: 'Абонемент мұздатылған.', ru: 'Абонемент заморожен.'},
  'Please renew before booking this date.': {kk: 'Осы күнге жазылу үшін абонементті жаңартыңыз.', ru: 'Продлите абонемент перед записью на эту дату.'},
  'Contact support to reactivate.': {kk: 'Қайта қосу үшін қолдау қызметіне жазыңыз.', ru: 'Обратитесь в поддержку для восстановления.'},
  'Demo: simulate payment failure (booking must be rolled back)': {kk: 'Демо: төлем қатесін тексеру (бронь қайтарылуы тиіс)', ru: 'Демо: ошибка оплаты (запись должна быть отменена)'},
  'Remove': {kk: 'Алып тастау', ru: 'Удалить'},
  'Card': {kk: 'Карта', ru: 'Карта'},
  'Cash': {kk: 'Қолма-қол', ru: 'Наличные'},
  'Free times:': {kk: 'Бос уақыттар:', ru: 'Свободное время:'},
  'View profile ↗': {kk: 'Профильді қарау ↗', ru: 'Посмотреть профиль ↗'},
  'Lose weight': {kk: 'Салмақ тастау', ru: 'Снижение веса'},
  'Stay fit': {kk: 'Дене бітімін сақтау', ru: 'Поддерживать форму'},
  'Muscle gain': {kk: 'Бұлшықет жинау', ru: 'Набор мышечной массы'},
  'Weight loss': {kk: 'Салмақ тастау', ru: 'Снижение веса'},
  'Fitness': {kk: 'Фитнес', ru: 'Фитнес'},
  '2 days': {kk: '2 күн', ru: '2 дня'},
  '3 days': {kk: '3 күн', ru: '3 дня'},
  '4 days': {kk: '4 күн', ru: '4 дня'},
  '5 days': {kk: '5 күн', ru: '5 дней'},
  'exercises': {kk: 'жаттығу', ru: 'упражнений'},
  'minutes': {kk: 'минут', ru: 'минут'},
  'training': {kk: 'жаттығу', ru: 'тренировка'},
  'No results': {kk: 'Нәтиже жоқ', ru: 'Нет результатов'},
  // Final examination: complete primary demo navigation, search and CRUD labels.
  'Search': { kk: 'Іздеу', ru: 'Поиск' },
  'Search everything': { kk: 'Барлығын іздеу', ru: 'Поиск по всему сайту' },
  'Find trainers, exercises and gym news in one place.': { kk: 'Жаттықтырушыларды, жаттығуларды және жаңалықтарды бір жерден табыңыз.', ru: 'Найдите тренеров, упражнения и новости в одном месте.' },
  'Search trainers, exercises or news': { kk: 'Жаттықтырушы, жаттығу немесе жаңалық іздеу', ru: 'Поиск тренеров, упражнений или новостей' },
  'Try': { kk: 'Мысалы', ru: 'Например' },
  'Searching…': { kk: 'Ізделуде…', ru: 'Поиск…' },
  'Search results': { kk: 'Іздеу нәтижелері', ru: 'Результаты поиска' },
  'matches for': { kk: 'нәтиже, сұраныс:', ru: 'результатов по запросу:' },
  'Browse trainers': { kk: 'Жаттықтырушыларды қарау', ru: 'Посмотреть тренеров' },
  'No trainers found': { kk: 'Жаттықтырушы табылмады', ru: 'Тренеры не найдены' },
  'No exercises found': { kk: 'Жаттығу табылмады', ru: 'Упражнения не найдены' },
  'No news found': { kk: 'Жаңалық табылмады', ru: 'Новости не найдены' },
  'Explore the FitSlot catalog': { kk: 'FitSlot каталогын қарау', ru: 'Откройте каталог FitSlot' },
  'Type a word to search three different data types.': { kk: 'Үш түрлі деректен іздеу үшін сөз енгізіңіз.', ru: 'Введите слово, чтобы искать в трёх типах данных.' },
  'Search failed. Please retry.': { kk: 'Іздеу орындалмады. Қайталап көріңіз.', ru: 'Ошибка поиска. Попробуйте ещё раз.' },
  'Exercises': { kk: 'Жаттығулар', ru: 'Упражнения' },
  'AI Plan': { kk: 'AI жоспары', ru: 'ИИ-план' },
  'Waitlist': { kk: 'Күту тізімі', ru: 'Лист ожидания' },
  'Trainer Workspace': { kk: 'Жаттықтырушы кабинеті', ru: 'Кабинет тренера' },
  'Trainers & Leave': { kk: 'Тренерлер және демалыс', ru: 'Тренеры и отпуска' },
  'News CRUD': { kk: 'Жаңалықтарды басқару', ru: 'Управление новостями' },
  'Club News & Special Offers': { kk: 'Клуб жаңалықтары мен арнайы ұсыныстар', ru: 'Новости клуба и специальные предложения' },
  'News from our gym, saved in the database and managed by administrators.': { kk: 'Дерекқорда сақталатын және әкімші басқаратын клуб жаңалықтары.', ru: 'Новости нашего клуба из базы данных под управлением администратора.' },
  'Search news by title or content': { kk: 'Атауы немесе мәтіні бойынша іздеу', ru: 'Поиск новостей по названию или тексту' },
  'Refresh': { kk: 'Жаңарту', ru: 'Обновить' },
  'articles': { kk: 'мақала', ru: 'статей' },
  'News could not be loaded.': { kk: 'Жаңалықтарды жүктеу мүмкін болмады.', ru: 'Не удалось загрузить новости.' },
  'News management': { kk: 'Жаңалықтарды басқару', ru: 'Управление новостями' },
  'Full CRUD: Create, Read, Update and Delete news articles. Only administrators have access.': { kk: 'Жаңалықтарды қосу, оқу, өзгерту және өшіру. Тек әкімшіге қолжетімді.', ru: 'Полный CRUD новостей: создание, просмотр, изменение и удаление. Только для администратора.' },
  'Back to dashboard': { kk: 'Басқару панеліне оралу', ru: 'Вернуться в панель' },
  'Create news': { kk: 'Жаңалық қосу', ru: 'Создать новость' },
  'Edit news': { kk: 'Жаңалықты өзгерту', ru: 'Изменить новость' },
  'Content': { kk: 'Мәтіні', ru: 'Содержание' },
  'Image URL (optional)': { kk: 'Сурет сілтемесі (міндетті емес)', ru: 'Ссылка на изображение (необязательно)' },
  'Saving…': { kk: 'Сақталуда…', ru: 'Сохранение…' },
  'Create': { kk: 'Қосу', ru: 'Создать' },
  'Update': { kk: 'Жаңарту', ru: 'Обновить' },
  'Cancel edit': { kk: 'Өзгертуден бас тарту', ru: 'Отменить редактирование' },
  'All news': { kk: 'Барлық жаңалық', ru: 'Все новости' },
  'Edit': { kk: 'Өзгерту', ru: 'Изменить' },
  'Delete': { kk: 'Өшіру', ru: 'Удалить' },
  'News saved successfully': { kk: 'Жаңалық сақталды', ru: 'Новость сохранена' },
  'News deleted successfully': { kk: 'Жаңалық өшірілді', ru: 'Новость удалена' },
  'Could not load news.': { kk: 'Жаңалықтарды жүктеу мүмкін болмады.', ru: 'Не удалось загрузить новости.' },
  'Save failed': { kk: 'Сақтау қатесі', ru: 'Ошибка сохранения' },
  'Delete failed': { kk: 'Өшіру қатесі', ru: 'Ошибка удаления' },
  'Exercise Library': { kk: 'Жаттығулар кітапханасы', ru: 'Библиотека упражнений' },
  'Learn safe, simple movements. Filter exercises by muscle group and difficulty.': { kk: 'Қарапайым әрі қауіпсіз жаттығуларды үйреніңіз. Бұлшықет пен деңгей бойынша сұрыптаңыз.', ru: 'Изучайте простые безопасные движения. Фильтруйте упражнения по мышцам и уровню.' },
  'Personalize your training': { kk: 'Өз жаттығуыңызды бейімдеу', ru: 'Настроить тренировки под себя' },
  'Enter your preferences for exercise suggestions. Measurements are optional; goal and experience are required.': { kk: 'Жаттығуларды таңдау үшін қалауыңызды көрсетіңіз. Бой мен салмақ міндетті емес; мақсат пен деңгей қажет.', ru: 'Укажите предпочтения. Рост и вес необязательны; цель и уровень обязательны.' },
  'Height (cm)': { kk: 'Бой (см)', ru: 'Рост (см)' },
  'Weight (kg)': { kk: 'Салмақ (кг)', ru: 'Вес (кг)' },
  'Fitness goal': { kk: 'Фитнес мақсаты', ru: 'Фитнес-цель' },
  'Fitness level': { kk: 'Дайындық деңгейі', ru: 'Уровень подготовки' },
  'Select your goal': { kk: 'Мақсатты таңдаңыз', ru: 'Выберите цель' },
  'Build muscle': { kk: 'Бұлшықет өсіру', ru: 'Набрать мышечную массу' },
  'Weight management': { kk: 'Салмақты реттеу', ru: 'Контроль веса' },
  'General fitness': { kk: 'Жалпы дене дайындығы', ru: 'Общая физическая форма' },
  'Select your level': { kk: 'Деңгейді таңдаңыз', ru: 'Выберите уровень' },
  'Beginner': { kk: 'Бастауыш', ru: 'Начинающий' },
  'Intermediate': { kk: 'Орташа', ru: 'Средний' },
  'Find exercises for me': { kk: 'Маған жаттығу таңда', ru: 'Подобрать упражнения' },
  'Ask AI Coach': { kk: 'AI жаттықтырушыдан сұрау', ru: 'Спросить ИИ-тренера' },
  'Skip for now': { kk: 'Әзірге өткізу', ru: 'Пропустить' },
  'Measurements stay on this page and are not sent to the server. Suggestions are general guidance, not medical advice.': { kk: 'Бұл өлшемдер серверге жіберілмейді. Ұсыныстар медициналық кеңес емес.', ru: 'Данные измерений не отправляются на сервер. Рекомендации не являются медицинскими советами.' },
  'Exercises are sorted by your goal and experience. All exercises remain available.': { kk: 'Жаттығулар мақсатыңыз бен деңгейіңізге сай сұрыпталды. Бәрі қолжетімді.', ru: 'Упражнения отсортированы по цели и уровню. Все упражнения доступны.' },
  'Explore the full exercise library.': { kk: 'Барлық жаттығуларды қараңыз.', ru: 'Просмотрите всю библиотеку упражнений.' },
  'Personalize exercises': { kk: 'Жаттығуларды бейімдеу', ru: 'Настроить упражнения' },
  'Clear preferences': { kk: 'Параметрлерді тазалау', ru: 'Сбросить настройки' },
  'Muscle group': { kk: 'Бұлшықет тобы', ru: 'Группа мышц' },
  'Difficulty': { kk: 'Күрделілік', ru: 'Сложность' },
  'All muscles': { kk: 'Барлық бұлшықет', ru: 'Все мышцы' },
  'All levels': { kk: 'Барлық деңгей', ru: 'Все уровни' },
  'Could not load exercises.': { kk: 'Жаттығулар жүктелмеді.', ru: 'Не удалось загрузить упражнения.' },
  'Retry': { kk: 'Қайта көру', ru: 'Повторить' },
  'Suggested for you': { kk: 'Сізге ұсынылады', ru: 'Рекомендуется вам' },
  'Close guide': { kk: 'Нұсқаулықты жабу', ru: 'Скрыть инструкцию' },
  'View instructions': { kk: 'Нұсқаулық', ru: 'Посмотреть инструкцию' },
  'Use comfortable intensity. Stop if you feel pain.': { kk: 'Ыңғайлы қарқынмен орындаңыз. Ауырсыну болса тоқтаңыз.', ru: 'Занимайтесь в комфортном темпе. При боли остановитесь.' },
  'No exercises match your filters.': { kk: 'Сүзгіге сәйкес жаттығу жоқ.', ru: 'Нет упражнений по выбранным фильтрам.' },
  'My Fitness Plan': { kk: 'Менің жаттығу жоспарым', ru: 'Мой план тренировок' },
  'Choose your goal and get a practical weekly workout routine. Review your real attendance every week.': { kk: 'Мақсатыңызды таңдап, апталық жаттығу жоспарын алыңыз. Қатысу статистикасын бақылаңыз.', ru: 'Выберите цель и получите план на неделю. Отслеживайте посещаемость.' },
  'Create your plan': { kk: 'Өз жоспарыңызды құрыңыз', ru: 'Создать свой план' },
  'Select a goal that fits you.': { kk: 'Өзіңізге сай мақсатты таңдаңыз.', ru: 'Выберите подходящую цель.' },
  'Training days each week': { kk: 'Апталық жаттығу күндері', ru: 'Тренировочных дней в неделю' },
  'Generate My Plan ✦': { kk: 'Жоспарымды құру ✦', ru: 'Создать мой план ✦' },
  'Generating…': { kk: 'Құрылуда…', ru: 'Создаётся…' },
  'Weekly Performance': { kk: 'Апталық нәтиже', ru: 'Результаты за неделю' },
  'Only verified check-ins count as attendance.': { kk: 'Қатысу ретінде тек расталған QR тексерулері есептеледі.', ru: 'Учитываются только подтверждённые QR-отметки.' },
  'Past bookings': { kk: 'Өткен брондаулар', ru: 'Прошедшие записи' },
  'Verified check-ins': { kk: 'Расталған қатысу', ru: 'Подтверждённые посещения' },
  'Marked complete': { kk: 'Аяқталған деп белгіленген', ru: 'Отмечено завершённым' },
  '✦ Generate AI Weekly Report': { kk: '✦ AI апталық есебін құру', ru: '✦ Создать недельный ИИ-отчёт' },
  'General guidance, not a medical prescription.': { kk: 'Бұл жалпы ұсыныс, медициналық тағайындау емес.', ru: 'Общие советы, не медицинское назначение.' },
  'Could not create workout plan.': { kk: 'Жаттығу жоспары құрылмады.', ru: 'Не удалось создать план тренировок.' },
  'Could not generate report.': { kk: 'Есеп жасалмады.', ru: 'Не удалось создать отчёт.' },
  'Create trainer': { kk: 'Жаттықтырушы қосу', ru: 'Создать тренера' },
  'Trainer management': { kk: 'Жаттықтырушыларды басқару', ru: 'Управление тренерами' },
  'Add trainer account': { kk: 'Жаттықтырушы аккаунтын қосу', ru: 'Добавить аккаунт тренера' },
  'Only admins can create trainer accounts. Use a strong unique password.': { kk: 'Тек әкімші аккаунт қоса алады. Мықты құпиясөз қолданыңыз.', ru: 'Только администратор создаёт аккаунты. Используйте надёжный пароль.' },
  'Leave requests': { kk: 'Демалыс сұраныстары', ru: 'Заявки на отпуск' },
  'Approve': { kk: 'Мақұлдау', ru: 'Одобрить' },
  'Decline': { kk: 'Қабылдамау', ru: 'Отклонить' },
  'Pending': { kk: 'Күтуде', ru: 'Ожидает' },
  'Approved': { kk: 'Мақұлданды', ru: 'Одобрено' },
  'Create trainer account': { kk: 'Жаттықтырушы аккаунтын жасау', ru: 'Создать аккаунт тренера' },
  'No leave requests.': { kk: 'Демалыс сұраныстары жоқ.', ru: 'Заявок на отпуск нет.' },
  'Current:': { kk: 'Қазіргі:', ru: 'Текущая:' },

  'Wallet': {kk:'Әмиян',ru:'Кошелёк'},
  'Stats': {kk:'Статистика',ru:'Статистика'},
  'Profile': {kk:'Профиль',ru:'Профиль'},
  'Wallet & Subscriptions': {kk:'Әмиян және жазылымдар',ru:'Кошелёк и абонементы'},
  'Wallet balance': {kk:'Әмияндағы қаражат',ru:'Баланс кошелька'},
  'Subscription': {kk:'Жазылым',ru:'Абонемент'},
  'Active subscription': {kk:'Белсенді жазылым',ru:'Активный абонемент'},
  'No active subscription': {kk:'Белсенді жазылым жоқ',ru:'Нет активного абонемента'},
  'Individual session': {kk:'Жеке жаттығу',ru:'Индивидуальное занятие'},
  'Top up wallet': {kk:'Әмиянды толтыру',ru:'Пополнить кошелёк'},
  'Amount KZT': {kk:'Сома (теңге)',ru:'Сумма (тенге)'},
  'Top up': {kk:'Толтыру',ru:'Пополнить'},
  'Subscribe': {kk:'Жазылу',ru:'Купить абонемент'},
  'days': {kk:'күн',ru:'дней'},
  'Transactions': {kk:'Транзакциялар',ru:'Транзакции'},
  'Date': {kk:'Күні',ru:'Дата'},
  'Type': {kk:'Түрі',ru:'Тип'},
  'Description': {kk:'Сипаттамасы',ru:'Описание'},
  'Cannot load wallet': {kk:'Әмиян жүктелмеді',ru:'Не удалось загрузить кошелёк'},
  'Wallet updated': {kk:'Әмиян жаңартылды',ru:'Кошелёк обновлён'},
  'Subscription updated': {kk:'Жазылым жаңартылды',ru:'Абонемент обновлён'},
  'Payment failed': {kk:'Төлем қатесі',ru:'Ошибка платежа'},
  'Workout Statistics': {kk:'Жаттығу статистикасы',ru:'Статистика тренировок'},
  'Completed workouts': {kk:'Аяқталған жаттығулар',ru:'Завершённые тренировки'},
  'Training hours': {kk:'Жаттығу сағаттары',ru:'Часы тренировок'},
  'Upcoming sessions': {kk:'Алдағы сабақтар',ru:'Предстоящие занятия'},
  'Total spent': {kk:'Барлық шығын',ru:'Всего потрачено'},
  'paid sessions until the cashback bonus': {kk:'ақылы жаттығудан кейін кешбэк',ru:'платных тренировок до кешбэка'},
  'By trainer': {kk:'Жаттықтырушы бойынша',ru:'По тренерам'},
  'By month': {kk:'Ай бойынша',ru:'По месяцам'},
  'sessions': {kk:'сабақ',ru:'занятий'},
  'Favorite trainer': {kk:'Сүйікті жаттықтырушы',ru:'Любимый тренер'},
  'My profile': {kk:'Менің профилім',ru:'Мой профиль'},
  'Personal information': {kk:'Жеке ақпарат',ru:'Личная информация'},
  'Full name': {kk:'Толық аты-жөні',ru:'Полное имя'},
  'Phone': {kk:'Телефон',ru:'Телефон'},
  'Save changes': {kk:'Өзгерістерді сақтау',ru:'Сохранить изменения'},
  'Change password': {kk:'Құпиясөзді өзгерту',ru:'Изменить пароль'},
  'Old password': {kk:'Ескі құпиясөз',ru:'Старый пароль'},
  'New password': {kk:'Жаңа құпиясөз',ru:'Новый пароль'},
  'Confirm password': {kk:'Құпиясөзді растау',ru:'Подтвердить пароль'},
  'Update password': {kk:'Құпиясөзді жаңарту',ru:'Обновить пароль'},
  'Profile updated': {kk:'Профиль жаңартылды',ru:'Профиль обновлён'},
  'Passwords do not match': {kk:'Құпиясөздер сәйкес келмейді',ru:'Пароли не совпадают'},
  'Password updated': {kk:'Құпиясөз жаңартылды',ru:'Пароль обновлён'},
  'Operation failed': {kk:'Операция орындалмады',ru:'Не удалось выполнить операцию'},

  'Book': { kk: 'Брондау', ru: 'Записаться' },
  'Book now': { kk: 'Қазір брондау', ru: 'Записаться сейчас' },
  'Book this trainer →': { kk: 'Осы жаттықтырушыға жазылу →', ru: 'Записаться к этому тренеру →' },
  'My bookings': { kk: 'Менің броньдарым', ru: 'Мои записи' },
  'Trainers': { kk: 'Жаттықтырушылар', ru: 'Тренеры' },
  'Trainer profile': { kk: 'Жаттықтырушы профилі', ru: 'Профиль тренера' },
  'Working hours': { kk: 'Жұмыс уақыты', ru: 'Часы работы' },
  'Specialization': { kk: 'Мамандануы', ru: 'Специализация' },
  'Experience': { kk: 'Тәжірибесі', ru: 'Опыт' },
  'years': { kk: 'жыл', ru: 'лет' },
  'Rating': { kk: 'Бағалау', ru: 'Рейтинг' },
  'Client reviews': { kk: 'Клиент пікірлері', ru: 'Отзывы клиентов' },
  'Certificates & Qualifications': { kk: 'Сертификаттар және біліктілік', ru: 'Сертификаты и квалификация' },
  'No reviews yet': { kk: 'Әзірге пікір жоқ', ru: 'Пока нет отзывов' },
  'Choose date': { kk: 'Күнді таңдаңыз', ru: 'Выберите дату' },
  'Choose time': { kk: 'Уақытты таңдаңыз', ru: 'Выберите время' },
  'Available slots': { kk: 'Бос уақыттар', ru: 'Свободное время' },
  'No slots on this day.': { kk: 'Бұл күні бос уақыт жоқ.', ru: 'Нет свободных мест на этот день.' },
  'Book a training session': { kk: 'Жаттығуға жазылу', ru: 'Запись на тренировку' },
  'Individual': { kk: 'Жеке жаттығу', ru: 'Индивидуальная' },
  'Group': { kk: 'Топтық жаттығу', ru: 'Групповая' },
  'Group Training': { kk: 'Топтық жаттығу', ru: 'Групповая тренировка' },
  'Training format': { kk: 'Жаттығу форматы', ru: 'Формат тренировки' },
  'Remaining spots': { kk: 'Қалған орындар', ru: 'Свободных мест' },
  'Confirm and pay': { kk: 'Растау және төлеу', ru: 'Подтвердить и оплатить' },
  'Confirm booking': { kk: 'Броньды растау', ru: 'Подтвердить запись' },
  'Payment method': { kk: 'Төлем әдісі', ru: 'Способ оплаты' },
  'Booking confirmed': { kk: 'Бронь расталды', ru: 'Запись подтверждена' },
  'Booking rescheduled': { kk: 'Бронь уақыты өзгерді', ru: 'Запись перенесена' },
  'Booking cancelled': { kk: 'Бронь жойылды', ru: 'Запись отменена' },
  'Notifications': { kk: 'Хабарламалар', ru: 'Уведомления' },
  'Mark all as read': { kk: 'Барлығын оқылған деп белгілеу', ru: 'Отметить все прочитанными' },
  'No notifications': { kk: 'Хабарламалар жоқ', ru: 'Нет уведомлений' },
  'Upcoming workout': { kk: 'Алдағы жаттығу', ru: 'Предстоящая тренировка' },
  'Loyalty streak reward': { kk: 'Адалдық бонусы', ru: 'Бонус лояльности' },
  'Loyalty progress': { kk: 'Бонусқа дейінгі прогресс', ru: 'Прогресс до бонуса' },
  'Refund': { kk: 'Ақшаны қайтару', ru: 'Возврат средств' },
  '10% cashback on your 5th paid session': { kk: 'Әр бесінші ақылы жаттығуға 10% кешбэк', ru: '10% кешбэк за каждую пятую платную тренировку' },
  'AI Coach is temporarily unavailable': { kk: 'AI жаттықтырушысы уақытша қолжетімсіз', ru: 'ИИ-тренер временно недоступен' },
  'Trainer not found': { kk: 'Жаттықтырушы табылмады', ru: 'Тренер не найден' },
  'Unable to load trainers': { kk: 'Жаттықтырушылар жүктелмеді', ru: 'Не удалось загрузить тренеров' },
  'Cannot reschedule': { kk: 'Уақытын өзгерту мүмкін болмады', ru: 'Не удалось перенести тренировку' },
  'AI mode': { kk: 'AI режимі', ru: 'Режим ИИ' },
  'Local mode': { kk: 'Жергілікті режим', ru: 'Локальный режим' },
  'Typing…': { kk: 'Жауап жазылуда…', ru: 'Печатает…' },
  'AI connection problem': { kk: 'AI қосылым қатесі', ru: 'Ошибка подключения ИИ' },
  'Check backend terminal for details': { kk: 'Толығырақ backend терминалын қараңыз', ru: 'Подробности в терминале backend' },
  'AI Fitness Coach': { kk: 'AI фитнес жаттықтырушысы', ru: 'ИИ фитнес-тренер' },
  'Ask about training…': { kk: 'Жаттығу туралы сұраңыз…', ru: 'Спросите о тренировках…' },
  'Send': { kk: 'Жіберу', ru: 'Отправить' },
  'Close': { kk: 'Жабу', ru: 'Закрыть' },
  'Loading…': { kk: 'Жүктелуде…', ru: 'Загрузка…' },
  'Select a trainer': { kk: 'Жаттықтырушыны таңдаңыз', ru: 'Выберите тренера' },
  'New booking': { kk: 'Жаңа бронь', ru: 'Новая запись' },
  'Cancel': { kk: 'Бас тарту', ru: 'Отмена' },
  'Reschedule': { kk: 'Уақытын ауыстыру', ru: 'Перенести' },
  'Dashboard': { kk: 'Басқару панелі', ru: 'Панель управления' },
  'Admin dashboard': { kk: 'Әкімші панелі', ru: 'Панель администратора' },
  'Log out': { kk: 'Шығу', ru: 'Выйти' },
  'News': { kk: 'Жаңалықтар', ru: 'Новости' },
  'Individual (5,000 KZT)': { kk: 'Жеке (5 000 ₸)', ru: 'Индивидуальная (5 000 ₸)' },
  'Group (2,500 KZT)': { kk: 'Топтық (2 500 ₸)', ru: 'Групповая (2 500 ₸)' },
  'My trainer profile': { kk: 'Жаттықтырушы профилі', ru: 'Профиль тренера' },
  'Average rating': { kk: 'Орташа баға', ru: 'Средний рейтинг' },
  'Reviews': { kk: 'Пікірлер', ru: 'Отзывы' },
  'Total bookings': { kk: 'Барлық жазбалар', ru: 'Всего записей' },
  'Upcoming': { kk: 'Алдағы', ru: 'Предстоящие' },
  'Working info': { kk: 'Жұмыс туралы ақпарат', ru: 'Рабочая информация' },
  'Experience (years)': { kk: 'Тәжірибесі (жыл)', ru: 'Опыт (лет)' },
  'Photo URL': { kk: 'Фото сілтемесі', ru: 'Ссылка на фото' },
  'Bio': { kk: 'Өзі туралы', ru: 'О себе' },
  'Certificates': { kk: 'Сертификаттар', ru: 'Сертификаты' },
  'Title': { kk: 'Атауы', ru: 'Название' },
  'Issuer': { kk: 'Берген ұйым', ru: 'Выдан организацией' },
  'Year': { kk: 'Жыл', ru: 'Год' },
  'Credential ID': { kk: 'Сертификат нөмірі', ru: 'Номер сертификата' },
  'Certificate file': { kk: 'Сертификат файлы', ru: 'Файл сертификата' },
  'Add certificate': { kk: 'Сертификат қосу', ru: 'Добавить сертификат' },
  'No certificates yet': { kk: 'Әзірге сертификат жоқ', ru: 'Сертификатов пока нет' },
  'View file': { kk: 'Файлды көру', ru: 'Посмотреть файл' },
  'Certificate added': { kk: 'Сертификат қосылды', ru: 'Сертификат добавлен' },
  'No bookings yet': { kk: 'Әзірге жазба жоқ', ru: 'Записей пока нет' },
  'Weekly availability': { kk: 'Апталық қолжетімділік', ru: 'Недельный график' },
  'Mark the hours you are free to train. At least': { kk: 'Жаттыға алатын сағаттарыңызды белгілеңіз. Кемінде', ru: 'Отметьте часы, когда вы свободны. Минимум' },
  'h per week required': { kk: ' сағат/аптасына қажет', ru: ' ч/неделю обязательно' },
  'I am free this day': { kk: 'Бұл күні боспын', ru: 'Свободен в этот день' },
  'this week': { kk: 'осы апта', ru: 'на этой неделе' },
  'Save schedule': { kk: 'Кестені сақтау', ru: 'Сохранить график' },
  'Vacation & sick leave': { kk: 'Демалыс және ауру демалысы', ru: 'Отпуск и больничный' },
  'Vacation': { kk: 'Демалыс', ru: 'Отпуск' },
  'Sick leave': { kk: 'Денсаулық демалысы', ru: 'Больничный' },
  'From': { kk: 'Бастап', ru: 'С' },
  'To': { kk: 'Дейін', ru: 'По' },
  'Note to administrator': { kk: 'Әкімшіге хабарлама', ru: 'Заметка администратору' },
  'Send request': { kk: 'Сұраныс жіберу', ru: 'Отправить заявку' },
  'Request sent': { kk: 'Сұраныс жіберілді', ru: 'Заявка отправлена' },
  'No requests yet': { kk: 'Әзірге сұраныс жоқ', ru: 'Заявок пока нет' },
  'Monday': { kk: 'Дүйсенбі', ru: 'Понедельник' },
  'Tuesday': { kk: 'Сейсенбі', ru: 'Вторник' },
  'Wednesday': { kk: 'Сәрсенбі', ru: 'Среда' },
  'Thursday': { kk: 'Бейсенбі', ru: 'Четверг' },
  'Friday': { kk: 'Жұма', ru: 'Пятница' },
  'Saturday': { kk: 'Сенбі', ru: 'Суббота' },
  'Sunday': { kk: 'Жексенбі', ru: 'Воскресенье' },
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<LangCode>(this.saved());
  private originals = new WeakMap<Text, { source: string; rendered: string }>();
  private observer?: MutationObserver;
  private pending = new Set<Node>();
  private queued = false;

  constructor() {
    if (typeof document === 'undefined') return;
    queueMicrotask(() => {
      this.translateTree(document.body);
      // Translate only new/changed nodes, not the ENTIRE page for every DOM mutation.
      this.observer = new MutationObserver(records => {
        for (const record of records) {
          if (record.type === 'characterData') this.pending.add(record.target);
          else record.addedNodes.forEach(node => this.pending.add(node));
        }
        this.scheduleTranslation();
      });
      this.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
  }

  private saved(): LangCode {
    try { const v = localStorage.getItem('fitslot_lang'); return v === 'kk' || v === 'ru' ? v : 'en'; }
    catch { return 'en'; }
  }
  t(value: string): string {
    const lang = this.lang();
    return lang === 'en' ? value : DICTIONARY[value]?.[lang] || value;
  }
  setLang(lang: LangCode): void {
    this.lang.set(lang);
    try { localStorage.setItem('fitslot_lang', lang); } catch { /* storage disabled */ }
    if (typeof document !== 'undefined') this.translateTree(document.body);
  }
  private scheduleTranslation(): void {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      const pending = Array.from(this.pending);
      this.pending.clear();
      for (const node of pending) if (node.isConnected) this.translateTree(node);
    });
  }
  private translateTree(node: Node): void {
    if (node.nodeType === Node.TEXT_NODE) { this.translateText(node as Text); return; }
    if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_NODE) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let text: Node | null;
    while ((text = walker.nextNode())) this.translateText(text as Text);
  }
  private translateText(text: Text): void {
    const parent = text.parentElement;
    if (!parent || parent.closest('script, style, code, textarea, [contenteditable="true"]')) return;
    const current = text.textContent ?? '';
    const previous = this.originals.get(text);
    // Angular may reuse a text node for different content; reset the source when it does.
    const source = previous && (current === previous.rendered || current === previous.source)
      ? previous.source : current;
    const key = source.trim();
    if (!key || !DICTIONARY[key]) { this.originals.delete(text); return; }
    const next = source.replace(key, this.t(key));
    this.originals.set(text, { source, rendered: next });
    if (current !== next) text.textContent = next;
  }
}
