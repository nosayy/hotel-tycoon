# Hotel Tycoon — plán dokončenia

> **Jediný aktívny plán.** Len opravy a overenia potrebné na dokončenie existujúcej hry. Nové nápady, nové svety a rozšírenia sú mimo rozsahu, kým hra nebude pripravená na vydanie.

## Cieľ a rozsah

Dokončiť existujúci Hotel Tycoon ako stabilnú mobilnú webovú hru pre jedného alebo dvoch hráčov.

Rozsah: existujúcich 6 svetov, budovy a služby, hostia a personál, ekonomika, kapitoly, udalosti, Prestige, ukladanie a Co-op. Nič nové nepridávať, pokiaľ to nie je nevyhnutné na opravu alebo dokončenie existujúcej funkcie.

## Overený stav

- [x] Opravená jednotka pasívneho poklesu hotelového hodnotenia: koeficient je teraz prepočítaný zo sekúnd na herné minúty.
- [x] Opravené viaceré chyby navigácie, rezervácií a opakovania zablokovaných úloh; doplnené regresné testy.
- [x] Opravený cooldown návratu hráča na recepciu.
- [x] GitHub Actions používa Node 24.
- [x] CI na commite `040b7ee`: `npm run check` aj `npm run test:e2e` prešli.
- [x] Plný 1 800-sekundový audit: všetkých 18 kombinácií (6 svetov × 3 seedy) dokončilo všetky 4 kapitoly bez debug grantov.
- [x] V plnom audite nebol na konci žiadny nezaplatený záväzok; prevádzkový výsledok bol kladný vo všetkých 18 behoch.
- [x] Zaznamenaných 31 zaseknutí automatizovaného hráča v 18 behoch; najčastejšie odpad, stavba, upratovanie, kufor a obsluha služby. Ide o automatizovaného hráča, nie o chyby hostí/personálu.
- [ ] Kritický výkyv hodnotenia v Safari, seed 2026: po 1 800 s kleslo na 1,67 pri priemernej spokojnosti aktívnych hostí 77,4/100. V ostatných 17 behoch bolo hodnotenie približne 4,81–5,00. Treba zistiť, či ho spôsobujú opakované nezvládnuté dynamické udalosti alebo iná penalizácia.
- [x] Balančný test teraz beží celých 1 800 sekúnd aj po dokončení kapitol; CI aj E2E prešli na commite 61daa86.

**Obmedzenia dôkazov:** simulácia pokrýva 6 svetov a 3 seedy, nie všetky možné herné situácie. Automatizovaný hráč nie je testom kvality rozhodovania hostí/personálu. Mock Co-op nie je dôkazom reálneho spojenia dvoch Android zariadení.

## P0 — blokuje dokončenie hry

### 1. Ekonomika a účtovanie

- [ ] Zmapovať všetky príjmy a náklady: izby, služby, vstupy, mzdy, údržba, energie, udalosti, odmeny, investície a Prestige.
- [x] **Opravené nezaplatené účty.** Celá faktúra sa zaúčtuje; nezaplatená časť zostáva ako záväzok a automaticky sa spláca z budúcej hotovosti. Zrušený starý limit úhrady 18 %. Pridané testy čiastočnej úhrady, neskoršieho splatenia, starých save dát a okamžitých výdavkov. CI kontrola a E2E prešli; plný 30-minútový audit potvrdil nulové záväzky vo všetkých 18 behoch.
- [ ] Zosúladiť hotovosť, príjmy, výdavky, investície, prevádzkový zisk a čistý výsledok. Každý pohyb peňazí musí mať dohľadateľný dôvod.
- [x] Opravený nesúlad režijných nákladov: prevádzkový výsledok vylučoval jednorazové eventové odmeny, ale 10 % režijný náklad sa počítal aj z nich. Režijný náklad sa teraz odvodzuje len od prevádzkových príjmov; pridaný regresný test. CI a E2E na commite `6aea453` prešli. Plný 1 800-sekundový audit: prevádzkový výsledok kladný vo všetkých 18 behoch; Safari seed 2026 však má vážny prepad hodnotenia, ktorý sa rieši samostatne.
- [ ] Rozhodnúť a zjednotiť význam rozpočtu hosťa `prof.b`: dnes ovplyvňuje platobný násobiteľ, ale nie je skutočným limitom výdavkov na služby.
- [x] Pridané regresné testy na nedostatok hotovosti, nezaplatené účty, neskoršie splatenie, staré save dáta, okamžité výdavky a oddelenie eventových odmien od prevádzkového overheadu.

