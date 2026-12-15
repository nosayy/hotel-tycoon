# Hotel Tycoon — plán dokončenia

> **Jediný aktívny plán práce.** Udržiavať ho stručný. Zoznam obsahuje iba nedokončené úlohy potrebné na dokončenie existujúcej hry. Nové nápady a rozšírenia sem nepatria.

## Cieľ

Dokončiť existujúci Hotel Tycoon ako stabilnú mobilnú webovú hru pre jedného alebo dvoch hráčov. Najprv opraviť a overiť ekonomiku, NPC, postup a ukladanie; potom vykonať zariadeniové testy a vydať stabilnú verziu.

**Rozsah je uzamknutý:** existujúcich 6 svetov, budovy, služby, personál, udalosti, kapitoly, Prestige, ukladanie a Co-op. Žiadne nové svety, herné režimy ani veľké systémy, kým nie sú splnené podmienky vydania.

## Overený stav

- [x] Oprava hotelového hodnotenia: koeficient poklesu je prevedený na správne časové jednotky.
- [x] Opravené viaceré chyby navigácie, rezervácií a opakovania zablokovaných úloh; pridané regresné testy.
- [x] Opravený cooldown návratu hráča na recepciu.
- [x] CI používa Node 24.
- [x] Posledný CI beh: `npm run check` aj `npm run test:e2e` prešli — commit `040b7ee`.
- [x] Balančný beh po oprave hodnotenia: 6 svetov × 3 seedy; všetkých 18 behov dokončilo 4 kapitoly. Bez debug grantov.
- [x] Zaznamenaných 20 zaseknutí automatizovaného hráča v 18 behoch; najčastejšie zber odpadu, stavba a obsluha služieb.

**Dôležité obmedzenia merania:** balančný skript používa automatizovaného hráča na stavbu a postup. Nie je to dôkaz plnej kvality hernej AI ani kompletného hrania človekom. Playwright/mock Co-op nie je dôkaz skutočného PeerJS spojenia medzi dvoma Android zariadeniami.

## P0 — dokončiť pred ďalším rozširovaním

### 1. Ekonomika a správnosť účtovania
- [ ] Zmapovať všetky zdroje príjmov a nákladov: vstupy, služby, izby, ceny, mzdy, údržba, energie, udalosti, odmeny, investície a Prestige.
- [ ] Opraviť účtovanie nezaplatených účtov. Potvrdená chyba: `updateEconomy()` obmedzí úhradu na 18 % hotovosti nad 20 a zaúčtuje iba zaplatenú časť; zvyšok faktúry sa neuloží ako záväzok ani ako budúci účet.
- [ ] Zjednotiť definície prevádzkového zisku, čistého výsledku, investícií, hotovosti a záväzkov. Finančný panel dnes zobrazuje príjmy, výdavky a investície, ale nemá položku záväzkov/nevyplatených účtov.
- [ ] Preskúmať Safari: v 2 z 3 behov bol konečný vykázaný prevádzkový výsledok záporný (-6 452 a -122 010), hoci konečná hotovosť bola vysoká. Nejde automaticky o dôkaz chyby; najprv vysledovať výpočet a peňažné toky.
- [ ] Overiť ekonomickú rolu rozpočtu hosťa `prof.b`: používa sa ako základ násobiteľa platby za izbu, ale nefunguje ako limit výdavkov na služby. Rozhodnúť, či má byť limitom, alebo iba profilom platobnej sily; podľa toho zjednotiť UI a správanie.
- [ ] Otestovať ekonomiku vo všetkých 6 svetoch na viacerých seedoch; zachytiť exploity, nekonečné zisky, nevyhnutnú stratu a neúčtované náklady.

**Akceptácia:** každý pohyb peňazí má dohľadateľný dôvod a správnu kategóriu; nezaplatené náklady sa nestratia; reporty sa dajú zosúladiť s hotovosťou; výsledky všetkých svetov sú vysvetlené a stabilné.

### 2. Hostia a personál — správanie NPC
- [ ] Vytvoriť samostatné behaviorálne testy hostí: výber aktivity, potreby, rozpočet, fronty, odmietnutie služby, spokojnosť, opakovanie aktivít a odchod.
- [ ] Vytvoriť testy každej roly personálu: výber úlohy, priorita, cesta, rezervácia, dokončenie/zrušenie, energia a prestávka.
- [ ] Skontrolovať uvoľnenie rezervácií pri dokončení úlohy, zrušení, odchode NPC a nedostupnej trase.
- [ ] Vysledovať zvyšné zaseknutia automatizovaného hráča (20/18 behov), najmä zber odpadu, stavbu a obsluhu služieb; oddeliť chyby hráča od chýb NPC.
- [ ] Spustiť dlhé simulácie s plným hotelom a kontrolovať slučky, hromadenie NPC, čakanie a neukončené úlohy.

**Akceptácia:** každá rola a hlavná aktivita má test; úlohy sa dokončia alebo korektne zrušia; rezervácie nezostávajú visieť; dlhý beh neukáže trvalé slučky ani nekontrolované hromadenie NPC.

