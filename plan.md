# HOTEL TYCOON 5.0 — MASTER PLAN PRE VEĽKÉ PREPRACOVANIE

**Cieľ:** zmeniť Hotel Tycoon z hry založenej najmä na odomykaní budov, krátkych aktivitách a vyberaní tržieb na živý hotelový manažment, v ktorom hostia majú skutočný pobyt, personál reálne pracuje a každý svet ponúka vlastnú stratégiu.

**Pravidlá realizácie**
- Najprv pochopiť existujúci systém a jeho dátové kontrakty; nevytvárať paralelné/duplicitné mechaniky.
- Zachovať existujúce svety, budovy, uložené hry a funkčné systémy. Odstraňovať alebo zlúčiť iba po preukázaní duplicity alebo slepej uličky.
- Každá etapa musí mať regresné testy, kontrolu mobilného ovládania a merateľné kritériá dokončenia.
- Po každej väčšej zmene: test → screenshot/overenie UI → oprava → opakovaný test. Používať existujúci rýchly testovací setup, nie zbytočne opakovane inštalovať prehliadač.
- Pri väčších zmenách aktualizovať tento plán a zapisovať commity, testy, známe obmedzenia a ďalší krok.
- Nepridávať nové profesie ani ďalšie budovy iba kvôli množstvu obsahu. Najskôr naplno využiť existujúce systémy.
- Priorita platformy: Android telefóny a tablety; ovládanie musí byť použiteľné dotykom, neskôr aj klávesnicou/myšou.
- Nevykonávať veľký prepis naraz. Dodávať malé, kompatibilné a overiteľné etapy.

## Stabilizácia po audite — 21. 12. 2026
- [x] Renderer používa interpolovanú fázu a pohyb hostí, personálu a zlodeja; pracovný symbol personálu číta z `actIcon`. Výber pohybu už nezávisí od názvu služby.
- [x] Zakúpené outfity riadia farbu a pokrývku hlavy; základný manažér zachováva tematický vzhľad sveta a rozlíšenie hráčov.
- [x] Visual cache odstraňuje už nevykresľované entity po snímke; sieťové predikcie `p0`/`p1` ostávajú zachované. Bez úprav save schémy alebo simulačných pravidiel.
- [x] Zosúladené metadáta verzie 4.0.9, preklad noviniek a regresné testy (test režijných nákladov porovnáva rovnaké denné podmienky).
- [x] Lokálne `npm run check`: syntax, ESLint a 173/173 regresných testov; päť nových testov renderera najprv reprodukovalo chyby. Skontrolovaných aj 96 kombinácií farieb outfitov v šiestich svetoch pre oboch hráčov.
- [ ] Vizuálne overenie na Android zariadení a reálny Co-op; lokálne E2E Chromium nemá dostupnú binárku.
- [ ] Ďalej: rozšíriť ochranu pred prekrývaním menoviek, overiť Z-sorting budov/nábytku a profilovať výkon; následne opraviť rozsah mazania PWA cache (iba vlastné cache hry).
- Automatické npm workflow a uloženia hráčov sa nemenia.

## Auditný základ — 15. 12. 2026

### Následné overenia a stav opráv — 15. 12. 2026
- [x] Kalibrácia cieľového hodnotenia upravená z `1 + spokojnosť / 20` na `1 + spokojnosť / 25`; pri 85 % spokojnosti je cieľ 4,4 hviezdičky. Regresný test používa platný profil hosťa.
- [x] Diagnostický report zosúladený s rovnakým vzorcom hodnotenia.
- [x] Oprava svadobného checkoutu započítava hosťa pri odchode z izby aj vtedy, keď pokračuje na atrakciu; evidencia je chránená proti dvojitému započítaniu.
- [x] Podmienky svadby sprísnené: začína len pri aspoň dvoch voľných izbách a prázdnom rade recepcie; počet hostí sa prispôsobí dostupnej kapacite.
- [x] CI na commite `d8f9e252`: `npm run check` a `npm run test:e2e` prešli; GitHub Pages deploy úspešný.
- [ ] Opakovaný 18-scenárový audit na `d8f9e252` je spustený, ale simulácia zatiaľ nedokončila krok 30-minútových behov. Výsledok svadobnej opravy preto ešte nie je potvrdený.
- [x] Preskúmanie watchdog hlásení: ide o automatizovaného hráča, ktorý preskakuje zablokovanú úlohu/trasu a vracia sa na bezpečnú pozíciu; nejde o priamy dôkaz zaseknutia hostí alebo personálu.
- [x] Preskúmanie životného cyklu: výber aktivity sa dnes vykonáva pri checkoute izby, ale po dokončení väčšiny atrakcií a služieb sa volá `finishGuestSatisfaction` a hosť sa posiela do režimu `leave`. Viac-krokový pobyt preto vyžaduje spoločný bod dokončenia aktivity, nie iba ďalšie úpravy váh výberu.
- [ ] Viac-krokový pobyt – prvá implementačná vrstva: spoločné `continueGuestStay` / `completeGuestActivity`, limit troch rezervovaných aktivít na pobyt a napojenie úspešných dokončení služieb/atrakcií; čaká na CI a regresné testy.
- [x] Prvá vrstva viac-krokového pobytu zapojená do úspešných dokončení 10 služieb/atrakcií a check-outu izby; WC úspešné dokončenie je teraz tiež súčasťou spoločného prechodu.
- [x] CI oprava: test svadobného check-outu zosúladený s centrálnym `continueGuestStay`; úspešné WC dokončenie je napojené na viac-krokový pobyt.
- [ ] Dĺžka progresu: seed `world=1, seed=42` nedokončil kapitoly ani do 900 s po zavedení viacerých aktivít; diagnostický test teraz meria celý 1 800 s horizont a vypíše stav kapitoly, ak sa nedokončí.
- [ ] Svadby: kapacitná brána uvoľnená z prázdnej fronty na maximálne 4 čakajúcich hostí, pri zachovaní aspoň 2 voľných izieb; čaká na nový audit.
- [ ] Svadby: audit `d8f9e252` potvrdil 0 spustení v 18 scenároch (nie 0 úspešných/veľa zlyhaní); treba doplniť diagnostiku podmienok spustenia a až potom upraviť kapacitnú bránu.
 
### Výsledky 30-minútového balančného auditu
- [x] Dokončených 18 scenárov: 6 svetov × 3 seedy; všetky dokončili kapitolu.
- [x] Priemerná spokojnosť hostí približne 85,0 % (rozsah 82,6–87,4 %).
- [x] Priemerné hodnotenie približne 4,988 hviezdičky.
- [x] Nulové nezaplatené účty vo všetkých 18 scenároch.
- [x] Priemerný čas dokončenia približne 699 sekúnd; jednotlivé svety sa pohybovali približne od 611 do 878 sekúnd.
- [x] Zaznamenaných 478 úspešných a 30 neúspešných dynamických udalostí; všetkých 30 zlyhaní bolo typu wedding.
- [x] Zachytených 26 automatizovaným hráčom označených zaseknutí: odpad 11, stavba 8, batožina 2, dynamická udalosť 2, recyklácia 1, upratovanie izby 1, reštauračná obsluha 1. Ide o signály na preskúmanie, nie automaticky potvrdené chyby NPC.
- [x] CI npm run check a npm run test:e2e úspešné na commite ca0f8e0; GitHub Pages deploy úspešný.
- [ ] Po budúcich zásadných zmenách opakovať 18-scenárový audit a porovnať výsledky s týmto základom.

### Hlavné nedostatky a príležitosti z auditu
1. **Pobyt hostí je príliš krátky a plytký.** Súčasný tok je prevažne príchod → izba → jedna aktivita → odchod. Hostia nemajú dostatočne bohatý viac-krokový pobyt.
2. **Sloboda výstavby je obmedzená.** Budovy sa odomykajú a umiestňujú prevažne podľa predpripraveného zoznamu; hráč nemá dostatočný vplyv na priestorové plánovanie.
3. **Niektoré atrakcie sú časovače s tržbou.** Potrebujú skutočnú prevádzku, fronty, rezervácie, služby a rozhodnutia hráča.
4. **Niektoré profesie sú skôr pasívne ekonomické modifikátory.** Kino/Lounge/heliport najmä zbierajú hotovosť; kuchár zrýchľuje zásoby; čašník mal v audite približne 97,4 % nečinnosti. Incidentné roly treba hodnotiť podľa počtu incidentov, nie iba podľa nečinnosti.
5. **Personál trávi priveľa času cestovaním.** Upratovačka približne 92,5 % a poslíček 84,7 % času v pohybe. Potrebné sú pracovné zóny, lepšie plánovanie trás, zoskupovanie úloh a meranie čakacích radov.
6. **Svadobné udalosti sú nespoľahlivé.** V 18 scenároch zlyhalo všetkých 30 zaznamenaných svadobných udalostí; ostatné typy udalostí v týchto behoch zlyhanie nemali. Najprv zistiť príčinu a opraviť férovosť/úspešnosť.
7. **Hodnotenie hotela môže byť príliš štedré.** Pri spokojnosti okolo 85 % je priemer takmer 5 hviezdičiek; preveriť výpočet a väzbu hodnotenia na kvalitu pobytu.
8. **Neskoršie svety majú slabšiu mechanickú identitu.** Palác, futuristický ostrov a Safari sa nesmú odlišovať iba témou a pasívnymi bonusmi.
9. **Mobilná orientácia potrebuje zlepšenie.** Chýba minimapa a rýchly prehľad úloh, hostí, zamestnancov a problémov na rozľahlej mape.
10. **Dlhodobá motivácia je príliš založená na opakovaní.** Denné úlohy a kapitoly sa často vracajú k rovnakým činnostiam; treba viac rôznorodých cieľov, udalostí a strategických rozhodnutí.
11. **Technické riziká pri rozširovaní.** Globálne Vanilla JS moduly, lokálne uloženia bez cloudovej synchronizácie, neoverené reálne Co-op hranie na dvoch Android zariadeniach a chýbajúce výkonnostné limity pri veľkom počte hostí.
12. **Nie je dôvod začínať od nuly.** Existuje šesť svetov, budovy, hostia, ekonomika, 14 profesií, udalosti, kapitoly, Prestige, centrála, PWA a základné Co-op systémy. Cieľom je postupná prestavba a prepojenie, nie zahodenie obsahu.

## Poradie realizácie — Hotel Tycoon 5.0

### FÁZA 0 — Stabilizácia, diagnostika a základné merania
**Priorita: P0 | Dopad: vysoký | Riziko: nízke až stredné**
- [x] Zaznamenať 18-scenárový audit ako východiskový bod.
- [x] Rozobrať príčiny zlyhaní svadobných udalostí: hostia, ktorí úspešne dokončili pobyt na izbe bez návštevy atrakcie, neboli započítaní do svadobnej skupiny; počítanie bolo naviazané iba na obsluhu služieb. Oprava: započítať úspešný checkout a chrániť hosťa pred dvojitým započítaním.
- [ ] Po oprave spustiť CI a 18-scenárový audit; potvrdiť, že svadobné udalosti už nezlyhávajú z dôvodu nezapočítaného checkoutu.
- [ ] Preskúmať všetkých 26 detekcií zaseknutia podľa konkrétneho tasku; oddeliť falošné pozitíva od skutočne zablokovaných NPC.
- [ ] Doplniť metriky dĺžky pobytu, počtu aktivít na hosťa, čakacích časov, odmietnutých služieb, opakovaných návštev a príčin odchodu.
- [ ] Preveriť vzorec hviezdičkového hodnotenia voči spokojnosti, kvalite izieb, službám a incidentom.
- [ ] Urobiť základný Android výkonový profil: počet hostí, personálu, budov, FPS, čas simulačného kroku a pamäť.
**Hotovo, keď:** svadby majú reprodukovateľné testy úspechu aj zlyhania; zaseknutia sú klasifikované; máme metriky, podľa ktorých sa dajú porovnať ďalšie fázy.

### FÁZA 1 — Živý pobyt hostí (hlavný herný základ)
**Priorita: P0 | Dopad: veľmi vysoký | Riziko: vysoké**