**Hotovo, keď:** žiadny náklad sa nestratí, účty sa nedajú obísť nedostatkom hotovosti, finančné štatistiky sedia s hotovosťou a výsledky všetkých svetov sú vysvetlené.

### 2. Hodnotenie, spokojnosť a kapitoly

- [ ] Preskúmať rozdiel medzi spokojnosťou hostí a výsledným hodnotením. Po oprave časovej jednotky sa kapitoly dokončili 18/18, ale niektoré svety stále končili s hodnotením približne 4,05–4,40 pri spokojnosti hostí okolo 79–83/100.
- [ ] Overiť váhy recenzií, vplyv potrieb, služieb, cien a pasívneho poklesu; nemeníť požadované hviezdičky kapitol bez dôkazu.
- [ ] Overiť podmienky všetkých kapitol a skúšok: či sa kontrolujú správne hodnoty a či sa kapitola neoznačí za hotovú predčasne.
- [x] Pridané diagnostické počítadlá úspešných/neúspešných dynamických udalostí a hygienických kontrol; čaká sa na nový 30-minútový report, ktorý určí zdroj prepadu hodnotenia Safari.
- [ ] Pridať testy pre dlhodobý trend hodnotenia a pre každý typ požiadavky kapitoly.

**Hotovo, keď:** hodnotenie zodpovedá reálnej spokojnosti a kvalite hotela; všetkých 6 svetov je férovo dokončiteľných bez umelého obchádzania podmienok.

### 3. Hostia a personál — skutočná AI

- [ ] Testovať výber aktivít hostí podľa potrieb, rozpočtu, cien, vzdialenosti a opakovania aktivít.
- [ ] Testovať fronty, čakanie, odmietnutie služby, platby, spokojnosť, odchod a uvoľnenie rezervácií.
- [ ] Pre každú rolu personálu otestovať výber úlohy, prioritu, navigáciu, rezerváciu, dokončenie/zrušenie, energiu a prestávky.
- [ ] Overiť, že rezervácie sa uvoľnia pri zrušení úlohy, odchode NPC alebo nedostupnej trase.
- [ ] Oddeliť chyby automatizovaného hráča od chýb NPC; vyriešiť 31 zaznamenaných zaseknutí podľa úloh. Priorita: odpad, stavba, upratovanie, kufor a obsluha služby.
- [ ] Spustiť dlhé simulácie s plným hotelom a zaznamenať nekonečné slučky, hromadenie NPC a úlohy, ktoré sa nikdy nedokončia.

**Hotovo, keď:** hlavné správanie každej roly má test a dlhé simulácie neukazujú opakované zaseknutia ani neukončené úlohy.

### 4. Navigácia a stabilita

- [ ] Overiť dosiahnuteľnosť cieľov na všetkých 6 mapách: vstupy, služby, zóny a prekážky.
- [ ] Otestovať zablokované trasy hráča, hostí a personálu, cooldowny a bezpečnú obnovu.
- [ ] Opraviť opakované zaseknutia z balančného reportu; nevypínať watchdog ako náhradu opravy.
- [ ] Dlhý beh musí sledovať chyby konzoly, NaN/Infinity, poškodený stav a nekontrolované hromadenie entít.

**Hotovo, keď:** žiadna cesta neuviazne bez korektného zrušenia alebo obnovy a stav hry zostáva platný počas dlhého behu.

## P1 — dokončiť pred vydaním

### 5. Všetky existujúce funkcie

- [ ] Prejsť všetky existujúce panely a tlačidlá: stavba, vylepšenia, nábor, financie, úlohy, udalosti, kapitoly, štatistiky, úspechy, Prestige, nastavenia, jazyk a zvuk.
- [ ] Prejsť všetky typy budov a služieb: postavenie, cena, dosah, kapacita, prevádzka, vylepšenie, obsluha a odstránenie.
- [ ] Skontrolovať tutoriál, denné úlohy, udalosti, úspechy a odmeny vrátane uloženia a jednorazového prevzatia.
- [ ] Skontrolovať preklady SK/EN/CZ/RU, chýbajúce texty, placeholdery a texty mimo panelov.

**Hotovo, keď:** žiadne nefunkčné tlačidlo, nedokončený panel alebo kritická chyba, ktorá bráni hre.

### 6. Ukladanie a Co-op

