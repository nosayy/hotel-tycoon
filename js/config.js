'use strict';
const APP_VERSION = 'v3.6.0-e0';
const SAVE_VERSION = 2;
const CHANGELOG = [
  { ver: 'v3.6.0-e0', date: '29.11.2026 10:45', notes: 'Etapa 0: verzovanie uložených hier (SAVE_VERSION 2), migrácia starších savov a záloh, kontrola integrity stavu, príprava štruktúr pre nové mechaniky, optimalizácia Co-op prenosu a zbaliteľná Debug konzola na tlačidlo pre mobil.' },
  { ver: 'v3.5.1', date: '29.11.2026 19:30', notes: 'Oprava načítania po aktualizácii: súbory hry sa už nemiešajú so starou verziou z cache (verzované súbory a vždy čerstvé sťahovanie), hra prežije aj starší index.html. Ak po aktualizácii niečo nefunguje, obnov stránku alebo vymaž údaje stránky.' },
  { ver: 'v3.5.0', date: '28.11.2026 21:00', notes: 'Veľká aktualizácia: 🌟 Prestige systém (po dokončení mapy resetuješ len aktuálnu mapu, získaš Prestige body a postúpiš na ďalšiu; mapy sa už neodomykajú za peniaze) a 🌳 strom schopností (Ekonomika, Personál, Hráč). Rebalans cien na prvej mape (posledné budovy sú drahšie, Heliport 80 000). Nábor viacerých botov (4 upratovačky, 2 poslíčkovia) a noví zamestnanci – obsluha kina, Lounge a Heliportu. Obchod botov má záložky ➕ Nábor AI a ⬆️ Vylepšenia AI (rýchlosť pohybu, práce a špeciálne vylepšenie po typoch). Heliport: VIP hostia prilietajú vrtuľníkom a navštevujú ho častejšie. Nové tlačidlo 🗑️ na vyprázdnenie inventára. Staré savy sa automaticky prevedú.' },
  { ver: 'v3.4.0', date: '28.11.2026 13:45', notes: 'Navigačné šípky na okraji displeja, Záloha/Prenos hotela (Export/Import), VIP Párty, Hygienická kontrola, Strešný Heliport, TURN pre Co-op na dátach a prepracovaný Debug Bot so sledovaním zárobku $/min.' },
  { ver: 'v3.3.0', date: '28.11.2026 13:04', notes: 'Pridaný AI Plavčík & Wellness (Bazén, Sauna, Fitko, Sprchy), 3 nové atrakcie (VIP Kino, Kasíno, Sky Lounge Bar) a Change log v menu.' },
  { ver: 'v3.2.5', date: '28.11.2026 12:30', notes: 'Opravený SBS (chytá zlodeja priamo), zlepšené trasy k bazénu a saune a opravené ťahanie prstom na mobile.' },
  { ver: 'v3.2.4', date: '27.11.2026 18:00', notes: 'Rozdelenie hry do modulov pre GitHub PWA, práčovňa, poslíček a vylepšené trasy AI.' }
];