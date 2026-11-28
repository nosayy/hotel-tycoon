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