### 3. Navigácia a stabilita sveta
- [ ] Otestovať dosiahnuteľnosť cieľov na všetkých 6 mapách, vrátane vstupov, služieb, zón a prekážok.
- [ ] Otestovať zablokované trasy hráča, hostí a personálu, cooldowny, opakovanie pokusu a návrat domov.
- [ ] Opraviť každé opakované alebo nevysvetlené zaseknutie.
- [ ] Dlhý beh musí sledovať chyby konzoly, NaN/Infinity, časovače, poškodenie stavu a úniky entít.

**Akceptácia:** žiadne opakované zaseknutie bez vysvetlenia a bezpečnej obnovy; stav simulácie zostáva platný počas dlhého behu.

### 4. Postup a obsah existujúcej hry
- [ ] Overiť celý postup od novej hry cez všetkých 6 svetov a Prestige podľa aktuálnych pravidiel odomykania.
- [ ] Overiť všetky kapitoly a ich podmienky bez debug zásahov; report musí potvrdiť nielen označenie kapitoly ako dokončenej, ale aj splnenie každej požiadavky.
- [ ] Overiť Prestige: čo sa resetuje, čo sa zachová a či sa ďalší svet správne odomkne.
- [ ] Prejsť tutoriál, denné úlohy, udalosti, úspechy a odmeny: dokončenie, jednorazové prevzatie a uloženie postupu.

**Akceptácia:** nová hra sa dá dokončiť až po posledný svet bez preskakovania podmienok, debug príkazov alebo ručnej opravy postupu.

## P1 — úplná funkčná kontrola

### 5. Ukladanie a Co-op
- [ ] Otestovať vytvorenie, načítanie, prepínanie a mazanie všetkých slotov sólo aj v Co-op.
- [ ] Otestovať automatické zálohy, import/export a migráciu starších uložených hier; poškodený save nesmie prepísať platný postup.
- [ ] Otestovať hostiteľa a hosťa pri stavbe, nákupoch, personáli, udalostiach a odmenách, vrátane súčasných akcií.
- [ ] Otestovať odpojenie, opätovné pripojenie, stratu paketov a ochranu pred duplicitnými transakciami.
- [ ] Overiť skutočné PeerJS spojenie medzi dvoma Android zariadeniami cez internet.

**Akceptácia:** save/load/migrácie prejdú automatickými testami a dve fyzické zariadenia zvládnu súvislú Co-op reláciu bez straty alebo zdvojenia postupu.

### 6. Rozhrania a funkcie
- [ ] Prejsť všetky existujúce panely a tlačidlá: stavba, vylepšenia, nábor, financie, úlohy, udalosti, kapitoly, štatistiky, úspechy, Prestige, nastavenia, jazyk a zvuk.
- [ ] Prejsť všetky typy budov a služieb: postavenie, cena, dosah, kapacita, prevádzka, vylepšenie, obsluha a odstránenie.
- [ ] Skontrolovať preklady SK/EN/CZ/RU, placeholdery, texty mimo panelov a chýbajúce popisy.
- [ ] Overiť dotykové ovládanie, klávesnicu, gamepad, zmenu veľkosti HUD a prístupnosť nastavení pohybu.

**Akceptácia:** žiadne nefunkčné tlačidlo, nedokončený panel ani kritická chyba textu; každá existujúca funkcia má automatický test alebo jasný manuálny akceptačný krok.

## P2 — mobilné doladenie a vydanie

### 7. Android a výkon
- [ ] Otestovať Android telefón aj tablet, portrét aj šírku; skontrolovať HUD, modálne okná, dotyk, zoom a safe-area.
- [ ] Zmerať FPS, pamäť a odozvu pri plnom hoteli, veľkom počte hostí a počas počasia/efektov.
- [ ] Opraviť prekrývanie panelov, nečitateľné texty a výrazné poklesy výkonu.
- [ ] Overiť PWA štart, service worker cache a aktualizáciu verzie bez straty uloženia.

### 8. Vydanie
- [ ] CI na poslednom commite: Node 24, kontrola kódu, regresné testy a E2E.
- [ ] Finálny balančný report: 6 svetov × aspoň 3 seedy × 1 800 sekúnd; vysvetlené financie a splnené podmienky kapitol.
- [ ] Manuálny test na Android telefóne a tablete.
- [ ] Reálny Co-op test na dvoch zariadeniach a dvoch internetových pripojeniach.
- [ ] Skontrolovať verziu, README, PWA manifest/cache, zálohovanie a zoznam známych obmedzení.

## Pravidlá práce

1. Postupovať v poradí P0 → P1 → P2. Nové funkcie nepridávať.
2. Pred úpravou preskúmať celý súvisiaci systém a závislosti; neopravovať odhadom.
3. Každú opravu doplniť regresným testom. Po zmene spustiť `npm run check` a relevantné E2E; po ekonomike alebo AI aj balančný/behaviorálny test.
4. Commitovať priamo do `main`; po commite skontrolovať CI a nasadenie.
5. Úlohu označiť [x] až po dôkaze z testu. Simulácia/mock nikdy nie je náhradou za reálny Android alebo internetový Co-op test.
6. Po každom dokončenom bloku aktualizovať tento súbor. Dokončené úlohy presunúť do stručného overeného stavu, nie ponechávať v aktívnom zozname.
