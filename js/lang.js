'use strict';

let currentLang = 'sk';
try {
  const saved = localStorage.getItem('hotel_tycoon_lang');
  if (saved && ['sk', 'en', 'cz', 'ru'].includes(saved)) currentLang = saved;
} catch(_) {}

const LANG_CONFIG = {
  sk: { name: 'Slovenčina', flag: '🇸🇰' },
  en: { name: 'English', flag: '🇬🇧' },
  cz: { name: 'Čeština', flag: '🇨🇿' },
  ru: { name: 'Русский', flag: '🇷🇺' }
};

const TRANSLATIONS = {
  /* Globálne a HUD */
  'HOTEL TYCOON': { en: 'HOTEL TYCOON', cz: 'HOTEL TYCOON', ru: 'HOTEL TYCOON' },
  'Ponuka hotela': { en: 'Hotel Menu', cz: 'Nabídka hotelu', ru: 'Меню отеля' },
  'Základné': { en: 'Basic', cz: 'Základní', ru: 'Основное' },
  'Manažment': { en: 'Management', cz: 'Management', ru: 'Управление' },
  'Všeobecné': { en: 'General', cz: 'Všeobecné', ru: 'Общее' },
  'Kancelária vylepšení': { en: 'Upgrade Office', cz: 'Kancelář vylepšení', ru: 'Офис улучшений' },
  'Centrála hotelov': { en: 'Hotel HQ', cz: 'Centrála hotelů', ru: 'Штаб-квартира' },
  'Manažment personálu': { en: 'Staff Management', cz: 'Správa personálu', ru: 'Персонал' },
  '🤖 Automaticky': { en: '🤖 Automatic', cz: '🤖 Automaticky', ru: '🤖 Автоматически' },
  'Čas personálu': { en: 'Staff time', cz: 'Čas personálu', ru: 'Время персонала' },
  'Práca': { en: 'Working', cz: 'Práce', ru: 'Работа' },
  'Presun': { en: 'Moving', cz: 'Přesun', ru: 'Перемещение' },
  'Čakanie': { en: 'Waiting', cz: 'Čekání', ru: 'Ожидание' },
  'Prestávka': { en: 'Break', cz: 'Přestávka', ru: 'Перерыв' },
  'Zablokované': { en: 'Blocked', cz: 'Zablokováno', ru: 'Заблокировано' },
  'Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}': {
    en: 'Every 6 buildings add one staff slot (up to +3). Built: {built} · extra slots: +{slots}',
    cz: 'Každých 6 budov přidá jeden slot personálu (max. +3). Hotovo: {built} · extra sloty: +{slots}',
    ru: 'Каждые 6 построек дают дополнительное место персонала (до +3). Построено: {built} · дополнительные места: +{slots}'
  },
  'Uhradené náklady': { en: 'Expenses paid', cz: 'Uhrazené náklady', ru: 'Оплаченные расходы' },
  'Nezaplatené účty': { en: 'Unpaid bills', cz: 'Nezaplacené účty', ru: 'Неоплаченные счета' },
  'Financie & Ceny': { en: 'Finances & Pricing', cz: 'Finance & Ceny', ru: 'Финансы и цены' },
  'Úspechy & Farby': { en: 'Achievements & Themes', cz: 'Úspěchy & Barvy', ru: 'Достижения' },
  'Štatistiky': { en: 'Statistics', cz: 'Statistiky', ru: 'Статистика' },
  'Recenzie': { en: 'Reviews', cz: 'Recenze', ru: 'Отзывы' },
  'Výber hotela': { en: 'Hotel Select', cz: 'Výběr hotelu', ru: 'Выбор отеля' },
  '8-miestny kód': { en: '8-digit room code', cz: '8místný kód', ru: 'Код из 8 цифр' },
  'Zadaj 8-miestny kód': { en: 'Enter the 8-digit code', cz: 'Zadej 8místný kód', ru: 'Введите код из 8 цифр' },
  'Ubytuj prvého hosťa': { en: 'Check in the first guest', cz: 'Ubytuj prvního hosta', ru: 'Заселите первого гостя' },
  'Kráľovské kúpele': { en: 'Royal Baths', cz: 'Královské lázně', ru: 'Королевские бани' },
  'Postav bazén a ubytuj 25 hostí.': { en: 'Build the pool and check in 25 guests.', cz: 'Postav bazén a ubytuj 25 hostů.', ru: 'Постройте бассейн и заселите 25 гостей.' },
  'Zlatý bál': { en: 'Golden Ball', cz: 'Zlatý bál', ru: 'Золотой бал' },
  'Dosiahni rating ⭐ 4.3 a postav aspoň 16 budov.': { en: 'Reach a 4.3 rating and build at least 16 structures.', cz: 'Dosáhni hodnocení ⭐ 4,3 a postav alespoň 16 budov.', ru: 'Достигните рейтинга 4,3 и постройте не менее 16 зданий.' },
  'Neónová lagúna': { en: 'Neon Lagoon', cz: 'Neonová laguna', ru: 'Неоновая лагуна' },
  'Postav lagúnu a ubytuj 30 hostí.': { en: 'Build the lagoon and check in 30 guests.', cz: 'Postav lagunu a ubytuj 30 hostů.', ru: 'Постройте лагуну и заселите 30 гостей.' },
  'Kvantový skok': { en: 'Quantum Leap', cz: 'Kvantový skok', ru: 'Квантовый скачок' },
  'Dosiahni rating ⭐ 4.4 a postav aspoň 16 budov.': { en: 'Reach a 4.4 rating and build at least 16 structures.', cz: 'Dosáhni hodnocení ⭐ 4,4 a postav alespoň 16 budov.', ru: 'Достигните рейтинга 4,4 и постройте не менее 16 зданий.' },
  'Vodná diera': { en: 'Watering Hole', cz: 'Napajedlo', ru: 'Водопой' },
  'Postav oázu s bazénom a ubytuj 35 hostí.': { en: 'Build the oasis pool and check in 35 guests.', cz: 'Postav oázu s bazénem a ubytuj 35 hostů.', ru: 'Постройте бассейн-оазис и заселите 35 гостей.' },
  'Kráľ savany': { en: 'King of the Savanna', cz: 'Král savany', ru: 'Король саванны' },
  'Dosiahni rating ⭐ 4.5 a postav aspoň 16 budov.': { en: 'Reach a 4.5 rating and build at least 16 structures.', cz: 'Dosáhni hodnocení ⭐ 4,5 a postav alespoň 16 budov.', ru: 'Достигните рейтинга 4,5 и постройте не менее 16 зданий.' },
  'Prerušené spojenie so signalizačným serverom, obnovujem…': {
    en: 'Signaling server connection lost; reconnecting…',
    cz: 'Spojení se signalizačním serverem přerušeno, obnovuji…',
    ru: 'Связь с сервером сигнализации потеряна, переподключаюсь…'
  },
  'Kód bol obsadený. Nový kód miestnosti: {code}': {
    en: 'That code was taken. New room code: {code}',
    cz: 'Tento kód je obsazený. Nový kód místnosti: {code}',
    ru: 'Код занят. Новый код комнаты: {code}'
  },
  'Signál sa neobnovil. Nový kód miestnosti: {code}': {
    en: 'Signaling did not recover. New room code: {code}',
    cz: 'Signál se neobnovil. Nový kód místnosti: {code}',
    ru: 'Связь не восстановилась. Новый код комнаты: {code}'
  },
  'Iba hostiteľ môže spustiť Prestige.': {
    en: 'Only the host can trigger Prestige.',
    cz: 'Prestige může spustit pouze hostitel.',
    ru: 'Только хост может запустить престиж.'
  },
  'Šatník': { en: 'Wardrobe', cz: 'Šatna', ru: 'Гардероб' },
  'Zvuk': { en: 'Audio', cz: 'Zvuk', ru: 'Звук' },
  'Hlavné menu': { en: 'Main Menu', cz: 'Hlavní menu', ru: 'Главное меню' },
  'Co-op uloženia': { en: 'Co-op saves', cz: 'Co-op uložené hry', ru: 'Сохранения Co-op' },
  '🗑️ Vymazať sólo uloženie': { en: '🗑️ Delete Solo Save', cz: '🗑️ Smazat sólo uloženou hru', ru: '🗑️ Удалить сохранение соло' },
  '🗑️ Vymazať Co-op uloženie': { en: '🗑️ Delete Co-op Save', cz: '🗑️ Smazat Co-op uloženou hru', ru: '🗑️ Удалить сохранение Co-op' },
  '▶ Pokračovať v Co-ope': { en: '▶ Continue Co-op', cz: '▶ Pokračovat v Co-opu', ru: '▶ Продолжить Co-op' },
  '➕ Nová Co-op miestnosť': { en: '➕ New Co-op Room', cz: '➕ Nová Co-op místnost', ru: '➕ Новая комната Co-op' },
  'Co-op slot {slot}: uložený hotel · {world}': { en: 'Co-op slot {slot}: saved hotel · {world}', cz: 'Co-op slot {slot}: uložený hotel · {world}', ru: 'Слот Co-op {slot}: сохранённый отель · {world}' },
  'Co-op slot {slot}: prázdny': { en: 'Co-op slot {slot}: empty', cz: 'Co-op slot {slot}: prázdný', ru: 'Слот Co-op {slot}: пустой' },
  'Co-op slot {slot}: poškodený save · možno vymazať': { en: 'Co-op slot {slot}: damaged save · can be deleted', cz: 'Co-op slot {slot}: poškozená uložená hra · lze smazat', ru: 'Слот Co-op {slot}: повреждённое сохранение · можно удалить' },
  'Slot {slot}: poškodený save · možno vymazať': { en: 'Slot {slot}: damaged save · can be deleted', cz: 'Slot {slot}: poškozená uložená hra · lze smazat', ru: 'Слот {slot}: повреждённое сохранение · можно удалить' },
  'Vymazať uloženie v slote {slot} vrátane jeho automatických záloh?': {
    en: 'Delete the save in slot {slot}, including its automatic backups?',
    cz: 'Smazat uloženou hru ve slotu {slot} včetně automatických záloh?',
    ru: 'Удалить сохранение в слоте {slot} вместе с автоматическими копиями?'
  },
  'Vymazať Co-op uloženie v slote {slot} vrátane jeho automatických záloh?': {
    en: 'Delete the Co-op save in slot {slot}, including its automatic backups?',
    cz: 'Smazat Co-op uloženou hru ve slotu {slot} včetně automatických záloh?',
    ru: 'Удалить сохранение Co-op в слоте {slot} вместе с автоматическими копиями?'
  },
  'Sólo uloženie bolo vymazané.': { en: 'Solo save deleted.', cz: 'Sólo uložená hra byla smazána.', ru: 'Сохранение соло удалено.' },
  'Co-op uloženie bolo vymazané.': { en: 'Co-op save deleted.', cz: 'Co-op uložená hra byla smazána.', ru: 'Сохранение Co-op удалено.' },
  'Tento Co-op slot už obsahuje uloženú hru. Pokračuj v nej, vyber prázdny slot alebo ho vymaž.': {
    en: 'This Co-op slot already has a save. Continue it, choose an empty slot, or delete it.',
    cz: 'Tento Co-op slot už obsahuje uloženou hru. Pokračuj v ní, vyber prázdný slot, nebo ji smaž.',
    ru: 'В этом слоте Co-op уже есть сохранение. Продолжите игру, выберите пустой слот или удалите его.'
  },
  'Odpojený': { en: 'offline', cz: 'odpojený', ru: 'не в сети' },
  'Denné odmeny a kalendár': { en: 'Daily rewards & calendar', cz: 'Denní odměny a kalendář', ru: 'Ежедневные награды и календарь' },
  'Denné úlohy': { en: 'Daily Tasks', cz: 'Denní úkoly', ru: 'Ежедневные задания' },
  'Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}': {
    en: 'Claimed: {claimed} · complete, unclaimed: {complete} · missed: {missed} · no record: {unknown}',
    cz: 'Vybráno: {claimed} · hotovo bez odměny: {complete} · nesplněno: {missed} · bez záznamu: {unknown}',
    ru: 'Получено: {claimed} · выполнено без награды: {complete} · пропущено: {missed} · нет записи: {unknown}'
  },
  'Po': { en: 'Mo', cz: 'Po', ru: 'Пн' }, 'Ut': { en: 'Tu', cz: 'Út', ru: 'Вт' },
  'St': { en: 'We', cz: 'St', ru: 'Ср' }, 'Št': { en: 'Th', cz: 'Čt', ru: 'Чт' },
  'Pi': { en: 'Fr', cz: 'Pá', ru: 'Пт' }, 'So': { en: 'Sa', cz: 'So', ru: 'Сб' },
  'Ne': { en: 'Su', cz: 'Ne', ru: 'Вс' },
  'Odmena vyzdvihnutá': { en: 'Reward claimed', cz: 'Odměna vyzvednuta', ru: 'Награда получена' },
  'Hotové, odmena čaká': { en: 'Complete, reward waiting', cz: 'Hotovo, odměna čeká', ru: 'Выполнено, награда ждёт' },
  'Nesplnené': { en: 'Not completed', cz: 'Nesplněno', ru: 'Не выполнено' },
  'Dnes': { en: 'Today', cz: 'Dnes', ru: 'Сегодня' },
  'Ešte nezačalo': { en: 'Not started', cz: 'Ještě nezačalo', ru: 'Ещё не началось' },
  'Bez záznamu': { en: 'No record', cz: 'Bez záznamu', ru: 'Нет записи' },
  'Postup: {current}/{target}': { en: 'Progress: {current}/{target}', cz: 'Postup: {current}/{target}', ru: 'Прогресс: {current}/{target}' },
  '🎁 VYZDVIHNI ${amount} + surovinu': { en: '🎁 CLAIM ${amount} + resource', cz: '🎁 VYZVEDNI ${amount} + surovinu', ru: '🎁 ПОЛУЧИТЬ ${amount} + ресурс' },
  '🎁 VYZDVIHNI ODMENU': { en: '🎁 CLAIM REWARD', cz: '🎁 VYZVEDNI ODMĚNU', ru: '🎁 ПОЛУЧИТЬ НАГРАДУ' },
  '📜 Kapitola: {name} · {pct}%': { en: '📜 Chapter: {name} · {pct}%', cz: '📜 Kapitola: {name} · {pct}%', ru: '📜 Глава: {name} · {pct}%' },
  'Kapitolu sa nepodarilo prevziať. Skontroluj pripojenie a skús znova.': {
    en: 'Could not claim the chapter. Check the connection and try again.',
    cz: 'Kapitolu se nepodařilo převzít. Zkontroluj připojení a zkus to znovu.',
    ru: 'Не удалось получить награду за главу. Проверьте соединение и повторите.'
  },
  'Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.': {
    en: 'Could not claim the reward. Please try again.',
    cz: 'Odměnu se nepodařilo vyzvednout. Zkus to znovu.',
    ru: 'Не удалось получить награду. Попробуйте ещё раз.'
  },
  'Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.': {
    en: 'You can buy an active Hire button. A grey button means insufficient cash, no free slot, or a missing building. Cash: ${money}.',
    cz: 'Aktivní tlačítko Najmout lze koupit. Šedé tlačítko znamená málo peněz, plnou kapacitu nebo chybějící budovu. Máš ${money}.',
    ru: 'Активную кнопку найма можно купить. Серая кнопка означает: не хватает денег, нет места или не построено нужное здание. Деньги: ${money}.'
  },
  'Začni Verejnými sprchami. Máš štartovací kapitál: pohybuj sa klávesmi WASD/šípkami alebo ľavým joystickom, dôjdi na žltú stavebnú podložku a počkaj na dokončenie.': {
    en: 'Start with the Public Showers. Use WASD/arrow keys or the left joystick to reach the yellow construction pad, then wait for the build to finish. You have starter cash.',
    cz: 'Začni Veřejnými sprchami. Pomocí WASD/šipek nebo levého joysticku dojdi na žlutou stavební plochu a počkej na dokončení. Máš počáteční kapitál.',
    ru: 'Начни с общественных душевых. Используй WASD/стрелки или левый джойстик, дойди до жёлтой площадки и дождись завершения. У тебя есть стартовый капитал.'
  },
  'Nábor nie je v Správe personálu: otvor Kanceláriu vylepšení, vyber záložku Nábor AI a kúp dostupného zamestnanca. Po stavbe máš dosť na prvý nábor; tlačidlo ukazuje cenu a dôvod, ak je nákup zamknutý.': {
    en: 'Hiring is not in Staff Management: open the Upgrade Office, choose the AI Hiring tab, and hire an available worker. After your first build you have enough for one hire; each button shows its price and why it is locked.',
    cz: 'Nábor není ve Správě personálu: otevři Kancelář vylepšení, vyber záložku Nábor AI a najmi dostupného zaměstnance. Po první stavbě máš dost na první nábor; tlačítko ukazuje cenu a důvod uzamčení.',
    ru: 'Найм находится не в меню персонала: открой офис улучшений, выбери вкладку найма ИИ и найми доступного сотрудника. После первой постройки денег хватит на найм; кнопка показывает цену и причину блокировки.'
  },
  'Kapitola mesta ukazuje konkrétny cieľ. Dokonči ho a stlač výrazné tlačidlo Prevziať; po odmene sa panel skryje, kým nebudeš postupovať v ďalšej kapitole.': {
    en: 'The city chapter shows a specific goal. Complete it and press the highlighted Claim button; after the reward, the panel hides until you make progress in the next chapter.',
    cz: 'Kapitola města ukazuje konkrétní cíl. Splň ho a stiskni výrazné tlačítko Převzít; po odměně se panel skryje, dokud nepostoupíš v další kapitole.',
    ru: 'В главе города указана конкретная цель. Выполни её и нажми заметную кнопку получения награды; после этого панель скроется до прогресса в следующей главе.'
  },
  'Otvor Centrálu hotelov. Tu uvidíš pobočky, ich výsledky a ďalší postup.': {
    en: 'Open Hotel HQ to review your branches, results, and next steps.',
    cz: 'Otevři Centrálu hotelů a prohlédni si pobočky, jejich výsledky a další postup.',
    ru: 'Открой штаб-квартиру отелей, чтобы посмотреть филиалы, результаты и дальнейший план.'
  },
  'Ukázať stavebnú podložku': { en: 'Show construction pad', cz: 'Ukázat stavební plochu', ru: 'Показать площадку' },
  'Otvoriť Nábor AI': { en: 'Open AI Hiring', cz: 'Otevřít Nábor AI', ru: 'Открыть найм ИИ' },
  'Ukázať cieľ kapitoly': { en: 'Show chapter goal', cz: 'Ukázat cíl kapitoly', ru: 'Показать цель главы' },
  'Zavrieť': { en: 'Close', cz: 'Zavřít', ru: 'Закрыть' },
  'Zrušiť': { en: 'Cancel', cz: 'Zrušit', ru: 'Отмена' },
  'Späť': { en: 'Back', cz: 'Zpět', ru: 'Назад' },
  'Hotovo': { en: 'Done', cz: 'Hotovo', ru: 'Готово' },

  /* Kapitoly a míľniky (PR 4) */
  'Kapitola': { en: 'Chapter', cz: 'Kapitola', ru: 'Глава' },
  '📜 Kapitola': { en: '📜 Chapter', cz: '📜 Kapitola', ru: '📜 Глава' },
  '📜 Kapitola: {name} ({pct}%)': { en: '📜 Chapter: {name} ({pct}%)', cz: '📜 Kapitola: {name} ({pct}%)', ru: '📜 Глава: {name} ({pct}%)' },
  '🏆 Kapitola splnená: {name}': { en: '🏆 Chapter Completed: {name}', cz: '🏆 Kapitola splněna: {name}', ru: '🏆 Глава пройдена: {name}' },
  '🏆 Kapitola splnená: {name}! +${amount}': { en: '🏆 Chapter Completed: {name}! +${amount}', cz: '🏆 Kapitola splněna: {name}! +${amount}', ru: '🏆 Глава пройдена: {name}! +${amount}' },
  '🎁 Prevziať kapitolu': { en: '🎁 Claim Chapter', cz: '🎁 Převzít kapitolu', ru: '🎁 Забрать главу' },
  '👑 ZÁVEREČNÁ SKÚŠKA DOKONČENÁ!': { en: '👑 FINAL EXAM COMPLETED!', cz: '👑 ZÁVĚREČNÁ ZKOUŠKA DOKONČENA!', ru: '👑 ФИНАЛЬНЫЙ ЭКЗАМЕН СДАН!' },

  /* Kapitoly Mesto */
  'Rozbeh metropoly': { en: 'Metropolis Kickoff', cz: 'Rozjezd metropole', ru: 'Старт мегаполиса' },
  'Postav aspoň 4 budovy a ubytuj 8 hostí.': { en: 'Build at least 4 rooms/facilities and serve 8 guests.', cz: 'Postav alespoň 4 budovy a ubytuj 8 hostů.', ru: 'Постройте не менее 4 зданий и заселите 8 гостей.' },
  'Biznis centrum': { en: 'Business Hub', cz: 'Byznys centrum', ru: 'Бизнес-центр' },
  'Postav Kongresovú sálu a nazbieraj 35 kontaktov.': { en: 'Build the Congress Hall and gather 35 contacts.', cz: 'Postav Kongresový sál a nasbírej 35 kontaktů.', ru: 'Постройте Конгресс-холл и соберите 35 контактов.' },
  'Dopravná špička': { en: 'Rush Hour', cz: 'Dopravní špička', ru: 'Час пик' },
  'Dosiahni rating ⭐ 4.2 a ubytuj 25 biznis hostí.': { en: 'Reach rating ⭐ 4.2 and serve 25 business guests.', cz: 'Dosáhni hodnocení ⭐ 4.2 a ubytuj 25 byznys hostů.', ru: 'Достигните рейтинга ⭐ 4.2 и обслужите 25 бизнесменов.' },
  'Záverečná skúška: IT Summit': { en: 'Final Exam: IT Summit', cz: 'Závěrečná zkouška: IT Summit', ru: 'Финальный экзамен: IT Саммит' },
  'Dokonči aspoň 18 stavieb, získaj 80 kontaktov a ⭐ 4.5.': { en: 'Finish at least 18 buildings, collect 80 contacts and reach ⭐ 4.5.', cz: 'Dokonči alespoň 18 staveb, získej 80 kontaktů a ⭐ 4.5.', ru: 'Завершите 18 построек, соберите 80 контактов и ⭐ 4.5.' },

  /* Kapitoly Pláž */
  'Prvý príliv': { en: 'First Tide', cz: 'První příliv', ru: 'Первый прилив' },
  'Postav Plážový bar a nazbieraj 20 slnečných bodov.': { en: 'Build the Beach Bar and collect 20 sun points.', cz: 'Postav Plážový bar a nasbírej 20 slunečních bodů.', ru: 'Постройте Пляжный бар и соберите 20 солнечных очков.' },
  'Pobrežná hliadka': { en: 'Coast Guard', cz: 'Pobřežní hlídka', ru: 'Спасатели' },
  'Postav Záchranársku vežu a obslúž 15 hostí.': { en: 'Build the Lifeguard Tower and serve 15 guests.', cz: 'Postav Záchranářskou věž a obsluž 15 hostů.', ru: 'Постройте вышку спасателей и примите 15 гостей.' },
  'Letná Beach Party': { en: 'Summer Beach Party', cz: 'Letní Beach Party', ru: 'Летняя пляжная вечеринка' },
  'Dosiahni rating ⭐ 4.3 a nazbieraj 60 slnečných bodov.': { en: 'Reach rating ⭐ 4.3 and collect 60 sun points.', cz: 'Dosáhni hodnocení ⭐ 4.3 a nasbírej 60 slunečních bodů.', ru: 'Достигните рейтинга ⭐ 4.3 и наберите 60 солнечных очков.' },
  'Záverečná skúška: Kráľ lagúny': { en: 'Final Exam: King of the Lagoon', cz: 'Závěrečná zkouška: Král laguny', ru: 'Финальный экзамен: Король лагуны' },
  'Dokonči aspoň 18 stavieb, nazbieraj 100 slnečných bodov a ⭐ 4.6.': { en: 'Finish at least 18 buildings, collect 100 sun points and reach ⭐ 4.6.', cz: 'Dokonči alespoň 18 staveb, nasbírej 100 slunečních bodů a ⭐ 4.6.', ru: 'Завершите 18 построек, соберите 100 солнечных очков и ⭐ 4.6.' },

  /* Kapitoly Hory */
  'Prvý sneh': { en: 'First Snow', cz: 'První sníh', ru: 'Первый снег' },
  'Postav Požičovňu lyží a nazbieraj 25 Energie.': { en: 'Build the Ski Rental and generate 25 Energy.', cz: 'Postav Půjčovnu lyží a nasbírej 25 Energie.', ru: 'Постройте прокат лыж и накопите 25 Энергии.' },
  'Tepelný okruh': { en: 'Heating Loop', cz: 'Tepelný okruh', ru: 'Тепловой контур' },
  'Spusti Geotermálnu elektráreň a ubytuj 20 hostí.': { en: 'Start the Geothermal Plant and serve 20 guests.', cz: 'Spusť Geotermální elektrárnu a ubytuj 20 hostů.', ru: 'Запустите геотермальную станцию и заселите 20 гостей.' },
  'Snehová kalamita': { en: 'Snow Storm', cz: 'Sněhová kalamita', ru: 'Снежный буран' },
  'Prekonaj mrazy, dosiahni rating ⭐ 4.4 a 70 Energie.': { en: 'Survive the frost, reach rating ⭐ 4.4 and 70 Energy.', cz: 'Překonej mrazy, dosáhni hodnocení ⭐ 4.4 a 70 Energie.', ru: 'Преодолейте мороз, наберите рейтинг ⭐ 4.4 и 70 Энергии.' },
  'Záverečná skúška: Alpský vládca': { en: 'Final Exam: Alpine Ruler', cz: 'Závěrečná zkouška: Alpský vládce', ru: 'Финальный экзамен: Властелин Альп' },
  'Dokonči aspoň 18 stavieb, získaj 120 Energie a ⭐ 4.7.': { en: 'Finish at least 18 buildings, gather 120 Energy and reach ⭐ 4.7.', cz: 'Dokonči alespoň 18 staveb, získej 120 Energie a ⭐ 4.7.', ru: 'Завершите 18 построек, соберите 120 Энергии и ⭐ 4.7.' },

  /* Suroviny svetov */
  'Kontakty': { en: 'Contacts', cz: 'Kontakty', ru: 'Контакты' },
  'Slnečné body': { en: 'Sun Points', cz: 'Sluneční body', ru: 'Солнечные очки' },
  'Energia': { en: 'Energy', cz: 'Energie', ru: 'Энергия' },
  'Reputácia': { en: 'Reputation', cz: 'Reputace', ru: 'Репутация' },
  'Technológie': { en: 'Technology', cz: 'Technologie', ru: 'Технологии' },
  'Trofeje': { en: 'Trophies', cz: 'Trofeje', ru: 'Трофеи' },
  '{icon} +{amount} {name}!': { en: '{icon} +{amount} {name}!', cz: '{icon} +{amount} {name}!', ru: '{icon} +{amount} {name}!' },

  /* Environmentálne upozornenia (PR 4) */
  '🏙️ RANNÁ BIZNIS ŠPIČKA! Nával podnikateľov!': { en: '🏙️ MORNING RUSH HOUR! Influx of business guests!', cz: '🏙️ RANNÍ BYZNYS ŠPIČKA! Nával podnikatelů!', ru: '🏙️ УТРЕННИЙ ЧАС ПИК! Наплыв бизнесменов!' },
  '🤝 Biznis špička skončila: +{amount} kontaktov': { en: '🤝 Business rush ended: +{amount} contacts', cz: '🤝 Byznys špička skončila: +{amount} kontaktů', ru: '🤝 Час пик завершен: +{amount} контактов' },
  '🏛️ KONGRES: {name}! +{amount} kontaktov': { en: '🏛️ CONGRESS: {name}! +{amount} contacts', cz: '🏛️ KONGRES: {name}! +{amount} kontaktů', ru: '🏛️ КОНГРЕСС: {name}! +{amount} контактов' },
  '🌧️ Letná búrka na pláži! Hostia utekajú do baru.': { en: '🌧️ Summer storm on the beach! Guests head for the bar.', cz: '🌧️ Letní bouřka na pláži! Hosté utíkají do baru.', ru: '🌧️ Летняя гроза на пляже! Гости идут в бар.' },
  '☀️ Slnko vyšlo! Pláž je opäť plná.': { en: '☀️ The sun is out! The beach is packed again.', cz: '☀️ Slunce vyšlo! Pláž je opět plná.', ru: '☀️ Выглянуло солнце! Пляж снова полон.' },
  '🏖️ VEČERNÁ BEACH PARTY! 2x sprepitné!': { en: '🏖️ EVENING BEACH PARTY! 2x tips!', cz: '🏖️ VEČERNÍ BEACH PARTY! 2x spropitné!', ru: '🏖️ ПЛЯЖНАЯ ВЕЧЕРИНКА! 2x чаевые!' },
  '❄️ MRÁZ! Potrubie vody zamrzlo! Doplň energiu.': { en: '❄️ FROST! Water pipes frozen! Refill energy.', cz: '❄️ MRÁZ! Potrubí vody zamrzlo! Doplň energii.', ru: '❄️ МОРОЗ! Трубы замерзли! Пополните энергию.' },
  '🏔️ SNEHOVÁ KALAMITA! Cesta k hotelu je odrezaná.': { en: '🏔️ BLIZZARD! The hotel access road is blocked.', cz: '🏔️ SNĚHOVÁ KALAMITA! Cesta k hotelu je odříznutá.', ru: '🏔️ СНЕЖНЫЙ БУРАН! Дорога к отелю отрезана.' },
  '☀️ Kalamita ustúpila, cesty sú opäť prejazdné.': { en: '☀️ The storm has passed, roads are clear.', cz: '☀️ Kalamita ustoupila, cesty jsou opět průjezdné.', ru: '☀️ Буран отступил, дороги расчищены.' },
  '❄️ ZAMRZNUTÉ POTRUBIE': { en: '❄️ FROZEN PIPES', cz: '❄️ ZAMRZLÉ POTRUBÍ', ru: '❄️ ТРУБЫ ЗАМЕРЗЛИ' },

  /* Názvy stavieb pre svety 0, 1, 2 */
  'VIP Kino & Coworking': { en: 'VIP Cinema & Coworking', cz: 'VIP Kino & Coworking', ru: 'VIP Кино и коворкинг' },
  'Kongresová sála & Summit': { en: 'Congress Hall & Summit', cz: 'Kongresový sál & Summit', ru: 'Конгресс-холл и саммит' },
  'Podzemná Garáž & VIP Autá': { en: 'Underground Garage & VIP Cars', cz: 'Podzemní garáž & VIP Auta', ru: 'Подземный гараж и авто' },
  'Plážové Sprchy': { en: 'Beach Showers', cz: 'Plážové sprchy', ru: 'Пляжные души' },
  'Plážový Bar & Grill': { en: 'Beach Bar & Grill', cz: 'Plážový Bar & Grill', ru: 'Пляжный бар и гриль' },
  'Bungalov 2': { en: 'Bungalow 2', cz: 'Bungalov 2', ru: 'Бунгало 2' },
  'Plážové Fitko': { en: 'Beach Gym', cz: 'Plážové fitko', ru: 'Пляжный фитнес' },
  'Bungalov 3': { en: 'Bungalow 3', cz: 'Bungalov 3', ru: 'Бунгало 3' },
  'Lagúna & Koralový Útes': { en: 'Lagoon & Coral Reef', cz: 'Laguna & Korálový útes', ru: 'Лагуна и риф' },
  'VIP Bungalov 4 (Vírivka)': { en: 'VIP Bungalow 4 (Jacuzzi)', cz: 'VIP Bungalov 4 (Vířivka)', ru: 'VIP Бунгало 4 (Джакузи)' },
  'Sklad 2 (Plážový Sklad)': { en: 'Storage 2 (Beach Supply)', cz: 'Sklad 2 (Plážový sklad)', ru: 'Склад 2 (Пляжный склад)' },
  'Bungalov 5': { en: 'Bungalow 5', cz: 'Bungalov 5', ru: 'Бунгало 5' },
  'Bungalov 6': { en: 'Bungalow 6', cz: 'Bungalov 6', ru: 'Бунгало 6' },
  'Plážové Lehátka & Spa': { en: 'Sunbeds & Spa', cz: 'Plážová lehátka & Spa', ru: 'Шезлонги и спа' },
  'Bungalov 7': { en: 'Bungalow 7', cz: 'Bungalov 7', ru: 'Бунгало 7' },
  'Kráľovská Plážová Vila 8': { en: 'Royal Beach Villa 8', cz: 'Královská plážová vila 8', ru: 'Королевская пляжная вилла 8' },
  'Surf Škola & Letné Kino': { en: 'Surf School & Open-Air Cinema', cz: 'Surf Škola & Letní kino', ru: 'Серф-школа и кино' },
  'Záchranárska Veža & Aquapark': { en: 'Lifeguard Tower & Aquapark', cz: 'Záchranářská věž & Aquapark', ru: 'Вышка спасателей и аквапарк' },
  'DJ Pódium & Nočný Klub': { en: 'DJ Stage & Nightclub', cz: 'DJ Pódium & Noční klub', ru: 'DJ сцена и клуб' },
  'Plávajúci Pontón pre Deti': { en: 'Floating Kids Pontoon', cz: 'Plovoucí ponton pro děti', ru: 'Плавучий детский понтон' },
  'Mólo pre Jachty & VIP Prístav': { en: 'Yacht Pier & VIP Marina', cz: 'Molo pro jachty & VIP Přístav', ru: 'Причал для яхт и марина' },
  'Sunset Sky Bar': { en: 'Sunset Sky Bar', cz: 'Sunset Sky Bar', ru: 'Sunset Скай-бар' },
  'Pobrežný Heliport': { en: 'Coastal Heliport', cz: 'Pobřežní heliport', ru: 'Прибрежный вертодром' },

  'Termálne Vyhrievané Sprchy': { en: 'Thermal Heated Showers', cz: 'Termální vyhřívané sprchy', ru: 'Термальные теплые души' },
  'Horská Chata & Kaviareň': { en: 'Mountain Lodge & Cafe', cz: 'Horská chata & Kavárna', ru: 'Горное шале и кафе' },
  'Horská Chata 2': { en: 'Mountain Cabin 2', cz: 'Horská chata 2', ru: 'Горное шале 2' },
  'Alpské Fitko': { en: 'Alpine Gym', cz: 'Alpské fitko', ru: 'Альпийский спортзал' },
  'Horská Chata 3': { en: 'Mountain Cabin 3', cz: 'Horská chata 3', ru: 'Горное шале 3' },
  'Vyhrievaný Vonkajší Bazén': { en: 'Heated Outdoor Pool', cz: 'Vyhřívaný venkovní bazén', ru: 'Теплый открытый бассейн' },
  'VIP Apartmán 4 (Krb)': { en: 'VIP Apartment 4 (Fireplace)', cz: 'VIP Apartmán 4 (Krb)', ru: 'VIP Апартаменты 4 (Камин)' },
  'Zásobovací Sklad 2': { en: 'Supply Storage 2', cz: 'Zásobovací sklad 2', ru: 'Склад снабжения 2' },
  'Horská Chata 5': { en: 'Mountain Cabin 5', cz: 'Horská chata 5', ru: 'Горное шале 5' },
  'Horská Chata 6': { en: 'Mountain Cabin 6', cz: 'Horská chata 6', ru: 'Горное шале 6' },
  'Fínska Horúca Sauna': { en: 'Finnish Hot Sauna', cz: 'Finská horká sauna', ru: 'Финская горячая сауна' },
  'Horská Chata 7': { en: 'Mountain Cabin 7', cz: 'Horská chata 7', ru: 'Горное шале 7' },
  'Panoramatický Zrub 8': { en: 'Panoramic Log Cabin 8', cz: 'Panoramatický srub 8', ru: 'Панорамный сруб 8' },
  'Požičovňa Lyží & Horské 3D Kino': { en: 'Ski Rental & 3D Cinema', cz: 'Půjčovna lyží & Horské 3D kino', ru: 'Прокат лыж и 3D кино' },
  'Lanovka & Ski Vlek': { en: 'Cable Car & Ski Lift', cz: 'Lanovka & Ski vlek', ru: 'Канатная дорога и подъемник' },
  'Geotermálna Elektráreň & Teplo': { en: 'Geothermal Plant & Heating', cz: 'Geotermální elektrárna & Teplo', ru: 'Геотермальная станция и тепло' },
  'Lavínové Zábrany & Garáž': { en: 'Avalanche Barriers & Garage', cz: 'Lavinové zábrany & Garáž', ru: 'Противолавинные заграждения' },
  'Alpské Kasíno': { en: 'Alpine Casino', cz: 'Alpské kasíno', ru: 'Альпийское казино' },
  'Panoramatický Sky Bar': { en: 'Panoramic Sky Bar', cz: 'Panoramatický Sky Bar', ru: 'Панорамный Скай-бар' },
  'Záchranný Horský Heliport': { en: 'Mountain Rescue Heliport', cz: 'Záchranný horský heliport', ru: 'Спасательный вертодром' },

  /* Pôvodné texty */
  'Mestský Grand Hotel': { en: 'City Grand Hotel', cz: 'Městský Grand Hotel', ru: 'Городской Гранд Отель' },
  'Plážový Rezort': { en: 'Beach Resort', cz: 'Plážový Rezort', ru: 'Пляжный Курорт' },
  'Horský Ski Rezort': { en: 'Mountain Ski Resort', cz: 'Horský Ski Rezort', ru: 'Горнолыжный Курорт' },
  'Kráľovský Luxusný Palác': { en: 'Royal Luxury Palace', cz: 'Královský Luxusní Palác', ru: 'Королевский Дворец' },
  'Futuristický Ostrov': { en: 'Futuristic Island', cz: 'Futuristický Ostrov', ru: 'Остров Будущего' },
  'Safari Rezort': { en: 'Safari Resort', cz: 'Safari Rezort', ru: 'Сафари Резорт' },

  'Uprac izbu!': { en: 'Clean a room!', cz: 'Ukliď pokoj!', ru: 'Уберите номер!' },
  'Izby plné!': { en: 'Rooms full!', cz: 'Pokoje plné!', ru: 'Номера заняты!' },
  'PLNO!': { en: 'FULL!', cz: 'PLNO!', ru: 'ПОЛНО!' },
  'Chýba 🧻 zo Skladu!': { en: 'Missing 🧻 from Storage!', cz: 'Chybí 🧻 ze Skladu!', ru: 'Нужна 🧻 со склада!' },
  'Chýbajú 🧺 z Práčovne!': { en: 'Missing 🧺 from Laundry!', cz: 'Chybí 🧺 z Prádelny!', ru: 'Нужны 🧺 из прачечной!' },
  'Práčovňa perie...': { en: 'Laundry running...', cz: 'Prádelna pere...', ru: 'Стирка идет...' },
  '⏸️ VSTÚP ZNOVU': { en: '⏸️ RE-ENTER', cz: '⏸️ VSTUP ZNOVU', ru: '⏸️ ВОЙДИТЕ СНОВА' }
};

