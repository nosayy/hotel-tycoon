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
if(!LANGUAGES[currentLang]) currentLang = 'sk';

function t(key, vars = {}){
  let str = key;
  if(currentLang !== 'sk' && TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]){
    str = TRANSLATIONS[currentLang][key];
  }
  for(const [k, v] of Object.entries(vars)){
    str = str.replaceAll(`{${k}}`, v);
  }
  return str;
}

function setLanguage(lang){
  if(!LANGUAGES[lang]) return;
  currentLang = lang;
  localStorage.setItem('hotel_tycoon_lang', lang);
  applyStaticTranslations();
  if(typeof upUI === 'function') upUI();
}

function cycleLanguage(){
  const keys = Object.keys(LANGUAGES);
  const nextIndex = (keys.indexOf(currentLang) + 1) % keys.length;
  setLanguage(keys[nextIndex]);
}

function applyStaticTranslations(){
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if(key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if(key) el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if(key) el.title = t(key);
  });
  const langBtn = document.getElementById('lang-toggle-btn');
  if(langBtn){
    const info = LANGUAGES[currentLang];
    langBtn.textContent = `${info.flag} ${info.label}`;
  }
}

const TRANSLATIONS = {
  en: {
    "▶ Pokračovať v hre": "▶ Continue Game",
    "✨ Nová hra": "✨ New Game",
    "SPOLOČNÉ HRANIE (CO-OP)": "CO-OP MULTIPLAYER",
    "👥 Vytvoriť Co-op miestnosť": "👥 Create Co-op Room",
    "Kód": "Code",
    "🔗 Pripojiť sa": "🔗 Join",
    "📋 Skopírovať kód": "📋 Copy Code",
    "🚀 Spustiť hru": "🚀 Start Game",
    "🚪 Odpojiť Co-op": "🚪 Disconnect Co-op",
    "💾 Záloha / Prenos": "💾 Backup / Transfer",
    "📜 Novinky v3.9.2": "📜 News v3.9.2",
    "Jazyk": "Language",
    "🏢 Kancelária vylepšení": "🏢 Upgrade Office",
    "Manažment personálu": "Staff Management",
    "Financie & Ceny": "Finances & Prices",
    "Úspechy & Farby": "Achievements & Themes",
    "Štatistiky": "Statistics",
    "Recenzie": "Reviews",
    "🌍 Výber hotela": "🌍 Hotel Selection",
    "Šatník": "Wardrobe",
    "Zvuk": "Sound Settings",
    "Menu": "Menu",
    "Rýchly návrat na recepciu": "Quick return to reception",
    "🤝 K partnerovi": "🤝 To Partner",
    "🔄 Znova": "🔄 Retry",
    "🔊 Nastavenia zvuku": "🔊 Sound Settings",
    "Režim zvuku": "Audio Mode",
    "🔊 Všetko": "🔊 All",
    "🔔 Len efekty": "🔔 SFX Only",
    "🔇 Ticho": "🔇 Mute",
    "🔔 Hlasitosť efektov": "🔔 SFX Volume",
    "🎵 Hlasitosť hudby": "🎵 Music Volume",
    "⚠️ Naozaj nová hra?": "⚠️ Start a New Game?",
    "Aktuálny uložený postup sa vymaže a začnete budovať hotel odznova.": "Your current saved progress will be erased and you will start over.",
    "Zrušiť": "Cancel",
    "Áno, nová hra": "Yes, New Game",
    "👥 Manažment personálu": "👥 Staff Management",
    "💰 Financie & Ceny hotela": "💰 Hotel Finances & Prices",
    "📊 Prehľad": "📊 Overview",
    "🏷️ Ceny": "🏷️ Prices",
    "🏆 Úspechy & Štýl hotela": "🏆 Achievements & Style",
    "🏆 Úspechy": "🏆 Achievements",
    "🎨 Farby hotela": "🎨 Hotel Themes",
    "🌳 Prestige strom schopností": "🌳 Prestige Skill Tree",
    "Späť": "Back",
    "👔 Šatník & Obleky": "👔 Wardrobe & Suits",
    "⭐ Recenzie hostí & Prestíž": "⭐ Guest Reviews & Prestige",
    "📊 Štatistiky hotela": "📊 Hotel Statistics",
    "📜 História zmien (Changelog)": "📜 Changelog",
    "💾 Záloha & Prenos hotela": "💾 Backup & Transfer",
    "Skopíruj si kód a vlož ho na druhom zariadení (mobil ↔ tablet).": "Copy the code and paste it on another device (phone ↔ tablet).",
    "📤 Exportovať": "📤 Export",
    "📥 Načítať": "📥 Import",
    "Zavrieť": "Close",
    "📈 Celkové príjmy": "📈 Total Income",
    "📉 Celkové výdavky": "📉 Total Expenses",
    "💎 Čistý zisk": "💎 Net Profit",
    "🛏️ Obsadenosť izieb": "🛏️ Room Occupancy",
    "🚨 Krádeže zlodejov": "🚨 Thief Robberies",
    "🏃 Hráč": "🏃 Player",
    "➕ Nábor AI": "➕ Hire AI",
    "⬆️ Vylepšenia AI": "⬆️ AI Upgrades"
  },
  cz: {
    "▶ Pokračovať v hre": "▶ Pokračovat ve hře",
    "✨ Nová hra": "✨ Nová hra",
    "SPOLOČNÉ HRANIE (CO-OP)": "SPOLEČNÉ HRANÍ (CO-OP)",
    "👥 Vytvoriť Co-op miestnosť": "👥 Vytvořit Co-op místnost",
    "Kód": "Kód",
    "🔗 Pripojiť sa": "🔗 Připojit se",
    "📋 Skopírovať kód": "📋 Zkopírovat kód",
    "🚀 Spustiť hru": "🚀 Spustit hru",
    "🚪 Odpojiť Co-op": "🚪 Odpojit Co-op",
    "💾 Záloha / Prenos": "💾 Záloha / Přenos",
    "📜 Novinky v3.9.2": "📜 Novinky v3.9.2",
    "Jazyk": "Jazyk",
    "🏢 Kancelária vylepšení": "🏢 Kancelář vylepšení",
    "Manažment personálu": "Management personálu",
    "Financie & Ceny": "Finance & Ceny",
    "Úspechy & Farby": "Úspěchy & Barvy",
    "Štatistiky": "Statistiky",
    "Recenzie": "Recenze",
    "🌍 Výber hotela": "🌍 Výběr hotelu",
    "Šatník": "Šatník",
    "Zvuk": "Nastavení zvuku",
    "Menu": "Menu",
    "Rýchly návrat na recepciu": "Rychlý návrat na recepci",
    "🤝 K partnerovi": "🤝 K partnerovi",
    "🔄 Znova": "🔄 Znovu",
    "🔊 Nastavenia zvuku": "🔊 Nastavení zvuku",
    "Režim zvuku": "Režim zvuku",
    "🔊 Všetko": "🔊 Vše",
    "🔔 Len efekty": "🔔 Jen efekty",
    "🔇 Ticho": "🔇 Ticho",
    "🔔 Hlasitosť efektov": "🔔 Hlasitost efektů",
    "🎵 Hlasitosť hudby": "🎵 Hlasitost hudby",
    "⚠️ Naozaj nová hra?": "⚠️ Opravdu nová hra?",
    "Aktuálny uložený postup sa vymaže a začnete budovať hotel odznova.": "Aktuální uložený postup se smaže a začnete budovat hotel znovu.",
    "Zrušiť": "Zrušit",
    "Áno, nová hra": "Ano, nová hra",
    "👥 Manažment personálu": "👥 Management personálu",
    "💰 Financie & Ceny hotela": "💰 Finance & Ceny hotelu",
    "📊 Prehľad": "📊 Přehled",
    "🏷️ Ceny": "🏷️ Ceny",
    "🏆 Úspechy & Štýl hotela": "🏆 Úspěchy & Styl hotelu",
    "🏆 Úspechy": "🏆 Úspěchy",
    "🎨 Farby hotela": "🎨 Barvy hotelu",
    "🌳 Prestige strom schopností": "🌳 Prestige strom schopností",
    "Späť": "Zpět",
    "👔 Šatník & Obleky": "👔 Šatník & Obleky",
    "⭐ Recenzie hostí & Prestíž": "⭐ Recenze hostů & Prestiž",
    "📊 Štatistiky hotela": "📊 Statistiky hotelu",
    "📜 História zmien (Changelog)": "📜 Historie změn (Changelog)",
    "💾 Záloha & Prenos hotela": "💾 Záloha & Přenos hotelu",
    "Skopíruj si kód a vlož ho na druhom zariadení (mobil ↔ tablet).": "Zkopíruj si kód a vlož ho na druhém zařízení (mobil ↔ tablet).",
    "📤 Exportovať": "📤 Exportovat",
    "📥 Načítať": "📥 Načíst",
    "Zavrieť": "Zavřít",
    "📈 Celkové príjmy": "📈 Celkové příjmy",
    "📉 Celkové výdavky": "📉 Celkové výdaje",
    "💎 Čistý zisk": "💎 Čistý zisk",
    "🛏️ Obsadenosť izieb": "🛏️ Obsazenost pokojů",
    "🚨 Krádeže zlodejov": "🚨 Krádeže zlodějů",
    "🏃 Hráč": "🏃 Hráč",
    "➕ Nábor AI": "➕ Nábor AI",
    "⬆️ Vylepšenia AI": "⬆️ Vylepšení AI"
  },
  ru: {
    "▶ Pokračovať v hre": "▶ Продолжить игру",
    "✨ Nová hra": "✨ Новая игра",
    "SPOLOČNÉ HRANIE (CO-OP)": "СОВМЕСТНАЯ ИГРА (CO-OP)",
    "👥 Vytvoriť Co-op miestnosť": "👥 Создать Co-op комнату",
    "Kód": "Код",
    "🔗 Pripojiť sa": "🔗 Присоединиться",
    "📋 Skopírovať kód": "📋 Скопировать код",
    "🚀 Spustiť hru": "🚀 Начать игру",
    "🚪 Odpojiť Co-op": "🚪 Отключить Co-op",
    "💾 Záloha / Prenos": "💾 Резервная копия",
    "📜 Novinky v3.9.2": "📜 Новости v3.9.2",
    "Jazyk": "Язык",
    "🏢 Kancelária vylepšení": "🏢 Офис улучшений",
    "Manažment personálu": "Персонал",
    "Financie & Ceny": "Финансы и цены",
    "Úspechy & Farby": "Достижения и стиль",
    "Štatistiky": "Статистика",
    "Recenzie": "Отзывы",
    "🌍 Výber hotela": "🌍 Выбор отеля",
    "Šatník": "Гардероб",
    "Zvuk": "Настройки звука",
    "Menu": "Меню",
    "Rýchly návrat na recepciu": "Быстрый возврат на ресепшн",
    "🤝 K partnerovi": "🤝 К партнеру",
    "🔄 Znova": "🔄 Повторить",
    "🔊 Nastavenia zvuku": "🔊 Настройки звука",
    "Režim zvuku": "Режим звука",
    "🔊 Všetko": "🔊 Всё",
    "🔔 Len efekty": "🔔 Только эффекты",
    "🔇 Ticho": "🔇 Без звука",
    "🔔 Hlasitosť efektov": "🔔 Громкость эффектов",
    "🎵 Hlasitosť hudby": "🎵 Громкость музыки",
    "⚠️ Naozaj nová hra?": "⚠️ Начать новую игру?",
    "Aktuálny uložený postup sa vymaže a začnete budovať hotel odznova.": "Текущий сохраненный прогресс будет удален.",
    "Zrušiť": "Отмена",
    "Áno, nová hra": "Да, новая игра",
    "👥 Manažment personálu": "👥 Управление персоналом",
    "💰 Financie & Ceny hotela": "💰 Финансы и цены отеля",
    "📊 Prehľad": "📊 Обзор",
    "🏷️ Ceny": "🏷️ Цены",
    "🏆 Úspechy & Štýl hotela": "🏆 Достижения и стиль",
    "🏆 Úspechy": "🏆 Достижения",
    "🎨 Farby hotela": "🎨 Темы отеля",
    "🌳 Prestige strom schopností": "🌳 Дерево престижа",
    "Späť": "Назад",
    "👔 Šatník & Obleky": "👔 Гардероб и костюмы",
    "⭐ Recenzie hostí & Prestíž": "⭐ Отзывы гостей и престиж",
    "📊 Štatistiky hotela": "📊 Статистика отеля",
    "📜 História zmien (Changelog)": "📜 История изменений",
    "💾 Záloha & Prenos hotela": "💾 Резервная копия и перенос",
    "Skopíruj si kód a vlož ho na druhom zariadení (mobil ↔ tablet).": "Скопируйте код и вставьте его на другом устройстве.",
    "📤 Exportovať": "📤 Экспорт",
    "📥 Načítať": "📥 Импорт",
    "Zavrieť": "Закрыть",
    "📈 Celkové príjmy": "📈 Общий доход",
    "📉 Celkové výdavky": "📉 Общие расходы",
    "💎 Čistý zisk": "💎 Чистая прибыль",
    "🛏️ Obsadenosť izieb": "🛏️ Занятость номеров",
    "🚨 Krádeže zlodejov": "🚨 Кражи воров",
    "🏃 Hráč": "🏃 Игрок",
    "➕ Nábor AI": "➕ Наем AI",
    "⬆️ Vylepšenia AI": "⬆️ Улучшения AI"
  }
};

document.addEventListener('DOMContentLoaded', () => {
  applyStaticTranslations();
  const langBtn = document.getElementById('lang-toggle-btn');
  if(langBtn) langBtn.onclick = cycleLanguage;
});
