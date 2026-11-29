# Hotel Tycoon 2.5D Co-op

Vybuduj a spravuj vlastný hotel v 2.5D. Ubytovávaj hostí, zarábaj, staraj sa o izby a služby a postupne rozširuj hotel o nové vybavenie a atrakcie. Hra podporuje jedného hráča aj online co-op pre dvoch hráčov a dá sa nainštalovať ako PWA.

## Spustenie hry

Hru otvor v modernom prehliadači na jej nasadenej webovej adrese. Na počítači môžeš na lokálne testovanie spustiť jednoduchý webový server z koreňového priečinka projektu:

```bash
python3 -m http.server 8000
```

Potom otvor [http://localhost:8000](http://localhost:8000). Na inštaláciu PWA a hranie cez internet musí byť hra nasadená cez HTTPS (localhost je výnimka pre lokálne testovanie). Projekt je statická webová aplikácia; samostatný build ani inštalácia závislostí nie sú potrebné.

## Ako hrať

1. V hlavnom menu vyber **✨ Nová hra**. Ak už máš uložený postup, môžeš použiť **▶ Pokračovať**.
2. Pohybuj svojou postavou po hoteli. Priblíž sa k hosťom, izbám a miestam, kde treba vykonať úlohu; hra zobrazuje aktuálne úlohy a upozornenia.
3. Zarábaj peniaze a používaj **🏢 Kanceláriu vylepšení** na nákup vylepšení. Sleduj zostatok, hodnotenie hostí a štatistiky v hornom paneli.
4. Rozširuj hotel, odomykaj ďalšie svety a atrakcie cez **🌍 Výber hotela** a zlepšuj jeho hodnotenie poskytovaním služieb.
5. Postup sa ukladá automaticky v prehliadači. **✨ Nová hra** môže existujúci postup vymazať; hra si predtým vyžiada potvrdenie.

## Zamestnanci (AI boti)

V **🏢 Kancelárii vylepšení** nájdeš tri záložky: **🏃 Hráč**, **➕ Nábor AI** (najímanie botov, každý ďalší kus stojí dvojnásobok) a **⬆️ Vylepšenia AI** (rýchlosť pohybu, rýchlosť práce a špeciálne vylepšenie – nosnosť / bonus tržby / dosah – zvlášť pre každý typ bota).

- 🧹 Upratovačka – až 4 kusy, 🧳 Poslíček – až 2 kusy
- 🛎️ Recepčný, 🛟 Plavčík, 🍸 Čašník, 🛡️ Bezpečnosť – po 1 kuse
- 🎬 Obsluha kina, 🥂 Obsluha Lounge, 🚁 Obsluha Heliportu – po 1 kuse (po postavení budovy); vyberajú tržby z danej atrakcie

Tlačidlo **🗑️** pri ovládacích prvkoch vpravo dole (zobrazí sa, keď niečo nesieš) okamžite vyprázdni tvoj inventár.

## Prestige

Mapy sa už neodomykajú za peniaze. Keď **dokončíš všetky budovy** na aktuálnej mape, v 🌍 Výbere hotela sa sprístupní **🌟 Prestige**:

- resetuje peniaze, stavby, izby a AI zamestnancov **len aktuálnej mapy** a posunie ťa na ďalšiu mapu (na poslednej mape ju opakuješ),
- dá ti Prestige body (viac za vyššie zárobky v danom behu a za ťažšiu mapu),
- zostanú ti oblečenie, štatistiky, hráčske vylepšenia a strom schopností.

**🌳 Strom schopností** má tri vetvy (💰 Ekonomika, 🤖 Personál, 🧍 Hráč) s vylepšeniami za body a po jednej vetvovej top schopnosti, ktorá sa odomkne po 8 úrovniach vo vetve.

## Ovládanie

### Počítač

- **WASD** alebo **šípky** – pohyb postavy.
- **Koliesko myši** – priblíženie/oddialenie pohľadu.
- Tlačidlá **➕ / ➖** na obrazovke – priblíženie/oddialenie.
- Klikateľné tlačidlá v hornom paneli otvárajú vylepšenia, štatistiky, recenzie, výber hotela, šatník a menu.

### Mobil a tablet

- Potiahni prstom po hernej ploche v smere, ktorým sa chceš pohybovať. Virtuálny joystick sa aktivuje pod prstom; jeho stred sa počas ťahania prispôsobuje.
- Použi **➕ / ➖** na zmenu priblíženia.
- **⚡** – krátky šprint (po použití má čas na dobitie).
- V co-ope **📍** označí tvoje miesto a **💬** otvorí rýchle správy.
- Tlačidlo **🤝 K partnerovi** ťa v pripojenom co-ope presunie k druhému hráčovi.

## Co-op pre dvoch hráčov

Co-op potrebuje internetové pripojenie. Hráči sa pripájajú cez PeerJS; ak sa knižnica nenačíta, skontroluj pripojenie na internet.

### Hostiteľ

1. V hlavnom menu stlač **👥 Vytvoriť Co-op (Host)**.
2. Zobrazí sa štvormiestny kód miestnosti. Pošli ho druhému hráčovi; môžeš použiť **📋 Skopírovať kód**.
3. Počkaj, kým sa hráč 2 pripojí. Potom stlač **🚀 Spustiť hru** (po pripojení sa tlačidlo môže zmeniť na **▶ Pokračovať v hre**).

### Hráč 2

1. V hlavnom menu zadaj hostiteľov štvormiestny kód do poľa **Kód**.
2. Stlač **🔗 Pripojiť sa** a počkaj na spojenie. Po úspešnom pripojení môžeš stlačiť **▶ Pokračovať v hre**, ak menu zostalo otvorené.
3. Ak sa spojenie preruší, použi **🔄 Znova**. Hostiteľ musí mať miestnosť stále otvorenú.

Hostiteľ riadi spoločný stav hotela a jeho postup. Hráč 2 sa pripája k hostiteľovej hre; pre najspoľahlivejšie spojenie nechajte obe zariadenia online, kým hráte. Na ukončenie co-opu použite **🚪 Odpojiť Co-op**.

## Inštalácia ako PWA

Hru možno pridať na domovskú obrazovku alebo nainštalovať z prehliadača. Musí byť dostupná cez HTTPS (alebo `localhost` pri vývoji). Možnosť inštalácie závisí od prehliadača a zariadenia.

- **Android (Chrome):** otvor stránku hry, klepni na menu **⋮** a vyber **Inštalovať aplikáciu** alebo **Pridať na plochu**.
- **iPhone/iPad (Safari):** otvor stránku hry, klepni na **Zdieľať** a vyber **Pridať na plochu**.
- **Počítač (Chrome/Edge):** otvor stránku hry a použi ikonu inštalácie v adresnom riadku alebo položku **Inštalovať** v menu prehliadača.

Hra obsahuje web app manifest a service worker, ktorý ukladá súbory aplikácie do vyrovnávacej pamäte. Po prvom načítaní môžu byť niektoré časti hry dostupné aj bez pripojenia, no co-op vyžaduje internet. Uložený postup je viazaný na úložisko konkrétneho prehliadača/zariadenia; využi **💾 Záloha / Prenos** na export a prenos medzi zariadeniami.