// Keep one dictionary shape throughout the app: source text -> language -> text.
[
  ['✨ Nová hra', '✨ New Game', '✨ Nová hra', '✨ Новая игра'],
  ['▶ Pokračovať v hre', '▶ Continue Game', '▶ Pokračovat ve hře', '▶ Продолжить игру'],
  ['👥 Vytvoriť Co-op miestnosť', '👥 Create Co-op Room', '👥 Vytvořit Co-op místnost', '👥 Создать комнату Co-op'],
  ['Manažér', 'Manager', 'Manažer', 'Менеджер'],
  ['Klasický oblek. Základná výbava.', 'Classic suit. Standard equipment.', 'Klasický oblek. Základní výbava.', 'Классический костюм. Базовое снаряжение.'],
  ['Šéfkuchár', 'Chef', 'Šéfkuchař', 'Шеф-повар'],
  ['+2 extra miesta na chrbte (jedlo, uteráky, odpad).', '+2 carrying slots (food, towels, trash).', '+2 místa na zádech (jídlo, ručníky, odpad).', '+2 места в инвентаре (еда, полотенца, мусор).'],
  ['Plavčík', 'Lifeguard', 'Plavčík', 'Спасатель'],
  ['+15 % rýchlosť pohybu po celom hoteli.', '+15% movement speed throughout the hotel.', '+15 % rychlost pohybu po celém hotelu.', '+15% к скорости передвижения по отелю.'],
  ['Horský vodca', 'Mountain Guide', 'Horský průvodce', 'Горный проводник'],
  ['+15 % rýchlosť a +1 miesto na chrbte.', '+15% speed and +1 carrying slot.', '+15 % rychlost a +1 místo na zádech.', '+15% к скорости и +1 место в инвентаре.'],
  ['Superhrdina', 'Superhero', 'Superhrdina', 'Супергерой'],
  ['Vyžaduje ⭐ 4.2 · +25 % rýchlosť a +1 miesto.', 'Requires ⭐ 4.2 · +25% speed and +1 slot.', 'Vyžaduje ⭐ 4.2 · +25 % rychlost a +1 místo.', 'Требуется ⭐ 4.2 · +25% к скорости и +1 место.'],
  ['Zlatý VIP Manažér', 'Golden VIP Manager', 'Zlatý VIP manažer', 'Золотой VIP-менеджер'],
  ['Vyžaduje ⭐ 4.7 · +22 % rýchlosť a +3 miesta.', 'Requires ⭐ 4.7 · +22% speed and +3 slots.', 'Vyžaduje ⭐ 4.7 · +22 % rychlost a +3 místa.', 'Требуется ⭐ 4.7 · +22% к скорости и +3 места.'],
  ['Kráľ čistoty', 'King of Clean', 'Král čistoty', 'Король чистоты'],
  ['Odmena za úspech Kráľ čistoty · +20 % rýchlosť a +4 miesta.', 'King of Clean reward · +20% speed and +4 slots.', 'Odměna za úspěch Král čistoty · +20 % rychlost a +4 místa.', 'Награда «Король чистоты» · +20% к скорости и +4 места.'],
  ['Kyber Manažér', 'Cyber Manager', 'Kyber manažer', 'Киберменеджер'],
  ['Odmena za úspech Prvý milión · +30 % rýchlosť a +3 miesta.', 'First Million reward · +30% speed and +3 slots.', 'Odměna za úspěch První milion · +30 % rychlost a +3 místa.', 'Награда «Первый миллион» · +30% к скорости и +3 места.'],
  ['Verejné Sprchy', 'Public Showers', 'Veřejné sprchy', 'Общественные душевые'],
  ['Reštaurácia & Kaviareň', 'Restaurant & Cafe', 'Restaurace & Kavárna', 'Ресторан и кафе'],
  ['Fitness & Posilňovňa', 'Fitness & Gym', 'Fitness & Posilovna', 'Фитнес и тренажёрный зал'],
  ['Súkromná Pláž & Bazén', 'Private Beach & Pool', 'Soukromá pláž & Bazén', 'Частный пляж и бассейн'],
  ['VIP Apartmán 4 (Vírivka)', 'VIP Suite 4 (Hot Tub)', 'VIP apartmán 4 (Vířivka)', 'VIP-апартаменты 4 (Джакузи)'],
  ['Sklad 2 (Rozšírenie)', 'Storage 2 (Expansion)', 'Sklad 2 (Rozšíření)', 'Склад 2 (Расширение)'],
  ['Sauna & Wellness', 'Sauna & Wellness', 'Sauna & Wellness', 'Сауна и спа'],
  ['Kráľovský Apartmán 8', 'Royal Suite 8', 'Královský apartmán 8', 'Королевские апартаменты 8'],
  ['Hotelové Kasíno', 'Hotel Casino', 'Hotelové kasino', 'Казино отеля'],
  ['Sky Lounge Bar', 'Sky Lounge Bar', 'Sky Lounge Bar', 'Небесный лаунж-бар'],
  ['Strešný Heliport & Limuzína', 'Rooftop Heliport & Limousine', 'Střešní heliport & Limuzína', 'Вертодром на крыше и лимузин'],
  ['Súkromné VIP apartmány', 'Private VIP Suites', 'Soukromé VIP apartmány', 'Частные VIP-апартаменты'],
  ['Mramorové Sprchy', 'Marble Showers', 'Mramorové sprchy', 'Мраморные душевые'],
  ['Kráľovský Bar', 'Royal Bar', 'Královský bar', 'Королевский бар'],
  ['VIP Fitness Klub', 'VIP Fitness Club', 'VIP fitness klub', 'VIP-фитнес-клуб'],
  ['Zlatý Bazén & Pláž', 'Golden Pool & Beach', 'Zlatý bazén & Pláž', 'Золотой бассейн и пляж'],
  ['Cisársky Apartmán 4', 'Imperial Suite 4', 'Císařský apartmán 4', 'Императорские апартаменты 4'],
  ['Kráľovské Kúpele', 'Royal Spa', 'Královské lázně', 'Королевский спа'],
  ['Diamantový Palác 8', 'Diamond Palace 8', 'Diamantový palác 8', 'Бриллиантовый дворец 8'],
  ['Kráľovské VIP Kino', 'Royal VIP Cinema', 'Královské VIP kino', 'Королевский VIP-кинотеатр'],
  ['Zlaté Kasíno Royale', 'Golden Casino Royale', 'Zlaté kasino Royale', 'Золотое казино «Рояль»'],
  ['Diamantový Sky Bar', 'Diamond Sky Bar', 'Diamantový Sky Bar', 'Бриллиантовый скай-бар'],
  ['Kráľovský Heliport', 'Royal Heliport', 'Královský heliport', 'Королевский вертодром'],
  ['VIP Parkovisko', 'VIP Parking', 'VIP parkoviště', 'VIP-парковка'],
  ['Zimná záhrada', 'Winter Garden', 'Zimní zahrada', 'Зимний сад'],
  ['Aquapark & Tobogany', 'Water Park & Slides', 'Aquapark & Tobogány', 'Аквапарк и горки'],
  ['Masážne centrum', 'Massage Center', 'Masážní centrum', 'Массажный центр'],
  ['Detský klub', 'Kids Club', 'Dětský klub', 'Детский клуб'],
  ['Bowling & Herňa', 'Bowling & Arcade', 'Bowling & Herna', 'Боулинг и игровой зал'],
  ['Kongresová & Svadobná sála', 'Conference & Wedding Hall', 'Kongresový & Svatební sál', 'Конференц-зал и свадебный зал'],
  ['Kaderníctvo & Suveníry', 'Salon & Souvenirs', 'Kadeřnictví & Suvenýry', 'Парикмахерская и сувениры'],
  ['Nočný klub', 'Nightclub', 'Noční klub', 'Ночной клуб'],
  ['Luxusná strešná reštaurácia', 'Luxury Rooftop Restaurant', 'Luxusní střešní restaurace', 'Роскошный ресторан на крыше'],
  ['Plazmové Sprchy', 'Plasma Showers', 'Plazmové sprchy', 'Плазменные душевые'],
  ['Kyber Bistro', 'Cyber Bistro', 'Kyber bistro', 'Кибербистро'],
  ['Antigravitačné Fitko', 'Antigravity Gym', 'Antigravitační fitko', 'Антигравитационный спортзал'],
  ['Neónová Lagúna', 'Neon Lagoon', 'Neonová laguna', 'Неоновая лагуна'],
  ['VIP Hologram Suita 4', 'VIP Hologram Suite 4', 'VIP hologram apartmá 4', 'VIP-голографические апартаменты 4'],
  ['Nano Sklad 2', 'Nano Storage 2', 'Nano sklad 2', 'Наносклад 2'],
  ['Kryo Sauna', 'Cryo Sauna', 'Kryo sauna', 'Криосауна'],
  ['Kvantový Apartmán 8', 'Quantum Suite 8', 'Kvantový apartmán 8', 'Квантовые апартаменты 8'],
  ['Holo 5D Kino', 'Holo 5D Cinema', 'Holo 5D kino', 'Голографический 5D-кинотеатр'],
  ['Kyber Kasíno', 'Cyber Casino', 'Kyber kasino', 'Киберказино'],
  ['Orbita Sky Bar', 'Orbit Sky Bar', 'Orbitální Sky Bar', 'Орбитальный скай-бар'],
  ['Dronový Heliport', 'Drone Heliport', 'Dronový heliport', 'Дроновый вертодром'],
  ['Púštne Sprchy', 'Desert Showers', 'Pouštní sprchy', 'Душевые в пустыне'],
  ['Safari Terasa & Grill', 'Safari Terrace & Grill', 'Safari terasa & Gril', 'Сафари-терраса и гриль'],
  ['Expedičné Fitko', 'Expedition Gym', 'Expediční fitko', 'Экспедиционный спортзал'],
  ['Oáza & Jazero', 'Oasis & Lake', 'Oáza & Jezero', 'Оазис и озеро'],
  ['VIP Safari Lodge 4', 'VIP Safari Lodge 4', 'VIP safari chata 4', 'VIP-сафари-лодж 4'],
  ['Expedičný Sklad 2', 'Expedition Storage 2', 'Expediční sklad 2', 'Экспедиционный склад 2'],
  ['Termálna Oáza', 'Thermal Oasis', 'Termální oáza', 'Термальный оазис'],
  ['Kráľovská Savana 8', 'Royal Savannah 8', 'Královská savana 8', 'Королевская саванна 8'],
  ['Kino pod Hviezdami', 'Cinema Under the Stars', 'Kino pod hvězdami', 'Кинотеатр под звёздами'],
  ['Savana Kasíno', 'Savannah Casino', 'Savana kasino', 'Казино саванны'],
  ['Sunset Savana Bar', 'Sunset Savannah Bar', 'Savana bar při západu slunce', 'Бар «Закат в саванне»'],
  ['Safari Heliport', 'Safari Heliport', 'Safari heliport', 'Сафари-вертодром'],
  ['Turista', 'Tourist', 'Turista', 'Турист'],
  ['Navštevuje rôzne atrakcie a zaujíma sa o zážitky.', 'Visits varied attractions and seeks experiences.', 'Navštěvuje různé atrakce a zajímá se o zážitky.', 'Посещает разные аттракционы и ищет впечатления.'],
  ['Podnikateľ', 'Business Guest', 'Podnikatel', 'Бизнесмен'],
  ['Uprednostňuje rýchly check-in, VIP izbu a kvalitné služby.', 'Prefers fast check-in, a VIP room and quality service.', 'Upřednostňuje rychlý check-in, VIP pokoj a kvalitní služby.', 'Предпочитает быстрое заселение, VIP-номер и качественный сервис.'],
  ['Športovec', 'Athlete', 'Sportovec', 'Спортсмен'],
  ['Preferuje fitness, bazén, sprchy a wellness.', 'Prefers the gym, pool, showers and spa.', 'Preferuje fitness, bazén, sprchy a wellness.', 'Предпочитает спортзал, бассейн, душевые и спа.'],
  ['Rodina', 'Family', 'Rodina', 'Семья'],
  ['Navštevuje bazén, aquapark, detský klub a reštauráciu.', 'Visits the pool, water park, kids club and restaurant.', 'Navštěvuje bazén, aquapark, dětský klub a restauraci.', 'Посещает бассейн, аквапарк, детский клуб и ресторан.'],
  ['Milionár', 'Millionaire', 'Milionář', 'Миллионер'],
  ['Má veľký rozpočet, ale vysoké nároky na kvalitu a servis.', 'Has a large budget but expects excellent quality and service.', 'Má velký rozpočet, ale vysoké nároky na kvalitu a servis.', 'Обладает большим бюджетом, но требователен к качеству и сервису.'],
  ['Nespokojný hosť', 'Grumpy Guest', 'Nespokojený host', 'Недовольный гость'],
  ['Má menšiu trpezlivosť a pri problémoch môže odísť.', 'Has less patience and may leave if problems occur.', 'Má méně trpělivosti a při problémech může odejít.', 'Менее терпелив и может уйти при возникновении проблем.'],
  ['Metropolitný biznis hotel s konferenciami, špičkovou dopravou a zberom kontaktov.', 'Metropolitan business hotel with conferences, rush-hour traffic and networking.', 'Městský byznys hotel s konferencemi, dopravními špičkami a sběrem kontaktů.', 'Городской бизнес-отель с конференциями, часами пик и деловыми контактами.'],
  ['Prímorský raj s prílivom a odlivom, surfovaním a nočnými Beach Parties za slnečné body.', 'Seaside paradise with tides, surfing and nightly beach parties for Sun Points.', 'Přímořský ráj s přílivem a odlivem, surfováním a nočními plážovými párty za sluneční body.', 'Морской рай с приливами, сёрфингом и ночными пляжными вечеринками за солнечные очки.'],
  ['Alpský rezort s tepelným okruhom, fínskymi saunami, lyžovaním a zásobovacím vrtuľníkom.', 'Alpine resort with heating, Finnish saunas, skiing and a supply helicopter.', 'Alpský rezort s tepelným okruhem, finskými saunami, lyžováním a zásobovacím vrtulníkem.', 'Альпийский курорт с отоплением, финскими саунами, лыжами и вертолётным снабжением.'],
  ['🔒 Odomkne sa Prestige-om na Horskom rezorte. Zlaté koberce, vírivky a kráľovské suity.', '🔒 Unlock with Prestige at the Mountain Resort. Golden carpets, hot tubs and royal suites.', '🔒 Odemkne se pomocí Prestige v horském rezortu. Zlaté koberce, vířivky a královská apartmá.', '🔒 Открывается престижем горного курорта. Золотые ковры, джакузи и королевские апартаменты.'],
  ['🔒 Odomkne sa Prestige-om na Kráľovskom paláci. Kyber-architektúra, robotika a reaktory.', '🔒 Unlock with Prestige at the Royal Palace. Cyber architecture, robotics and reactors.', '🔒 Odemkne se pomocí Prestige v královském paláci. Kyberarchitektura, robotika a reaktory.', '🔒 Открывается престижем королевского дворца. Киберархитектура, роботы и реакторы.'],
  ['🔒 Odomkne sa Prestige-om na Futuristickom ostrove. Exotická savana, divočina a expedície.', '🔒 Unlock with Prestige at the Futuristic Island. Exotic savannah, wildlife and expeditions.', '🔒 Odemkne se pomocí Prestige na futuristickém ostrově. Exotická savana, divočina a expedice.', '🔒 Открывается престижем футуристического острова. Саванна, дикая природа и экспедиции.'],
  ['Klasický štýl mapy', 'Classic Map Style', 'Klasický styl mapy', 'Классический стиль карты'],
  ['Pôvodné farby prislúchajúce zvolenému svetu.', 'Original colors for the selected world.', 'Původní barvy zvoleného světa.', 'Исходные цвета выбранного мира.'],
  ['Kráľovské zlato', 'Royal Gold', 'Královské zlato', 'Королевское золото'],
  ['Odmena za úspech Dokonalý hotel.', 'Perfect Hotel achievement reward.', 'Odměna za úspěch Dokonalý hotel.', 'Награда за достижение «Идеальный отель».'],
  ['Neónový tyrkys', 'Neon Turquoise', 'Neonový tyrkys', 'Неоновая бирюза'],
  ['Odmena za úspech Prvý milión.', 'First Million achievement reward.', 'Odměna za úspěch První milion.', 'Награда за достижение «Первый миллион».'],
  ['Smaragdový luxus', 'Emerald Luxury', 'Smaragdový luxus', 'Изумрудная роскошь'],
  ['Odmena za úspech Manažér roka.', 'Manager of the Year achievement reward.', 'Odměna za úspěch Manažer roku.', 'Награда за достижение «Менеджер года».'],
  ['Rozbehnutý biznis', 'Business Is Booming', 'Rozjetý byznys', 'Успешный бизнес'],
  ['Zarob celkovo $10 000.', 'Earn $10,000 in total.', 'Vydělej celkem $10 000.', 'Заработайте всего $10 000.'],
  ['Prvý milión', 'First Million', 'První milion', 'Первый миллион'],
  ['Zarob celkovo $1 000 000. Odomyká oblek Kyber Manažér & tému Neónový tyrkys!', 'Earn $1,000,000 in total. Unlocks Cyber Manager and Neon Turquoise!', 'Vydělej celkem $1 000 000. Odemyká oblek Kyber manažer a motiv Neonový tyrkys!', 'Заработайте всего $1 000 000. Открывает костюм «Киберменеджер» и тему «Неоновая бирюза»!'],
  ['Dokonalý hotel', 'Perfect Hotel', 'Dokonalý hotel', 'Идеальный отель'],
  ['Dosiahni hodnotenie hotela ⭐ 4.9. Odomyká tému Kráľovské zlato!', 'Reach hotel rating ⭐ 4.9. Unlocks Royal Gold!', 'Dosáhni hodnocení hotelu ⭐ 4.9. Odemyká motiv Královské zlato!', 'Достигните рейтинга ⭐ 4.9. Открывает тему «Королевское золото»!'],
  ['Uprac aspoň 100 izieb/WC/spŕch. Odomyká oblek Kráľ čistoty!', 'Clean at least 100 rooms/toilets/showers. Unlocks King of Clean!', 'Ukliď alespoň 100 pokojů/WC/sprch. Odemyká oblek Král čistoty!', 'Уберите не менее 100 номеров/туалетов/душевых. Открывает костюм «Король чистоты»!'],
  ['VIP expert', 'VIP Expert', 'VIP expert', 'VIP-эксперт'],
  ['Doruč aspoň 50 kufrov hostí.', 'Deliver at least 50 guest bags.', 'Doruč alespoň 50 kufrů hostů.', 'Доставьте не менее 50 чемоданов гостей.'],
  ['Manažér roka', 'Manager of the Year', 'Manažer roku', 'Менеджер года'],
  ['Ubytuj aspoň 100 hostí. Odomyká tému Smaragdový luxus!', 'Check in at least 100 guests. Unlocks Emerald Luxury!', 'Ubytuj alespoň 100 hostů. Odemyká motiv Smaragdový luxus!', 'Заселите не менее 100 гостей. Открывает тему «Изумрудная роскошь»!'],
  ['Hotelové impérium', 'Hotel Empire', 'Hotelové impérium', 'Отельная империя'],
  ['Odomkni aspoň 4 hotelové svety.', 'Unlock at least 4 hotel worlds.', 'Odemkni alespoň 4 hotelové světy.', 'Откройте не менее 4 миров отелей.'],
  ['Tímová práca', 'Teamwork', 'Týmová práce', 'Командная работа'],
  ['Dokonči aspoň 3 spoločné Co-op úlohy.', 'Complete at least 3 shared Co-op tasks.', 'Dokonči alespoň 3 společné Co-op úkoly.', 'Выполните не менее 3 совместных заданий Co-op.'],
  ['Zlatá ruka', 'Golden Touch', 'Zlatá ruka', 'Золотые руки'],
  ['+8 % zisk za úroveň', '+8% profit per level', '+8 % zisk za úroveň', '+8% к прибыли за уровень'],
  ['Štartovný kapitál', 'Starting Capital', 'Startovní kapitál', 'Стартовый капитал'],
  ['+1 500 $ na štarte po prestige za úroveň', '+$1,500 after Prestige per level', '+1 500 $ na startu po Prestige za úroveň', '+$1 500 на старте после престижа за уровень'],
  ['Lacnejší stavitelia', 'Cheaper Builders', 'Levnější stavitelé', 'Экономные строители'],
  ['-4 % ceny stavieb za úroveň', '-4% building costs per level', '-4 % ceny staveb za úroveň', '-4% к стоимости построек за уровень'],
  ['Zľava na izby', 'Room Discount', 'Sleva na pokoje', 'Скидка на номера'],
  ['-5 % ceny vylepšení izieb za úroveň', '-5% room upgrade costs per level', '-5 % ceny vylepšení pokojů za úroveň', '-5% к стоимости улучшений номеров за уровень'],
  ['Úsporný hotel', 'Efficient Hotel', 'Úsporný hotel', 'Экономный отель'],
  ['-8 % prevádzkové náklady za úroveň', '-8% operating costs per level', '-8 % provozní náklady za úroveň', '-8% к эксплуатационным расходам за уровень'],
  ['Majster udalostí', 'Event Master', 'Mistr událostí', 'Мастер событий'],
  ['+15 % odmeny za udalosti za úroveň', '+15% event rewards per level', '+15 % odměny za události za úroveň', '+15% к наградам за события за уровень'],
  ['Hotelový magnát', 'Hotel Tycoon', 'Hotelový magnát', 'Отельный магнат'],
  ['+25 % zisk navyše', '+25% additional profit', '+25 % zisk navíc', '+25% к прибыли'],
  ['Rýchle nohy', 'Quick Feet', 'Rychlé nohy', 'Быстрые ноги'],
  ['+6 % rýchlosť pohybu botov za úroveň', '+6% staff movement speed per level', '+6 % rychlost pohybu botů za úroveň', '+6% к скорости передвижения работников за уровень'],
  ['Pracovná morálka', 'Work Ethic', 'Pracovní morálka', 'Трудовая этика'],
  ['+8 % rýchlosť práce botov za úroveň', '+8% staff work speed per level', '+8 % rychlost práce botů za úroveň', '+8% к скорости работы персонала за уровень'],
  ['Lacný nábor', 'Affordable Hiring', 'Levný nábor', 'Недорогой найм'],
  ['-10 % cena náboru za úroveň', '-10% hiring cost per level', '-10 % cena náboru za úroveň', '-10% к стоимости найма за уровень'],
  ['Štartovný personál', 'Starting Staff', 'Startovní personál', 'Стартовый персонал'],
  ['Po prestige začínaš s: 1. recepčný, 2. + upratovačka, 3. + poslíček', 'After Prestige: 1. receptionist, 2. + maid, 3. + bellhop', 'Po Prestige začínáš s: 1. recepční, 2. + uklízečka, 3. + poslíček', 'После престижа: 1. администратор, 2. + горничная, 3. + носильщик'],
  ['Väčší tím', 'Bigger Team', 'Větší tým', 'Большая команда'],
  ['1. +1 miesto pre upratovačku, 2. +1 miesto pre poslíčka', '1. +1 maid slot, 2. +1 bellhop slot', '1. +1 místo pro uklízečku, 2. +1 místo pro poslíčka', '1. +1 место для горничной, 2. +1 место для носильщика'],
  ['Rýchla regenerácia', 'Fast Recovery', 'Rychlá regenerace', 'Быстрое восстановление'],
  ['+20 % rýchlejší oddych zamestnancov za úroveň', '+20% faster staff recovery per level', '+20 % rychlejší odpočinek zaměstnanců za úroveň', '+20% к скорости отдыха персонала за уровень'],
  ['Rýchle skúsenosti', 'Fast Learning', 'Rychlé zkušenosti', 'Быстрое обучение'],
  ['+25 % XP pre zamestnancov za úroveň', '+25% staff XP per level', '+25 % XP pro zaměstnance za úroveň', '+25% к опыту персонала за уровень'],
  ['Armáda botov', 'Staff Army', 'Armáda botů', 'Армия работников'],
  ['+15 % rýchlosť pohybu a práce všetkých botov', '+15% movement and work speed for all staff', '+15 % rychlost pohybu a práce všech botů', '+15% к скорости передвижения и работы всего персонала'],
  ['Rýchle topánky', 'Fast Shoes', 'Rychlé boty', 'Быстрая обувь'],
  ['+4 % rýchlosť hráča za úroveň', '+4% player speed per level', '+4 % rychlost hráče za úroveň', '+4% к скорости игрока за уровень'],
  ['Väčšie ruky', 'Bigger Hands', 'Větší ruce', 'Большие руки'],
  ['+1 nosnosť inventára za úroveň', '+1 inventory capacity per level', '+1 nosnost inventáře za úroveň', '+1 к вместимости инвентаря за уровень'],
  ['Silný magnet', 'Strong Magnet', 'Silný magnet', 'Сильный магнит'],
  ['+12 dosah magnetu za úroveň', '+12 magnet range per level', '+12 dosah magnetu za úroveň', '+12 к радиусу магнита за уровень'],
  ['Zručný manažér', 'Skilled Manager', 'Zručný manažer', 'Умелый менеджер'],
  ['+12 % rýchlosť upratovania a opráv za úroveň', '+12% cleaning and repair speed per level', '+12 % rychlost úklidu a oprav za úroveň', '+12% к скорости уборки и ремонта за уровень'],
  ['Šarm & Pohostinnosť', 'Charm & Hospitality', 'Šarm & Pohostinnost', 'Обаяние и гостеприимство'],
  ['+4 počiatočná spokojnosť hostí za úroveň', '+4 initial guest satisfaction per level', '+4 počáteční spokojenost hostů za úroveň', '+4 к начальной удовлетворённости гостей за уровень'],
  ['Legenda hotela', 'Hotel Legend', 'Legenda hotelu', 'Легенда отеля'],
  ['+10 % rýchlosť a +3 nosnosť', '+10% speed and +3 carrying capacity', '+10 % rychlost a +3 nosnost', '+10% к скорости и +3 к вместимости'],
  ['Hotelová sieť', 'Hotel Network', 'Hotelová síť', 'Сеть отелей'],
  ['+5 % výnos z riadených pobočiek za úroveň', '+5% managed branch income per level', '+5 % výnos z řízených poboček za úroveň', '+5% к доходу управляемых филиалов за уровень'],
  ['Recepčný', 'Receptionist', 'Recepční', 'Администратор'],
  ['Upratovačka', 'Maid', 'Uklízečka', 'Горничная'],
  ['Poslíček', 'Bellhop', 'Poslíček', 'Носильщик'],
  ['Plavčík', 'Lifeguard', 'Plavčík', 'Спасатель'],
  ['Obsluha atrakcií', 'Attraction Attendant', 'Obsluha atrakcí', 'Работник аттракционов'],
  ['Čašník & Barman', 'Waiter & Bartender', 'Číšník & Barman', 'Официант и бармен'],
  ['Bezpečnosť', 'Security', 'Ostraha', 'Охрана'],
  ['Obsluha kina', 'Cinema Attendant', 'Obsluha kina', 'Работник кинотеатра'],
  ['Obsluha Lounge', 'Lounge Attendant', 'Obsluha Lounge', 'Работник лаунжа'],
  ['Obsluha Heliportu', 'Heliport Attendant', 'Obsluha heliportu', 'Работник вертодрома'],
  ['Technik', 'Technician', 'Technik', 'Техник'],
  ['Hostiteľ Východného krídla', 'East Wing Host', 'Hostitel východního křídla', 'Хозяин восточного крыла'],
  ['Vedúci prevádzky', 'Operations Manager', 'Vedoucí provozu', 'Управляющий'],
  ['Zdravotník', 'Medic', 'Zdravotník', 'Медик'],
  ['⚖️ Univerzál', '⚖️ All-Rounder', '⚖️ Univerzál', '⚖️ Универсал'],
  ['Vyvážený hráč bez obmedzení', 'Balanced player without restrictions', 'Vyvážený hráč bez omezení', 'Сбалансированный игрок без ограничений'],
  ['🛎️ Recepcia & Stavby', '🛎️ Reception & Construction', '🛎️ Recepce & Stavby', '🛎️ Ресепшн и стройка'],
  ['+18 % rýchlejší check-in, stavby a opravy', '+18% faster check-in, construction and repairs', '+18 % rychlejší check-in, stavby a opravy', '+18% к скорости заселения, строительства и ремонта'],
  ['🧹 Logistika & Servis', '🧹 Logistics & Service', '🧹 Logistika & Servis', '🧹 Логистика и сервис'],
  ['+18 % rýchlejšie upratovanie, práčovňa a recyklácia', '+18% faster cleaning, laundry and recycling', '+18 % rychlejší úklid, prádelna a recyklace', '+18% к скорости уборки, стирки и переработки'],
  ['🏛️ Centrála hotelov', '🏛️ Hotel HQ', '🏛️ Centrála hotelů', '🏛️ Штаб-квартира отелей'],
  ['Hotelové pobočky', 'Hotel Branches', 'Hotelové pobočky', 'Филиалы отелей'],
  ['Odomknuté svety: {count}', 'Unlocked worlds: {count}', 'Odemčené světy: {count}', 'Открытые миры: {count}'],
  ['🔒 Zamknuté', '🔒 Locked', '🔒 Zamčeno', '🔒 Закрыто'],
  ['Príjem / hodinu', 'Income / hour', 'Příjem / hodinu', 'Доход / час'],
  ['Synergie medzi svetmi', 'World Synergies', 'Synergie mezi světy', 'Синергии между мирами'],
  ['Hotelová výstava', 'Hotel Expo', 'Hotelová výstava', 'Выставка отелей'],
  ['Hotelové noviny', 'Hotel News', 'Hotelové noviny', 'Новости отелей'],
  ['🏆 Expo reward +${amount}', '🏆 Expo reward +${amount}', '🏆 Odměna výstavy +${amount}', '🏆 Награда выставки +${amount}'],
  ['Co-op pobočky', 'Co-op Branches', 'Co-op pobočky', 'Совместные филиалы'],
  ['Presunúť zásobu', 'Transfer Resource', 'Přesunout zásobu', 'Перевести ресурс'],
  ['Priblížiť', 'Zoom In', 'Přiblížit', 'Приблизить'],
  ['Oddialiť', 'Zoom Out', 'Oddálit', 'Отдалить'],
  ['Prepnúť rolu v Co-ope', 'Switch Co-op Role', 'Přepnout roli v Co-opu', 'Сменить роль Co-op'],
  ['🤝 K partnerovi', '🤝 To Partner', '🤝 K partnerovi', '🤝 К напарнику'],
  ['Vyprázdniť inventár', 'Empty Inventory', 'Vyprázdnit inventář', 'Очистить инвентарь'],
  ['Šprint', 'Sprint', 'Sprint', 'Спринт'],
  ['Označiť miesto partnerovi', 'Ping Location for Partner', 'Označit místo partnerovi', 'Отметить место напарнику'],
  ['Rýchle správy', 'Quick Messages', 'Rychlé zprávy', 'Быстрые сообщения'],
  ['Sem sa vygeneruje alebo sem vlož kód zálohy...', 'Generate or paste a backup code here...', 'Sem se vygeneruje nebo sem vlož kód zálohy...', 'Здесь появится код резервной копии или вставьте его сюда...'],
  ['Nesiem kufor Izba {room}', 'Delivering luggage to Room {room}', 'Nesu kufr do pokoje {room}', 'Несу багаж в номер {room}'],
  ['${current}/min | Ø ${average}/m', '${current}/min | avg. ${average}/m', '${current}/min | průměr ${average}/m', '${current}/мин | ср. ${average}/мин'],
  ['{fps} FPS | {errors} err', '{fps} FPS | {errors} errors', '{fps} FPS | {errors} chyb', '{fps} FPS | {errors} ошибок'],
  ['⚡ {speed}x', '⚡ {speed}x', '⚡ {speed}×', '⚡ {speed}×'],
  ['Stav: Svet={world}, Peniaze=${money}, Rating={rating}, Stavby={built}/{total}, Izby={rooms}', 'Status: World={world}, Cash=${money}, Rating={rating}, Buildings={built}/{total}, Rooms={rooms}', 'Stav: Svět={world}, Peníze=${money}, Hodnocení={rating}, Budovy={built}/{total}, Pokoje={rooms}', 'Состояние: Мир={world}, Деньги=${money}, Рейтинг={rating}, Постройки={built}/{total}, Номера={rooms}'],
  ['⚡ ELEKTRINA OPRAVENÁ! +${amount}', '⚡ POWER RESTORED! +${amount}', '⚡ ELEKTŘINA OPRAVENA! +${amount}', '⚡ ЭЛЕКТРИЧЕСТВО ВОССТАНОВЛЕНО! +${amount}'],
  ['⭐ Úroveň {level}!', '⭐ Level {level}!', '⭐ Úroveň {level}!', '⭐ Уровень {level}!'],
  ['🤖 DEBUG & EKONOMIKA', '🤖 DEBUG & ECONOMY', '🤖 DEBUG & EKONOMIKA', '🤖 ОТЛАДКА И ЭКОНОМИКА'],
  ['Svet {world} | Stavby: {built}/{total} | Izby: {rooms}', 'World {world} | Buildings: {built}/{total} | Rooms: {rooms}', 'Svět {world} | Budovy: {built}/{total} | Pokoje: {rooms}', 'Мир {world} | Постройки: {built}/{total} | Номера: {rooms}'],
  ['✅ Denná výzva splnená', '✅ Daily challenge completed', '✅ Denní výzva splněna', '✅ Ежедневное испытание выполнено'],
  ['🌟 Denná výzva: {challenge} ({current}/{target})', '🌟 Daily challenge: {challenge} ({current}/{target})', '🌟 Denní výzva: {challenge} ({current}/{target})', '🌟 Ежедневное испытание: {challenge} ({current}/{target})'],
  ['„{best}! {returnText}“', '“{best}! {returnText}”', '„{best}! {returnText}“', '«{best}! {returnText}»'],
  ['„Odišiel som predčasne – {reason}.“', '“I left early – {reason}.”', '„Odešel jsem předčasně – {reason}.“', '«Я уехал раньше — {reason}.»'],
  ['„Celkom fajn pobyt, {best}, ale {worst}.“', '“A decent stay, {best}, but {worst}.”', '„Celkem fajn pobyt, {best}, ale {worst}.“', '«Неплохой отдых, {best}, но {worst}.»'],
  ['„Som sklamaný – {worst}.“', '“I am disappointed – {worst}.”', '„Jsem zklamaný – {worst}.“', '«Я разочарован — {worst}.»'],
  ['Určite sa vrátim.', "I'll definitely be back.", 'Určitě se vrátím.', 'Обязательно вернусь.'],
  ['Rád sa sem opäť vraciam.', 'I love coming back here.', 'Rád se sem vracím.', 'С радостью возвращаюсь сюда.'],
  ['čistota v hoteli bola perfektná', 'the hotel was spotless', 'čistota v hotelu byla perfektní', 'в отеле было безупречно чисто'],
  ['Čistota v hoteli bola perfektná', 'The hotel was spotless', 'Čistota v hotelu byla perfektní', 'В отеле было безупречно чисто'],
  ['izba bola veľmi pohodlná', 'the room was very comfortable', 'pokoj byl velmi pohodlný', 'номер был очень удобным'],
  ['Izba bola veľmi pohodlná', 'The room was very comfortable', 'Pokoj byl velmi pohodlný', 'Номер был очень удобным'],
  ['personál bol bleskový', 'the staff was lightning fast', 'personál byl bleskový', 'персонал работал молниеносно'],
  ['Personál bol bleskový', 'The staff was lightning fast', 'Personál byl bleskový', 'Персонал работал молниеносно'],
  ['atrakcie boli skvelé', 'the attractions were great', 'atrakce byly skvělé', 'аттракционы были отличными'],
  ['Atrakcie boli skvelé', 'The attractions were great', 'Atrakce byly skvělé', 'Аттракционы были отличными'],
  ['pomer ceny a kvality super', 'the value for money was great', 'poměr ceny a kvality byl skvělý', 'соотношение цены и качества было отличным'],
  ['Pomer ceny a kvality super', 'The value for money was great', 'Poměr ceny a kvality byl skvělý', 'Соотношение цены и качества было отличным'],
  ['čistota by potrebovala zlepšiť', 'cleanliness could be improved', 'čistota by potřebovala zlepšit', 'чистота требует улучшения'],
  ['izba pôsobila trochu skromne', 'the room felt a little basic', 'pokoj působil trochu skromně', 'номер показался немного скромным'],
  ['čakanie na obsluhu trvalo pridlho', 'the wait for service was too long', 'čekání na obsluhu trvalo příliš dlouho', 'обслуживания пришлось ждать слишком долго'],
  ['chýbali mi moje obľúbené atrakcie', 'my favorite attractions were missing', 'chyběly mi moje oblíbené atrakce', 'не хватало любимых аттракционов'],
  ['ceny mohli byť priaznivejšie', 'prices could be lower', 'ceny mohly být příznivější', 'цены могли бы быть ниже']
].forEach(([key, en, cz, ru]) => { TRANSLATIONS[key] = { en, cz, ru }; });

