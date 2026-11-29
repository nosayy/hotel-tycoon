// ==========================================
// JAZYKOVÁ LOKALIZÁCIA (SK, EN, CZ, RU)
// ==========================================

const LANGUAGES = {
  sk: { name: "Slovenčina", flag: "🇸🇰", label: "SK" },
  en: { name: "English", flag: "🇬🇧", label: "EN" },
  cz: { name: "Čeština", flag: "🇨🇿", label: "CZ" },
  ru: { name: "Русский", flag: "🇷🇺", label: "RU" }
};

let currentLang = localStorage.getItem('hotel_tycoon_lang') || 'sk';
if (!LANGUAGES[currentLang]) currentLang = 'sk';

// Hlavná prekladová funkcia (ak kľúč nenájde, vráti pôvodný slovenský text)
function t(key, vars = {}) {
  let str = key;
  if (currentLang !== 'sk' && TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) {
    str = TRANSLATIONS[currentLang][key];
  }
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, v);
  }
  return str;
}

// Zmena jazyka a aktualizácia obrazovky
function setLanguage(lang) {
  if (!LANGUAGES[lang]) return;
  currentLang = lang;
  localStorage.setItem('hotel_tycoon_lang', lang);
  applyStaticTranslations();
  if (typeof updateUI === 'function') updateUI();
  if (typeof renderMenu === 'function') renderMenu();
}

// Prepnutie na ďalší jazyk v poradí (pre tlačidlo)
function cycleLanguage() {
  const keys = Object.keys(LANGUAGES);
  const nextIndex = (keys.indexOf(currentLang) + 1) % keys.length;
  setLanguage(keys[nextIndex]);
}

// Automatický preklad statických HTML prvkov s atribútom data-i18n
function applyStaticTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.title = t(key);
  });
  const langBtn = document.getElementById('lang-toggle-btn');
  if (langBtn) {
    const info = LANGUAGES[currentLang];
    langBtn.innerHTML = `${info.flag} ${info.label}`;
  }
}

