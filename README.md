# Hotelový reťazec 4.0.7

Hotel Tycoon je prehliadačová manažérska hra pre jedného alebo dvoch hráčov. Buduj hotel, obsluhuj hostí, zarábaj a staraj sa o každodennú prevádzku. Hra ponúka šesť svetov: Mestský Grand Hotel, Plážový Rezort, Horský Ski Rezort, Kráľovský Luxusný Palác, Futuristický Ostrov a Safari Rezort.

## PR 8 – Co-op, uloženia a mobilný HUD

- v4.0.7 zabraňuje uloženiu dočasného náhľadu ako novej hry; Co-op má 8-miestne kódy, obnovuje spojenie so signalizačným serverom a pri kolízii vytvorí nový kód.
- Hráč 2 v Co-ope nemôže spustiť Prestige ani upratať inventár hostiteľa; chýbajúci finančný údaj v čiastočnom stave zachová poslednú známu hodnotu.
- Všetkých šesť svetov má štyri kapitoly. Mobilný HUD ukladá prepínače úloh/udalostí a kapitolu do kompaktnejšieho rozloženia.
- Načítanie novej verzie už automaticky neobnovuje stránku počas hry.
- Odstránené nepoužívané PNG a duplicitné testovacie spúšťače; funkčné Canvas vykresľovanie ostáva bez zmien.

## PR 7 – Vizuálne oživenie 2.5D canvasu

- v4.0.6 prekresľuje postavy v Canvas-e podľa roly a sveta a pridáva 2.5D materiálové rámy na postavené budovy.
- v4.0.5 kreslí postele priamo vrstveným Canvasom, animuje obsadené izby a hráčov a posiela mince až k počítadlu financií.
- v4.0.4 pridáva ilustrované postavy, samostatné prepínače úloh/udalostí a priebežnú synchronizáciu financií a cien v Co-ope.
- v4.0.3 zjednocuje presné palety pre všetkých šesť svetov, tematizuje budovy, interiéry, recepciu a postavy a smeruje Co-op check-in aj triedenie kufrov hráčovi, ktorý prišiel k recepcii.
- Aplikácia je stále statický Vanilla JS projekt: bez bundlera, build kroku, TypeScriptu a ES modulov. Skripty sú globálne a načítavajú sa cez `<script>` značky v `index.html`.
- Šesť samostatných svetov si zachováva unikátne pravidlá/suroviny aj spoločnú hernú simuláciu. Canvas má offscreen statickú vrstvu mapy a mobilné rozlíšenie je obmedzené na DPR 1,75.
- Vizuálne efekty budov, plávajúcich odmien, tematických vozidiel, vtákov, stôp a počasia sú len prezentačné; nemenia snapshoty a deterministickú logiku hostiteľa. `prefers-reduced-motion` obmedzí animácie a častice.
- Mesto: ranné/večerné špičky, kongresy a kontakty. Pláž: príliv/odliv, Beach Party a slnečné body. Hory: mráz, vykurovanie a energia. Palác: VIP a kráľovské nároky s reputáciou. Ostrov: automatizácia a technológie. Safari: expedície, zvieracie zóny a trofeje.
- Vstupné poverenia svetov sú postupné: Palác sa odomkne Prestige-om z Hôr, Ostrov z Paláca a Safari z Ostrova. Každá pobočka má vlastné pravidlá, hosťovské váhy, zoznam budov a kapitoly.
- Procedurálna hudba a nízko-hlasitý ambient sa vytvárajú cez Web Audio API, bez audio súborov z internetu. Zvuk a hudba/ambient majú ovládanie hlasitosti aj režimy Všetko / Len efekty / Ticho. Prehliadač aktivuje zvuk po interakcii.
- Sólo aj Co-op majú tri nezávislé sloty. Nová Co-op miestnosť sa vytvorí len v prázdnom slote; načítanie uloženého postupu je samostatné tlačidlo. Mazanie odstráni vybraný save aj jeho automatické zálohy.
- Gamepad: ľavý stick a d-pad pohyb, A šprint, B návrat domov, X menu, Y vylepšenia, Start/Options zvuk.
- Klávesnica: WASD/šípky pohyb, `H` heatmapa, `P` stiahne pohľadnicu z canvasu bez HTML HUD, `C` vysoký kontrast, `M` otvorí rýchlu ponuku, `Escape` zatvorí panely.
- V rýchlej ponuke → **Klávesové skratky** možno zmeniť štyri akcie; nastavenie zostane uložené v prehliadači. Pohybové klávesy a Escape sú rezervované. Duplikované skratky sa neprijmú.
- Mobilná rýchla ponuka poskytuje kalendár denných úloh s históriou odmien. Odmena po prevzatí zmizne z HUD; kapitola sa zobrazí s popisom a priebehom až po prvom pokroku.
- Tutoriál začína štartovacím kapitálom, navedie na prvú stavbu a otvorí správnu záložku Nábor AI. Dlhé panely majú pripnuté tlačidlo zatvorenia.
- Zvuk ani fonty sa nenačítavajú z externého servera. Systémové fonty zlepšujú offline štart a service worker má cache `hotel-tycoon-v4.0.7`.