- [ ] Otestovať vytvorenie, načítanie, prepínanie a mazanie slotov v sólo aj Co-op režime.
- [ ] Otestovať automatické zálohy, import/export a migráciu starších uložených hier; poškodený save nesmie prepísať platný.
- [ ] Otestovať súčasnú stavbu, nákupy, personál, udalosti a odmeny hostiteľa aj hosťa.
- [ ] Otestovať odpojenie, opätovné pripojenie, stratu paketov a ochranu pred duplicitnými transakciami.
- [ ] Overiť skutočné PeerJS spojenie medzi dvoma Android zariadeniami cez internet.

**Hotovo, keď:** save/load/migrácie prejdú automatickými testami a dve fyzické zariadenia zvládnu súvislú Co-op reláciu bez straty alebo zdvojenia postupu.

### 7. Android, ovládanie a výkon

- [ ] Otestovať Android telefón aj tablet, portrét aj šírku; HUD, modálne okná, dotyk, zoom a safe-area.
- [ ] Overiť klávesnicu a gamepad tam, kde sú podporované.
- [ ] Zmerať FPS, pamäť a odozvu pri plnom hoteli, veľkom počte hostí a počas počasia/efektov.
- [ ] Opraviť prekrývanie panelov, nečitateľné texty a výrazné poklesy výkonu.
- [ ] Overiť PWA štart, service worker cache a aktualizáciu bez straty uloženia.

## P2 — finálne vydanie

- [ ] CI na poslednom commite: Node 24, kontrola kódu, regresné testy a E2E.
- [ ] Záverečný ekonomický a AI report pre všetkých 6 svetov, viac seedov a dlhší beh; výsledky musia byť vysvetlené.
- [ ] Manuálny test na Android telefóne a tablete.
- [ ] Reálny Co-op test na dvoch zariadeniach a dvoch internetových pripojeniach.
- [ ] Skontrolovať verziu, README, PWA manifest/cache, zálohovanie a zoznam známych obmedzení.

## Dodávací postup — dokončiť hru, nie testovací projekt

Pracuje sa po ucelených herných blokoch. Každý blok musí priniesť viditeľne dokončenú alebo opravenú časť hry, nie iba ďalšiu diagnostiku.

1. **Uzavrieť existujúce systémy:** ekonomika a hodnotenie → hostia a personál → všetky budovy/služby a udalosti → kapitoly a progres → uloženia a Co-op → Android/HUD/výkon.
2. V každom bloku najprv prejsť celý herný tok od vstupu hráča po výsledok (napr. hosť príde → dostane izbu → vyberie službu → zaplatí → ovplyvní spokojnosť → odíde).
3. Opraviť koreňové príčiny a dokončiť všetky súvisiace vetvy naraz. Nepridávať samostatné diagnostické systémy, ak konkrétne rozhodnutie nemožno urobiť bez nich.
4. Testy spúšťať primerane zmene: rýchla kontrola po úprave, relevantná regresia pri dokončení bloku a plný CI/E2E pri integračnom bode. Dlhé 30-minútové simulácie nespúšťať po každej drobnosti; použiť ich iba pri uzatváraní ekonomiky/progresu alebo pred vydaním.
5. Po každom bloku commitovať priamo do `main`, skontrolovať CI a nasadenie a stručne uviesť, čo už hráč môže reálne robiť.
6. [x] Rozsah je uzamknutý na existujúcu hru: žiadne nové svety, veľké rozšírenia ani nové systémy, kým základná hra nebude pripravená na vydanie.
7. Úlohu označiť [x] až po dôkaze. Simulácia/mock nikdy nenahrádza reálny Android alebo internetový Co-op test.
8. Po dokončení bloku aktualizovať tento plán; dokončené položky presunúť do stručného overeného stavu.

**Pravidlo dokončenia:** radšej jeden celý spoľahlivý herný tok než desať čiastkových opráv a ďalší nekonečný report.

## Audit funkčnosti a vizuálu — 15. 12. 2026

**Stav: prebieha; hra zatiaľ nie je potvrdená ako plne funkčná.**