**Technický návrh pred implementáciou (overené podľa aktuálneho toku kódu):**
1. Zachovať `prof` ako profil hostí (typ, rozpočet, trpezlivosť, dĺžka pobytu, preferencie a spokojnosť); nerozširovať ho o dočasný priebeh pobytu.
2. Pridať samostatný, verzovaný objekt `stay` na hosťa: fáza pobytu, počet zostávajúcich/plánovaných aktivít, zoznam dokončených typov, čas pobytu a stav hodnotenia. Všetky polia musia mať bezpečné predvolené hodnoty pri načítaní starých hostí/save dát.
3. Zaviesť jediný centrálny prechod `completeGuestActivity(g, result)`: uvoľní rezerváciu spotu, zapíše výsledok a zmenu potrieb, rozhodne o ďalšom kroku alebo checkoute. Jednotlivé služby nesmú samostatne ukončovať pobyt volaním `finishGuestSatisfaction`, ak má hosť pokračovať.
4. Po checkoute izby a po každej dokončenej aktivite vyberať ďalší krok z existujúceho `pickNextActivityForGuest`; rozhodnutie musí rešpektovať dostupnosť, potreby, preferencie, rozpočet, cenu, počasie, opakovanie a zostávajúci čas pobytu.
5. Oddeliť úspešné dokončenie pobytu od dokončenia jednotlivej aktivity. Recenzia, návrat hosťa, svadobná/Bus/VIP evidencia a finálne účtovanie sa vykonajú presne raz pri skutočnom odchode alebo inom definovanom ukončení.
6. Implementovať po etapách: najprv dátový model a jednotkové testy; potom jedna reprezentatívna atrakcia; následne spoločný adaptér pre ostatné atrakcie/služby/WC/reštauráciu; nakoniec meranie a ladenie ekonomiky.
7. Overený save kontrakt: `save()` ukladá `S`, `quests`, `qi` a `reviews`; aktívne `G.gs` nie sú súčasťou perzistentného save objektu. Preto môže byť `stay` zatiaľ runtime stav hosťa bez zmeny `SAVE_VERSION`. Ak sa neskôr rozhodneme ukladať rozbehnuté pobyty alebo ich prenášať v Co-op snapshot-e, musí sa samostatne doplniť a otestovať explicitná serializácia/migrácia. Neukladať referencie na spoty ani funkcie; používať stabilné identifikátory a obnoviteľný stav.

**Kritické invarianty:** žiadny hosť nesmie držať dve rezervácie naraz; každý spot sa po úspechu, zlyhaní, odchode aj zrušení uvoľní; spokojnosť a recenzia sa uzavrú iba raz; hostia nesmú zostať bez ďalšieho kroku; maximálny počet krokov a čas pobytu musia byť ohraničené; udalosti a odmeny sa nesmú zdvojiť.

- [ ] Navrhnúť dátový model pobytu: príchod, check-in, izba, denný plán, služby, oddych, check-out, recenzia a možný návrat.
- [ ] Hostia môžu počas jedného pobytu využiť viacero aktivít a služieb; odstrániť pevný limit jednej aktivity.
- [ ] Zaviesť potreby a preferencie hostí (komfort, hlad, hygiena, zábava, pokoj, luxus, čas).
- [ ] Zaviesť segmenty hostí s odlišným rozpočtom a očakávaniami: rodiny, biznis klienti, páry, VIP, športovci a ďalšie podľa existujúcej ekonomiky.
- [ ] Pridať požiadavky, sťažnosti, čakanie, spokojnosť po jednotlivých službách a dôvody odchodu.
- [ ] Zaviesť návrat hostí, odporúčania a dlhodobejšiu reputáciu.
- [ ] Prepojiť rezervácie, recepciu, izby, batožinu, reštauráciu a atrakcie do jedného životného cyklu.
- [ ] Udržať výkon simulácie pri väčšom počte hostí a kompatibilitu so starými save dátami.
**Hotovo, keď:** testovací hosť môže počas pobytu absolvovať viac rôznych aktivít, mať požiadavku alebo problém, odísť s odôvodnenou recenziou a prípadne sa vrátiť.

### FÁZA 2 — Hotelové služby, reštaurácia a podujatia
**Priorita: P1 | Dopad: veľmi vysoký | Riziko: stredné až vysoké**
- [ ] Prepracovať reštauráciu na objednávky, jedálny lístok, prípravu jedál, zásoby, špičky a čakanie.
- [ ] Kuchár pripravuje jedlá; čašník preberá objednávku, doručuje ju a stará sa o stoly. Odstrániť samotný abstraktný bonus ako jediný zmysel kuchára.
- [ ] Izbová služba: objednávky jedla, nápojov, uterákov a ďalších potrieb; rozdeliť doručovanie medzi existujúce roly podľa vhodnosti.
- [ ] Kino: premietacie programy, vstupenky, kapacita sály, občerstvenie a návštevnícke fronty.
- [ ] Lounge/skybar: rezervácie, nápoje, VIP hostia, kapacita a kvalita obsluhy.
- [ ] Heliport: plánované prílety/odlety, VIP transfery, batožina a logistika.
- [ ] Svadby, konferencie, oslavy a firemné pobyty: plánovanie priestorov, hostí, personálu, zásob a časového harmonogramu.
- [ ] Udalosti musia mať férové podmienky, jasné upozornenia, prípravnú fázu a možnosť osobnej pomoci hráča.
**Hotovo, keď:** služby majú odlišné funkcie, reálne obsluhujú hostí a podujatie je strategická príprava, nie náhodný trest.

### FÁZA 3 — Skutočný personálny manažment
**Priorita: P1 | Dopad: vysoký | Riziko: stredné**
- [ ] Zachovať 14 existujúcich profesií; nepridávať nové, kým existujúce nemajú plnohodnotnú prácu.
- [ ] Dokončiť samostatné povinnosti kina, Lounge a heliportu; zrušiť závislosť ich hodnoty iba od vyberania hotovosti.
- [ ] Rozšíriť úlohy technika o plánovanú údržbu až po zavedení opotrebovania zariadení.
- [ ] Bezpečnosť: pravidelné hliadky, prevencia, ochrana hostí a riešenie konfliktov/krádeží.
- [ ] Zdravotník: prevencia, prvá pomoc a zdravotné udalosti podľa dopytu.
- [ ] Manažér: rozpis zmien, priority, zóny, tréning a výkon tímu.
- [ ] Pracovné zóny, stanovištia, rezervácie úloh, prioritizácia, odovzdávanie práce a plánovanie trás.
- [ ] Znížiť zbytočné presuny upratovačiek a poslíčkov; zoskupovať blízke úlohy a vyberať ich podľa naliehavosti/dostupnosti.
- [ ] Porovnať 1/2/3 pracovníkov podľa čakacích časov, dokončených úloh, spokojnosti a miezd; limity upravovať iba podľa dát.
**Hotovo, keď:** každá rola má zdokumentované povinnosti, vlastné testy a merateľný prínos; personál nerobí cudzie alebo duplicitné úlohy.

### FÁZA 4 — Slobodnejšia výstavba a plánovanie rezortu
**Priorita: P1 | Dopad: veľmi vysoký | Riziko: veľmi vysoké**
- [ ] Najprv navrhnúť kompatibilný stavebný model a migráciu existujúcich máp/save dát.
- [ ] Umožniť umiestnenie budov na viacerých platných miestach, otáčanie a presúvanie.
- [ ] Zaviesť chodníky/cesty, prístupové trasy, zóny hostí a personálu.
- [ ] Pridať dekorácie a terénne úpravy s dopadom na spokojnosť, orientáciu alebo prestíž.
- [ ] Zlepšiť kolízie, vstupy, dosah, navigáciu a vizuálne hitboxy.
- [ ] Zachovať špeciálne pevné miesta tam, kde to vyžaduje dizajn mapy alebo postup.
- [ ] Otestovať dotykové ovládanie stavby na Android telefóne aj tablete.
**Hotovo, keď:** hráč dokáže vytvoriť viac odlišných, funkčných rozložení hotela bez zablokovania hostí alebo personálu.

### FÁZA 5 — Jedinečná identita všetkých šiestich svetov
**Priorita: P2 | Dopad: veľmi vysoký | Riziko: vysoké**
- [ ] Mestský Grand Hotel: biznis klientela, kongresy, dopravné špičky a firemné zmluvy.
- [ ] Plážový rezort: príliv/odliv, počasie, vodné športy a bezpečnosť pri vode.
- [ ] Horský rezort: vykurovanie, sneh, lanovky, zimné športy a zásobovanie.
- [ ] Kráľovský palác: protokol, kráľovské návštevy, súkromné apartmány a prestížne udalosti.
- [ ] Futuristický ostrov: automatizácia, robotika, energia a výskum.
- [ ] Safari rezort: expedície, zvieratá, ochrana prírody, sprievodcovia a ekoturistika.
- [ ] Každý svet musí mať vlastnú rozhodovaciu slučku, nie iba iné dekorácie alebo pasívny bonus.
**Hotovo, keď:** každý svet má vlastnú mechaniku, ktorú hráč musí aktívne zvládať.

### FÁZA 6 — Ekonomika, výskum a dlhodobá motivácia
**Priorita: P2 | Dopad: vysoký | Riziko: stredné**
- [ ] Prepojiť ceny, kvalitu, rozpočet a segment hostí; hráč volí medzi objemom návštevníkov a luxusom.
- [ ] Zaviesť zmysluplné investície, úvery/záväzky iba ak nebudú vytvárať nefér tresty, zmluvy a konkurenciu.
- [ ] Rozšíriť výskum o odomykateľné prevádzkové možnosti a strategické špecializácie.
- [ ] Rotujúce denné/týždenné výzvy s rôznymi cieľmi a odmenami, nie stále tie isté úlohy.
- [ ] Hotelové značky, prestíž, dlhodobé kontrakty, scenáre a špeciálne výzvy.
- [ ] Zabezpečiť, aby postup nebol iba čakanie na peniaze alebo opakovanie rovnakých činností.
**Hotovo, keď:** hráč má viac životaschopných stratégií a dlhodobé ciele aj po dokončení základnej kapitoly.

### FÁZA 7 — Mobilné UX, výkon, uloženia a Co-op
**Priorita: priebežná P0/P1 | Dopad: vysoký | Riziko: vysoké**
- [ ] Minimapa pevne dostupná na hlavnej obrazovke, navigácia k úlohám a rýchle zameranie na budovu/hosťa/pracovníka.
- [ ] Prehľadné panely potrieb hostí, frontov, problémov, personálu a ekonomiky bez preplnenia obrazovky.
- [ ] Optimalizovať vykresľovanie a simuláciu pre reálne Android telefóny/tablety a veľké počty entít.
- [ ] Otestovať bezpečné uloženie, migrácie save dát a obnovu po prerušení aplikácie.
- [ ] Preskúmať cloudové uloženie a synchronizáciu až po stabilizácii dátového modelu.
- [ ] Co-op: najprv preukázať synchronizáciu dvoch zariadení, spoločný stav, konflikty úprav, reconnect a bezpečné uloženie; neprezentovať základnú implementáciu ako hotový online multiplayer.
- [ ] Zachovať podporu klávesnice/myši pre tablet/desktopové prostredia bez zhoršenia dotykového ovládania.
**Hotovo, keď:** hlavné herné slučky sú stabilné na Android zariadeniach a Co-op je overený v reálnom teste dvoch zariadení.

## Čo zatiaľ nerobiť
- Nepridávať ďalší svet, veľké množstvo nových budov ani nové profesie pred dokončením základných slučiek.
- Neodstraňovať existujúce atrakcie len preto, že sú jednoduché; najprv im dať skutočnú funkciu.
- Nezlúčiť profesie kina/Lounge/heliportu bez vyhodnotenia ich novej prevádzky a dopadu na save dáta, bonusy, Prestige a preklady.
- Nezavádzať povinné minihry pre každú bežnú činnosť.
- Nevykonávať kompletný prepis technológie alebo dátového modelu bez preukázanej potreby.
- Neoznačovať nízku nečinnosť incidentných profesií za chybu bez analýzy frekvencie incidentov.