// Numbered room families share the same naming pattern in each language.
[
  ['Izba', 'Room', 'Pokoj', 'Номер'],
  ['Zlatá Izba', 'Golden Room', 'Zlatý pokoj', 'Золотой номер'],
  ['Kapsula', 'Capsule', 'Kapsle', 'Капсула'],
  ['Safari Stan', 'Safari Tent', 'Safari stan', 'Сафари-палатка']
].forEach(([key, en, cz, ru]) => {
  for(const n of [2, 3, 5, 6, 7]){
    TRANSLATIONS[key + ' ' + n] = { en: en + ' ' + n, cz: cz + ' ' + n, ru: ru + ' ' + n };
  }
});

// Version keys avoid duplicating the long original changelog paragraphs.
const CHANGELOG_TRANSLATIONS = {
  'v4.0.9': [
    'Rooms now use their actual bed capacity: standard rooms gain a second bed at level 2, while VIP suites start with two; guests have separate beds and rooms are cleaned after the final checkout.',
    'Pokoje nyní využívají skutečnou kapacitu lůžek: běžné pokoje získají druhé lůžko na úrovni 2, VIP apartmá mají dvě už od začátku; každý host má vlastní lůžko a pokoj se uklízí až po posledním odchodu.',
    'Номера теперь используют реальное количество кроватей: обычные номера получают вторую кровать на 2-м уровне, а VIP-люксы изначально имеют две; гости занимают отдельные кровати, уборка начинается после выезда последнего гостя.'
  ],
  'v4.0.7': [
    'Fixed empty menu-preview saves, PeerJS signaling recovery and room-code collisions; room codes now use eight digits, the host controls Prestige, and Player 2 can only clear their own inventory. Added four chapters to every world and compacted the mobile HUD.',
    'Opravené ukládání prázdného náhledu menu, obnovení signalizace PeerJS a kolize kódů; kódy mají osm číslic, Prestige řídí hostitel a hráč 2 maže jen vlastní inventář. Doplněny čtyři kapitoly do každého světa a zmenšen mobilní HUD.',
    'Исправлены сохранения пустого меню, восстановление сигнализации PeerJS и конфликты кодов; коды теперь из восьми цифр, престиж запускает хост, а игрок 2 очищает только свой инвентарь. В каждом мире теперь четыре главы, мобильный HUD стал компактнее.'
  ],
  'v4.0.6': [
    'Players, guests, and staff are now layered Canvas drawings with role- and world-specific uniforms; every built structure gets a consistent 2.5D frame and biome materials, without character PNGs.',
    'Hráči, hosté a personál jsou vrstvené kresby Canvasu s uniformami podle role a světa; všechny postavené budovy mají jednotné 2.5D rámy a materiály biomu, bez PNG postav.',
    'Игроки, гости и персонал теперь рисуются слоями Canvas с формой по роли и миру; все здания получили единые 2.5D-рамки и материалы биомов, без PNG-персонажей.'
  ],
  'v4.0.5': [
    'Beds are now layered Canvas drawings instead of inserted PNGs; occupied rooms animate the cover; players breathe, bounce, kick up dust, and collected coins fly to the money counter.',
    'Postele jsou nyní vrstvené kresby Canvasu místo vložených PNG; obsazené pokoje animují přikrývku; hráči dýchají, poskakují, zvedají prach a mince letí k počítadlu peněz.',
    'Кровати теперь рисуются слоями Canvas вместо вставленных PNG; в занятых номерах движется покрывало; игроки дышат, подпрыгивают, поднимают пыль, а монеты летят к счётчику денег.'
  ],
  'v4.0.4': [
    'Illustrated player and bed sprites now match all six worlds; tasks and live events can be hidden independently; Co-op synchronizes finance totals and prices in every snapshot.',
    'Ilustrované sprity hráčů a postelí odpovídají všem šesti světům; úkoly a probíhající události lze skrýt samostatně; Co-op synchronizuje finance a ceny v každém snímku.',
    'Иллюстрированные спрайты игроков и кроватей для всех шести миров; задания и текущие события можно скрывать отдельно; Co-op синхронизирует финансы и цены в каждом состоянии.'
  ],
  'v4.0.3': [
    'Unified the exact palettes for all six worlds; themed buildings, rooms, beds, reception and characters; fixed check-in and luggage prompts so they appear for the player at reception; added visual and Co-op audits.',
    'Sjednocené palety všech šesti světů; tematické budovy, pokoje, postele, recepce a postavy; opravené zobrazení check-inu a zavazadel hráči u recepce; doplněné vizuální a Co-op audity.',
    'Единые палитры всех шести миров; тематические здания, номера, кровати, стойка регистрации и персонажи; исправлены подсказки заселения и багажа для игрока у стойки; добавлены визуальные и Co-op проверки.'
  ],
  'v4.0.2': [
    'Separated Solo and Co-op saves with explicit Continue and Delete actions; added a hiring tutorial, daily-task calendar, clearer chapters and smoother Co-op player movement.',
    'Oddělená sólo a Co-op uložená hra s volbou pokračovat a mazat; náborový tutoriál, kalendář denních úkolů, přehlednější kapitoly a plynulejší pohyb hráčů v Co-opu.',
    'Раздельные сохранения соло и Co-op с явными действиями продолжения и удаления; обучение найму, календарь заданий, понятные главы и более плавное движение в Co-op.'
  ],
  'v3.12.0': [
    'PR 4: Worlds 1–3 (City, Beach, Mountains): unique hotel layouts with 18–22 buildings, dynamic room and service positions, four chapters with milestones and a final exam per world, city rush hours, beach tides and parties, mountain heating and frost, and unique resources: Contacts, Sun Points and Energy.',
    'PR 4: Světy 1–3 (Město, Pláž, Hory): unikátní rozložení hotelů s 18–22 stavbami, dynamické souřadnice pokojů a služeb, čtyři kapitoly s milníky a závěrečnou zkouškou pro každý svět, městské špičky, příliv a párty na pláži, horské vytápění a mráz a unikátní suroviny: Kontakty, Sluneční body a Energie.',
    'PR 4: Миры 1–3 (Город, Пляж, Горы): уникальные планировки с 18–22 постройками, динамические координаты номеров и служб, четыре главы с этапами и экзаменом для каждого мира, городские часы пик, приливы и пляжные вечеринки, горное отопление и мороз и уникальные ресурсы: Контакты, Солнечные очки и Энергия.'
  ],
  'v3.11.0': [
    'Major economy and gameplay update: scaled task, Co-op, VIP, RUSH and event rewards; power, water and fire repairs are recorded as expenses; upgrades stop after one star until re-entry; hygiene streaks, an alternative parking exit, rating trends, varied guest appearances and new East Wing staff AI.',
    'Velká ekonomická a herní aktualizace: škálované odměny úkolů, Co-opu, VIP, RUSH a událostí; opravy elektřiny, vody a požáru se zapisují do výdajů; vylepšení se zastaví po jedné hvězdě až do opětovného vstupu; hygienické série, alternativní východ z parkoviště, trend hodnocení, rozmanitější hosté a nový AI personál východního křídla.',
    'Большое обновление экономики и игры: масштабируемые награды за задания, Co-op, VIP, RUSH и события; ремонт электричества, воды и пожаров учитывается в расходах; улучшение останавливается после одной звезды до повторного входа; серии чистоты, выход через парковку, тренд рейтинга, разнообразные гости и новый ИИ персонала восточного крыла.'
  ],
  'v3.10.0': [
    'New mobile HUD menu with Basic, Management and General sections. Main controls collapse into one menu button without changing the desktop HUD.',
    'Nové mobilní HUD menu se sekcemi Základní, Management a Obecné. Hlavní ovládání je sbalené do jednoho tlačítka bez změny desktopového HUD.',
    'Новое мобильное меню HUD с разделами «Основное», «Управление» и «Общее». Основное управление собрано под одной кнопкой без изменения HUD компьютера.'
  ],
  'v3.9.9': [
    'Extended Evening Hotel Rush to 60 seconds with three measurable goals for guests, cleaning and luggage, streak rewards, a completion bonus and clear HUD progress.',
    'Evening Hotel Rush prodloužen na 60 sekund se třemi měřitelnými cíli pro hosty, úklid a kufry, odměnami za série, bonusem za splnění a přehledným průběhem v HUD.',
    'Evening Hotel Rush продлён до 60 секунд: три измеримые цели для гостей, уборки и багажа, награды за серии, бонус за выполнение и понятный прогресс в HUD.'
  ],
  'v3.9.8': [
    'New luggage-sorting minigame at reception: correct room assignment, a time limit, streak rewards and success statistics.',
    'Nová minihra třídění zavazadel u recepce: správné přiřazení kufru k pokoji, časový limit, odměny za série a statistiky úspěšnosti.',
    'Новая мини-игра сортировки багажа на ресепшне: выбор правильного номера, ограничение времени, награды за серии и статистика успеха.'
  ],
  'v3.9.7': [
    'New reception check-in minigame: choose the right room for each guest profile, earn streak rewards, track successes and synchronize choices in Co-op.',
    'Nová check-in minihra u recepce: výběr správného pokoje podle profilu hosta, odměny za série, statistiky úspěchů a synchronizace voleb v Co-opu.',
    'Новая мини-игра заселения: выбор номера по профилю гостя, награды за серии, статистика успехов и синхронизация выбора в Co-op.'
  ],
  'v3.9.6': [
    'Refined Co-op reconnection, expanded mobile controls and Playwright mobile HUD tests, more stable repeated-connection handling and bounded retry attempts.',
    'Zpřesněné opětovné připojení Co-opu, rozšířené mobilní ovládání a Playwright testy mobilního HUD, stabilnější opakovaná spojení a omezený počet pokusů.',
    'Улучшено переподключение Co-op, расширено мобильное управление и тесты HUD Playwright, стабилизированы повторные подключения и ограничено число попыток.'
  ],
  'v3.9.5': [
    'Smoother Co-op with ping display, staff AI task overview, rewarded daily challenges, clearer finances with ratios and automatic backups with restore.',
    'Plynulejší Co-op se zobrazením pingu, přehled úkolů AI personálu, denní výzvy s odměnami, přehlednější finance s poměrovými ukazateli a automatické zálohy s obnovou.',
    'Более плавный Co-op с отображением пинга, обзор заданий ИИ персонала, ежедневные испытания с наградами, финансовые коэффициенты и автоматические резервные копии с восстановлением.'
  ],
  'v3.9.4': [
    'Checked all 13 staff AI roles, fixed waiter table cleaning and trash collection outside assigned zones, added staff behavior tests and reduced Co-op synchronization congestion.',
    'Prověřeno všech 13 rolí AI personálu, opraven úklid stolů číšníkem a sběr odpadu mimo přiřazené zóny, doplněny testy chování a sníženo zahlcení synchronizace Co-opu.',
    'Проверены все 13 ролей ИИ персонала, исправлены уборка столов официантом и сбор мусора вне назначенных зон, добавлены тесты поведения и снижена нагрузка синхронизации Co-op.'
  ],
  'v3.9.3': [
    'Fixed events, Prestige skills, ratings and service pricing. Added EN/CZ/RU localization for messages, reviews, guest types and buildings. Expanded the world to 2440 px wide.',
    'Opravy událostí, schopností Prestige, hodnocení a cen služeb. Doplněna lokalizace hlášek, recenzí, typů hostů a budov do EN/CZ/RU. Herní svět rozšířen na šířku 2440 px.',
    'Исправлены события, навыки престижа, рейтинг и цены услуг. Добавлены переводы сообщений, отзывов, типов гостей и зданий на EN/CZ/RU. Ширина мира увеличена до 2440 пикселей.'
  ],
  'v3.9.2': [
    'New features and fixes: thieves return money when caught and losses are recorded as expenses; partner direction arrow, quick reception return (🏠), attraction level visuals (2/3), five-task streak with chest and Prestige point, staff activity icons, VIP arrivals from parking, corrected overlapping parking cash and scaled bank limits in other worlds.',
    'Nové funkce a opravy: zloděj vrací peníze při chycení a ztráty se zapisují do výdajů; šipka k partnerovi, rychlý návrat na recepci (🏠), odlišení úrovní atrakcí (2/3), série pěti úkolů s truhlou a bodem Prestige, ikony činností personálu, VIP příjezdy z parkoviště, opravené překrývání peněz a škálované limity banky ostatních světů.',
    'Новые функции и исправления: вор возвращает деньги при поимке, потери учитываются в расходах; стрелка к напарнику, возврат на ресепшн (🏠), отображение уровней аттракционов (2/3), серия из пяти заданий с сундуком и очком престижа, значки действий персонала, VIP с парковки, исправлено наложение денег и масштабированы лимиты банков других миров.'
  ],
  'v3.9.1': [
    'Improvements and fixes: working SK/EN/CZ/RU language switch, real VIP cars bringing wealthy guests, East Wing building interiors and floor arrows, music and effects volume controls, clearer Co-op role-change messages and pulsing waiting-request bubbles.',
    'Vylepšení a opravy: funkční přepínač SK/EN/CZ/RU, skutečná VIP auta s bohatými hosty, interiéry východního křídla a šipky na podlaze, ovládání hlasitosti hudby a efektů, jasnější hlášky změn Co-op rolí a pulzující bubliny přání čekajících hostů.',
    'Улучшения и исправления: переключение SK/EN/CZ/RU, VIP-машины с богатыми гостями, интерьеры восточного крыла и стрелки на полу, громкость музыки и эффектов, понятные сообщения о смене ролей Co-op и пульсирующие пожелания ожидающих гостей.'
  ],
  'v3.9.0': [
    'Critical fixes: new-version loading through the Service Worker, working reception/service Co-op roles, audio on the first click, guest request bubbles (🍸, 🍽️, 🚿), reward unlocking and late-game economy balance.',
    'Kritické opravy: načítání nových verzí přes Service Worker, funkční Co-op role recepce/servis, zvuk při prvním kliknutí, bubliny přání hostů (🍸, 🍽️, 🚿), odemykání odměn a vyvážení ekonomiky v pozdní fázi hry.',
    'Критические исправления: загрузка новых версий через Service Worker, роли ресепшна и сервиса Co-op, звук по первому нажатию, пожелания гостей (🍸, 🍽️, 🚿), открытие наград и баланс поздней экономики.'
  ],
  'v3.8.1': [
    'Fixes and rebalancing: Player 2 can claim Co-op rewards, shared Co-op tasks work, building prices are rebalanced, and the East Wing and VIP parking are functional.',
    'Opravy a vyvážení: hráč 2 může přebírat odměny v Co-opu, společné úkoly fungují, ceny staveb jsou vyvážené a východní křídlo i VIP parkoviště jsou funkční.',
    'Исправления и баланс: второй игрок получает награды Co-op, совместные задания работают, цены построек сбалансированы, восточное крыло и VIP-парковка работают.'
  ],
  'v3.8.0': [
    'Complete Edition: East Wing map expansion (+11 buildings), two new worlds, hotel achievements and Co-op roles.',
    'Complete Edition: rozšíření mapy o východní křídlo (+11 staveb), dva nové světy, hotelové úspěchy a Co-op role.',
    'Complete Edition: расширение карты восточным крылом (+11 построек), два новых мира, достижения отеля и роли Co-op.'
  ]
};
CHANGELOG.forEach(item => {
  const values = CHANGELOG_TRANSLATIONS[item.ver];
  if(values){
    const [en, cz, ru] = values;
    TRANSLATIONS[item.notes] = { en, cz, ru };
  }
});