### Parametre testovania a ladenia

- `?debug=1` zobrazí panel diagnostiky a herné debug akcie; `?bot=1` spustí automatického testovacieho hráča, ale **nedá mu právomoci** debug ovládačov.
- `speed=1|2|4|8|16|32` nastaví rýchlosť testovacieho bota, `turbo=1` zrýchli simulačný krok.
- `mocknet=1` umožní lokálny Co-op testovací server. Bežná Co-op komunikácia naďalej používa PeerJS; offline PWA môže hrať sólo.

### Modulový prehľad

| Súbor | Úloha |
| --- | --- |
| `js/config.js` | Verzia, konštanty, pravidlá, definície svetov, budov a kapitol |
| `js/state.js` | Uloženia a migrácie, kapitoly, odmeny, ekonomické štatistiky a integrita stavu |
| `js/daily-challenges.js`, `js/tutorial.js` | Offline výzvy podľa dátumu a postup prvého hrania |
| `js/economy.js`, `js/events.js`, `js/guests.js` | Ceny, príjmy/náklady, udalosti, hostia a dopyt |
| `js/nav.js`, `js/sim-*.js` | Navigácia postáv a simulačné systémy služieb, udalostí a personálu |
| `js/draw.js`, `js/audio.js` | Canvas a obrazové vrstvy, efekty, proceduralizovaný zvuk a svetové ambienty |
| `js/ui.js`, `js/hq.js`, `js/lang.js` | Ovládanie a panely, centrála, prístupnosť, preklady |
| `js/net.js`, `js/main.js`, `js/debug.js` | Co-op správy, simulačný cyklus, vstupy a diagnostika |

Poradie `<script>` značiek v `index.html` vyjadruje závislosti. `npm run check` spúšťa syntax, ESLint a jednotkové/regresné testy; `npm run test:e2e` spúšťa browserové skúšky na Chromium vrátane šiestich svetov a Co-opu.

## Spustenie

Hra je statická webová aplikácia bez samostatného buildu a inštalácie závislostí. Otvor ju cez nasadenú webovú adresu alebo spusti lokálny server v koreňovom priečinku:

```bash
python3 -m http.server 8000
```