## Aktuálny pracovný stav — 15. 12. 2026
1. [x] Opraviť a overiť svadobný checkout a životný cyklus udalostí.
2. [x] Zjednotiť hotelové hviezdičky s recenziami hostí; kompletný audit 18 scenárov `49593166330` potvrdil všetkých 18 dokončených kapitol, 0 nezaplatených účtov a 26 úspešných svadieb.
3. [x] Potvrdiť CI/E2E a GitHub Pages deploy na dokumentačnom commite `75b11fd`.
4. [ ] FÁZA 1 — doplniť meranie skutočnej dĺžky a počtu aktivít na pobyt; až podľa výsledkov upravovať výber ďalšej aktivity.
5. [ ] Následne riešiť konkrétne prekážky viac-krokového pobytu s regresnými testami a opakovaným simulačným auditom.

**Aktuálna úloha:** diagnostika viac-krokového pobytu. Do hry sa zatiaľ nemení pravdepodobnosť výberu atrakcií ani limit troch aktivít; najprv potrebujeme dôkaz, koľko aktivít hostia reálne vyberú a dokončia.
---

# Starší plán dokončenia — zachovaný ako historický kontrolný zoznam

> Tento zoznam vznikol pred master plánom Hotel Tycoon 5.0. Nie je samostatným aktívnym plánom a jeho priority sa nesmú používať namiesto vyššie uvedeného poradia. Užitočné testy a kontroly sa prenesú do príslušných fáz master plánu.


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
- [x] Nový 30-minútový audit zaznamenal 32 zaseknutí automatizovaného hráča v 18 behoch: odpad 13, stavba 8, upratovanie izby 4, kufor 3 a po jednom dynamická udalosť, výber hotovosti, nečinnosť a reštaurácia. Ide o automatizovaného hráča, nie o potvrdené chyby hostí/personálu.
- [x] Odhalená príčina prepadu hodnotenia Safari (seed 2026): penalizácia za odpad používala koeficient 0,012 za hernú minútu priamo na sekundový simulačný krok. Pri 10 kusoch odpadu tak odčítavala 0,096 hviezdy za sekundu namiesto 0,0016. Opravené použitím spoločnej konštanty `RATE_DECAY`; pridaný regresný test produkčnej funkcie `applyTrashRatingPenalty` (10 kusov odpadu = pokles 0,096 hviezdy za hernú minútu). Audit zároveň ukázal 30 úspešných a 2 neúspešné dynamické udalosti, takže tie neboli hlavnou príčinou. Čaká sa na nový 30-minútový audit všetkých 18 behov.
- [x] CI `npm run check` a `npm run test:e2e` prešli po oprave časovej jednotky aj po pridaní regresného testu.
- [x] Nový 1 800-sekundový audit všetkých 18 kombinácií (6 svetov × 3 seedy) úspešne dokončený bez debug grantov; všetky štyri kapitoly boli dokončené v každom behu (471–942 s), všetky záväzky na konci boli 0 a hodnotenie skončilo na 4,819–5,000 hviezdy. Priemerná spokojnosť aktívnych hostí bola 76,5–86,7/100. Zvyškový odpad zostal v 3/18 behoch; Safari seed 2026 skončil s 10 kusmi odpadu a spokojnosťou 76,5/100, preto ďalšia priorita je preveriť tok upratovania a odpad v Safari. 32 watchdog udalostí sa týka automatizovaného hráča, nie automaticky AI personálu.
- [x] Upratovačka teraz vyberá najbližší voľný kus odpadu namiesto prvého v zozname; znižuje sa zbytočné kríženie mapy. Doplnený regresný test poradia podľa vzdialenosti; výsledok CI sa ešte overuje.
- [x] Upratovačka preskakuje aj cieľ, ktorého navigácia zlyhala a cooldown ešte nevypršal; po uplynutí cooldownu ho môže znovu skúsiť. Doplnený regresný test pre blokovaný cieľ, iný cieľ a expiráciu cooldownu. CI sa ešte overuje.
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
- [x] Existujúce počítadlá dynamických udalostí a hygienických kontrol použité na izoláciu problému Safari; ďalší diagnostický systém nebol potrebný.
- [ ] Pridať testy pre dlhodobý trend hodnotenia a pre každý typ požiadavky kapitoly.

**Hotovo, keď:** hodnotenie zodpovedá reálnej spokojnosti a kvalite hotela; všetkých 6 svetov je férovo dokončiteľných bez umelého obchádzania podmienok.

### 3. Hostia a personál — skutočná AI

- [ ] Testovať výber aktivít hostí podľa potrieb, rozpočtu, cien, vzdialenosti a opakovania aktivít.
- [ ] Testovať fronty, čakanie, odmietnutie služby, platby, spokojnosť, odchod a uvoľnenie rezervácií.
- [ ] Pre každú rolu personálu otestovať výber úlohy, prioritu, navigáciu, rezerváciu, dokončenie/zrušenie, energiu a prestávky.
- [ ] Overiť, že rezervácie sa uvoľnia pri zrušení úlohy, odchode NPC alebo nedostupnej trase.
- [ ] Oddeliť chyby automatizovaného hráča od chýb NPC; preveriť 32 zaznamenaných watchdog udalostí podľa úloh. Priorita: odpad (13), stavba (8), upratovanie (4), kufor (3).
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

**Stav: automatizovaná kontrola prešla; úplná funkčnosť hry ani reálne internetové Co-op ešte nie sú potvrdené.**

- [x] CI na commite `1490cf4`: 125/125 unit testov a 42/42 E2E testov, 0 zlyhaní, 0 preskočených testov. GitHub Pages deployment úspešný.
- [x] CI používa Node.js 24 a `actions/cache@v5`; Playwright Chromium sa sťahuje iba pri cache miss. Systémové knižnice sa inštalujú pre každý nový runner.
- [x] Statický inventár: 95 tlačidiel v hlavnom HTML (75 s vlastným ID); ďalšie ovládacie prvky vznikajú dynamicky. HUD prepínače používajú spoločný `data-hud-visibility` handler a kalendár priraďuje akcie pri vykreslení.
- [x] Vizuálny inventár: 6 svetov, 22 typov stavieb, 6 archetypov hostí a 14 rolí postáv personálu. Všetky typy stavieb majú render cestu (20 špecializovaných vetiev; izby a sklad používajú spoločné vrstvy). E2E overuje vykresľovaciu cestu všetkých hostí a rolí personálu.
- [x] Vizuálne E2E kontroluje mobilné menu a overflow, palety všetkých 6 svetov, tierované budovy a heatmapu, chôdzu hráča, animáciu postele a vozidlo.
- [x] Dvojklientsky mock-relay Co-op overuje miestnosť, pripojenie, nákup hostiteľa aj hosťa, obojsmerný pohyb, stratu a obnovu paketov, recepciu, check-in a batožinu.
- [x] Co-op UI testy overujú ceny, smeny, prestávky, pracovné zóny, roly, úspechy, nábor zamestnancov, vylepšenia AI, oblečenie, témy, nákup prestige schopnosti, denné a kapitolové odmeny.
- [x] Co-op HUD testuje návrat na recepciu, teleport k partnerovi, ping, emotikony, šprint a vyprázdnenie inventára.
- [x] Co-op centrála testuje pridelenie pobočiek, nábor manažéra, synergie, nomináciu na výstavu, akvizíciu konkurenta a presun zásob z pridelenej pobočky hosťa aj hostiteľa.
- [x] Opravené chyby centrály: hosť už nemôže meniť pobočku hostiteľa; aktívna pobočka sa zobrazuje podľa pridelenia hráča; otvorený panel sa obnovuje po autoritatívnej zmene; presun zásob používa správnu pridelenú pobočku pre oboch hráčov.
- [ ] Nie všetkých 95 statických tlačidiel a všetky dynamické ovládacie prvky boli samostatne kliknuté v každej role. Kritické herné a Co-op cesty majú E2E pokrytie, no úplná matica každého tlačidla ešte nie.
- [ ] Vizuálne ešte nie je pixelovo overený každý samostatný objekt, úroveň budovy, stav služby, animácia udalosti a všetky minihry. Render cesta existuje, ale to samo osebe nedokazuje správny výsledný vzhľad.
- [ ] Mock relay nie je skutočné PeerJS spojenie cez internet; hranie na dvoch samostatných Android zariadeniach zostáva neoverené.

## AI personál — efektivita a výber úloh

- [x] Poslíček už nevyberá prvý kufor v zozname: vyberá najbližší dostupný kufor podľa vzdialenosti a preskakuje cieľ počas cooldownu po neúspešnej navigácii.
- [x] Každý pracovník priebežne zaznamenáva čas v piatich stavoch: práca, presun, čakanie, prestávka a zablokovaná navigácia. Údaje sú uložené v `staffMeta` a pri načítaní sa bezpečne doplnia aj v starších save dátach.
- [x] Panel personálu zobrazuje časové metriky každého zamestnanca; nové popisy sú preložené do SK/EN/CZ/RU.
- [x] Upratovačky majú nový režim zóny **Automaticky**: pri jednej pokrýva všetko, pri dvoch sa rozdelia na izby a hygienu, pri troch na izby, hygienu a atrakcie. Ručné nastavenie zón zostáva zachované; UI správne zvýrazňuje aj automatický režim.
- [x] Pridané regresné testy na výber najbližšej batožiny, cooldown cieľa, počítanie všetkých piatich stavov a preklady.
- [x] Prvá kontrola CI odhalila dve chyby v regresných testoch: test náboru potreboval stub UI funkcie a automatická zóna sa nešírila na ďalších pracovníkov bez vlastného nastavenia. Obe príčiny sú opravené; čaká sa na nový CI beh.
- [ ] Po CI overiť, že metriky korektne rastú v skutočnej simulácii, nie iba pri priamom volaní pomocnej funkcie.
- [ ] Ďalej pridať agregované porovnanie efektivity medzi zamestnancami rovnakej roly a simuláciu 1/2/3/4 pracovníkov.
- [ ] Univerzálnu obsluhu atrakcií zatiaľ nezavádzať: najprv zmerať, či oddelené roly kino/Lounge/heliport skutočne spôsobujú nečinnosť alebo zbytočné mzdy; zlúčenie musí zachovať bonusy, nábor, Prestige, preklady a staré uložené hry.

## Pokračovanie auditu personálu — pevné limity rolí