const PR6_TRANSLATIONS = [
  ['Klávesové skratky','Keyboard shortcuts','Klávesové zkratky','Горячие клавиши'],
  ['Vyber pole a stlač kláves. Pohyb a Escape sú rezervované.','Select a field and press a key. Movement and Escape are reserved.','Vyber pole a stiskni klávesu. Pohyb a Escape jsou rezervované.','Выберите поле и нажмите клавишу. Движение и Escape зарезервированы.'],
  ['Zobrazenie HUD-u','HUD display','Zobrazení HUDu','Отображение HUD'],
  ['Skryť úlohy','Hide tasks','Skrýt úkoly','Скрыть задания'],
  ['Zobraziť úlohy','Show tasks','Zobrazit úkoly','Показать задания'],
  ['Skryť udalosti','Hide events','Skrýt události','Скрыть события'],
  ['Zobraziť udalosti','Show events','Zobrazit události','Показать события'],
  ['📜 Novinky v4.0.8', '📜 What’s new v4.0.8', '📜 Novinky v4.0.8', '📜 Что нового v4.0.8'],
  ['📜 Novinky '+APP_VERSION, '📜 What’s new '+APP_VERSION, '📜 Novinky '+APP_VERSION, '📜 Что нового '+APP_VERSION],
  ['Živá mapa hotela. Pohyb: WASD alebo šípky. Klávesové skratky: H heatmapa, P pohľadnica, C vysoký kontrast, M ponuka.', 'Live hotel map. Move with WASD or arrow keys. Shortcuts: H heatmap, P postcard, C high contrast, M menu.', 'Živá mapa hotelu. Pohyb: WASD nebo šipky. Zkratky: H tepelná mapa, P pohlednice, C vysoký kontrast, M nabídka.', 'Живая карта отеля. Движение: WASD или стрелки. Клавиши: H тепловая карта, P открытка, C контраст, M меню.'],
  ['Vizuálne oživený 2.5D canvas, ambientné zvuky svetov, tri sloty uloženia, ovládanie gamepadom a klávesnicou, heatmapa, pohľadnica a vylepšená prístupnosť.', 'Juiced-up 2.5D canvas, world ambience, three save slots, gamepad and keyboard controls, heatmap, postcard export and improved accessibility.', 'Oživený 2.5D canvas, ambientní zvuky světů, tři sloty uložení, ovládání gamepadem a klávesnicí, heatmapa, pohlednice a lepší přístupnost.', 'Обновлённый 2.5D canvas, атмосферные звуки миров, три слота сохранений, управление геймпадом и клавиатурой, тепловая карта, открытка и улучшенная доступность.'],
  ['Opravené zameranie kamery v mestskom tutoriáli a rozšíriteľná kapacita personálu podľa dokončených budov.', 'Fixed city tutorial camera focus and added staff capacity as the hotel grows.', 'Opravené zaměření kamery v městském tutoriálu a rozšiřitelná kapacita personálu podle dokončených budov.', 'Исправлен фокус камеры в городском обучении и увеличена вместимость персонала по мере роста отеля.'],
  ['Slot uloženia', 'Save slot', 'Slot uložení', 'Слот сохранения'],
  ['Slot uloženia 1', 'Save slot 1', 'Slot uložení 1', 'Слот сохранения 1'],
  ['Slot uloženia 2', 'Save slot 2', 'Slot uložení 2', 'Слот сохранения 2'],
  ['Slot uloženia 3', 'Save slot 3', 'Slot uložení 3', 'Слот сохранения 3'],
  ['Slot {slot}: uložený hotel · {world}', 'Slot {slot}: saved hotel · {world}', 'Slot {slot}: uložený hotel · {world}', 'Слот {slot}: отель сохранён · {world}'],
  ['Slot {slot}: prázdny · nová hra', 'Slot {slot}: empty · new game', 'Slot {slot}: prázdný · nová hra', 'Слот {slot}: пусто · новая игра'],
  ['Heatmapa', 'Heatmap', 'Tepelná mapa', 'Тепловая карта'],
  ['Stiahnuť pohľadnicu', 'Download postcard', 'Stáhnout pohlednici', 'Скачать открытку'],
  ['Vysoký kontrast', 'High contrast', 'Vysoký kontrast', 'Высокая контрастность'],
  ['Pohľadnicu sa nepodarilo uložiť', 'Could not save postcard', 'Pohlednici se nepodařilo uložit', 'Не удалось сохранить открытку'],
  ['Obsadené', 'Occupied', 'Obsazeno', 'Занято'],
  ['Voľné', 'Available', 'Volné', 'Свободно'],
  ['Mesto', 'City', 'Město', 'Город'],
  ['Pláž', 'Beach', 'Pláž', 'Пляж'],
  ['Hory', 'Mountains', 'Hory', 'Горы'],
  ['Palác', 'Palace', 'Palác', 'Дворец'],
  ['Ostrov', 'Island', 'Ostrov', 'Остров'],
  ['Safari', 'Safari', 'Safari', 'Сафари'],
  ['Hotelový reťazec 4.0', 'Hotel Chain 4.0', 'Hotelový řetězec 4.0', 'Сеть отелей 4.0'],
  ['📜 Novinky v3.14.0', '📜 What’s new v3.14.0', '📜 Novinky v3.14.0', '📜 Что нового v3.14.0'],
  ['Ekonomika 4.0, dynamické ceny, tutoriál mesta, denné výzvy, rozšírený debug a reprodukovateľný balančný report.', 'Economy 4.0, dynamic prices, city tutorial, daily challenges, extended debug and reproducible balance report.', 'Ekonomika 4.0, dynamické ceny, tutoriál města, denní výzvy, rozšířený debug a reprodukovatelný balanční report.', 'Экономика 4.0, динамические цены, обучение в городе, ежедневные испытания, расширенная отладка и воспроизводимый отчёт о балансе.'],
  ['Rušný deň', 'Busy day', 'Rušný den', 'Оживлённый день'],
  ['Úsporný deň', 'Efficient day', 'Úsporný den', 'Экономный день'],
  ['Pokojný deň', 'Quiet day', 'Klidný den', 'Спокойный день'],
  ['Tutoriál', 'Tutorial', 'Tutoriál', 'Обучение'],
  ['Tutoriál {step}/4', 'Tutorial {step}/4', 'Tutoriál {step}/4', 'Обучение {step}/4'],
  ['Postav prvú budovu na vyznačenej podložke.', 'Build your first building on the marked pad.', 'Postav první budovu na vyznačené podložce.', 'Постройте первое здание на отмеченной площадке.'],
  ['Najmi prvého zamestnanca v správe personálu.', 'Hire your first employee in Staff Management.', 'Najmi prvního zaměstnance ve správě personálu.', 'Наймите первого сотрудника в управлении персоналом.'],
  ['Splň a prevezmi prvú kapitolu mesta.', 'Complete and claim the first city chapter.', 'Splň a vyzvedni první kapitolu města.', 'Завершите первую главу города и получите награду.'],
  ['Otvor Centrálu hotelov a pozri si pobočky.', 'Open Hotel HQ and explore the branches.', 'Otevři Centrálu hotelů a prohlédni si pobočky.', 'Откройте штаб-квартиру отелей и посмотрите филиалы.'],
  ['Ukázať stavbu', 'Show building', 'Ukázat stavbu', 'Показать стройку'],
  ['Otvoriť personál', 'Open staff', 'Otevřít personál', 'Открыть персонал'],
  ['Ukázať kapitolu', 'Show chapter', 'Ukázat kapitolu', 'Показать главу'],
  ['Otvoriť Centrálu', 'Open HQ', 'Otevřít Centrálu', 'Открыть штаб'],
  ['Preskočiť tutoriál', 'Skip tutorial', 'Přeskočit tutoriál', 'Пропустить обучение'],
  ['Debug zásahy sa ukladajú. Nepoužívaj ich v ostrom postupe.', 'Debug changes are saved. Do not use them in your real progress.', 'Debug zásahy se ukládají. Nepoužívej je v ostrém postupu.', 'Отладочные изменения сохраняются. Не используйте их в основном прохождении.'],
  ['Množstvo', 'Amount', 'Množství', 'Количество'],
  ['Prepnúť pobočku', 'Switch branch', 'Přepnout pobočku', 'Сменить филиал'],
  ['Pridať peniaze', 'Add money', 'Přidat peníze', 'Добавить деньги'],
  ['Pridať všetkých 6 surovín', 'Add all 6 resources', 'Přidat všech 6 surovin', 'Добавить все 6 ресурсов'],
  ['Preskočiť deň', 'Skip day', 'Přeskočit den', 'Пропустить день'],
  ['Prepnúť počasie', 'Cycle weather', 'Přepnout počasí', 'Сменить погоду'],
  ['Prepnúť príliv', 'Toggle tide', 'Přepnout příliv', 'Переключить прилив'],
  ['Vyvolať udalosť', 'Trigger event', 'Vyvolat událost', 'Вызвать событие'],
  ['Dokončiť kapitolu', 'Complete chapter', 'Dokončit kapitolu', 'Завершить главу'],
  ['Debug akcia vykonaná.', 'Debug action applied.', 'Debug akce provedena.', 'Отладочное действие выполнено.'],
  ['Akcia nie je dostupná.', 'Action unavailable.', 'Akce není dostupná.', 'Действие недоступно.'],
  ['Výpadok elektriny', 'Power outage', 'Výpadek elektřiny', 'Отключение электричества'],
  ['Porucha vody', 'Water fault', 'Porucha vody', 'Неисправность водоснабжения'],
  ['Požiar', 'Fire', 'Požár', 'Пожар'],
  ['Búrka', 'Storm', 'Bouřka', 'Буря'],
  ['Trh: sezóna {season} · počasie {weather} · dopyt {demand}', 'Market: season {season} · weather {weather} · demand {demand}', 'Trh: sezóna {season} · počasí {weather} · poptávka {demand}', 'Рынок: сезон {season} · погода {weather} · спрос {demand}'],
  ['Prevádzkový výsledok bez odmien', 'Operating result excluding rewards', 'Provozní výsledek bez odměn', 'Операционный результат без наград'],
  ['Investície a nábor', 'Investment and hiring', 'Investice a nábor', 'Инвестиции и найм'],
  ['{modifier} · Odmena: {amount} {resource}', '{modifier} · Reward: {amount} {resource}', '{modifier} · Odměna: {amount} {resource}', '{modifier} · Награда: {amount} {resource}'],
  ['Ubytuj hostí', 'Check in guests', 'Ubytuj hosty', 'Заселите гостей'],
  ['Uprac miestnosti', 'Clean rooms', 'Ukliď místnosti', 'Уберите помещения'],
  ['Zrecykluj odpad', 'Recycle trash', 'Zrecykluj odpad', 'Переработайте мусор'],
  ['Doruč batožinu', 'Deliver luggage', 'Doruč zavazadla', 'Доставьте багаж'],
  ['Zarob peniaze', 'Earn money', 'Vydělej peníze', 'Заработайте деньги']
];
PR6_TRANSLATIONS.forEach(([key, en, cz, ru]) => { TRANSLATIONS[key] = { en, cz, ru }; });