- [x] Aktuálny CI na commite `ea3c9ea`: úspešný. Výsledok: 125/125 jednotkových testov a 40/40 E2E testov, bez preskočených testov. GitHub Pages deployment tiež úspešný.
- [x] Preverené statické HTML ovládanie: 95 tlačidiel celkovo, z toho 75 s vlastným ID; ďalšie tlačidlá sa vytvárajú dynamicky. Štyri tlačidlá zobrazenia HUD nemajú vlastný JS odkaz podľa ID, pretože používajú spoločný obslužný mechanizmus `data-hud-visibility`. Denná odmena v kalendári dostáva `onclick` pri vykreslení kalendára. `upClose` sa vytvára dynamicky, nejde o chýbajúci prvok.
- [x] Preverené existujúce vizuálne E2E: mobilné hlavné menu a overflow, šesť svetov a ich farebné palety, tierované budovy a heatmapa vo všetkých svetoch, hráčova chôdza, pohyb postele, vozidlo a screenshoty máp/menu.
- [x] Preverené existujúce Co-op E2E: hostiteľsky vytvorená miestnosť, pripojenie druhého klienta cez testovací HTTP relay, nákup hostiteľa synchronizovaný ku klientovi, nákup hosťa aplikovaný hostiteľom a vrátený hosťovi, pohyb oboma smermi a obnova po simulovanej strate paketov.
- [ ] Vizuálne ešte nie je pokryté samostatným dôkazom každé jednotlivé zariadenie/budova, všetky typy hostí a zamestnancov, všetky stavy služieb a minihier, efekty udalostí a všetky vrstvy máp. Aktuálne testy dokazujú len vybrané reprezentatívne scény.
- [ ] Nie je E2E overené každé tlačidlo a každá akcia v dynamických paneloch (HQ, nábor, vylepšenia AI, financie/ceny, smeny/zóny, úspechy, vzhľady, kapitoly a denné odmeny).
- [ ] Co-op test nepokrýva všetky vzdialené akcie. Sieťový prijímač obsahuje spracovanie nákupov, náboru, vylepšení, cien, zón a zmien smien, úspechov, tém, rolí, denných odmien, kapitol, HQ operácií, check-inu a batožiny, ale väčšina týchto ciest ešte nemá samostatný dvojklientsky E2E dôkaz.
- [x] Samostatný dvojklientsky E2E test recepcie a batožiny v `tests/e2e/coop-sync.spec.js` je aktívny a prešiel: prompt sa otvorí hosťovi, odpoveď hosťa sa aplikuje na autoritatívny stav hostiteľa. Nezamieňať ho s pokrytím všetkých ďalších Co-op akcií.
- [ ] Reálne spojenie PeerJS cez internet na dvoch Android zariadeniach nie je potvrdené automatickým mock testom.


- [x] Rozšírený dvojklientsky E2E test overuje, že hosť zmení spoločné ceny, pracovnú smenu, zónu upratovania, automatické prestávky, rolu, pridelenie pobočky a vyzdvihnutie úspechu; hostiteľ aj hosť dostanú rovnaký výsledný stav. Testuje aj presun zásob medzi pobočkami.
- [x] Co-op E2E ovláda skutočné prvky rozhrania hosťa (personál, smena, prestávky, zóna, financie/ceny, rola, úspechy a centrála), nie iba interné funkcie. Opravené okamžité prekreslenie pobočky po odoslaní hosťovskej zmeny.
- [x] Dvojklientsky HUD E2E overuje hosťov návrat na recepciu, teleport k partnerovi, ping, rýchlu správu, šprint a vyprázdnenie inventára; hostiteľ prijme a aplikuje príslušné akcie.
- [x] Centrála používa pridelenú pobočku správne pre oboch hráčov aj pri presune zásob; E2E overuje hosťov aj hostiteľov presun zo správnej pobočky.
- [x] Opravené Co-op ovládanie centrály: hosťov výber pobočky hostiteľa je zakázaný a zoznam pobočiek označuje ako aktívnu skutočne pridelenú pobočku daného hráča, nie iba hostiteľov aktuálny svet.
- [x] Statický inventár vykresľovania: 22 typov stavieb v definíciách svetov; 20 služieb/typov má samostatnú vetvu vykresľovania podľa typu, izby a sklad sa vykresľujú samostatnými spoločnými vrstvami.
- [ ] Vizuálne screenshoty stále nepreukazujú pixelovo správne vykreslenie každej jednotlivej stavby, úrovne a interakčného stavu. Testy vykreslenia celej mapy kontrolujú aj všetky stavby, ale neoverujú každý objekt samostatne.
- [ ] Co-op vzdialené akcie sú pokryté reprezentatívne, nie úplne: stále treba dvojklientsky overiť nábor zamestnancov, vylepšenia AI, prestíž, vzhľady/témy, denné a kapitolové odmeny, nominácie/synergie/akvizície centrály a všetky okrajové prípady.

**Ďalší krok:** vytvoriť úplnú maticu ovládacích prvkov (solo / hostiteľ / hosť / očakávaný výsledok), doplniť cielené testy pre nepokryté akcie a až potom označiť konkrétne ovládanie za funkčné alebo opraviť preukázané chyby. Vizuálny inventár musí prejsť všetky budovy a stavy, nielen farebné palety.