- [x] Rozšírenie hotela už nezvyšuje počet recepčných, plavčíkov, bezpečnostných pracovníkov, obsluhy kina/Lounge/heliportu, technikov, šéfkuchárov, vedúcich ani zdravotníkov. Tieto roly majú jedno pracovisko alebo riešia jednu aktívnu udalosť; všeobecné sloty im neprinášali primeranú paralelnú prácu.
- [x] Technik má základný limit znížený z 2 na 1.
- [x] Rozšíriteľné ostávajú roly s viacerými nezávislými cieľmi: upratovačky, poslíčkovia, čašníci a hostitelia atrakcií.
- [x] Pridaný test, že pevné roly nedostávajú všeobecné sloty a flexibilné roly ich naďalej môžu dostať.
- [x] Aktualizovaný starší test rastu hotela, ktorý predtým očakával až štyroch recepčných; teraz overuje limit 1.
- [x] CI potvrdilo opravy limitov personálu, automatických zón a regresných testov: `npm run check` aj `npm run test:e2e` prešli na commite `fae39d4`.
- [x] Pridané časové metriky práce, pohybu, nečinnosti, odpočinku a blokovania pre každého pracovníka; zobrazujú sa v paneli personálu. Základné regresné testy a preklady doplnené.
- [x] Pridaný režim automatického rozdelenia zón upratovačiek; globálne nastavenie sa uplatní aj na ďalších pracovníkov bez individuálneho override.
- [x] Opravené zobrazenie zón: panel každej upratovačky teraz zobrazuje zdedené globálne nastavenie `auto`, nie zavádzajúce `all`; pridaný regresný test.
- [x] Upratovačka pri výbere WC, sprchy a izby teraz vyberá najbližší dostupný cieľ namiesto prvého v zozname; výber používa rovnaké skórovanie vzdialenosti ako existujúci výber odpadu. Ochrana pre chýbajúce súradnice izby je zahrnutá. CI overenie tejto zmeny čaká.
- [x] Čašník už pri obsluhe objednávok uprednostňuje dlhšie čakajúcich hostí; pri upratovaní stolov teraz vyberá najbližší dostupný špinavý stôl namiesto prvého v zozname. Pridaný samostatný regresný test výberu najbližšieho stola.
- [x] Personál východného krídla už neprechádza atrakcie v pevnom poradí. Zhromaždí všetky dostupné úlohy a vyberie ich podľa hodnoty hotovosti, naliehavosti a vzdialenosti; pridaný regresný test skórovania výberu atrakcie.
- [x] Personál východného krídla pri výbere úloh preskakuje aj ciele v navigačnom cooldown-e, aby sa opakovane nepokúšal dostať na nedostupné miesto; pridaný regresný test.
- [x] Technik, zdravotník a ochranka pri zásahu rešpektujú cooldown nedostupného cieľa; počas neho sa nevracajú k tej istej neúspešnej navigácii v každom simulačnom kroku. Po vypršaní cooldownu môžu zásah skúsiť znova; doplnený test kľúčov núdzových zásahov.
- [x] Upratovačky a čašníci pri výbere WC, sprchových, izbových, východných atrakcií, obsluhy stolov, čistenia stolov a skybaru preskakujú ciele v navigačnom cooldown-e; doplnený regresný test alternatívnych úloh.
- [x] Rozšírené preskakovanie navigačných cooldownov aj na zostávajúce úlohy upratovačiek: bazén, sauna, posilňovňa, kino, kasíno, skybar, heliport a stoly. Tým sa zjednotilo správanie všetkých hlavných typov jej úloh.
- [x] Zjednotená kontrola dostupnosti úloh v spoločnom pomocníkovi `free`: každý personálny typ s aktívnymi pracovnými úlohami automaticky odmietne rezerváciu cieľa v navigačnom cooldown-e. Pokrýva kuchára, kino/Lounge/heliport obsluhu a bezpečnostné úlohy bez kopírovania filtrov; pridaný test reprezentatívnych kľúčov.
- [x] Poslíček vyberá najbližší voľný kufor a ignoruje ciele v cooldown-e po zablokovanej trase.
- [ ] Ďalej doplniť počítadlo dokončených úloh a porovnať výkon 1/2/3 pracovníkov podľa reálnych dát; zlúčenie obsluhy atrakcií odložiť.

## Audit AI personálu — 15. 12. 2026

**Inventár:** konfigurácia `STAFF` obsahuje 14 rolí (nie 15). Automatický test momentálne overuje, že sa všetkých 14 vytvorí a má platné súradnice; neoveruje však dostatočne pracovný výkon každej roly počas dlhého behu.

### Zistenia z implementácie

- [x] Recepčný (`rec`): obsluhuje jediný recepčný pult a volá spoločnú funkciu check-in. Viac recepčných nemá samostatné pracoviská ani rezerváciu pultu. Základný limit 1 bol obchádzaný všeobecným bonusom +1 miesta za každých 6 budov (až +3). Opravené: recepcia má pevný limit 1.
- [x] Zjednotená validácia počtu zamestnancov: kontrola uloženého stavu používala `STAFF[k].max + 1`, zatiaľ čo nábor a `npcSync` používali dynamický `staffMax(k)`. Po novom validácia používa rovnaký limit ako nábor a simulácia.
- [ ] Upratovačka (`mai`): izby, WC, sprchy, uteráky, odpad a recyklácia. Stále má dočasné záložné vyberanie hotovosti z časti atrakcií, ktoré treba presunúť výhradne na príslušnú obsluhu. Má zónové nastavenia, výber úloh podľa hodnoty/vzdialenosti a rezervácie cieľov. Potrebný je test rozdelenia práce medzi 2–4 upratovačky; súčasné maximum po rozšíreniach môže byť až 8 vrátane prestige bonusu.
- [ ] Poslíček (`bel`): zbiera a doručuje batožinu, odmena zvyšuje spokojnosť. Viacerí si rozdeľujú kufre cez rezervácie; výber je teraz podľa vzdialenosti a preskakuje ciele s dočasne zablokovanou trasou. Odporúčanie: základ 1, druhý až pri preukázanom hromadení batožiny.
- [x] Plavčík (`lif`): samostatná bezpečnostná rola pri bazéne, hliadkuje medzi stanovišťami. Už nevyberá tržby, nedopĺňa uteráky ani nečistí sprchy. Záchranný incident pri bazéne je samostatný budúci krok. Odporúčanie: 1 pracovník.
- [ ] Čašník & barman (`wai`): zásobuje stoly jedlom, doručuje objednávky, upratuje reštauračné stoly a vyberá hotovosť zo stolov; skybar obsluhuje iba ako zálohu, keď chýba Lounge obsluha. Rezervácie umožňujú rozdeliť stoly medzi viacerých; objednávky sa skórujú podľa dĺžky čakania a vzdialenosti. Odporúčanie: 1 na začiatok, druhý len pri väčšej reštaurácii a preukázanom čakaní.
- [ ] Bezpečnosť (`sec`): chytá zlodeja a hasí požiar, keď nie je dostupný technik. Keďže ide o jednu aktívnu udalosť/zlodeja, viac pracovníkov spravidla nemá samostatnú prácu. Odporúčanie: pevne 1.
- [ ] Obsluha kina (`cin`), Lounge (`lou`) a heliportu (`hel`): ich hlavná práca je vyberať hotovosť z príslušnej atrakcie. Pri chýbajúcej špecializovanej obsluhe časť úloh preberá upratovačka; skybar navyše vie obslúžiť čašník. Odporúčanie: najviac 1 na postavenú atrakciu, bez všeobecných dodatočných slotov; neskôr zvážiť zlúčenie do jednej roly „Obsluha atrakcií“.
- [ ] Technik (`tec`): rieši blackout, vodu a požiar. Simulácia má jednu aktívnu dynamickú udalosť, preto druhý technik nemá súbežný samostatný incident. Odporúčanie: pevne 1, kým hra nepodporuje súčasné havárie alebo plánovanú údržbu.
- [ ] Šéfkuchár (`chf`): pracuje na kuchynskom stanovišti; simulácia s ním zrýchľuje dopĺňanie zásob (kapacita 10 namiesto 6) a zvyšuje príjem reštaurácie. Postava teraz zobrazuje pracovnú aktivitu namiesto nečinného státia. Odporúčanie: pevne 1.
- [x] Obsluha atrakcií (`atr`): vyberá tržby z bazéna, sauny, posilňovne, aquaparku a atrakcií Východného krídla; dostupné ciele vyberá podľa hodnoty a vzdialenosti. Odporúčanie: 1 základ, druhý až pri preukázanom nahromadení úloh.
- [ ] Vedúci prevádzky (`mgr`): poskytuje tímový bonus a vyberá prepitné. Ďalší vedúci by zdieľali tú istú nádobu a rovnaké pracovisko. Odporúčanie: pevne 1.
- [ ] Zdravotník (`med`): rieši aktívnu zdravotnú udalosť. Keďže je aktívna iba jedna dynamická udalosť, ďalší zdravotník nemá paralelný cieľ. Odporúčanie: pevne 1.

### Odporúčaná politika počtov

- Recepčný 1; bezpečnosť 1; technik 1; šéfkuchár 1; manažér 1; zdravotník 1.
- Plavčík 1; kino/Lounge/heliport najviac 1 na príslušnú postavenú atrakciu.
- Upratovačky 2 na bežný hotel, rozšíriť na 3–4 podľa počtu izieb a zón; neposielať automaticky všetkých do každej úlohy.
- Poslíčkovia 1–2 podľa počtu čakajúcich kufrov.
- Čašníci 1–2 podľa počtu stolov a času čakania.
- Hostitelia Východného krídla 1–2 podľa počtu aktívnych atrakcií a nahromadených tržieb.
- Všeobecné sloty za každých 6 budov by sa nemali aplikovať na jedinečné incidentné/stanovištné roly. Rozšírenia majú zvyšovať iba kapacitu rolí, ktoré majú skutočne viac paralelných úloh.

### Návrhy na nové roly

- **Konzultant hostí / Concierge:** rieši sťažnosti, špeciálne požiadavky, VIP privítanie a problémy hostí. Pridať až po dokončení mechaniky požiadaviek hostí; dnes by nemal dostatok samostatných úloh.
- **Údržbár:** pravidelné opravy a preventívna údržba budov, oddelené od technika pre havárie. Pridať iba vtedy, ak zavedieš opotrebovanie a stav budov; dovtedy rozšíriť úlohy existujúceho technika.
- **Odporúčanie:** zatiaľ nepridávať novú rolu. Najprv upraviť limity, odstrániť nečinné duplicity a zmerať výkon každej súčasnej roly.

### Rozdelenie kompetencií zamestnancov – prvá etapa

- [x] Plavčík je oddelený od wellness upratovania a vyberania tržieb: hliadkuje medzi stanovišťami pri bazéne (ak bazén nie je postavený, čaká v hlavnej hale). Jeho vylepšenie teraz zvyšuje rýchlosť hliadky.
- [x] Upratovačka preberá hygienu spŕch a dopĺňanie uterákov bez ohľadu na to, či je plavčík zamestnaný.
- [x] Obsluha atrakcií preberá výber hotovosti z bazéna, sauny a posilňovne spolu s aquaparkom a atrakciami Východného krídla. Ak obsluha atrakcií ešte nie je zamestnaná, bazénové, saunové a fitness tržby zostávajú v záložnej agende upratovačky.
- [x] Názvy a preklady rolí boli upravené: „Plavčík“ a „Obsluha atrakcií“. Pridaný regresný test, ktorý kontroluje oddelenie povinností.
- [x] Overenie tejto etapy: `npm run check` a `npm run test:e2e` prešli; GitHub Pages build aj deploy prešli na commite `71502a5`. 30-minútový balance audit novej úpravy ešte prebieha.
- [ ] Doplniť samostatné bezpečnostné incidenty pri bazéne (napr. záchrana hosťa) – aktuálny systém zatiaľ nemá špecifický bazénový záchranný incident, preto plavčík zatiaľ vykonáva dohľad na stanovišti.

### Rozdelenie reštauračných povinností – druhá etapa

- [x] Čašník je jediná personálna rola, ktorá obsluhuje hostí a rieši špinavé stoly aj hotovosť zo stolov. Rezervácia upratovania stola zostáva zdieľaná, aby naň nešli dvaja pracovníci.
- [x] Upratovačka už nezasahuje do reštauračných stolov; jej agenda zostáva hygiena, izby, odpad a dopĺňanie hygienických zásob.
- [x] Šéfkuchár už nečistí stoly. Zostáva v kuchyni a je viditeľne označený pracovnou animáciou; dopĺňanie kuchynských zásob a bonus rýchlosti/kapacity naďalej riadi simulácia kuchyne.
- [x] Pridaný regresný test, ktorý overuje rozdelenie povinností medzi upratovačku, čašníka a šéfkuchára.

### Východiskové meranie pred zmenou rozdelenia

- [x] 30-minútový balance audit dokončil všetkých 18 behov (6 svetov × 3 seedy), všetky dosiahli koniec kapitoly. Priemerná spokojnosť hostí bola približne 85,2 %. Report ukázal, že plavčík trávil priemerne 86 % sledovaného času nečinne; ide o východiskové meranie pred oddelením povinností, nie o dôkaz výsledku novej úpravy.

### Nové meranie vyťaženia personálu

- [x] Rozšírený `scripts/balance-report.cjs` o súhrn času každej profesie a každého pracovníka: práca, pohyb, nečinnosť, oddych a zablokovanie, vrátane percentuálneho rozdelenia. Výstup teraz umožní porovnať vyťaženosť profesií v šiestich svetoch a troch seedoch. Doplnil som aj samostatné súčty, percentá a počet pracovníkov pre každú profesiu, aby bolo možné porovnať roly bez skreslenia počtom zamestnancov.
- [ ] Spustiť nový 30-minútový audit s týmito metrikami a až podľa jeho čerstvých výsledkov upraviť počty pracovníkov.
- [ ] Starší report (audit z 3. decembra 2026) potvrdil dokončenie všetkých 18 behov, ale neobsahoval personálnu telemetriu; preto sa jeho ekonomické výsledky nesmú zamieňať za dôkaz optimálneho počtu pracovníkov.