function t(key, vars = {}){
  if(!key) return '';
  let text = key;
  if(TRANSLATIONS[key] && TRANSLATIONS[key][currentLang]) {
    text = TRANSLATIONS[key][currentLang];
  }
  for(const k in vars){
    text = text.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
  }
  return text;
}

function setLanguage(lang){
  if(!['sk', 'en', 'cz', 'ru'].includes(lang)) return;
  currentLang = lang;
  try { localStorage.setItem('hotel_tycoon_lang', lang); } catch(_) {}
  updateStaticHtmlTranslations();
  if(typeof updateHudVisibilityButtons === 'function') updateHudVisibilityButtons();
  if(typeof syncAudioUi === 'function') syncAudioUi();
  if(typeof renderWorldModal === 'function' && document.body.classList.contains('modal-world')) renderWorldModal();
  if(typeof renderStaffModal === 'function' && document.body.classList.contains('modal-staff')) renderStaffModal();
  if(typeof renderFinanceModal === 'function' && document.body.classList.contains('modal-finance')) renderFinanceModal();
  if(typeof renderAchModal === 'function' && document.body.classList.contains('modal-ach')) renderAchModal();
  if(typeof renderUpgradesList === 'function') renderUpgradesList();
  if(typeof renderDailyCalendar === 'function' && document.body.classList.contains('modal-daily-calendar')) renderDailyCalendar();
  document.querySelectorAll('.modal-sticky-close').forEach(button=>{
    button.setAttribute('aria-label',t('Zavrieť'));
    button.title=t('Zavrieť');
  });
  if(typeof refreshSaveButton === 'function')refreshSaveButton();
  if(typeof refreshCoopSaveButton === 'function')refreshCoopSaveButton();
}

