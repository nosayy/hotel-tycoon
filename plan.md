# Hotel Tycoon — plán dokončenia

> Tento súbor je jediný aktívny plán dokončenia. Udržiavať ho stručný a aktualizovať po každej väčšej oprave. Počas dokončovania nepridávať nové nápady ani herné systémy.

## Cieľ vydania

Dokončiť existujúci Hotel Tycoon 4.0.7 ako stabilnú mobilnú webovú hru pre jedného alebo dvoch hráčov. Najprv funkčnosť, AI, ekonomika a postup; potom mobilné doladenie a vydanie.

**Rozsah je uzamknutý:** šesť existujúcich svetov, existujúce budovy, služby, personál, udalosti, kapitoly, Prestige, ukladanie a Co-op. Žiadne nové svety, veľké systémy ani herné režimy, kým nie sú splnené kritériá vydania.

## Aktuálny stav

- [x] Opravené opakované zaseknutia automatizovaného hráča pri úlohe zberu hotovosti; pridaná telemetria podľa úloh.
- [x] Opravené rezervácie a opakovanie nedostupných trás zamestnancov; pridané regresné testy.
- [x] Opravený cooldown návratu hráča na recepciu.
- [x] Opravený príliš rýchly pokles hotelového hodnotenia: koeficient prevedený z minútových na sekundové jednotky.
- [x] CI na Node 24, syntax/lint/jednotkové/regresné testy a E2E prešli na commite 040b7ee.
- [x] Balančný report po oprave hodnotenia prešiel: všetkých 6 svetov dokončilo všetky 4 kapitoly vo všetkých 3 seedoch (18/18 scenárov).
- [ ] Balančný report nedokazuje kvalitu NPC AI: automatizovaný hráč riadi stavbu a postup, úlohy hostí a personálu nie sú priamo skórované.
- [ ] Safari malo v 2 z 3 behov záporný konečný kumulatívny prevádzkový výsledok (-6 452 a -122 010), hoci malo vysokú hotovosť. Treba zosúladiť účtovanie, investície, príjmy a náklady.
- [ ] Automatické testy nepotvrdzujú skutočné hranie na Androide ani PeerJS spojenie medzi dvoma fyzickými zariadeniami.

## Priorita 0 — blokátory dokončenia

### 1. Ekonomika a účtovníctvo
- [ ] Prejsť všetky príjmy, prevádzkové náklady, mzdy, údržbu, ceny, odmeny, investície a Prestige.
- [ ] Opraviť účtovanie nezaplatených účtov: súčasný mechanizmus môže pri nedostatku hotovosti znížiť platbu a zvyšok nezaznamenať ako dlh.
- [ ] Oddeliť prevádzkový zisk, investície, odmeny, hotovosť a prípadné záväzky; žiadny náklad nesmie zmiznúť z reportov.
- [ ] Vysvetliť záporný konečný prevádzkový výsledok Safari v 2/3 seedov pri vysokej hotovosti.
- [ ] Rozhodnúť, či sa profilový rozpočet hosťa prof.b má reálne uplatňovať pri nákupoch; javí sa ako nepoužitý údaj. Buď ho zapojiť, alebo odstrániť.
- [ ] Overiť ceny a dopyt v každom svete; odstrániť bezrizikové ziskové exploity aj nevyhnutné straty.

**Hotovo, keď:** všetkých 6 svetov má vysvetliteľné účtovníctvo, všetky náklady sú zaúčtované, výsledok sa zhoduje s pohybom hotovosti a 3 seedované 30-minútové testy na svet neukazujú nevysvetlené straty ani exploity.

### 2. Hostia a zamestnanci — skutočná kvalita AI
- [ ] Pridať samostatné behaviorálne merania hostí: vybraná aktivita, čakanie v rade, odmietnutie služby, spokojnosť, opakovanie aktivít, odchod a uviaznutie.
- [ ] Pridať merania personálu podľa roly: prijatá/dokončená úloha, čas cesty, rezervácia cieľa, prestávka, energia, zablokovaná cesta a opakované zlyhanie.
- [ ] Overiť zánik rezervácií pri dokončení, zrušení, odchode NPC a nedostupnej trase.
- [ ] Preveriť každú pracovnú rolu a špeciálnu službu v každom svete; personál nesmie predstierať dokončenie, míňať energiu bez práce ani cykliť medzi cieľmi.
- [ ] Preveriť hostí pri plných radoch, nedostupných službách, nedostatku peňazí a nízkej spokojnosti.

**Hotovo, keď:** behaviorálne testy pokrývajú každú rolu a typ aktivity, úlohy sa dokončujú alebo korektne rušia, rezervácie nezostávajú visieť a dlhý test neukazuje trvalé slučky ani nekontrolované hromadenie NPC.

### 3. Navigácia a stabilita simulácie
- [ ] Rozšíriť testy dosiahnuteľnosti pre všetky mapy, vstupy budov, zóny a prekážky.
- [ ] Overiť blokované cesty hráča, hostí a zamestnancov vrátane cooldownov a návratu domov.
- [ ] Zmerať a vysvetliť každý zvyšný prípad zaseknutia; počet sa musí ďalej znižovať.
- [ ] Overiť dlhý beh bez NaN, chýb konzoly, nekonečných časovačov a poškodenia stavu.