### Testovacie medzery

- [x] Zobraziť čas v práci, pohybe, nečinnosti, oddychu a blokovaní pre každého zamestnanca. Počítadlo dokončených úloh a throughput úloh na pracovníka/minútu sú doplnené v `scripts/balance-report.cjs` (commit `c443d90`); zostáva meranie čakacích radov.
- [ ] Simulovať 1 vs. 2 vs. 3 upratovačky, poslíčkov, čašníkov a hostiteľov v každom svete; porovnať spokojnosť, čakacie časy, zostávajúci odpad a mzdy.
- [x] Upratovačka pri zostávajúcom záložnom výbere hotovosti z bazéna, sauny, posilňovne, kina, kasína, skybaru a heliportu vyberá dostupný cieľ podľa hodnoty a vzdialenosti namiesto prvého cieľa v zozname. Reštauračné stoly už do jej agendy nepatria. Pridaný regresný test hodnoty/vzdialenosti. Commity `9f94adc`, `473ffdf`.
- [x] Čašník si rezervuje konkrétny stôl už pri ceste do kuchyne po jedlo a tú istú rezerváciu drží pri následnej ceste k hosťovi. Predtým sa rezervoval iba spoločný kuchynský bod, čo umožňovalo súbežné pridelenie rovnakého stola. Existujúci regresný test kontroluje odlišné rezervácie dvoch čašníkov. Commit `a7642c4`.
- [x] Pomocník rezervácií naďalej chráni spoločný kľúč čistenia reštauračného stola pred súbežným pridelením naprieč profesiami. Aktuálne však čistenie stolov vykonáva výhradne čašník a hotovosť zo stolov vyberá tiež on; upratovačka ani kuchár už túto úlohu nepreberajú. Pridaný regresný test oddelenia povinností. Commity `763c47b`, `18c1428`, `8ce4d26`, `7e91ddf`.
- [ ] Overiť, že špecializované roly neberú úlohy, ktoré má efektívnejšie vykonať iná rola, a že pri odchode/oddychu sa úloha uvoľní.
- [ ] Samostatne otestovať každú rolu pri zablokovanej trase, nízkej energii, chýbajúcej budove a súbehu viacerých cieľov.

**Commity:** `1fd0ffc` (pevný limit recepcie a jednotná validácia uloženého počtu), `9d09cb0` (pevné limity rolí), `b49c3ce` (výber batožiny podľa vzdialenosti), `f3ec414`/`df9f5e5`/`70e2cb5` (metriky personálu), `bd274cd` (automatické zóny). CI na `fae39d4`: `npm run check` a `npm run test:e2e` úspešné; GitHub Pages build úspešný.

**Ďalší krok:** spustiť audit s throughput metrikou, doplniť cielené testy priority upratovania a porovnať 1/2/3 pracovníkov; potom vyhodnotiť, či treba meniť ďalšie role. Nepridávať novú rolu bez existujúcej samostatnej hernej mechaniky.



### Výber úloh obsluhy kina, Lounge a heliportu — 15. 12. 2026

- [x] Obsluha kina, Lounge a heliportu už nevyberá prvé miesto s hotovosťou podľa poradia v poli. Každá rola porovná dostupné ciele podľa hodnoty tržby, naliehavosti a vzdialenosti.
- [x] Výber rešpektuje spoločnú kontrolu rezervácií a navigačný cooldown; zablokovaný cieľ sa znovu neprideľuje počas cooldownu.
- [x] Pridaný regresný test pre výber najlepšieho dostupného cieľa a kontrola integrácie do všetkých troch rolí.
- [ ] Samotné vyberanie hotovosti zatiaľ nie je plnohodnotná obsluha hostí. Ďalší krok je prejsť existujúce návštevnícke interakcie kina, Lounge a heliportu a priradiť každej role reálne prevádzkové úlohy bez vymýšľania duplicitných systémov.

### Výsledok 30-minútového auditu po prvej etape rozdelenia personálu — 15. 12. 2026

- [x] Audit dokončil 18 behov (6 svetov × 3 seedy), všetky dosiahli koniec kapitoly a všetky mali nulové nezaplatené účty.
- [x] Priemerná spokojnosť hostí: približne 85,0 %.
- [x] Priemerná vyťaženosť odhalila ďalšie úzke miesta: plavčík dokončil 0 úloh (hliadka sa eviduje ako práca/pohyb), čašník bol nečinný približne 97,4 % času, kino/Lounge/heliport približne 99 % času. Chyžná a poslíček strávili približne 93 % a 86 % času presunom.
- [ ] Tieto percentá samy osebe neznamenajú chybu simulácie; pri incidentných rolách treba odlíšiť nízku frekvenciu udalostí od nefunkčnej práce. Pred zmenou miezd alebo počtov pracovníkov treba overiť skutočný dopyt, návštevnosť a časy čakania.


### Čašník – rezervácia stola podľa dostupnosti jedla — 15. 12. 2026

- [x] Čašník si už neblokuje stôl s objednávkou, keď je kuchynský sklad prázdny a nemá pri sebe pripravené jedlo. V takom prípade môže obslúžiť dostupné špinavé stoly namiesto čakania pri kuchyni s rezervovaným hosťom.
- [x] Ak už čašník jedlo nesie, rezervácia obsluhovaného stola zostáva platná aj pri nulovom stave skladu.
- [x] Pridaný regresný test: pri nulovom sklade sa vyberie úloha čistenia iného stola, nie nedostupná objednávka.
- [ ] Ďalej preveriť, či čašník a kuchyňa správne reagujú na špičku návštevnosti a či zásoba jedla spôsobuje reálne čakanie hostí.


### Plavčík – záchrana hosťa pri bazéne — 15. 12. 2026

- [x] Pridaná samostatná dynamická udalosť `pool_rescue`, ktorá sa môže spustiť iba pri postavenom bazéne, prítomnom plavčíkovi a hosťovi, ktorý sa práve kúpe.
- [x] Udalosť uzamkne konkrétneho hosťa, zobrazí varovanie a nasmeruje plavčíka priamo k nemu; po úspechu hosť pokračuje v pobyte, plavčík získa XP a hotel reputáciu/odmenu.
- [x] Plavčík pri bežnej prevádzke naďalej hliadkuje medzi stanovišťami. Záchrana má prednosť pred hliadkou; upratovačka ani zdravotník túto úlohu nepreberajú.
- [x] Hráč môže pri incidente pomôcť aj osobne. Neúspešná záchrana má samostatný postih a hosť odíde.
- [x] Pridaný regresný test cieľa udalosti, priradenia plavčíkovi a nulových nákladov na opravu.
- [ ] Overiť celý záchranný cyklus v CI a 30-minútovom audite; následne skontrolovať frekvenciu udalostí a či sa hosť po zásahu správne vráti do simulácie.


### Svadobné udalosti – audit a oprava podmienky spustenia — 15. 12. 2026

- [x] Nový 30-minútový audit na commite `9477d35f` dokončil všetkých 18 scenárov; kapitoly dokončené v priemere za 868 sekúnd, bez nezaplatených účtov a bez zlyhaní zaznamenaných dynamických udalostí.
- [x] Audit však zaznamenal iba 1 úspešnú svadbu v 18 scenároch. Kontrola odhalila, že podmienka `!G.bus.active` blokovala svadby počas celého pobytu autobusovej skupiny, nielen počas príchodu a vykladania autobusu.
- [x] Opravené: svadba sa teraz môže spustiť aj počas pobytu autobusových hostí, ak má hotel aspoň 2 voľné izby a recepčná rada má najviac 4 hostí. Blokuje sa iba stav autobusu `arrive` a `drop`, aby sa nekolidovali príchody.
- [x] Pridaný regresný test pre stavy autobusu, voľné izby a dĺžku radu.
- [x] Balance report teraz zaznamenáva aj počet spustených udalostí podľa typu, aby ďalší audit odlíšil „svadba sa nespustila“ od „svadba zlyhala“.
- [ ] Po CI spustiť nový 30-minútový audit všetkých 6 svetov × 3 seedy. Opravu nepovažovať za vyváženú, kým sa nepotvrdí primeraný počet svadieb a nulové zlyhania.


### Vyťaženosť personálu – prvá technická kontrola — 15. 12. 2026

- [x] Skontrolované všetkých 14 pracovných rolí a ich skutočné úlohy v `js/sim-staff.js`.
- [x] Predbežný 18-scenárový audit ukázal vysokú nečinnosť rolí obsluhy kina/lounge/heliportu (približne 97–99 %) a zdravotníka (približne 98 %); čašník mal približne 93–94 % nečinnosti. Tieto percentá samy osebe neznamenajú chybu: niektoré pozície reagujú iba na príležitostný dopyt alebo núdzové situácie.
- [x] Našiel sa problém v automatickom testovacom hráčovi: uprednostňoval osobné riešenie zdravotných a technických udalostí aj vtedy, keď bol najatý kvalifikovaný zdravotník/technik/bezpečnostný pracovník. Tým skresľoval audit využitia zamestnancov.
- [x] Automatický hráč teraz prenechá zdravotné udalosti zdravotníkovi, výpadok elektriny/vody technikovi a požiar technikovi alebo bezpečnostnému pracovníkovi. Ľudské ovládanie hráča zostáva nezmenené.
- [x] Pridané regresné testy pre priradenie udalostí k vhodným rolám.
- [ ] Po CI a novom audite porovnať využitie rolí, úspešnosť udalostí a prípadné zlyhania. Neznižovať platy ani nerušiť pohotovostné pozície bez dát o reálnom dopyte.


#### Konkrétne výsledky personálneho auditu (18 scenárov)

- Recepcia: približne 99,9 % času označeného ako práca; čašník: približne 93,5 % nečinnosti a priemerne 67 zaznamenaných dokončených úkonov naprieč 18 scenármi.
- Upratovanie a batožina sú najviac vyťažené pohybom: upratovanie približne 92,9 % presunov, poslíček 80,8 % presunov. Obsluha atrakcií má približne 74,1 % presunov.
- Obsluha kina/lounge/heliportu má približne 97–99 % nečinnosti; tieto roly v súčasnosti hlavne vyberajú hotovosť zo stanovíšť a nemajú nepretržitú servisnú prácu.
- Zdravotník mal približne 98,1 % nečinnosti, technik 97,7 % a bezpečnosť 99,6 %. V 18 scenároch bolo 111 zdravotných, 121 elektrických, 149 vodných, 124 požiarnych a 15 bazénových záchranných udalostí; žiadna z týchto udalostí nezlyhala.
- Dôležité obmedzenie: existujúce pole `staffMeta.tasks` sa zvyšuje cez `addStaffXp`, takže nie je čistým počtom pracovných úloh (napr. manažér a obsluha atrakcií dostávajú XP aj za nečinné intervaly; hliadky plavčíka sa doň nezapočítajú). Percentá pohybu/nečinnosti tiež nevyjadrujú priamo kvalitu služby.
- Ďalší krok: po novej simulácii doplniť skutočné počítadlá dokončených úloh podľa roly a porovnať náklady na mzdy s prínosom. Až potom rozhodnúť o zdieľaných smenách, viacúčelových pracovníkoch alebo úprave dopytu po službách.


### Oprava presnosti metrík vyťaženia personálu — 15. 12. 2026

- [x] Odhalená chyba merania: recepčný a šéfkuchár boli klasifikovaní ako pracujúci len preto, že mali trvalý cieľ `rec_desk` alebo `chf_kit`, aj keď práve neobsluhovali hostí / kuchyňa bola plná.
- [x] Metrika teraz odlišuje presun, aktívnu prácu a čakanie na pevných pracoviskách. Recepčný sa počíta ako pracujúci iba počas spracovania úspešnej obsluhy alebo výberu peňazí; šéfkuchár iba pri dopĺňaní zásob kuchyne.
- [x] Pridané regresné testy pre recepciu, kuchyňu a bežné aktívne/idle ciele.
- [ ] Po úspešnom CI a novom balančnom audite prepočítať vyťaženosť všetkých rolí; staré percentá recepcie a šéfkuchára už nepoužívať ako smerodajné.


