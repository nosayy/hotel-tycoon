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
  'Financie & Ceny': { en: 'Finances & Pricing', cz: 'Finance & Ceny', ru: 'Финансы и цены' },
  'Úspechy & Farby': { en: 'Achievements & Themes', cz: 'Úspěchy & Barvy', ru: 'Достижения' },
  'Štatistiky': { en: 'Statistics', cz: 'Statistiky', ru: 'Статистика' },
  'Recenzie': { en: 'Reviews', cz: 'Recenze', ru: 'Отзывы' },
  'Výber hotela': { en: 'Hotel Select', cz: 'Výběr hotelu', ru: 'Выбор отеля' },
  'Šatník': { en: 'Wardrobe', cz: 'Šatna', ru: 'Гардероб' },
  'Zvuk': { en: 'Audio', cz: 'Zvuk', ru: 'Звук' },
  'Hlavné menu': { en: 'Main Menu', cz: 'Hlavní menu', ru: 'Главное меню' },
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
  if(typeof syncAudioUi === 'function') syncAudioUi();
  if(typeof renderWorldModal === 'function' && document.body.classList.contains('modal-world')) renderWorldModal();
  if(typeof renderStaffModal === 'function' && document.body.classList.contains('modal-staff')) renderStaffModal();
  if(typeof renderFinanceModal === 'function' && document.body.classList.contains('modal-finance')) renderFinanceModal();
  if(typeof renderAchModal === 'function' && document.body.classList.contains('modal-ach')) renderAchModal();
  if(typeof renderUpgradesList === 'function') renderUpgradesList();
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