Potom otvor [http://localhost:8000](http://localhost:8000). Na nasadenie a inštaláciu PWA použi HTTPS; `localhost` je pri vývoji výnimka.

## PR 6 – Ekonomika 4.0 (v3.14.0)

- Všetkých šesť svetov používa rovnakú investičnú krivku. `payMult` je iba jemné doladenie (1,00–1,06). Rozdiely ostávajú v pravidlách, atrakciách a surovinách.
- Trhová cena reaguje na sezónu, počasie a obsadenosť; automatická trhová zložka je obmedzená na 0,80–1,20. Ručná cenová politika ostáva zachovaná. Vyššia cena tlmí dopyt.
- Financie oddeľujú prevádzkový výsledok **bez odmien**, investície/nábor a cash flow. Stavby, vylepšenia a nábor už nie sú prevádzkovou údržbou. Staré uložené hry nemajú spätne zrekonštruované historické investície.
- Tutoriál v Meste sprevádza stavbou, náborom, prvou kapitolou a Centrálou. Dá sa preskočiť a postup sa ukladá.
- Denná výzva je offline a deterministická zo skutočného dátumu **UTC** a verzie generátora. Bežné hranie neposúva kalendár. Výzva má modifikátor dopytu/nákladov a peňažnú aj surovinovú odmenu. Surovina patrí pobočke, v ktorej bola výzva vydaná; odmenu možno vyzdvihnúť iba raz. Staršia rozpracovaná výzva sa migráciou neresetuje. Hosť používa výzvu hostiteľa.
- `?debug=1` sprístupní tlačidlá pre pobočky, peniaze, všetkých 6 surovín, ďalší deň, počasie, príliv, udalosť a kapitolu. Dostupné sú len v sólo hre alebo hostiteľovi. **Zásahy sa ukladajú**, nastavia `debugUsed` a menia postup. Pre čistý test začni novú hru. Debug deň posúva iba herný dátum; nesimuluje celodenný zisk. Samotné `?bot=1` tieto zásahy nepovoľuje.
- Uložené hry migrujú na schému 8, pôvodný migračný backup zostáva zachovaný. Verzie HTML, skriptov a PWA cache sú zjednotené.

### Testy a automatický balančný report

Vyžaduje Node.js 22 alebo novší. V koreňovom priečinku:

```bash
npm ci
npm run check
npx playwright install --with-deps chromium
npm run test:e2e -- --workers=1
npm run balance
npm run balance -- --seconds=3600 --json
npm run balance -- --seconds=300 --seed=42
```

`npm test` zahŕňa test reportu všetkých šiestich svetov na prvých 300 sekúnd, deterministickosť, preklady, migráciu, tutoriál, výzvy, účtovanie a debug.

Unit testy používajú natívne `node:test` v jednom procese; každý herný test má vlastnú VM. Pôvodný procesovo izolovaný režim je `npm run test:isolated`. Ak Playwright Test worker v obmedzenom prostredí zamŕza, `npm run test:e2e:serial` vykoná tie isté telá testov postupne cez reálny Chromium a oficiálny `expect`. Tento náhradný režim nie je štandardný Playwright runner; jeho výsledok sa vykazuje osobitne. Používa iba fixtures `page`, `context`, `browser`, ktoré sú v týchto súboroch; nenahrádza všeobecný fixture/hook mechanizmus Playwrightu.

`npm run balance` štandardne preverí všetkých šesť svetov so seedmi **7, 42, 2026**, s limitom 1 800 herných sekúnd na scenár. `--seconds` podporuje 300–14 400 sekúnd. Dlhšie reporty môžu trvať niekoľko minút.

Report používa skutočný `fresh()` a produkčné `sim()` s krokom 0,05 s, seedované náhodné čísla a produkčného bota s rozumnou prioritou stavieb. Každý svet sa preveruje izolovane s počiatočnou hotovosťou **0**, bez prestíže, importov, debug peňazí a umelo dokončených cieľov. Bot používa bežný návrat Domov s 15-sekundovým cooldownom pri problémoch s navigáciou; počet pokusov je transparentne uvedený v `homeRecoveries`. Nie je to model človeka ani test celej odomykacej cesty medzi svetmi. Grafika a vstupné zariadenia sa v Node nevykresľujú.

`firstProfitSeconds` je prvý kladný kumulatívny prevádzkový výsledok bez eventových/úlohových odmien a investícií (vzorkovanie každú sekundu). `minOperatingProfitFirst300` zachytáva minimum tohto výsledku v prvých 300 s. `at300` uvádza výsledok, hotovosť, investície a cash flow osobitne. `chapterTimes` sú skutočné úspešné prevzatia každej kapitoly. **`completedSeconds: null` znamená nedokončené v limite**, nie úspech ani odhad. `finalState` ukazuje zostávajúce podmienky. Skript skončí chybou pri zápornom prevádzkovom výsledku v prvých 5 minútach alebo pri chybe simulácie.

Bez servera nemožno spoľahlivo zabrániť úmyselnej úprave systémových hodín alebo uložených dát. Bežný návrat hodín späť už vydanú výzvu znovu neotvorí.

## Základné hranie

Začni cez **✨ Nová hra**, prípadne pokračuj uloženým postupom. Rozširuj hotel o izby, sklady a služby, napríklad reštauráciu, wellness, bazén, kino, kasíno a atrakcie Východného krídla. V hre pomáhaš hosťom s ubytovaním a batožinou, dopĺňaš zásoby, upratuješ, recykluješ odpad a riešiš poruchy či zlodejov. Aktuálne úlohy a upozornenia sa zobrazujú v HUD.

Zarábaj poskytovaním služieb, sleduj hodnotenie hostí a upravuj ceny izieb, reštaurácie, wellness a kina. Panel financií zobrazuje príjmy, výdavky a obsadenosť. Hotel postupne odomyká hostí, udalosti, odmeny a ďalšie možnosti rozvoja.

### Personál a rozvoj

- Najímaj AI zamestnancov na recepciu, upratovanie, batožinu, wellness, reštauráciu, bezpečnosť, atrakcie, opravy a ďalšie služby.
- V **Manažmente personálu** sleduj úroveň, energiu, úlohy a mzdy; nastav pracovnú smenu a automatické prestávky. Upratovačky môžeš priradiť k zónam.
- V **Kancelárii vylepšení** zvyšuj vlastnosti hráča, najímaj personál a vylepšuj jeho pohyb, prácu a špeciálne schopnosti.
- Úspechy prinášajú odmeny a Prestige body. Po dokončení všetkých stavieb na svete môžeš použiť **Prestige**: obnoví jeho postup a sprístupní ďalší svet. Body míňaj v strome schopností na trvalé vylepšenia.
- Šatník ponúka obleky s hernými bonusmi; úspechy odomykajú aj alternatívne farebné štýly hotela.

Ďalšie panely obsahujú recenzie hostí, štatistiky hotela, nastavenia zvuku, výber sveta a históriu zmien. V hlavnom menu nájdeš prepínač jazykov **SK / EN / CZ / RU** a možnosť exportovať alebo importovať zálohu postupu.

## Ovládanie

### Počítač

- **WASD** alebo **šípky** – pohyb postavy.
- **Koliesko myši** alebo tlačidlá **➕ / ➖** na obrazovke – priblíženie a oddialenie.
- Tlačidlá v hornom paneli otvárajú správu hotela, personálu, financií, úspechov, štatistík, sveta, šatníka a zvuku.

### Mobil a tablet

- Potiahni prstom po hernej ploche; virtuálny joystick sa aktivuje pod prstom.
- Tlačidlami **➕ / ➖** uprav priblíženie.
- **⚡** – krátky šprint; po použití sa dobíja.
- **🏠** – rýchly návrat na recepciu.
- **🗑️** – vyprázdni inventár, keď nesieš predmety.
- V Co-ope **📍** označí tvoje miesto a **💬** otvorí rýchle správy.

Hra nemá minimapu. Na orientáciu môžeš použiť priblíženie, smerové značky v hernom svete a v Co-ope šípku k partnerovi.

## Co-op pre dvoch hráčov

Co-op vyžaduje internetové pripojenie a používa PeerJS.

1. **Hostiteľ** vyberie **👥 Vytvoriť Co-op miestnosť** a pošle druhému hráčovi zobrazený 8-miestny kód.
2. **Hráč 2** zadá kód do poľa **Kód** a vyberie **🔗 Pripojiť sa**.
3. Hostiteľ spustí hru tlačidlom **🚀 Spustiť hru**. Obaja hráči zdieľajú postup hotela a môžu plniť spoločné úlohy.

V hre možno prepínať Co-op rolu (univerzál, recepcia a stavby alebo logistika a servis), teleportovať sa k partnerovi a posielať mu značky či rýchle správy. Ak sa spojenie preruší, hráč 2 môže skúsiť **🔄 Znova**; hostiteľ môže Co-op ukončiť tlačidlom **🚪 Odpojiť Co-op**.

## Ukladanie a PWA

Postup sa automaticky ukladá v úložisku prehliadača. **✨ Nová hra** pred vymazaním existujúceho postupu vyžiada potvrdenie. Záloha umožňuje preniesť postup medzi zariadeniami cez exportovaný kód.

Hru možno nainštalovať ako PWA z moderného prehliadača, ak je nasadená cez HTTPS. Service worker ukladá súbory aplikácie do vyrovnávacej pamäte; Co-op naďalej vyžaduje internet.

## Testovanie

Závislosti a prehliadač Playwright nainštaluj príkazmi `npm ci` a `npx playwright install chromium`. Na Linuxe môže byť potrebné nainštalovať aj systémové závislosti cez `npx playwright install --with-deps chromium`.

- `npm test` – regresné testy hernej logiky.
- `npm run test:e2e` – smoke testy v prehliadači.
- `npm run test:all` – spustí obe sady testov.

## Štruktúra projektu

- `index.html` – jediná stránka; poradie `<script>` značiek určuje poradie načítania (globálne skripty, bez modulov).
- `js/config*.js` – verzia, témy, rozloženie máp, stavby, kapitoly a pravidlá svetov.
- `js/state*.js` – predvolený stav, migrácie, ukladanie, výzvy, personál, Co-op a akcie hráča.
- `js/sim-*.js`, `js/economy.js`, `js/events.js`, `js/guests.js`, `js/nav.js` – simulácia.
- `js/draw*.js` – Canvas vykresľovanie (efekty, interiéry, statické pozadie, postavy, hlavná slučka kreslenia).
- `js/ui*.js`, `js/hq.js`, `js/lang*.js` – rozhranie, panely a preklady.
- `js/main-loop.js`, `js/bot.js`, `js/main.js` – herná slučka, debug/auto-bot (`?debug=1`, `?bot=1`) a štart.
- `style*.css`, `touch.css` – štýly; `sw.js` – offline cache (zoznam súborov držať v súlade s `index.html`).
- `tests/helpers/game-harness.cjs` – simulované prostredie pre unit testy (`createGame`).