- [x] Opravený názov v balančnom reporte: staré pole `staffMeta.tasks` sa zvyšuje pri pridelení XP, nie výhradne pri dokončení úlohy. Report ho preto už neoznačuje ako počet dokončených úloh ani z neho nepočíta úlohy za minútu; uvádza ho iba ako `xpAwards`.
- [ ] Samostatné počítadlá skutočne dokončených úloh podľa roly doplniť až pri jednotlivých potvrdených bodoch dokončenia práce, nie cez všeobecnú funkciu XP.


- [x] Spresnené odovzdávanie núdzových udalostí automatickým hráčom: udalosť sa prenechá iba najatému pracovníkovi, ktorý je v simulácii skutočne dostupný (nie na prestávke ani so zablokovanou navigáciou). Bezpečnostný pracovník sa nepovažuje za dostupného na požiar, ak práve naháňa zlodeja.
- [x] Rozšírené regresné testy dostupnosti personálu a núdzového fallbacku automatického hráča.

### Overenie núdzového delegovania personálu — 15. 12. 2026

- [x] GitHub CI na commite `e9594dd0` úspešne dokončil `npm run check` aj `npm run test:e2e`.
- [x] GitHub Pages nasadenie pre commit `e9594dd0` úspešne dokončené.
- [ ] 30-minútový balančný audit 6 svetov × 3 seedy stále beží na commite `91f24510`; výsledky zatiaľ nie sú k dispozícii. Až po reporte potvrdiť, či delegovanie núdzových udalostí zlepšilo vyťaženosť personálu.


### Oprava spúšťania balančného auditu pri zmenách metrík — 15. 12. 2026

- [x] Overené: CI na commite `768ff98e` dokončilo `npm run check` aj `npm run test:e2e`; GitHub Pages deploy na rovnakom commite úspešný.
- [x] Odhalená medzera v `.github/workflows/balance-audit.yml`: zoznam sledovaných ciest neobsahoval `js/state.js`, hoci práve tam sa upravuje klasifikácia práce/nečinnosti recepcie a kuchyne.
- [x] Doplnená cesta `js/state.js` do spúšťacích podmienok auditu. Ďalšia zmena personálnej telemetrie tak automaticky vyvolá 18-scenárový audit.
- [ ] Overiť nový audit po dokončení aktuálneho staršieho behu; ten beží na commite `91f24510` a jeho report zatiaľ nie je dostupný. Nové metriky nemožno spätne vyhodnotiť z tohto staršieho behu.


### Paralelná práca počas čakania na balančný audit — 15. 12. 2026

**Pravidlo práce:** CI a 18-scenárový balančný audit necháme dobehnúť na aktuálnom commite. Čakanie využijeme na samostatnú kontrolu personálnych úloh; nebudeme počas bežiaceho auditu meniť jeho vstupný kód ani výsledky.

- [ ] Prejsť každú z 14 profesií a presne označiť body, v ktorých sa práca skutočne dokončí (nie iba pridelenie cieľa, pohyb, získanie XP alebo státie na pracovisku).
- [ ] Navrhnúť jednotné, ale jednoznačné počítadlá dokončených úloh podľa roly; započítať úspech iba raz a nezapočítavať zrušené, prerušené ani opakované pokusy.
- [ ] Rozlíšiť bežné úlohy, pohotovostné zásahy, hliadkovanie a pasívne prevádzkové bonusy, aby sa incidentné roly nehodnotili podľa nesprávnej metriky.
- [ ] Pri každej roli zdokumentovať: čo spúšťa jej prácu, komu/čomu slúži, aký výsledok vytvára, od čoho závisí a aké má náklady (mzda, čas, presun).
- [ ] Skontrolovať, či sa úlohy neprideľujú duplicitne, či sa rezervácie uvoľňujú pri odchode/oddychu/zablokovaní a či pracovník vie po dokončení pokračovať ďalšou vhodnou úlohou.
- [ ] Pripraviť porovnanie prínosu a nákladov: dokončené služby/ zásahy, čakacie časy, neobslúžený dopyt, spokojnosť hostí a mzdy. Samotné percento nečinnosti nebude dôvodom na zrušenie roly.
- [ ] Doplniť regresné testy pre počítadlá a ich presné body dokončenia; potom spustiť rýchle testy CI.
- [ ] Až po získaní nového balančného reportu spojiť čerstvé výsledky simulácie s auditom kódu a rozhodnúť, ktoré roly potrebujú viac práce, iné limity alebo úpravu dopytu.

**Rozsah tejto paralelnej etapy:** diagnostika a meranie existujúcich profesií, nie pridávanie nových profesií ani unáhlené zmeny miezd. Ak sa počas kontroly nájde bezpečná izolovaná oprava chyby v prideľovaní práce, najprv ju pokryť regresným testom a vykonať mimo vstupov práve bežiaceho auditu.


### Výsledok nového balančného auditu a paralelný audit personálu — 15. 12. 2026

**Balančný audit**
- [x] Audit 49567945868 na commite e39a923e003d3ade3d1ff536401f8221f7960203 úspešne dokončil všetkých 18 scenárov (6 svetov × 3 seedy); všetky kapitoly boli dokončené.
- [x] Priemerný čas dokončenia: približne 856 s; rozsah 568–1 361 s. Oproti pôvodnému základu približne 699 s je progres pomalší, ale všetky scenáre sa zmestili do 30-minútového horizontu.
- [x] Nezaplatené účty: 0 vo všetkých 18 scenároch.
- [x] Priemerná spokojnosť hostí: 86,05 % (rozsah 84,58–87,77 %).
- [x] Priemerné konečné hodnotenie: približne 4,92 hviezdičky; priemerný cieľ podľa kalibrovaného vzorca 4,40.
- [x] Dynamické udalosti: 485 úspešných, 0 neúspešných; z toho 23 úspešných bazénových záchran. Delegovanie udalostí na kvalifikovaný personál teda v tomto audite nevyvolalo zaznamenané zlyhania.
- [ ] Svadby: startedByType.wedding zostalo vo všetkých 18 reportovaných stavoch prázdne. Svadby sa teda v tomto audite vôbec nespustili; nejde o potvrdenie úspešnej opravy. Treba zmerať, či ich blokuje nedostatok voľných izieb/fronta/stav autobusu, alebo iba náhodný výber udalostí z poolu.
- [ ] Viac-krokový pobyt predĺžil priemerný progres oproti pôvodnému základu. Ďalšie ladenie limitu aktivít a dĺžky pobytu robiť až po kontrole rozdelenia časov podľa sveta a počtu aktivít na hosťa.

**Personál – čerstvé metriky z toho istého auditu**
- [x] Report obsahuje všetkých 14 profesií a rozlišuje prácu, presun, nečinnosť, oddych a blokovanie.
- [x] Upratovačka: približne 92,8 % presunov; poslíček: 81,4 % presunov; obsluha atrakcií: 77,5 % presunov. Ide o výrazné cestovné náklady, ktoré treba porovnať s množstvom a hodnotou vybavených úloh.
- [x] Recepcia: približne 21,5 % aktívnej práce a 78,4 % nečinnosti. Čašník: 93,5 % nečinnosti. Šéfkuchár: 94,6 % nečinnosti.
- [x] Obsluha kina: 98,0 % nečinnosti; Lounge: 97,9 %; heliport: 98,7 %. Technik: 97,7 %; zdravotník: 97,5 %; bezpečnosť: 99,5 %. Pri incidentných rolách treba zohľadniť pohotovostnú hodnotu a frekvenciu udalostí.
- [x] Plavčík: 44,5 % aktívnej práce a 52,2 % pohybu, čo zahŕňa hliadkovanie a zásahy; nemožno ho hodnotiť iba cez počet XP.
- [ ] Metrika xpAwards stále nie je počtom dokončených úloh. Kontrola kódu našla aj pravidelné XP odmeny každých 8 sekúnd pri čakaní na idle stanovišti pre obsluhu atrakcií (atr) a vedúceho prevádzky (mgr). Tieto odmeny skresľujú XP aj staré počítadlo tasks; treba ich oddeliť od skutočne dokončenej práce a rozhodnúť, či XP za nečinnosť odstrániť.
- [ ] Ďalšia implementačná etapa: pridať samostatné completedTasks a počítadlá podľa typu práce iba v skutočných bodoch dokončenia (obsluha hosťa, upratanie, doručenie batožiny, doplnenie zásob, výber tržby, oprava/incident, hliadka/záchrana). Idle XP tick nesmie vytvárať dokončenú úlohu.
- [ ] Upraviť report tak, aby vedľa xpAwards zobrazoval skutočné dokončené úlohy a ich typy; potom porovnať výkon a mzdy podľa rolí.
- [ ] Svadobný event pool doplniť o diagnostiku dôvodov, prečo sa svadba nedostala do výberu, a o počítadlo pokusov/spustení. Nemeníť podmienky naslepo.


### Implementácia skutočných počítadiel úloh personálu — 15. 12. 2026

- [x] Pridaná samostatná evidencia completedTasks.total a completedTasks.byType do existujúceho staffMeta; staré uložené dáta zostávajú kompatibilné a staré pole tasks sa nemení.
- [x] addStaffXp prijíma voliteľný typ dokončenej práce. XP odmeny a dokončené úlohy sa tak evidujú oddelene.
- [x] Označené skutočné body dokončenia pre recepciu, batožinu, plavčíka, upratovanie, reštauračnú obsluhu, obsluhu atrakcií, technika, kuchára, manažéra, zdravotníka a bezpečnosť.
- [x] Pravidelné XP odmeny obsluhy atrakcií a manažéra pri čakaní zostávajú v xpAwards, ale nezapočítavajú sa ako dokončená úloha.
- [x] Balance report teraz uvádza xpAwards oddelene od completedTasks a rozpisu tasksByType.
- [x] Pridaný regresný test oddeľujúci XP odmenu od skutočne dokončenej úlohy.
- [x] Zmeny sú priamo na main: 26728c07 (základ počítadla), 2ea080db (personálne body dokončenia), 5ee14bb8 (príprava jedla), 034cc153 (balance report), a9aead7d (regresný test).
- [x] GitHub Pages deploy na commite a9aead7d úspešný; npm run check úspešný.
- [x] npm run test:e2e na commite a9aead7d úspešne dokončil CI; balance audit 49570131893 na commite 034cc153 bol úspešný a jeho report bol stiahnutý a vyhodnotený.
- [x] Overené: report oddeľuje xpAwards od completedTasks a tasksByType; idle XP tick sa nezapočítava ako dokončená úloha.
- [x] Doplnená analytika dokončených úloh na pracovník-minútu. Mzdy sú v reporte iba súhrnne, preto zatiaľ nemožno spoľahlivo porovnať nákladovosť jednotlivých rolí.


### Potvrdenie CI po implementácii personálnych počítadiel — 15. 12. 2026

- [x] GitHub CI na commite a9aead7d úspešne dokončil npm run check aj npm run test:e2e.
- [x] GitHub Pages deploy na commite a9aead7d úspešný.
- [x] Následná CI kontrola po aktualizácii plánu na commite 13a1701d tiež úspešná; GitHub Pages deploy na 13a1701d úspešný.
- [x] Balance audit 49570131893 na commite 034cc153 úspešne dokončený; report hotel-tycoon-balance-report bol vyhodnotený. Všetkých 18 scenárov prešlo.


### Vyhodnotenie balance auditu 49570131893 — 15. 12. 2026