function cycleLanguage(){
  const order = ['sk', 'en', 'cz', 'ru'];
  const next = order[(order.indexOf(currentLang) + 1) % order.length];
  setLanguage(next);
}

function updateStaticHtmlTranslations(){
  const btn = $('lang-toggle-btn');
  if(btn){
    const cfg = LANG_CONFIG[currentLang];
    btn.textContent = `${cfg.flag} ${currentLang.toUpperCase()}`;
  }
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    el.textContent = t(k);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const k = el.getAttribute('data-i18n-title');
    el.title = t(k);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach(el=>{
    el.setAttribute('aria-label',t(el.getAttribute('data-i18n-aria-label')));
  });
  document.querySelectorAll('button[aria-label]').forEach(button=>{
    const key=button.getAttribute('data-i18n-aria-label')||button.getAttribute('data-i18n-title')||button.getAttribute('data-i18n')||button.querySelector('[data-i18n]')?.getAttribute('data-i18n');
    if(key)button.setAttribute('aria-label',t(key));
    else if(button.dataset.generatedAriaLabel==='true'){
      const title=button.getAttribute('data-i18n-title')?t(button.getAttribute('data-i18n-title')):button.getAttribute('title');
      if(title)button.setAttribute('aria-label',title);
    }
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const k = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(k);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const langBtn = $('lang-toggle-btn');
  if(langBtn) langBtn.onclick = cycleLanguage;
  updateStaticHtmlTranslations();
});