const TRANSLATIONS = {
  en: {
    // Hlavné menu a tlačidlá
    "Hotel Tycoon 2.5D Co-op": "Hotel Tycoon 2.5D Co-op",
    "✨ Nová hra": "✨ New Game",
    "▶ Pokračovať": "▶ Continue",
    "▶ Pokračovať v hre": "▶ Continue Game",
    "🚀 Spustiť hru": "🚀 Start Game",
    "👥 Vytvoriť Co-op (Host)": "👥 Create Co-op (Host)",
    "🔗 Pripojiť sa": "🔗 Join",
    "🚪 Odpojiť Co-op": "🚪 Disconnect Co-op",
    "🔄 Znova": "🔄 Retry",
    "📋 Skopírovať kód": "📋 Copy Code",
    "Kód": "Code",
    "💾 Záloha / Prenos": "💾 Backup / Transfer",
    "Jazyk": "Language",

    // Horný panel a navigácia
    "🏢 Kancelária vylepšení": "🏢 Upgrade Office",
    "Vylepšenia": "Upgrades",
    "Štatistiky": "Statistics",
    "Recenzie": "Reviews",
    "🌍 Výber hotela": "🌍 Hotel Selection",
    "Šatník": "Wardrobe",
    "Menu": "Menu",
    "🤝 K partnerovi": "🤝 To Partner",
    "Zostatok": "Balance",
    "Hodnotenie": "Rating",
    "Hostia": "Guests",
    "Izby": "Rooms",
    "Príjem": "Income",
    "Zavrieť": "Close",
    "Kúpiť": "Buy",
    "Vylepšiť": "Upgrade",
    "Max": "Max",
    "Odomknúť": "Unlock",
    "Zamknuté": "Locked",
    "Aktívne": "Active",
    "Vybrať": "Select",

    // Izby a vybavenie hotela
    "Recepcia": "Reception",
    "Izba": "Room",
    "Štandardná izba": "Standard Room",
    "Luxusná izba": "Deluxe Room",
    "Prezidentský apartmán": "Presidential Suite",
    "Reštaurácia": "Restaurant",
    "Kuchyňa": "Kitchen",
    "Bazén": "Swimming Pool",
    "Wellness": "Wellness & Spa",
    "Sauna": "Sauna",
    "Fitness": "Fitness Center",
    "Bar": "Bar",
    "Lobby bar": "Lobby Bar",
    "Práčovňa": "Laundry",
    "Sklad": "Storage",
    "Kancelária": "Office",
    "Parkovisko": "Parking",
    "Záhrada": "Garden",
    "Terasa": "Terrace",
    "Kasíno": "Casino",
    "Kino": "Cinema",
    "Výťah": "Elevator",

    // Úlohy a stavy hostí
    "Ubytovať hosťa": "Check in guest",
    "Upratať izbu": "Clean room",
    "Priniesť jedlo": "Serve food",
    "Priniesť nápoj": "Serve drink",
    "Opraviť poruchu": "Fix breakdown",
    "Doplniť zásoby": "Restock supplies",
    "Zobrať peniaze": "Collect money",
    "Čaká na recepcii": "Waiting at reception",
    "Špinavá izba": "Dirty room",
    "Obsadená": "Occupied",
    "Voľná": "Vacant",
    "Pripravená": "Ready",
    "Spokojný": "Happy",
    "Nespokojný": "Unhappy",

    // Vylepšenia a personál
    "Rýchlosť pohybu": "Movement Speed",
    "Kapacita nosenia": "Carry Capacity",
    "Rýchlosť upratovania": "Cleaning Speed",
    "Vyššie ceny izieb": "Higher Room Prices",
    "Chyžná": "Maid",
    "Recepčný": "Receptionist",
    "Kuchár": "Chef",
    "Čašník": "Waiter",
    "Údržbár": "Handyman",
    "Najať zamestnanca": "Hire Staff",

    // Svety / Hotely
    "Mestský hotel": "City Hotel",
    "Plážový rezort": "Beach Resort",
    "Horská chata": "Mountain Lodge",
    "Luxusný mrakodrap": "Luxury Skyscraper",

    // Systémové hlášky a záloha
    "Naozaj chceš začať novú hru? Súčasný postup sa vymaže!": "Do you really want to start a new game? Current progress will be erased!",
    "Kód bol skopírovaný!": "Code copied!",
    "Pripájam sa...": "Connecting...",
    "Pripojené!": "Connected!",
    "Spojenie prerušené": "Connection lost",
    "Exportovať zálohu": "Export Backup",
    "Importovať zálohu": "Import Backup",
    "Hra uložená": "Game saved",
    "Neplatný kód zálohy": "Invalid backup code",
    "Záloha úspešne načítaná!": "Backup loaded successfully!",

    // Rýchle správy v Co-ope
    "Ahoj!": "Hello!",
    "Poď sem!": "Come here!",
    "Pomôž mi s izbami": "Help me with the rooms",
    "Skvelá práca!": "Great job!",
    "Idem nakúpiť vylepšenia": "Going to buy upgrades"
  },
  cz: {
    // Hlavné menu a tlačidlá
    "Hotel Tycoon 2.5D Co-op": "Hotel Tycoon 2.5D Co-op",
    "✨ Nová hra": "✨ Nová hra",
    "▶ Pokračovať": "▶ Pokračovat",
    "▶ Pokračovať v hre": "▶ Pokračovat ve hře",
    "🚀 Spustiť hru": "🚀 Spustit hru",
    "👥 Vytvoriť Co-op (Host)": "👥 Vytvořit Co-op (Host)",
    "🔗 Pripojiť sa": "🔗 Připojit se",
    "🚪 Odpojiť Co-op": "🚪 Odpojit Co-op",
    "🔄 Znova": "🔄 Znovu",
    "📋 Skopírovať kód": "📋 Zkopírovat kód",
    "Kód": "Kód",
    "💾 Záloha / Prenos": "💾 Záloha / Přenos",
    "Jazyk": "Jazyk",

    // Horný panel a navigácia
    "🏢 Kancelária vylepšení": "🏢 Kancelář vylepšení",
    "Vylepšenia": "Vylepšení",
    "Štatistiky": "Statistiky",
    "Recenzie": "Recenze",
    "🌍 Výber hotela": "🌍 Výběr hotelu",
    "Šatník": "Šatník",
    "Menu": "Menu",
    "🤝 K partnerovi": "🤝 K partnerovi",
    "Zostatok": "Zůstatek",
    "Hodnotenie": "Hodnocení",
    "Hostia": "Hosté",
    "Izby": "Pokoje",
    "Príjem": "Příjem",
    "Zavrieť": "Zavřít",
    "Kúpiť": "Koupit",
    "Vylepšiť": "Vylepšit",
    "Max": "Max",
    "Odomknúť": "Odemknout",
    "Zamknuté": "Zamčeno",
    "Aktívne": "Aktivní",
    "Vybrať": "Vybrat",

    // Izby a vybavenie hotela
    "Recepcia": "Recepce",
    "Izba": "Pokoj",
    "Štandardná izba": "Standardní pokoj",
    "Luxusná izba": "Luxusní pokoj",
    "Prezidentský apartmán": "Prezidentské apartmá",
    "Reštaurácia": "Restaurace",
    "Kuchyňa": "Kuchyně",
    "Bazén": "Bazén",
    "Wellness": "Wellness",
    "Sauna": "Sauna",
    "Fitness": "Fitness",
    "Bar": "Bar",
    "Lobby bar": "Lobby bar",
    "Práčovňa": "Prádelna",
    "Sklad": "Sklad",
    "Kancelária": "Kancelář",
    "Parkovisko": "Parkoviště",
    "Záhrada": "Zahrada",
    "Terasa": "Terasa",
    "Kasíno": "Kasino",
    "Kino": "Kino",
    "Výťah": "Výtah",

    // Úlohy a stavy hostí
    "Ubytovať hosťa": "Ubytovat hosta",
    "Upratať izbu": "Uklidit pokoj",
    "Priniesť jedlo": "Přinést jídlo",
    "Priniesť nápoj": "Přinést nápoj",
    "Opraviť poruchu": "Opravit poruchu",
    "Doplniť zásoby": "Doplnit zásoby",
    "Zobrať peniaze": "Sebrat peníze",
    "Čaká na recepcii": "Čeká na recepci",
    "Špinavá izba": "Špinavý pokoj",
    "Obsadená": "Obsazeno",
    "Voľná": "Volno",
    "Pripravená": "Připraveno",
    "Spokojný": "Spokojený",
    "Nespokojný": "Nespokojený",

    // Vylepšenia a personál
    "Rýchlosť pohybu": "Rychlost pohybu",
    "Kapacita nosenia": "Kapacita nošení",
    "Rýchlosť upratovania": "Rychlost úklidu",
    "Vyššie ceny izieb": "Vyšší ceny pokojů",
    "Chyžná": "Pokojská",
    "Recepčný": "Recepční",
    "Kuchár": "Kuchař",
    "Čašník": "Číšník",
    "Údržbár": "Údržbář",
    "Najať zamestnanca": "Najmout zaměstnance",

    // Svety / Hotely
    "Mestský hotel": "Městský hotel",
    "Plážový rezort": "Plážový resort",
    "Horská chata": "Horská chata",
    "Luxusný mrakodrap": "Luxusní mrakodrap",

    // Systémové hlášky a záloha
    "Naozaj chceš začať novú hru? Súčasný postup sa vymaže!": "Opravdu chceš začít novou hru? Současný postup se vymaže!",
    "Kód bol skopírovaný!": "Kód byl zkopírován!",
    "Pripájam sa...": "Připojuji se...",
    "Pripojené!": "Připojeno!",
    "Spojenie prerušené": "Spojení přerušeno",
    "Exportovať zálohu": "Exportovat zálohu",
    "Importovať zálohu": "Importovat zálohu",
    "Hra uložená": "Hra uložena",
    "Neplatný kód zálohy": "Neplatný kód zálohy",
    "Záloha úspešne načítaná!": "Záloha úspěšně načtena!",

    // Rýchle správy v Co-ope
    "Ahoj!": "Ahoj!",
    "Poď sem!": "Pojď sem!",
    "Pomôž mi s izbami": "Pomoz mi s pokoji",
    "Skvelá práca!": "Skvělá práce!",
    "Idem nakúpiť vylepšenia": "Jdu nakoupit vylepšení"
  },

  ru: {
    // Hlavné menu a tlačidlá
    "Hotel Tycoon 2.5D Co-op": "Hotel Tycoon 2.5D Co-op",
    "✨ Nová hra": "✨ Новая игра",
    "▶ Pokračovať": "▶ Продолжить",
    "▶ Pokračovať v hre": "▶ Продолжить игру",
    "🚀 Spustiť hru": "🚀 Начать игру",
    "👥 Vytvoriť Co-op (Host)": "👥 Создать Co-op (Хост)",
    "🔗 Pripojiť sa": "🔗 Присоединиться",
    "🚪 Odpojiť Co-op": "🚪 Отключить Co-op",
    "🔄 Znova": "🔄 Повторить",
    "📋 Skopírovať kód": "📋 Скопировать код",
    "Kód": "Код",
    "💾 Záloha / Prenos": "💾 Резервная копия",
    "Jazyk": "Язык",

    // Horný panel a navigácia
    "🏢 Kancelária vylepšení": "🏢 Офис улучшений",
    "Vylepšenia": "Улучшения",
    "Štatistiky": "Статистика",
    "Recenzie": "Отзывы",
    "🌍 Výber hotela": "🌍 Выбор отеля",
    "Šatník": "Гардероб",
    "Menu": "Меню",
    "🤝 K partnerovi": "🤝 К партнеру",
    "Zostatok": "Баланс",
    "Hodnotenie": "Рейтинг",
    "Hostia": "Гости",
    "Izby": "Номера",
    "Príjem": "Доход",
    "Zavrieť": "Закрыть",
    "Kúpiť": "Купить",
    "Vylepšiť": "Улучшить",
    "Max": "Макс",
    "Odomknúť": "Открыть",
    "Zamknuté": "Закрыто",
    "Aktívne": "Активно",
    "Vybrať": "Выбрать",

    // Izby a vybavenie hotela
    "Recepcia": "Ресепшн",
    "Izba": "Номер",
    "Štandardná izba": "Стандартный номер",
    "Luxusná izba": "Люкс",
    "Prezidentský apartmán": "Президентский люкс",
    "Reštaurácia": "Ресторан",
    "Kuchyňa": "Кухня",
    "Bazén": "Бассейн",
    "Wellness": "Спа-центр",
    "Sauna": "Сауна",
    "Fitness": "Фитнес",
    "Bar": "Бар",
    "Lobby bar": "Лобби-бар",
    "Práčovňa": "Прачечная",
    "Sklad": "Склад",
    "Kancelária": "Офис",
    "Parkovisko": "Парковка",
    "Záhrada": "Сад",
    "Terasa": "Терраса",
    "Kasíno": "Казино",
    "Kino": "Кинотеатр",
    "Výťah": "Лифт",

    // Úlohy a stavy hostí
    "Ubytovať hosťa": "Заселить гостя",
    "Upratať izbu": "Убрать номер",
    "Priniesť jedlo": "Принести еду",
    "Priniesť nápoj": "Принести напиток",
    "Opraviť poruchu": "Починить поломку",
    "Doplniť zásoby": "Пополнить запасы",
    "Zobrať peniaze": "Забрать деньги",
    "Čaká na recepcii": "Ждет на ресепшене",
    "Špinavá izba": "Грязный номер",
    "Obsadená": "Занято",
    "Voľná": "Свободно",
    "Pripravená": "Готово",
    "Spokojný": "Доволен",
    "Nespokojný": "Недоволен",

    // Vylepšenia a personál
    "Rýchlosť pohybu": "Скорость движения",
    "Kapacita nosenia": "Вместимость",
    "Rýchlosť upratovania": "Скорость уборки",
    "Vyššie ceny izieb": "Выше цены номеров",
    "Chyžná": "Горничная",
    "Recepčný": "Администратор",
    "Kuchár": "Повар",
    "Čašník": "Официант",
    "Údržbár": "Мастер",
    "Najať zamestnanca": "Нанять сотрудника",

    // Svety / Hotely
    "Mestský hotel": "Городской отель",
    "Plážový rezort": "Пляжный курорт",
    "Horská chata": "Горное шале",
    "Luxusný mrakodrap": "Роскошный небоскреб",

    // Systémové hlášky a záloha
    "Naozaj chceš začať novú hru? Súčasný postup sa vymaže!": "Вы действительно хотите начать новую игру? Текущий прогресс будет удален!",
    "Kód bol skopírovaný!": "Код скопирован!",
    "Pripájam sa...": "Подключение...",
    "Pripojené!": "Подключено!",
    "Spojenie prerušené": "Соединение прервано",
    "Exportovať zálohu": "Экспорт сохранения",
    "Importovať zálohu": "Импорт сохранения",
    "Hra uložená": "Игра сохранена",
    "Neplatný kód zálohy": "Неверный код сохранения",
    "Záloha úspešne načítaná!": "Сохранение успешно загружено!",

    // Rýchle správy v Co-ope
    "Ahoj!": "Привет!",
    "Poď sem!": "Иди сюда!",
    "Pomôž mi s izbami": "Помоги с номерами",
    "Skvelá práca!": "Отличная работа!",
    "Idem nakúpiť vylepšenia": "Иду покупать улучшения"
  }
};

document.addEventListener('DOMContentLoaded', () => {
  applyStaticTranslations();
});