**Hotovo, keď:** všetky mapy prejdú testami dosiahnuteľnosti a v 18 balančných scenároch nevznikne opakovaná slučka ani nevysvetlené zaseknutie.

### 4. Postup a dokončenie hry
- [ ] Otestovať celý reťazec odomknutia svetov cez Prestige podľa aktuálnych pravidiel: Mesto → Pláž → Hory → Palác → Ostrov → Safari.
- [ ] Overiť, že Prestige resetuje iba určený postup, zachová trvalé vylepšenia a správne sprístupní ďalší svet.
- [ ] Overiť všetky 4 kapitoly v každom svete pri reálnom postupe bez debug zásahov.
- [ ] Skontrolovať tutoriál, denné úlohy, udalosti, úspechy a odmeny: dokončenie, jednorazové prevzatie a uloženie postupu.

**Hotovo, keď:** nová hra sa dá dokončiť od prvého sveta po Safari bez debug príkazov, preskočených podmienok alebo ručnej opravy uloženia.

## Priorita 1 — úplná funkčná kontrola

### 5. Ukladanie, načítanie a Co-op
- [ ] Otestovať vytvorenie, načítanie, prepínanie a mazanie všetkých troch slotov sólo aj Co-op vrátane automatických záloh.
- [ ] Otestovať migráciu starších uložených hier a import/export záloh; poškodený alebo čiastočný save nesmie potichu prepísať platný postup.
- [ ] Otestovať hostiteľa a hosťa pri nákupoch, stavbách, personáli, udalostiach, odmenách, odpojení, opätovnom pripojení a súčasných akciách.
- [ ] Overiť autoritu hostiteľa, ochranu pred duplicitnými transakciami a obnovu po strate spojenia.
- [ ] Vykonať skutočný PeerJS test medzi dvoma Android zariadeniami cez internet; mocknet/Playwright nie je náhrada.

**Hotovo, keď:** save/load/migrácie prejdú automatickými testami a dve fyzické zariadenia zvládnu súvislú Co-op reláciu bez straty alebo zdvojenia postupu.

### 6. Rozhrania a herné systémy
- [ ] Prejsť všetky tlačidlá a panely: stavba, vylepšenia, nábor, financie, úlohy, udalosti, kapitoly, štatistiky, úspechy, Prestige, nastavenia, jazyk a zvuk.
- [ ] Overiť všetky typy budov a služieb: postavenie, cena, dosah, kapacita, prevádzka, vylepšenie, obsluha a odstránenie.
- [ ] Skontrolovať texty SK/EN/CZ/RU; odstrániť chýbajúce preklady, placeholdery a texty mimo panelov.
- [ ] Overiť dotykové ciele, klávesnicu, gamepad, kontrast, zmenu veľkosti HUD a prefers-reduced-motion.

**Hotovo, keď:** každá existujúca funkcia má automatický test alebo zdokumentovaný manuálny akceptačný krok a v hre nie sú nefunkčné tlačidlá ani nedokončené panely.

## Priorita 2 — mobilné doladenie a vydanie

### 7. Mobilný výkon a vizuálne doladenie
- [ ] Otestovať Android telefón aj tablet v portréte a na šírku; skontrolovať HUD, modálne okná, dotyk, zoom, pohyb a safe-area.
- [ ] Zmerať FPS, pamäť a odozvu pri plnom hoteli, veľkom počte hostí a počas efektov/počasia.
- [ ] Opraviť vizuálne chyby, prekrývanie panelov, nečitateľné texty a výrazné poklesy výkonu.
- [ ] Skontrolovať offline štart PWA, aktualizáciu service worker cache a načítanie novej verzie bez straty hry.

### 8. Vydanie
- [ ] CI: Node 24, lint, jednotkové/regresné testy a E2E musia prejsť na poslednom commite.
- [ ] Balančný report: 6 svetov × 3 seedy × 1 800 sekúnd, všetky kapitoly dokončené a ekonomické výsledky vysvetlené.
- [ ] Manuálna kontrola na Android telefóne a tablete.
- [ ] Skutočný Co-op test na dvoch zariadeniach a z rôznych internetových pripojení.
- [ ] Skontrolovať verziu, README, PWA manifest/cache, zálohovanie a finálny zoznam známych obmedzení.

## Pravidlá práce
1. Opravovať najprv P0, potom P1 a nakoniec P2. Nezačínať ďalšiu prioritu, kým aktuálna nemá dôkaz o splnení.
2. Pred úpravou preskúmať súvisiaci systém a jeho závislosti; nepridávať náhodné zmeny ani neprepisovať funkčné časti bez dôkazu.
3. Každú opravu sprevádza regresný test. Po zmene spustiť npm run check a relevantné E2E; po ekonomike/AI aj balančný report.
4. Commitovať priamo do main. Po každom commite skontrolovať CI a nasadenie.
5. Stav označiť [x] až po úspešnom teste. Mock test nikdy nevydávať za reálny Android alebo internetový Co-op test.
6. Plán obsahuje iba prácu potrebnú na dokončenie existujúcej hry. Budúce rozšírenia patria mimo neho.