- [x] Všetkých 18 scenárov (6 svetov × 3 seedy) dokončilo všetky kapitoly v rozsahu 568–1 361 s; priemer 856,1 s.
- [x] Všetkých 18 scenárov malo nulové nezaplatené účty a nulový počet JavaScript chýb; v reporte je 17 zachytených watchdog udalostí typu stationary-watchdog, ktoré treba samostatne preveriť.
- [x] Zaznamenaných 485 úspešných dynamických udalostí a 0 zlyhaní; bazénové záchrany 23.
- [x] Svadba sa nespustila ani raz v 18 scenároch. startedByType neobsahuje wedding. V kóde je podmienka najmenej 2 voľných izieb, fronta najviac 4 a autobus nesmie byť v stave arrive/drop; príčina zatiaľ nie je potvrdená.
- [x] Dokončené úlohy personálu: spolu 17 003; XP awards: 19 397. Tieto metriky sú oddelené.
- [x] Najvyššie dokončené úlohy na pracovník-minútu: recepcia 9,67; obsluha atrakcií 9,55; upratovanie 7,59; poslíček 5,11. Najnižšie incidentné roly: plavčík 0,06; zdravotník 0,21; technik 0,67; bezpečnosť 0,70. Incidentné roly sa nesmú hodnotiť iba podľa objemu úloh.
- [x] Veľké presuny: upratovanie 92,8 % času v pohybe; poslíček 81,4 %; obsluha atrakcií 77,5 %. Pred zmenou trás treba rozlíšiť dlhé trasy od opakovaných zbytočných obchádzok.
- [ ] Doplniť diagnostiku svadobného event poolu: počet pokusov, blokovanie podľa každej podmienky, oprávnenosť, ponúknutie do poolu, výber a úspešné vytvorenie svadobnej skupiny.
- [ ] Preveriť 17 watchdog udalostí stationary-watchdog a určiť, či ide o skutočné zaseknutie alebo falošný poplach pri státí na pracovisku.
- [ ] Rozšíriť balance report o rozdelenie mzdových nákladov podľa rolí; až potom upravovať počet pracovníkov alebo mzdy.


### Diagnostika svadobných udalostí — 15. 12. 2026

- [x] Pridané počítadlá pokusov, blokovania podľa odomknutia/voľných izieb/fronty/autobusu, oprávnenosti, zaradenia do poolu, výberu a vytvorenia svadobnej skupiny.
- [x] Balance report bude ukladať diagnostiku pre každý svet a seed; pridaný regresný test pre pokusy blokované pred odomknutím svadieb.
- [ ] Overiť CI a E2E; po nasadení spustiť nový 18-scenárový audit a podľa skutočných počtov rozhodnúť, či treba meniť podmienky svadby.


### Úprava kapacitnej brány svadieb podľa diagnostiky — 15. 12. 2026

- [x] Vyhodnotený nový rýchly audit na commite `4836cd9f`: vo všetkých 6 svetoch sa svadba nedostala do stavu oprávnenosti. V každom svete prebehli iba 4 kontroly za 300 sekúnd; v 5 svetoch boli 2 kontroly blokované nedostatkom voľných izieb a 1 kontrola frontou. Autobus nebol blokujúcou podmienkou.
- [x] Potvrdené, že `nrooms()` začína jednou izbou a rastie až po dokončení ďalších stavieb typu izba. Pôvodná požiadavka 2 voľných izieb tak v praxi vylučovala svadby v počiatočnej fáze a pri bežnej obsadenosti.
- [x] Kapacitná brána znížená na minimálne 1 voľnú izbu; počet svadobných hostí sa už aj predtým bezpečne prispôsoboval dostupným izbám cez `Math.min(3, weddingFreeRooms)`. Fronta najviac 4 a zákaz počas vykladania autobusu zostávajú zachované.
- [x] Regresný test pokrýva 1 voľnú izbu, nulovú kapacitu, limit fronty a stavy príchodu/vykladania autobusu.
- [ ] Po commite overiť CI, rýchly audit všetkých 6 svetov a následne opakovať kompletný 18-scenárový audit. Opravu zatiaľ nepovažovať za potvrdenú, kým report neukáže oprávnenosť, výber a spustenie svadieb.


### Svadobná skupina pri plne obsadenom hoteli — 15. 12. 2026

- [x] Rýchly audit po prvej úprave potvrdil, že ani minimálne 1 voľná izba nestačí: v rozhodujúcich kontrolách zostávali izby obsadené. V šiestich svetoch bolo stále 0 oprávnených svadieb.
- [x] Overený tok recepcie: `spawnGuestAtEntrance` môže bezpečne zaradiť hosťa do fronty aj bez voľnej izby; check-in sa vykoná až po uvoľnení izby. Fronta má limit 8 hostí.
- [x] Svadba už nevyžaduje okamžite voľnú izbu. Pri frontovej dĺžke najviac 4 a mimo vykladania autobusu môže udalosť vytvoriť skupinu 2–3 hostí, ktorí počkajú na check-in. Tým sa neobchádza kapacita hotela.
- [x] Diagnostika rozlišuje stav `waitingForRooms` od skutočného blokovania; nedostatok voľných izieb už nie je dôvodom na zablokovanie udalosti.
- [x] Regresný test overuje, že hosť môže vstúpiť do recepčnej fronty aj pri plne obsadených izbách.
- [ ] Čaká na CI, rýchly šesťsvetový audit a následný kompletný 18-scenárový audit. Úspech svadieb bude potvrdený až podľa `selected`, `spawnedGuests` a `started`.


### Čas na dokončenie svadobnej skupiny — 15. 12. 2026

- [x] Diagnostika po povolení čakania potvrdila, že skupina sa už môže vytvoriť pri plnej obsadenosti, ale rýchly beh zachytil jednu spustenú a neúspešnú svadbu. Hostia v rade majú bežný limit trpezlivosti, ktorý je kratší než čas potrebný na čakanie a viac-krokový pobyt.
- [x] Svadobní hostia teraz dostávajú 360 sekúnd trpezlivosti v rade; bežní hostia si ponechávajú pôvodný limit.
- [x] Časový limit svadobnej udalosti predĺžený zo 180 na 300 sekúnd, aby skupina mala čas na check-in, pobyt a checkout. Kapacita hotela a fronta zostávajú rešpektované.
- [x] Pridaný regresný test odlišujúci trpezlivosť svadobných hostí od bežných hostí.
- [ ] Čaká na CI a šesťsvetový audit; následne treba potvrdiť aspoň jednu úspešne dokončenú svadbu a spustiť úplný audit 18 scenárov.


### Rozšírené overenie trvania svadieb — 15. 12. 2026

- [x] Rýchly audit na commite `07830688` potvrdil vytvorenie svadobnej skupiny v jednom zo šiestich svetov; pri 300 sekundách bola udalosť na konci auditu ešte aktívna, preto nebolo možné potvrdiť jej úspešné dokončenie.
- [x] Diagnostika `waitingForRooms` má bezpečnú predvolenú hodnotu aj pri už existujúcom diagnostickom objekte.
- [x] Bežný push audit rozšírený na 1 800 sekúnd pre každý zo šiestich svetov pri seede 42. Počet scenárov ostáva šesť; cieľom je overiť celý životný cyklus svadby bez spúšťania 18 scenárov pri každej zmene.
- [ ] Čaká na šesťsvetový 30-minútový simulačný audit a CI. Až jeho výsledok potvrdí, či svadobné skupiny úspešne dokončia pobyt.


### Oprava regresného očakávania svadobného časovača — 15. 12. 2026

- [x] CI odhalilo jediný problém v regresnom teste: test stále očakával pôvodných 180 sekúnd, hoci svadobná udalosť bola zámerne predĺžená na 300 sekúnd.
- [x] Očakávanie testu zosúladené s novým limitom; nejde o chybu herného runtime.
- [x] Súhrn balančného auditu rozlišuje šesťsvetový 30-minútový test od krátkeho smoke testu.
- [ ] Potvrdiť opravený CI beh a výsledok šesťsvetového 30-minútového auditu.


## Pracovný protokol — striktne, po jednej veci (15. 12. 2026)

Toto je záväzný postup pre ďalší vývoj Hotel Tycoon. Priorita je dokončovať funkčné časti hry, nie rozširovať rozpracované opravy do nekonečných diagnostických cyklov.

1. **Jedna úloha naraz.** Pred začiatkom zapísať konkrétny problém, očakávané správanie a hranice zmeny. Kým úloha neprejde kontrolami, nezačínať ďalšiu novinku.
2. **Najprv zistiť príčinu.** Prečítať existujúci tok, súvisiace funkcie, testy a posledné výsledky auditu. Nehádať a neupravovať limity iba preto, aby test „prešiel“.
3. **Najmenšia bezpečná zmena.** Nemeníť nesúvisiace systémy, CI ani dĺžku simulácií, pokiaľ to nie je priamo potrebné na overenie konkrétnej opravy.
4. **Test pred commitom.** Pridať alebo upraviť cielený regresný test. Spustiť relevantné kontroly; pri zlyhaní najprv opraviť zlyhanie a až potom pokračovať.
5. **Povinná brána pred uzavretím:** npm run check zelený, E2E zelené, relevantný simulačný audit zelený a výsledné herné správanie potvrdené dátami. Build/deploy overiť, ak sa mení publikovaná hra. Zelený build sám osebe neznamená funkčnú mechaniku.
6. **Limit pokusov.** Po dvoch neúspešných opravách tej istej príčiny zastaviť zmeny, zhrnúť dôkazy a zvoliť nový plán. Nepridávať ďalšie náhodné podmienky a časovače.
7. **Plán a dôkazy.** Každý commit musí aktualizovať tento plán: čo sa zmenilo, prečo, testy a presný výsledok. Neoznačovať položku ako dokončenú, ak nie je overená.
8. **Transparentný stav.** V každom odovzdaní uviesť commit, testy, čo prešlo, čo zlyhalo a ďalší jediný krok. Nehlásiť úspech na základe rozbehnutého workflow.

### Uzavretie svadobnej udalosti — 15. 12. 2026

- [x] Opravené regresné regexy: doslovné zátvorky pri `canStartWedding(...)` a limite veľkosti skupiny sú správne escapované. Zmena sa týka iba testov; herný runtime sa nemenil.
- [x] CI na commite `2463d9751b266fd7c76ad71e695d687f098d8b7e`: `npm run check` úspešný; `npm run test:e2e` úspešný.
- [x] GitHub Pages deploy na rovnakom commite úspešný.
- [x] Šesťsvetový audit `49582725567` (seed 42, 1 800 simulačných sekúnd na svet): všetkých 6 svetov dokončilo finálnu kapitolu; 7 svadieb sa úspešne dokončilo, 0 svadieb zlyhalo. Diagnostika zaznamenala 70 oprávnených a ponúknutých svadieb, 7 výberov/spustení a 14 vytvorených svadobných hostí.
- [x] Svadobná udalosť uzavretá podľa simulačných dôkazov a zeleného CI/deploy. Pôvodný CI problém bol chybný regex v regresnom teste, nie chyba runtime.
- [x] Ďalší krok: pokračovať v samostatnej úlohe podľa poradia plánu; svadobný systém už neotvárať bez nového reprodukovateľného dôkazu o chybe.


### Zjednotenie zdroja hotelového hodnotenia — 15. 12. 2026

**Príčina potvrdená:** hodnotenie hotela sa zvyšovalo priamo za viacero odmien nesúvisiacich s recenziou pobytu (úspešné dynamické udalosti, hygienická kontrola, autobus/VIP bonusy, Co-op úlohy, doručenie batožiny, recyklácia a splnený rush). Tieto pevné prírastky sa kumulovali mimo cieľového hodnotenia odvodeného z recenzií hostí. V 18-scenárovom reporte bol napríklad priemer vzorky recenzií v niektorých behoch iba 77–81 %, zatiaľ čo výsledné hviezdičky dosahovali približne 4,6–5,0.

- [x] Zmapované všetky priame zápisy do `S.rate` v herných moduloch.
- [x] Odstránené priame kladné hviezdičkové bonusy za prevádzkové/vedľajšie odmeny; finančné odmeny a progres úloh zostávajú zachované.
- [x] Zachované záporné dopady zlyhaných udalostí, odpadu a pasívneho opotrebovania reputácie.
- [x] Texty odmien upravené tak, aby už nesľubovali hviezdičky, ktoré sa nepripisujú.
- [x] Pridaná regresná poistka: mimo centrálneho hodnotenia pobytu nesmie iný modul priamo zvyšovať hviezdičky.
- [x] CI/E2E prešli a kompletný 18-scenárový audit 49593166330 potvrdil väzbu hviezdičiek na recenzie; podrobné výsledky sú v záverečnom zázname auditu.


### Zosúladenie záverečných skúšok s hodnotením recenzií — 15. 12. 2026

