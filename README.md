# Hotel Tycoon 2.5D

Hotel Tycoon je prehliadačová manažérska hra pre jedného alebo dvoch hráčov. Buduj hotel, obsluhuj hostí, zarábaj a staraj sa o každodennú prevádzku. Hra ponúka šesť svetov: Mestský Grand Hotel, Plážový Rezort, Horský Ski Rezort, Kráľovský Luxusný Palác, Futuristický Ostrov a Safari Rezort.

## Spustenie

Hra je statická webová aplikácia bez samostatného buildu a inštalácie závislostí. Otvor ju cez nasadenú webovú adresu alebo spusti lokálny server v koreňovom priečinku:

```bash
python3 -m http.server 8000
```

Potom otvor [http://localhost:8000](http://localhost:8000). Na nasadenie a inštaláciu PWA použi HTTPS; `localhost` je pri vývoji výnimka.

## Hranie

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

1. **Hostiteľ** vyberie **👥 Vytvoriť Co-op miestnosť** a pošle druhému hráčovi zobrazený kód.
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