- [x] CI odhalilo, že odstránenie umelých hviezdičkových bonusov správne znížilo rating, ale tri záverečné skúšky stále vyžadovali 4.5–4.7 hviezdičky. Reálny šesťsvetový audit ukázal hodnotenie približne 4.27–4.50 v prvých troch svetoch, preto sa skúšky nedali dokončiť v 1 800 sekundách.
- [x] Záverečné skúšky mesta, pláže a hôr upravené na 4.2, 4.2 a 4.4 hviezdičky; ich náročnosť ďalej tvoria požiadavky na stavby a suroviny.
- [x] Odstránený aj samostatný pevný bonus +0.18 za spokojného VIP/celebrity hosťa; finančná odmena zostáva.
- [x] Regresné očakávanie svadobnej odmeny aktualizované tak, aby úspešná udalosť nepridávala hviezdičky.
- [x] Následné CI/E2E a šesťsvetový audit prešli; kompletné potvrdenie všetkých 18 scenárov je zaznamenané nižšie.


### Korekcia horskej záverečnej skúšky podľa auditu — 15. 12. 2026

- [x] Šesťsvetový audit na commite `6fa4393e`: päť svetov dokončilo finálnu kapitolu; horský svet skončil na 67 %, pretože po predchádzajúcej kapitole rating prirodzene klesol na 4.29 a finálna skúška stále vyžadovala 4.4.
- [x] Horská finálna požiadavka znížená na 4.2; náročnosť skúšky zostáva v požiadavkách 18 stavieb a 120 energie.
- [x] Pridaná regresná kontrola, ktorá stráži dosiahnuteľnosť ratingovej hranice vo finálnych skúškach prvých troch svetov.
- [x] Opakovaný šesťsvetový audit, CI/E2E a GitHub Pages deploy prešli; všetky svety dokončili finálnu kapitolu. Kompletné porovnanie je zaznamenané nižšie.

### Uzavretie zjednotenia hotelového hodnotenia — 15. 12. 2026

- [x] Kompletný balančný audit `49593166330` na commite `735b05dad2d1959242ada6ab10d889d849db2e32` úspešne dokončil všetkých 18 scenárov (6 svetov × 3 seedy), každý s horizontom 1 800 simulačných sekúnd.
- [x] Všetkých 18 scenárov dokončilo finálnu kapitolu; čas dokončenia 760–1 520 s, priemer 1 086 s.
- [x] Konečné hviezdičky: priemer 4,397 (rozsah 4,213–4,546); cieľ podľa recenzií: priemer 4,447 (rozsah 4,270–4,643). Priemer recenzií 86,18 % a priemerná spokojnosť aktívnych hostí 85,70 %. Hodnotenie už nie je umelo nafukované prevádzkovými bonusmi a drží sa cieľa odvodeného od recenzií.
- [x] Nezaplatené účty: 0 vo všetkých 18 scenároch.
- [x] Dynamické udalosti: 488 úspešných, 0 neúspešných; z toho 26 úspešne dokončených svadieb.
- [x] Predchádzajúci šesťsvetový audit na rovnakom commite `735b05d` prešiel; CI/E2E run `49591224349` úspešný; GitHub Pages deploy `49591221389` úspešný.
- [x] Kompletný audit `49593166330` dokončený so záverom `success`; report artifact `16904009948` bol stiahnutý a vyhodnotený.
- [x] Zaznamenaných 23 watchdog detekcií automatizovaného hráča naprieč 18 scenármi. Sú to diagnostické signály preskočených/zablokovaných úloh, nie automaticky potvrdené chyby hostí alebo personálu; ostávajú samostatnou diagnostickou témou.
- [x] Úloha zjednotenia hodnotenia je uzavretá. Ďalšia práca má pokračovať ďalšou samostatnou prioritou v pláne, bez opätovného otvárania ratingu bez nového reprodukovateľného dôkazu.

### Diagnostika viac-krokového pobytu hostí — 15. 12. 2026

- [x] Pridaná runtime evidencia ukončených pobytov, počtu vybraných a dokončených aktivít, rozdelenia pobytov s 0/1/2/3 aktivitami, viac-aktivitových pobytov, nedokončených aktivít a ukončení s dôvodom.
- [x] Evidencia sa zapisuje iba raz pri finálnom hodnotení hosťa; hostia bez vytvoreného journey objektu sa do tejto metriky nezapočítajú.
- [x] Balance report zobrazuje priemer aktivít na pobyt, podiel pobytov s aspoň dvoma aktivitami, mieru dokončenia a počet aktuálne aktívnych hostí s journey.
- [x] Pridaný regresný test proti dvojitému započítaniu a test dátovej integrity reportu.
- [ ] Čaká na `npm run check`, E2E a šesťsvetový simulačný audit; podľa výsledkov rozhodnúť o ďalšej jednej úprave životného cyklu hostí.


### Korekcia metrík viac-krokových pobytov — 15. 12. 2026

- [x] Šesťsvetový audit 49595696059 úspešne dokončený na commite ab5eaacc; všetkých šesť svetov dosiahlo finálnu kapitolu.
- [x] Audit ukázal 56,5–64,6 % pobytov s aspoň dvoma vybranými dodatočnými aktivitami; priemer 1,81–1,98 dodatočnej aktivity na pobyt.
- [x] Diagnostická chyba potvrdená: completedActivities počítalo aj prvú aktivitu pobytu, zatiaľ čo selectedActivities počítalo iba dodatočne vybrané aktivity. Preto vznikali hodnoty dokončenia nad 100 %.
- [x] Opravené počítanie: samostatné completedSelectedActivities eviduje iba dokončené dodatočné aktivity; pôvodné completedActivities ostáva počtom všetkých dokončení v rámci hosťovho journey.
- [x] Reportované completedActivities, incompleteActivities a activityCompletionPct teraz porovnávajú rovnakú množinu vybraných dodatočných aktivít.
- [x] Regresné testy, CI a Browser E2E prešli; Pages deploy úspešný (commit 13937e4).
- [x] Šesťsvetový audit 49597755844 úspešný: 1 301 pobytov, 2 450 vybraných dodatočných aktivít, 2 372 dokončených, 78 nedokončených; priemerné dokončenie 96,55 %.
- [x] Viac-krokové pobyty: 796/1 301 (60,9 %); priemer 1,88 vybranej dodatočnej aktivity na zaznamenaný pobyt.
- [x] Všetkých šesť svetov dokončilo finálnu kapitolu; dynamické udalosti bez zlyhaní.
- [x] Úloha uzavretá. Obmedzenie merania: započítava iba hostí, ktorí majú vytvorený objekt journey; nejde o meranie dĺžky pobytu. Herné pravdepodobnosti ani pravidlá výberu sa nemenili.


### Kapacita izieb podľa lôžok — 15. 12. 2026

- [x] VIP apartmány/suity (izby 4 a 8) majú dve samostatné lôžka od začiatku; bežné izby majú jedno.
- [x] Vylepšenie bežnej izby na úroveň 2 pridá druhé lôžko. Každý hosť má vlastný index lôžka a vlastný čas pobytu.
- [x] Izba sa zmení na špinavú až po odchode posledného hosťa; upratovanie personálom aj hráčom vyčistí a uvoľní všetky lôžka.
- [x] Check-in, výber izby, výpočet obsadenosti, svadobná kapacita, recepčná diagnostika a vykreslenie postelí používajú spoločný výpočet kapacity.
- [x] Staré uloženia sa migrujú pri prvom použití obsadenosti; Co-op snapshot prenáša celý objekt izieb vrátane rezervácií lôžok.
- [x] Regresné testy pokrývajú kapacitu, rezerváciu dvoch lôžok, nezávislé časovače, checkout posledného hosťa a migráciu starého uloženia.
- [x] Commit implementácie `d7e40221`; CI a Browser E2E prešli na commite `60ccbbc6` (run `49617020800`); Pages deploy úspešný (run `49617017498`).
- [x] Šesťsvetový 30-minútový audit `49616433833` úspešný: všetkých 6 svetov dokončilo finálnu kapitolu; 2 458 pobytov, 1 231 viac-aktivitových pobytov, 155 úspešných dynamických udalostí, 0 zlyhaní a 21 úspešných svadieb.
- [x] Audit potvrdil, že obsadenosť a voľná kapacita sa počítajú po lôžkach; pri odchodoch z recepcie bolo priemerne 2,25–3,40 lôžka a 0,22–0,41 voľného lôžka v čase timeoutu podľa sveta.
- [x] Úloha kapacity izieb uzavretá. Nevykonával sa plný 18-scenárový audit; vykonaný bol šesťsvetový 30-minútový audit.

### Diagnostika odchodov z recepcie — 15. 12. 2026

- [x] Pri každom odchode z radu sa zaznamenáva voľná kapacita po lôžkach, obsadené/špinavé izby, dĺžka fronty, pozícia hosťa a dostupnosť recepčného personálu.
- [ ] Ešte treba krížovo rozlíšiť odchody s voľným lôžkom podľa toho, či bola recepčná súčasne prítomná na pulte; aktuálne metriky tieto dve podmienky nespočítavajú v jednej kategórii.
- [x] Šesťsvetový audit: 284 odchodov z recepcie; 66 (23,2 %) pri aspoň jednom voľnom lôžku a 218 bez voľného lôžka. Priemerná dĺžka fronty pri timeoutoch bola 5,13–5,48 hostí.
- [x] Zatiaľ sa nemenilo správanie recepcie, čakacie limity, kapacita ani ekonomika. Ďalšia zmena sa vyberie až po doplnení krížovej diagnostiky.

### Meranie dĺžky pobytu a dôvodov odchodu — 15. 12. 2026

- [x] Každý nový hosť dostane runtime čas začiatku pobytu z herných hodín; save formát sa nemení.
- [x] Pri finálnom hodnotení sa zaznamená dĺžka pobytu v simulačných sekundách a dôvod odchodu; bežný checkout má vlastnú kategóriu.
- [x] Report dopĺňa priemernú dĺžku pobytu a rozdelenie dôvodov odchodu.
- [x] Regresný test kontroluje presnú dĺžku pobytu a jednorazové započítanie; report test kontroluje nenulovú dĺžku a úplný súčet dôvodov.
- [x] Commit `6a8da9e` priamo na `main`; CI run `49599762654` úspešný (kontrola kódu aj Browser E2E), Pages deploy `49599759857` úspešný.
- [x] Šesťsvetový audit `49599762628` úspešný: všetkých 6 svetov dokončilo finálnu kapitolu; 2 045 pobytov a 2 045 zaznamenaných dôvodov odchodu.
- [x] Priemerná dĺžka pobytu podľa svetov: 78–110 simulačných sekúnd, priemer šiestich svetov 96,7 s. Rozdelenie: bežný checkout 1 233; dlhé čakanie na recepcii 703; čakanie na jedlo 40; vypršanie VIP inšpekcie 44; čakanie v rade autobusu 25.
- [x] Dynamické udalosti bez zlyhaní vo všetkých šiestich svetoch. Správanie hostí, pravdepodobnosti ani save formát sa nemenili.
- [x] Úloha uzavretá. Najväčší zaznamenaný dôvod predčasného odchodu je dlhé čakanie na recepcii; treba ho riešiť ako samostatnú úlohu podľa meraní, nie náhodným predlžovaním časovačov.

### Hĺbkové vrstvy renderera — 21. 12. 2026

- [x] Hostia a zlodej sa triedia podľa rovnakej interpolovanej pozície, na ktorej sa vykreslia; vozidlá používajú dolný kontaktný bod a parkované autá spoločnú vrstvu.
- [x] Predné steny miestností a predný recepčný pult používajú malé priehľadné cache sprites v spoločnom Y poradí; priechody a kolízie sa nemenili. Zadná stena pultu ostala v pozadí.
- [x] Predchádzanie prekrývaniu menoviek a ich prioritné vykreslenie sa používa vo všetkých šiestich svetoch.
- [x] Päť nových regresných testov overuje poradie, dvere, menovky a opätovné použitie cache vrátane plne postavených svetov.
- [ ] Vizuálna kontrola v reálnom prehliadači a na Androide; lokálne Chromium nemá dostupnú binárku. Bočné steny, nábytok a ďalšie prekrývania zostávajú na samostatnú kontrolu.
