'use strict';
const APP_VERSION = 'v4.0.8';
const SAVE_VERSION = 9;
const CHANGELOG = [
  { ver: 'v4.0.8', date: '15.12.2026', notes: 'Izby využívajú skutočný počet lôžok: bežné izby získajú druhé po vylepšení, VIP suity majú dve od začiatku; hostia obsadzujú samostatné lôžka a izba sa upratuje až po poslednom odchode.' },
  { ver: 'v4.0.7', date: '05.12.2026', notes: 'Opravené ukladanie prázdneho menu-preview, obnovenie PeerJS signalizácie a kolízie kódov; Co-op kódy majú 8 číslic, hostiteľ riadi Prestige a hráč 2 upratuje iba svoj inventár; doplnené kapitoly pre všetkých šesť svetov a kompaktnejší mobilný HUD.' },
  { ver: 'v4.0.6', date: '05.12.2026', notes: 'Hráči, hostia a personál sa kreslia vrstveným Canvasom bez postavových PNG; uniformy a doplnky sa menia podľa roly a sveta; všetky postavené budovy dostali jednotné 2.5D rámy a materiálové detaily pre šesť svetov.' },
  { ver: 'v4.0.5', date: '04.12.2026', notes: 'Postele sú znovu kreslené vrstveným Canvasom namiesto vložených PNG; živé izby majú jemný pohyb prikrývky; hráči pri chôdzi a v pokoji dýchajú, pri krokoch sa práši a mince letia k počítadlu peňazí.' },
  { ver: 'v4.0.4', date: '04.12.2026', notes: 'Postavy hráčov a postele majú ilustrované sprite obrázky pre všetkých šesť svetov; úlohy aj udalosti možno samostatne skryť; Co-op synchronizuje finančný prehľad a ceny pri každej snímke.' },
  { ver: 'v4.0.3', date: '04.12.2026', notes: 'Zjednotené palety všetkých šiestich svetov; tematické budovy, izby, postele, recepcia a postavy; opravené zobrazenie check-inu a kufrov hráčovi pri recepcii; doplnený vizuálny a Co-op audit.' },
  { ver: 'v4.0.2', date: '03.12.2026', notes: 'Oddelené sólo a Co-op uloženia s pokračovaním a mazaním; doplnený náborový tutoriál, kalendár denných úloh, výraznejšie kapitoly a plynulejšie pohyby hráčov v Co-ope.' },
  { ver: 'v4.0.1', date: '03.12.2026', notes: 'Opravené zameranie kamery v mestskom tutoriáli a rozšíriteľná kapacita personálu podľa dokončených budov.' },
  { ver: 'v4.0.0', date: '03.12.2026', notes: 'Vizuálne oživený 2.5D canvas, ambientné zvuky svetov, tri sloty uloženia, ovládanie gamepadom a klávesnicou, heatmapa, pohľadnica a vylepšená prístupnosť.' },
  { ver: 'v3.14.0', date: '03.12.2026', notes: 'Ekonomika 4.0, dynamické ceny, tutoriál mesta, denné výzvy, rozšírený debug a reprodukovateľný balančný report.' },
  { ver: 'v3.12.0', date: '03.12.2026', notes: 'PR 4: Svety 1–3 (Mesto, Pláž, Hory) – Unikátne rozloženia hotelov (18–22 stavieb), dynamické súradnice izieb a služieb, 4 kapitoly s míľnikmi a skúškou pre každý svet, špecifické mechaniky (špičky v Meste, príliv/odliv a Beach Party na Pláži, tepelný okruh a mráz v Horách) a unikátne suroviny (Kontakty, Slnečné body, Energia).' },
  { ver: 'v3.11.0', date: '02.12.2026', notes: 'Veľký ekonomický a Hrateľný update: škálované odmeny úloh, Co-opu, VIP, RUSH a udalostí; opravy elektriny, vody a požiaru sa zapisujú do finančných výdavkov; režim vylepšenia zastaví po jednej hviezde až do opätovného vstupu; hygienický streak, alternatívny východ z parkoviska, trend hodnotenia, rozmanitejšie vzhľady hostí a nový AI personál Východného krídla.' },
  { ver: 'v3.10.0', date: '01.12.2026', notes: 'Na mobilných displejoch nový hamburger HUD panel s nadpismi Základné, Manažment a Všeobecné. Hlavné ovládanie je zbalené do jedného ponukového tlačidla bez zásahu do desktopného HUD.' },
  { ver: 'v3.9.9', date: '01.12.2026', notes: 'Rozšírený Evening Hotel Rush na 60 sekúnd, tri merateľné ciele pre hostí, upratovanie a kufre, streak odmeny, bonus za splnenie a jasný priebeh v HUD.' },
  { ver: 'v3.9.8', date: '01.12.2026', notes: 'Nová minihra triedenia batožín pri recepcii, správne priradenie kufra k izbe, časový limit, streak odmeny a štatistiky úspešnosti.' },
  { ver: 'v3.9.7', date: '01.12.2026', notes: 'Nová Check-in minihra pri recepcii, výber správnej izby podľa profilu hosťa, streak odmeny, štatistika úspechov a Co-op synchronizácia voľby.' },
  { ver: 'v3.9.6', date: '01.12.2026', notes: 'Spresnený Co-op reconnect, rozšírené mobilné ovládanie a Playwright testy mobilného HUD, plus stabilnejšie spracovanie opakovaných spojení a ohraničený počet obnovenia.' },
  { ver: 'v3.9.5', date: '30.11.2026 21:44', notes: 'Plynulejší Co-op so zobrazením pingu, prehľad úloh AI personálu, denné výzvy s odmenami, prehľadnejšie financie s pomerovými ukazovateľmi a automatické zálohy s obnovou.' },
  { ver: 'v3.9.4', date: '30.11.2026 21:29', notes: 'Skontrolované AI všetkých 13 typov personálu, opravené upratovanie stolov čašníkom a zber odpadu mimo zvolenej zóny, doplnené testy správania personálu a znížené zahltenie synchronizácie v Co-ope.' },
  { ver: 'v3.9.3', date: '30.11.2026 20:58', notes: 'Opravy udalostí, Prestige schopností, ratingu a ekonomiky cien služieb. Doplnená lokalizácia hlášok, recenzií, typov hostí a budov do EN/CZ/RU. Herný svet rozšírený na šírku 2440 px.' },
  { ver: 'v3.9.2', date: '30.11.2026 12:45', notes: 'Nové funkcie & opravy: doladený zlodej s vracaním peňazí pri chytení a zápisom strát do výdavkov hotela, smerová šípka ku Co-op partnerovi, tlačidlo rýchleho návratu na recepciu (🏠), vizuálne odlíšenie úrovní atrakcií (Lvl 2/3), séria 5 úloh (truhlica + Prestige bod), ikonky činností nad zamestnancami, VIP hostia prichádzajú priamo z parkoviska, opravené prekrývanie peňazí na parkovisku a škálovaný limit banky iných svetov.' },
  { ver: 'v3.9.1', date: '30.11.2026 10:00', notes: 'Vylepšenia a opravy: plne funkčný prepínač jazyka (SK/EN/CZ/RU), reálne VIP autá na parkovisku s príchodom bohatých hostí, interiér pre budovy Východného krídla + smerové šípky na podlahe, panel nastavení zvuku s posuvníkmi hlasitosti hudby a efektov, jasnejšie hlášky pri zmene Co-op roly a pulzujúce bubliny prianí pri čakaní.' },
  { ver: 'v3.9.0', date: '29.11.2026 16:00', notes: 'Kritické opravy: opravené načítavanie nových verzií (Service Worker), sfunkčnené Co-op roly (recepcia/servis), opravený zvuk pri prvom kliknutí, hostia teraz zobrazujú bubliny prianí (🍸, 🍽️, 🚿), opravené odomykanie odmien, vybalansovaná ekonomika v neskorej fáze hry.' },
  { ver: 'v3.8.1', date: '29.11.2026 14:15', notes: 'Opravy a rebalans: opravené preberanie odmien Hráčom 2 v Co-ope, sfunkčnené spoločné Co-op úlohy, rebalans cien budov, spojazdnené Východné krídlo a VIP parkovisko.' },
  { ver: 'v3.8.0', date: '29.11.2026 13:30', notes: 'Complete Edition: Rozšírenie mapy o Východné krídlo (+11 stavieb), 2 nové svety, Hotelové úspechy a Co-op role.' }
];

const $ = id => document.getElementById(id);
const cv = $('c'), x = cv.getContext('2d', { alpha: false });

if(typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect){
  CanvasRenderingContext2D.prototype.roundRect = function(rx, ry, rw, rh, radii){
    const r = Math.min(typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] : 0), rw / 2, rh / 2);
    this.beginPath();
    this.moveTo(rx + r, ry);
    this.arcTo(rx + rw, ry, rx + rw, ry + rh, r);
    this.arcTo(rx + rw, ry + rh, rx, ry + rh, r);
    this.arcTo(rx, ry + rh, rx, ry, r);
    this.arcTo(rx, ry + rw, ry, r);
    this.closePath();
    return this;
  };
}

const WORLD_W = 2440, WORLD_H = 1460;
let W = 360, H = 640, DPR = 1;
let targetZoom = 1.15, camZoom = 1.15, camX = 580, camY = 960;

let bgCanvas = null, bgCtx = null, bgDirty = true, lastBgSig = '';
function markBgDirty(){ bgDirty = true; }

let floorPatterns = ['#f8fafc', '#fef08a', '#e0f2fe', '#3b0764', '#082f49', '#fef3c7'];
const woodPattern = '#d49a60', bathPattern = '#e0f2fe', gymPattern = '#cbd5e1', techPattern = '#e2e8f0';

const WORLD_META = [
  { id: 0, name: 'Mestský Grand Hotel', icon: '🏙️', payMult: 1.0, desc: 'Metropolitný biznis hotel s konferenciami, špičkovou dopravou a zberom kontaktov.' },
  { id: 1, name: 'Plážový Rezort', icon: '🏖️', payMult: 1.04, desc: 'Prímorský raj s prílivom a odlivom, surfovaním a nočnými Beach Parties za slnečné body.' },
  { id: 2, name: 'Horský Ski Rezort', icon: '🏔️', payMult: 1.06, desc: 'Alpský rezort s tepelným okruhom, fínskymi saunami, lyžovaním a zásobovacím vrtuľníkom.' },
  { id: 3, name: 'Kráľovský Luxusný Palác', icon: '👑', payMult: 1.05, desc: '🔒 Odomkne sa Prestige-om na Horskom rezorte. Zlaté koberce, vírivky a kráľovské suity.' },
  { id: 4, name: 'Futuristický Ostrov', icon: '🚀', payMult: 1.02, desc: '🔒 Odomkne sa Prestige-om na Kráľovskom paláci. Kyber-architektúra, robotika a reaktory.' },
  { id: 5, name: 'Safari Rezort', icon: '🦁', payMult: 1.05, desc: '🔒 Odomkne sa Prestige-om na Futuristickom ostrove. Exotická savana, divočina a expedície.' }
];

const WORLD_THEMES = [
  {
    id: 'city', uiFrame: '#1e4b8f', uiCard: '#7c4d2b', uiBorder: '#f5b942', uiAccent: '#ffd166',
    floor: '#F3E7D3', roomFloor: '#B57C4A', floorLine: 'rgba(132,92,54,.2)', outdoor: '#4C9A2A', outdoorAlt: '#5AA73A',
    road: '#3A3F47', carpet: '#C92A2A', carpetTrim: '#F5B942', grade: 'rgba(255,190,110,.12)', particles: 'leaf'
  },
  {
    id: 'beach', uiFrame: '#0e6b77', uiCard: '#b88b58', uiBorder: '#38e8d8', uiAccent: '#ffd166',
    floor: '#D9B382', roomFloor: '#C99B60', floorLine: 'rgba(120,83,42,.23)', outdoor: '#F4D58D', outdoorAlt: '#E9C97E',
    road: '#277C88', water: '#1CC5DC', foliage: '#3B8D3E', carpet: '#087F9B', carpetTrim: '#F5DF91', grade: 'rgba(100,240,255,.10)', particles: 'sparkle'
  },
  {
    id: 'ski', uiFrame: '#2b4663', uiCard: '#4a3222', uiBorder: '#a3e4ff', uiAccent: '#dff7ff',
    floor: '#7F8C8D', roomFloor: '#6E4730', floorLine: 'rgba(55,35,24,.25)', outdoor: '#EBF5FB', outdoorAlt: '#F5FAFD',
    road: '#526174', foliage: '#1E5631', carpet: '#2354A5', carpetTrim: '#A3E4FF', grade: 'rgba(160,215,255,.12)', particles: 'snow'
  },
  {
    id: 'palace', uiFrame: '#4a1969', uiCard: '#6e1d3b', uiBorder: '#ffd700', uiAccent: '#ffe58a',
    floor: '#FAF8F5', roomFloor: '#EEE4C9', floorLine: 'rgba(171,128,42,.25)', outdoor: '#528B38', outdoorAlt: '#65A44A',
    road: '#55436E', foliage: '#528B38', carpet: '#6A1B9A', carpetTrim: '#FFD700', grade: 'rgba(255,215,0,.14)', particles: 'sparkle'
  },
  {
    id: 'futuristic', uiFrame: '#0f172a', uiCard: '#1e293b', uiBorder: '#00f0ff', uiAccent: '#52f6ff',
    floor: '#1B263B', roomFloor: '#203746', floorLine: 'rgba(0,240,255,.28)', outdoor: '#090D16', outdoorAlt: '#101B2B',
    road: '#172C45', carpet: '#087F9B', carpetTrim: '#00F0FF', grade: 'rgba(0,240,255,.14)', particles: 'energy', foliage: '#D946EF'
  },
  {
    id: 'safari', uiFrame: '#8c3b1e', uiCard: '#6b4226', uiBorder: '#f59e0b', uiAccent: '#f8d47a',
    floor: '#C86D51', roomFloor: '#B9663E', floorLine: 'rgba(84,43,24,.25)', outdoor: '#E09F3E', outdoorAlt: '#EAAF59',
    road: '#806346', carpet: '#9C4C22', carpetTrim: '#F5B942', grade: 'rgba(255,140,50,.15)', particles: 'dust', foliage: '#6A994E'
  }
];

function applyWorldTheme(worldId = 0){
  const index = Number.isInteger(Number(worldId)) ? Math.max(0, Math.min(WORLD_THEMES.length - 1, Number(worldId))) : 0;
  const theme = WORLD_THEMES[index] || WORLD_THEMES[0];
  if(typeof document !== 'undefined' && document.body && document.body.dataset) document.body.dataset.world = theme.id;
  if(typeof document !== 'undefined'){
    const brand = document.getElementById && document.getElementById('menuWorldName');
    const label = WORLD_META[index] && WORLD_META[index].name;
    if(brand && label) brand.textContent = typeof t === 'function' ? t(label) : label;
  }
  return theme;
}

const HOTEL_THEMES = [
  { id: 'default', name: 'Klasický štýl mapy', icon: '🏨', reqAch: '', floor: '', carpet: '', wallTop: '', wallFront: '', desc: 'Pôvodné farby prislúchajúce zvolenému svetu.' },
  { id: 'gold', name: 'Kráľovské zlato', icon: '👑', reqAch: 'perfect_hotel', floor: '#fef9c3', carpet: '#b45309', wallTop: '#92400e', wallFront: '#451a03', desc: 'Odmena za úspech Dokonalý hotel.' },
  { id: 'cyber', name: 'Neónový tyrkys', icon: '💠', reqAch: 'millionaire', floor: '#0f172a', carpet: '#0284c7', wallTop: '#0369a1', wallFront: '#0c4a6e', desc: 'Odmena za úspech Prvý milión.' },
  { id: 'emerald', name: 'Smaragdový luxus', icon: '💚', reqAch: 'manager_year', floor: '#ecfdf5', carpet: '#047857', wallTop: '#065f46', wallFront: '#064e3b', desc: 'Odmena za úspech Manažér roka.' }
];

const OUTFITS = [
  { id: 'manager', name: 'Manažér', icon: '💼', color: '#2e86de', hat: 'tie', costType: 'free', cost: 0, spdBonus: 0, capBonus: 0, desc: 'Klasický oblek. Základná výbava.' },
  { id: 'chef', name: 'Šéfkuchár', icon: '👨‍🍳', color: '#f8fafc', hat: 'chef', costType: 'money', cost: 1100, spdBonus: 0, capBonus: 2, desc: '+2 extra miesta na chrbte (jedlo, uteráky, odpad).' },
  { id: 'lifeguard', name: 'Plavčík', icon: '🛟', color: '#f97316', hat: 'cap', costType: 'money', cost: 2400, spdBonus: 0.15, capBonus: 0, desc: '+15 % rýchlosť pohybu po celom hoteli.' },
  { id: 'guide', name: 'Horský vodca', icon: '🧭', color: '#15803d', hat: 'beanie', costType: 'money', cost: 5200, spdBonus: 0.15, capBonus: 1, desc: '+15 % rýchlosť a +1 miesto na chrbte.' },
  { id: 'hero', name: 'Superhrdina', icon: '🦸', color: '#dc2626', hat: 'hero', costType: 'stars', cost: 4.2, spdBonus: 0.25, capBonus: 1, desc: 'Vyžaduje ⭐ 4.2 · +25 % rýchlosť a +1 miesto.' },
  { id: 'vipgold', name: 'Zlatý VIP Manažér', icon: '👑', color: '#eab308', hat: 'crown', costType: 'stars', cost: 4.7, spdBonus: 0.22, capBonus: 3, desc: 'Vyžaduje ⭐ 4.7 · +22 % rýchlosť a +3 miesta.' },
  { id: 'clean_king', name: 'Kráľ čistoty', icon: '🧼', color: '#06b6d4', hat: 'crown', costType: 'ach', cost: 'clean_king', spdBonus: 0.20, capBonus: 4, desc: 'Odmena za úspech Kráľ čistoty · +20 % rýchlosť a +4 miesta.' },
  { id: 'cyber_mgr', name: 'Kyber Manažér', icon: '🤖', color: '#14b8a6', hat: 'hero', costType: 'ach', cost: 'millionaire', spdBonus: 0.30, capBonus: 3, desc: 'Odmena za úspech Prvý milión · +30 % rýchlosť a +3 miesta.' }
];

const GUEST_TYPES = {
  tourist: { id: 'tourist', name: 'Turista', icon: '📸', color: '#0ea5e9', hat: '', budget: 1.0, patience: 38, stay: 1.1, pick: 0.9, prefs: ['pool', 'cinema', 'rest', 'skybar', 'aquapark', 'bowling', 'boutique'], desc: 'Navštevuje rôzne atrakcie a zaujíma sa o zážitky.' },
  business: { id: 'business', name: 'Podnikateľ', icon: '💼', color: '#334155', hat: 'tie', budget: 1.25, patience: 24, stay: 0.85, pick: 1.1, prefs: ['rest', 'heli', 'sauna', 'skybar', 'congress', 'parking', 'rooftop'], desc: 'Uprednostňuje rýchly check-in, VIP izbu a kvalitné služby.' },
  athlete: { id: 'athlete', name: 'Športovec', icon: '🏃', color: '#10b981', hat: 'beanie', budget: 1.1, patience: 32, stay: 0.95, pick: 1.0, prefs: ['gym', 'pool', 'shower', 'sauna', 'aquapark', 'massage'], desc: 'Preferuje fitness, bazén, sprchy a wellness.' },
  family: { id: 'family', name: 'Rodina', icon: '👨‍👩‍👧', color: '#f59e0b', hat: '', budget: 1.35, patience: 34, stay: 1.2, pick: 1.0, prefs: ['pool', 'rest', 'cinema', 'shower', 'aquapark', 'kids', 'bowling', 'parking'], desc: 'Navštevuje bazén, aquapark, detský klub a reštauráciu.' },
  millionaire: { id: 'millionaire', name: 'Milionár', icon: '💎', color: '#7c3aed', hat: 'crown', budget: 1.75, patience: 26, stay: 1.05, pick: 1.3, prefs: ['heli', 'casino', 'skybar', 'sauna', 'vipwing', 'rooftop', 'nightclub', 'massage'], desc: 'Má veľký rozpočet, ale vysoké nároky na kvalitu a servis.' },
  grumpy: { id: 'grumpy', name: 'Nespokojný hosť', icon: '😠', color: '#991b1b', hat: '', budget: 0.95, patience: 18, stay: 1.0, pick: 1.35, prefs: ['wc', 'rest', 'sauna', 'garden'], desc: 'Má menšiu trpezlivosť a pri problémoch môže odísť.' }
};
const GUEST_TYPE_KEYS = Object.keys(GUEST_TYPES);
const GUEST_NAMES = [
  'Marek K.', 'Zuzana H.', 'Tomáš B.', 'Petra N.', 'Pán Horváth',
  'Elena V.', 'Jakub S.', 'Sofia M.', 'Lukáš R.', 'Nina D.',
  'Martin P.', 'Laura T.', 'Andrej L.', 'Viktória K.', 'Dávid C.',
  'Simona G.', 'Róbert F.', 'Katarína Z.', 'Adam Š.', 'Monika J.',
  'Oliver B.', 'Natália P.', 'Samuel K.', 'Lea M.', 'Filip T.',
  'Emma V.', 'Michal Č.', 'Tereza L.', 'Patrik H.', 'Vanda S.',
  'Kristián O.', 'Bianka D.', 'Matúš R.', 'Sabína N.', 'Noah A.',
  'Ema W.', 'Daniel I.', 'Miriam C.', 'Alexej Q.', 'Jana X.'
];

/* ===== DYNAMICKÉ ROZLOŽENIE MÁP A IZIEB PRE SVETY 0, 1, 2 ===== */
const BASE_ROOMX = [
  [175, 310], [445, 310], [715, 310], [985, 310],
  [175, 535], [445, 535], [715, 535], [985, 535]
];
const ROOMX = [
  [175, 310], [445, 310], [715, 310], [985, 310],
  [175, 535], [445, 535], [715, 535], [985, 535]
];
let ROOM_W = 220, ROOM_H = 180;

const WORLD_LAYOUTS = [
  /* Svet 0: Mestský Grand Hotel */
  {
    roomW: 220, roomH: 180,
    rooms: [
      [175, 310], [445, 310], [715, 310], [985, 310],
      [175, 535], [445, 535], [715, 535], [985, 535]
    ],
    desk: [580, 885], deskBack: [580, 845], tipsJar: [635, 860], luggagePad: [485, 920],
    elecBox: [480, 845], waterValve: [246, 865], fireSpot: [785, 790],
    supRoom:   { x: 42,  y: 660, w: 175, h: 110, doorX: 217, doorY: 715 },
    wcRoom:    { x: 42,  y: 785, w: 175, h: 165, doorX: 217, doorY: 865 },
    launRoom:  { x: 42,  y: 965, w: 175, h: 175, doorX: 217, doorY: 1050 },
    recycRoom: { x: 815, y: 970, w: 290, h: 170, doorX: 815, doorY: 1055 },
    restRoom:  { x: 815, y: 685, w: 290, h: 260, doorX: 815, doorY: 855 },
    offZone:   [725, 1085]
  },
  /* Svet 1: Plážový Rezort (bungalovy pri lagúne a mori) */
  {
    roomW: 210, roomH: 175,
    rooms: [
      [180, 290], [440, 290], [700, 290], [960, 290],
      [180, 520], [440, 520], [700, 520], [960, 520]
    ],
    desk: [580, 885], deskBack: [580, 845], tipsJar: [635, 860], luggagePad: [485, 920],
    elecBox: [480, 845], waterValve: [246, 865], fireSpot: [785, 790],
    supRoom:   { x: 42,  y: 660, w: 175, h: 110, doorX: 217, doorY: 715 },
    wcRoom:    { x: 42,  y: 785, w: 175, h: 165, doorX: 217, doorY: 865 },
    launRoom:  { x: 42,  y: 965, w: 175, h: 175, doorX: 217, doorY: 1050 },
    recycRoom: { x: 815, y: 970, w: 290, h: 170, doorX: 815, doorY: 1055 },
    restRoom:  { x: 815, y: 685, w: 290, h: 260, doorX: 815, doorY: 855 },
    offZone:   [725, 1085]
  },
  /* Svet 2: Horský Ski Rezort (zruby a chaty v snehu) */
  {
    roomW: 215, roomH: 180,
    rooms: [
      [175, 310], [445, 310], [715, 310], [985, 310],
      [175, 535], [445, 535], [715, 535], [985, 535]
    ],
    desk: [580, 885], deskBack: [580, 845], tipsJar: [635, 860], luggagePad: [485, 920],
    elecBox: [480, 845], waterValve: [246, 865], fireSpot: [785, 790],
    supRoom:   { x: 42,  y: 660, w: 175, h: 110, doorX: 217, doorY: 715 },
    wcRoom:    { x: 42,  y: 785, w: 175, h: 165, doorX: 217, doorY: 865 },
    launRoom:  { x: 42,  y: 965, w: 175, h: 175, doorX: 217, doorY: 1050 },
    recycRoom: { x: 815, y: 970, w: 290, h: 170, doorX: 815, doorY: 1055 },
    restRoom:  { x: 815, y: 685, w: 290, h: 260, doorX: 815, doorY: 855 },
    offZone:   [725, 1085]
  }
];

function getRoomPos(r, wId = curWorldId()){
  const layout = WORLD_LAYOUTS[wId] || WORLD_LAYOUTS[0];
  return (layout.rooms && layout.rooms[r]) || BASE_ROOMX[r] || BASE_ROOMX[0];
}
function getRoomW(wId = curWorldId()){ return (WORLD_LAYOUTS[wId] && WORLD_LAYOUTS[wId].roomW) || 220; }
function getRoomH(wId = curWorldId()){ return (WORLD_LAYOUTS[wId] && WORLD_LAYOUTS[wId].roomH) || 180; }

function syncWorldLayoutGlobals(wId = curWorldId()){
  applyWorldTheme(wId);
  const layout = WORLD_LAYOUTS[wId] || WORLD_LAYOUTS[0];
  ROOM_W = layout.roomW || 220;
  ROOM_H = layout.roomH || 180;
  for(let i = 0; i < 8; i++){
    const pt = (layout.rooms && layout.rooms[i]) || BASE_ROOMX[i];
    ROOMX[i][0] = pt[0];
    ROOMX[i][1] = pt[1];
  }
  DESK[0] = layout.desk[0]; DESK[1] = layout.desk[1];
  DESK_BACK[0] = layout.deskBack[0]; DESK_BACK[1] = layout.deskBack[1];
  TIPS_JAR[0] = layout.tipsJar[0]; TIPS_JAR[1] = layout.tipsJar[1];
  LUGGAGE_PAD[0] = layout.luggagePad[0]; LUGGAGE_PAD[1] = layout.luggagePad[1];
  ELEC_BOX[0] = layout.elecBox[0]; ELEC_BOX[1] = layout.elecBox[1];
  WATER_VALVE[0] = layout.waterValve[0]; WATER_VALVE[1] = layout.waterValve[1];
  FIRE_SPOT[0] = layout.fireSpot[0]; FIRE_SPOT[1] = layout.fireSpot[1];
  Object.assign(SUP_ROOM, layout.supRoom);
  Object.assign(WC_ROOM, layout.wcRoom);
  Object.assign(LAUN_ROOM, layout.launRoom);
  Object.assign(RECYC_ROOM, layout.recycRoom);
  Object.assign(REST_ROOM, layout.restRoom);
  OFF_ZONE[0] = layout.offZone[0]; OFF_ZONE[1] = layout.offZone[1];
}

const DESK = [580, 885], DESK_BACK = [580, 845];
const TIPS_JAR = [635, 860];
const LUGGAGE_PAD = [485, 920];
const ELEC_BOX = [480, 845];
const WATER_VALVE = [246, 865];
const FIRE_SPOT = [785, 790];

const SUP_ROOM    = { x: 42, y: 660, w: 175, h: 110, doorX: 217, doorY: 715 };
const WC_ROOM     = { x: 42, y: 785, w: 175, h: 165, doorX: 217, doorY: 865 };
const LAUN_ROOM   = { x: 42, y: 965, w: 175, h: 175, doorX: 217, doorY: 1050 };
const OFF_ZONE    = [725, 1085];
const RECYC_ROOM  = { x: 815, y: 970, w: 290, h: 170, doorX: 815, doorY: 1055 };
const REST_ROOM   = { x: 815, y: 685, w: 290, h: 260, doorX: 815, doorY: 855 };
const SHW_ROOM    = { x: 260, y: 682, w: 190, h: 145, doorX: 355, doorY: 827 };
const GYM_ROOM    = { x: 260, y: 978, w: 190, h: 165, doorX: 355, doorY: 978 };
const CINEMA_ROOM = { x: 1145, y: 220, w: 270, h: 200, doorX: 1145, doorY: 320 };
const CASINO_ROOM = { x: 1145, y: 445, w: 270, h: 200, doorX: 1145, doorY: 545 };
const SKYBAR_ROOM = { x: 1145, y: 670, w: 270, h: 210, doorX: 1145, doorY: 775 };
const HELI_ROOM   = { x: 1145, y: 905, w: 270, h: 225, doorX: 1145, doorY: 1015 };

const PARK_ZONE     = { x: 1480, y: 1185, w: 360, h: 120 };
const GARDEN_ROOM   = { x: 1060, y: 55,   w: 340, h: 110 };
const AQUA_ROOM     = { x: 1490, y: 57,   w: 360, h: 165, doorX: 1490, doorY: 165 };
const MASSAGE_ROOM  = { x: 1490, y: 270,  w: 340, h: 180, doorX: 1490, doorY: 360 };
const KIDS_ROOM     = { x: 1490, y: 485,  w: 340, h: 180, doorX: 1490, doorY: 575 };
const BOWL_ROOM     = { x: 1490, y: 700,  w: 340, h: 180, doorX: 1490, doorY: 790 };
const CONG_ROOM     = { x: 1490, y: 915,  w: 340, h: 200, doorX: 1490, doorY: 1015 };
const BOUTIQUE_ROOM = { x: 1895, y: 57,   w: 340, h: 165, doorX: 1895, doorY: 140 };
const CLUB_ROOM     = { x: 1895, y: 270,  w: 340, h: 180, doorX: 1895, doorY: 360 };
const ROOF_ROOM     = { x: 1895, y: 485,  w: 340, h: 180, doorX: 1895, doorY: 575 };
const VIPW_ROOM     = { x: 1895, y: 705,  w: 340, h: 410, doorX: 1895, doorY: 910 };

const SUP = [115, 715];
const WC_STALLS = [
  { id: 0, x: 92, y: 825, dirty: false, guestId: null, u: 0 },
  { id: 1, x: 92, y: 905, dirty: false, guestId: null, u: 0 }
];
const WC_PAPER_RACK = [168, 825];
const WC_SINKS = [168, 905];

const LAUNDRY_WASHERS = [[95, 1005], [95, 1085]];
const LAUNDRY_BASKET = [168, 1005];
const LAUNDRY_SHELF = [168, 1095];

const RECYCLER_BINS = [910, 1015];
const RECYCLER_COMPACTOR = [1025, 1045];
const RECYCLER_CASH = [910, 1095];

const SHOWER_ZONE = [355, 755], GYM_ZONE = [355, 1060];
const POOL_ZONE = [325, 120], SAUNA_ZONE = [835, 120];
const KITCHEN = [960, 725];
const TABLES = [
  { x: 875, y: 845, dish: false, dirty: false, cash: 0, guestId: null, eatT: 0, waitEatT: 0 },
  { x: 960, y: 845, dish: false, dirty: false, cash: 0, guestId: null, eatT: 0, waitEatT: 0 },
  { x: 1045, y: 845, dish: false, dirty: false, cash: 0, guestId: null, eatT: 0, waitEatT: 0 }
];

const TRASH_SPOTS = [
  [280, 415], [400, 415], [580, 415], [780, 415], [910, 415],
  [280, 640], [410, 640], [580, 640], [780, 640], [910, 640],
  [510, 995], [645, 995], [690, 900], [240, 910],
  [520, 1085], [650, 1085], [760, 1015]
];

const PAD = (r, wId = curWorldId()) => {
  const rm = getRoomPos(r, wId);
  return [rm[0] + 64, rm[1] + 102];
};
const PILE = (r, wId = curWorldId()) => {
  const rm = getRoomPos(r, wId);
  return [rm[0] + 60, rm[1] + 46];
};
const ROOM_ENTRY = (r, wId = curWorldId()) => {
  const rm = getRoomPos(r, wId);
  return [rm[0], (Number(r) || 0) < 4 ? 415 : 640];
};
const ROOM_DOOR = (r, wId = curWorldId()) => {
  const rm = getRoomPos(r, wId);
  return [rm[0], rm[1] + 74];
};
const BED_SPOT = (r, wId = curWorldId()) => {
  const rm = getRoomPos(r, wId);
  return [rm[0] - 44, rm[1] - 12];
};
const ROOM_BED_SPOT = (r, bedIndex = 0, wId = curWorldId()) => {
  const rm = getRoomPos(r, wId);
  return bedIndex === 1 ? [rm[0] + 55, rm[1] + 20] : [rm[0] - 44, rm[1] - 12];
};

/* ===== STAVBY PRE VŠETKY SVETY (18–22 STAVIEB) ===== */
function makeCityBuilds(){
  return [
    ['Verejné Sprchy', 220, 'shw', 355, 755, 190, 145, 0],
    ['Reštaurácia & Kaviareň', 420, 'rest', 960, 815, 290, 260, 0],
    ['Izba 2', 650, 'r', 445, 310, 220, 180, 1],
    ['Fitness & Posilňovňa', 1050, 'gym', 355, 1060, 190, 165, 0],
    ['Izba 3', 1550, 'r', 715, 310, 220, 180, 2],
    ['Súkromná Pláž & Bazén', 2150, 'pool', 325, 120, 390, 150, 0],
    ['VIP Apartmán 4 (Vírivka)', 2850, 'r', 985, 310, 220, 180, 3],
    ['Sklad 2 (Rozšírenie)', 3600, 's', 130, 680, 175, 65, 0],
    ['Izba 5', 5200, 'r', 175, 535, 220, 180, 4],
    ['Izba 6', 7000, 'r', 445, 535, 220, 180, 5],
    ['Sauna & Wellness', 9500, 'sauna', 835, 120, 390, 150, 0],
    ['Izba 7', 13000, 'r', 715, 535, 220, 180, 6],
    ['Kráľovský Apartmán 8', 18000, 'r', 985, 535, 220, 180, 7],
    ['VIP Kino & Coworking', 26000, 'cinema', 1280, 320, 270, 200, 0],
    ['Hotelové Kasíno', 38000, 'casino', 1280, 545, 270, 200, 0],
    ['Sky Lounge Bar', 55000, 'skybar', 1280, 775, 270, 210, 0],
    ['Strešný Heliport & Limuzína', 80000, 'heli', 1280, 1015, 270, 225, 0],
    ['Kongresová sála & Summit', 98000, 'congress', 1660, 1015, 340, 200, 0],
    ['Podzemná Garáž & VIP Autá', 115000, 'parking', 1660, 1245, 360, 120, 0],
    ['Súkromné VIP apartmány', 145000, 'vipwing', 2065, 910, 340, 410, 0]
  ];
}

function makeBeachBuilds(){
  return [
    ['Plážové Sprchy', 340, 'shw', 355, 755, 190, 145, 0],
    ['Plážový Bar & Grill', 680, 'rest', 960, 815, 290, 260, 0],
    ['Bungalov 2', 1100, 'r', 440, 290, 210, 175, 1],
    ['Plážové Fitko', 1700, 'gym', 355, 1060, 190, 165, 0],
    ['Bungalov 3', 2500, 'r', 700, 290, 210, 175, 2],
    ['Lagúna & Koralový Útes', 3500, 'pool', 325, 120, 390, 150, 0],
    ['VIP Bungalov 4 (Vírivka)', 4800, 'r', 960, 290, 210, 175, 3],
    ['Sklad 2 (Plážový Sklad)', 6400, 's', 130, 680, 175, 65, 0],
    ['Bungalov 5', 8500, 'r', 180, 520, 210, 175, 4],
    ['Bungalov 6', 11500, 'r', 440, 520, 210, 175, 5],
    ['Plážové Lehátka & Spa', 15000, 'sauna', 835, 120, 390, 150, 0],
    ['Bungalov 7', 20000, 'r', 700, 520, 210, 175, 6],
    ['Kráľovská Plážová Vila 8', 27000, 'r', 960, 520, 210, 175, 7],
    ['Surf Škola & Letné Kino', 36000, 'cinema', 1280, 320, 270, 200, 0],
    ['Záchranárska Veža & Aquapark', 48000, 'aquapark', 1670, 140, 360, 165, 0],
    ['DJ Pódium & Nočný Klub', 64000, 'nightclub', 2065, 360, 340, 180, 0],
    ['Plávajúci Pontón pre Deti', 82000, 'kids', 1660, 575, 340, 180, 0],
    ['Mólo pre Jachty & VIP Prístav', 105000, 'parking', 1660, 1245, 360, 120, 0],
    ['Sunset Sky Bar', 135000, 'skybar', 1280, 775, 270, 210, 0],
    ['Pobrežný Heliport', 175000, 'heli', 1280, 1015, 270, 225, 0]
  ];
}

function makeMountainBuilds(){
  return [
    ['Termálne Vyhrievané Sprchy', 650, 'shw', 355, 755, 190, 145, 0],
    ['Horská Chata & Kaviareň', 1200, 'rest', 960, 815, 290, 260, 0],
    ['Horská Chata 2', 2000, 'r', 445, 310, 220, 180, 1],
    ['Alpské Fitko', 3100, 'gym', 355, 1060, 190, 165, 0],
    ['Horská Chata 3', 4600, 'r', 715, 310, 220, 180, 2],
    ['Vyhrievaný Vonkajší Bazén', 6500, 'pool', 325, 120, 390, 150, 0],
    ['VIP Apartmán 4 (Krb)', 9000, 'r', 985, 310, 220, 180, 3],
    ['Zásobovací Sklad 2', 12500, 's', 130, 680, 175, 65, 0],
    ['Horská Chata 5', 17000, 'r', 175, 535, 220, 180, 4],
    ['Horská Chata 6', 23000, 'r', 445, 535, 220, 180, 5],
    ['Fínska Horúca Sauna', 31000, 'sauna', 835, 120, 390, 150, 0],
    ['Horská Chata 7', 42000, 'r', 715, 535, 220, 180, 6],
    ['Panoramatický Zrub 8', 56000, 'r', 985, 535, 220, 180, 7],
    ['Požičovňa Lyží & Horské 3D Kino', 74000, 'cinema', 1280, 320, 270, 200, 0],
    ['Lanovka & Ski Vlek', 98000, 'aquapark', 1670, 140, 360, 165, 0],
    ['Geotermálna Elektráreň & Teplo', 128000, 'congress', 1660, 1015, 340, 200, 0],
    ['Lavínové Zábrany & Garáž', 165000, 'parking', 1660, 1245, 360, 120, 0],
    ['Alpské Kasíno', 210000, 'casino', 1280, 545, 270, 200, 0],
    ['Panoramatický Sky Bar', 265000, 'skybar', 1280, 775, 270, 210, 0],
    ['Záchranný Horský Heliport', 330000, 'heli', 1280, 1015, 270, 225, 0]
  ];
}

function makeEastWingBuilds(mult){
  const r = v => Math.round(v * mult / 50) * 50;
  return [
    ['VIP Parkovisko', r(24000), 'parking', 1660, 1245, 360, 120, 0],
    ['Zimná záhrada', r(32000), 'garden', 1230, 110, 340, 110, 0],
    ['Aquapark & Tobogany', r(45000), 'aquapark', 1670, 140, 360, 165, 0],
    ['Masážne centrum', r(56000), 'massage', 1660, 360, 340, 180, 0],
    ['Detský klub', r(68000), 'kids', 1660, 575, 340, 180, 0],
    ['Bowling & Herňa', r(82000), 'bowling', 1660, 790, 340, 180, 0],
    ['Kongresová & Svadobná sála', r(98000), 'congress', 1660, 1015, 340, 200, 0],
    ['Kaderníctvo & Suveníry', r(115000), 'boutique', 2065, 140, 340, 165, 0],
    ['Nočný klub', r(135000), 'nightclub', 2065, 360, 340, 180, 0],
    ['Luxusná strešná reštaurácia', r(160000), 'rooftop', 2065, 575, 340, 180, 0],
    ['Súkromné VIP apartmány', r(195000), 'vipwing', 2065, 910, 340, 410, 0]
  ];
}

const WORLD_BUILD_DEFS = [
  makeCityBuilds(),
  makeBeachBuilds(),
  makeMountainBuilds(),
  [
    ['Mramorové Sprchy', 11500, 'shw', 355, 755, 190, 145, 0],
    ['Kráľovský Bar', 16500, 'rest', 960, 815, 290, 260, 0],
    ['Zlatá Izba 2', 23000, 'r', 445, 310, 220, 180, 1],
    ['VIP Fitness Klub', 31500, 'gym', 355, 1060, 190, 165, 0],
    ['Zlatá Izba 3', 42000, 'r', 715, 310, 220, 180, 2],
    ['Zlatý Bazén & Pláž', 56000, 'pool', 325, 120, 390, 150, 0],
    ['Cisársky Apartmán 4', 71000, 'r', 985, 310, 220, 180, 3],
    ['Sklad 2 (Rozšírenie)', 87000, 's', 130, 680, 175, 65, 0],
    ['Zlatá Izba 5', 105000, 'r', 175, 535, 220, 180, 4],
    ['Zlatá Izba 6', 125000, 'r', 445, 535, 220, 180, 5],
    ['Kráľovské Kúpele', 148000, 'sauna', 835, 120, 390, 150, 0],
    ['Zlatá Izba 7', 172000, 'r', 715, 535, 220, 180, 6],
    ['Diamantový Palác 8', 200000, 'r', 985, 535, 220, 180, 7],
    ['Kráľovské VIP Kino', 235000, 'cinema', 1280, 320, 270, 200, 0],
    ['Zlaté Kasíno Royale', 280000, 'casino', 1280, 545, 270, 200, 0],
    ['Diamantový Sky Bar', 340000, 'skybar', 1280, 775, 270, 210, 0],
    ['Kráľovský Heliport', 420000, 'heli', 1280, 1015, 270, 225, 0],
    ...makeEastWingBuilds(2.6)
  ],
  [
    ['Plazmové Sprchy', 25000, 'shw', 355, 755, 190, 145, 0],
    ['Kyber Bistro', 36000, 'rest', 960, 815, 290, 260, 0],
    ['Kapsula 2', 50000, 'r', 445, 310, 220, 180, 1],
    ['Antigravitačné Fitko', 68000, 'gym', 355, 1060, 190, 165, 0],
    ['Kapsula 3', 92000, 'r', 715, 310, 220, 180, 2],
    ['Neónová Lagúna', 120000, 'pool', 325, 120, 390, 150, 0],
    ['VIP Hologram Suita 4', 155000, 'r', 985, 310, 220, 180, 3],
    ['Nano Sklad 2', 195000, 's', 130, 680, 175, 65, 0],
    ['Kapsula 5', 240000, 'r', 175, 535, 220, 180, 4],
    ['Kapsula 6', 295000, 'r', 445, 535, 220, 180, 5],
    ['Kryo Sauna', 355000, 'sauna', 835, 120, 390, 150, 0],
    ['Kapsula 7', 425000, 'r', 715, 535, 220, 180, 6],
    ['Kvantový Apartmán 8', 505000, 'r', 985, 535, 220, 180, 7],
    ['Holo 5D Kino', 600000, 'cinema', 1280, 320, 270, 200, 0],
    ['Kyber Kasíno', 720000, 'casino', 1280, 545, 270, 200, 0],
    ['Orbita Sky Bar', 860000, 'skybar', 1280, 775, 270, 210, 0],
    ['Dronový Heliport', 1050000, 'heli', 1280, 1015, 270, 225, 0],
    ...makeEastWingBuilds(3.8)
  ],
  [
    ['Púštne Sprchy', 55000, 'shw', 355, 755, 190, 145, 0],
    ['Safari Terasa & Grill', 80000, 'rest', 960, 815, 290, 260, 0],
    ['Safari Stan 2', 115000, 'r', 445, 310, 220, 180, 1],
    ['Expedičné Fitko', 155000, 'gym', 355, 1060, 190, 165, 0],
    ['Safari Stan 3', 205000, 'r', 715, 310, 220, 180, 2],
    ['Oáza & Jazero', 265000, 'pool', 325, 120, 390, 150, 0],
    ['VIP Safari Lodge 4', 340000, 'r', 985, 310, 220, 180, 3],
    ['Expedičný Sklad 2', 425000, 's', 130, 680, 175, 65, 0],
    ['Safari Stan 5', 520000, 'r', 175, 535, 220, 180, 4],
    ['Safari Stan 6', 630000, 'r', 445, 535, 220, 180, 5],
    ['Termálna Oáza', 760000, 'sauna', 835, 120, 390, 150, 0],
    ['Safari Stan 7', 910000, 'r', 715, 535, 220, 180, 6],
    ['Kráľovská Savana 8', 1100000, 'r', 985, 535, 220, 180, 7],
    ['Kino pod Hviezdami', 1320000, 'cinema', 1280, 320, 270, 200, 0],
    ['Savana Kasíno', 1580000, 'casino', 1280, 545, 270, 200, 0],
    ['Sunset Savana Bar', 1900000, 'skybar', 1280, 775, 270, 210, 0],
    ['Safari Heliport', 2300000, 'heli', 1280, 1015, 270, 225, 0],
    ...makeEastWingBuilds(5.5)
  ]
];

// Shared investment curve: worlds differ through rules/resources, not inflation.
WORLD_BUILD_DEFS.forEach(builds => builds.forEach((build, index) => {
  build[1] = Math.round(220 + 160 * index + 30 * index * index);
}));
const ECONOMY_RULES = { marketMin: 0.8, marketMax: 1.2, startingGrace: 60 };

const WORLD_RULE_DEFS = [
  { name: 'Metropola & Špičky', desc: 'Ranné/večerné špičky, konferencie a garáž zarábajú viac.', attr: { heli: 1.25, congress: 1.3, parking: 1.25, cinema: 1.15 }, season: 'congress', decay: 1.0, bill: 1.0 },
  { name: 'Príliv & Nočný život', desc: 'Príliv a Beach Party dvíhajú sprepitné, ležadlá a drinky.', attr: { pool: 1.35, sauna: 1.25, nightclub: 1.4, skybar: 1.2 }, season: 'summer', decay: 0.85, bill: 0.9 },
  { name: 'Alpský Mráz & Energie', desc: 'Vyhrievanie spotrebúva energiu, sauny a lanovka lákajú lyžiarov.', attr: { sauna: 1.35, pool: 1.25, congress: 1.2, cinema: 1.2 }, season: 'xmas', decay: 1.1, bill: 1.15 },
  { name: 'Kráľovské nároky', desc: 'Kasíno, VIP a butik platia viac, no hostia sú náročnejší.', attr: { vipwing: 1.4, casino: 1.3, boutique: 1.3, nightclub: 1.1 }, season: 'festival', decay: 1.25, bill: 1.0 },
  { name: 'Automatizácia', desc: 'Nočný klub, kino a bowling platia viac, automatizácia znižuje náklady.', attr: { nightclub: 1.35, cinema: 1.3, bowling: 1.25, heli: 1.25 }, season: 'festival', decay: 1.0, bill: 0.8 },
  { name: 'Divoká savana', desc: 'Záhrada, detský klub a expedície platia viac, hodnotenie klesá najrýchlejšie.', attr: { garden: 1.4, kids: 1.3, aquapark: 1.2, massage: 1.2 }, season: 'summer', decay: 1.4, bill: 1.2 }
];

const WORLD_PALETTES = [
  { floor: '#f8fafc', carpet: '#2e86de', wallTop: '#e2e8f0', wallFront: '#94a3b8' },
  { floor: '#fef08a', carpet: '#0e7490', wallTop: '#bae6fd', wallFront: '#0369a1' },
  { floor: '#e0f2fe', carpet: '#1d4ed8', wallTop: '#f1f5f9', wallFront: '#64748b' },
  { floor: '#3b0764', carpet: '#b45309', wallTop: '#fef3c7', wallFront: '#92400e' },
  { floor: '#082f49', carpet: '#0284c7', wallTop: '#cffafe', wallFront: '#155e75' },
  { floor: '#fef3c7', carpet: '#15803d', wallTop: '#d9f99d', wallFront: '#713f12' }
];

const WORLD_GUEST_POOLS = [
  [{ type: 'tourist', weight: 28 }, { type: 'business', weight: 32 }, { type: 'athlete', weight: 16 }, { type: 'family', weight: 14 }, { type: 'millionaire', weight: 4 }, { type: 'grumpy', weight: 6 }],
  [{ type: 'tourist', weight: 36 }, { type: 'family', weight: 26 }, { type: 'athlete', weight: 20 }, { type: 'business', weight: 8 }, { type: 'millionaire', weight: 4 }, { type: 'grumpy', weight: 6 }],
  [{ type: 'athlete', weight: 34 }, { type: 'tourist', weight: 26 }, { type: 'family', weight: 18 }, { type: 'business', weight: 12 }, { type: 'millionaire', weight: 4 }, { type: 'grumpy', weight: 6 }],
  [{ type: 'tourist', weight: 20 }, { type: 'family', weight: 14 }, { type: 'athlete', weight: 10 }, { type: 'business', weight: 22 }, { type: 'millionaire', weight: 26 }, { type: 'grumpy', weight: 8 }],
  [{ type: 'tourist', weight: 24 }, { type: 'family', weight: 12 }, { type: 'athlete', weight: 12 }, { type: 'business', weight: 20 }, { type: 'millionaire', weight: 28 }, { type: 'grumpy', weight: 4 }],
  [{ type: 'tourist', weight: 30 }, { type: 'family', weight: 18 }, { type: 'athlete', weight: 20 }, { type: 'business', weight: 12 }, { type: 'millionaire', weight: 12 }, { type: 'grumpy', weight: 8 }]
];

const WORLD_RESOURCES = [
  { id: 'contacts', name: 'Kontakty', icon: '🤝' },
  { id: 'sunPoints', name: 'Slnečné body', icon: '☀️' },
  { id: 'energy', name: 'Energia', icon: '⚡' },
  { id: 'reputation', name: 'Reputácia', icon: '⭐' },
  { id: 'technology', name: 'Technológie', icon: '💠' },
  { id: 'trophies', name: 'Trofeje', icon: '🏆' }
];

/* ===== DEFINÍCIE KAPITOL A SKÚŠOK (PR 4) ===== */
const WORLD_CHAPTER_DEFS = [
  /* Svet 0: Mesto */
  [
    { id: 'city_1', name: 'Rozbeh metropoly', desc: 'Postav aspoň 4 budovy a ubytuj 8 hostí.', target: { built: 4, guests: 8 }, reward: 400, resGain: 15 },
    { id: 'city_2', name: 'Biznis centrum', desc: 'Postav Kongresovú sálu a nazbieraj 35 kontaktov.', target: { builtKey: 'congress', resource: 35 }, reward: 1200, resGain: 25 },
    { id: 'city_3', name: 'Dopravná špička', desc: 'Dosiahni rating ⭐ 4.2 a ubytuj 25 biznis hostí.', target: { stars: 4.2, guests: 25 }, reward: 2500, resGain: 40 },
    { id: 'city_exam', name: 'Záverečná skúška: IT Summit', desc: 'Dokonči aspoň 18 stavieb, získaj 80 kontaktov a ⭐ 4.2.', target: { built: 18, resource: 80, stars: 4.2 }, reward: 6000, resGain: 60, final: true }
  ],
  /* Svet 1: Pláž */
  [
    { id: 'beach_1', name: 'Prvý príliv', desc: 'Postav Plážový bar a nazbieraj 20 slnečných bodov.', target: { builtKey: 'rest', resource: 20 }, reward: 600, resGain: 20 },
    { id: 'beach_2', name: 'Pobrežná hliadka', desc: 'Postav Záchranársku vežu a obslúž 15 hostí.', target: { builtKey: 'aquapark', guests: 15 }, reward: 1600, resGain: 35 },
    { id: 'beach_3', name: 'Letná Beach Party', desc: 'Dosiahni rating ⭐ 4.3 a nazbieraj 60 slnečných bodov.', target: { stars: 4.3, resource: 60 }, reward: 3200, resGain: 50 },
    { id: 'beach_exam', name: 'Záverečná skúška: Kráľ lagúny', desc: 'Dokonči aspoň 18 stavieb, nazbieraj 100 slnečných bodov a ⭐ 4.2.', target: { built: 18, resource: 100, stars: 4.2 }, reward: 8500, resGain: 80, final: true }
  ],
  /* Svet 2: Hory */
  [
    { id: 'mtn_1', name: 'Prvý sneh', desc: 'Postav Požičovňu lyží a nazbieraj 25 Energie.', target: { builtKey: 'cinema', resource: 25 }, reward: 900, resGain: 25 },
    { id: 'mtn_2', name: 'Tepelný okruh', desc: 'Spusti Geotermálnu elektráreň a ubytuj 20 hostí.', target: { builtKey: 'congress', guests: 20 }, reward: 2400, resGain: 45 },
    { id: 'mtn_3', name: 'Snehová kalamita', desc: 'Prekonaj mrazy, dosiahni rating ⭐ 4.4 a 70 Energie.', target: { stars: 4.4, resource: 70 }, reward: 4800, resGain: 60 },
    { id: 'mtn_exam', name: 'Záverečná skúška: Alpský vládca', desc: 'Dokonči aspoň 18 stavieb, získaj 120 Energie a ⭐ 4.2.', target: { built: 18, resource: 120, stars: 4.2 }, reward: 12000, resGain: 100, final: true }
  ],
  /* Svet 3: Palác */
  [
    { id: 'palace_1', name: 'Kráľovský dvor', desc: 'Postav prvé 4 komnaty a ubytuj šľachtu.', target: { built: 4, guests: 10 }, reward: 2500, resGain: 20 },
    { id: 'palace_2', name: 'Kráľovské kúpele', desc: 'Postav bazén a ubytuj 25 hostí.', target: { builtKey: 'pool', guests: 25 }, reward: 7000, resGain: 40 },
    { id: 'palace_3', name: 'Zlatý bál', desc: 'Dosiahni rating ⭐ 4.3 a postav aspoň 16 budov.', target: { built: 16, stars: 4.3 }, reward: 12000, resGain: 70 },
    { id: 'palace_exam', name: 'Záverečná skúška: Cisársky bál', desc: 'Postav všetky stavby paláca.', target: { built: 28 }, reward: 20000, resGain: 100, final: true }
  ],
  /* Svet 4: Ostrov */
  [
    { id: 'island_1', name: 'Kybernetický uzol', desc: 'Spusti prvé automatizované kapsuly.', target: { built: 4, guests: 12 }, reward: 5000, resGain: 25 },
    { id: 'island_2', name: 'Neónová lagúna', desc: 'Postav lagúnu a ubytuj 30 hostí.', target: { builtKey: 'pool', guests: 30 }, reward: 14000, resGain: 45 },
    { id: 'island_3', name: 'Kvantový skok', desc: 'Dosiahni rating ⭐ 4.4 a postav aspoň 16 budov.', target: { built: 16, stars: 4.4 }, reward: 26000, resGain: 75 },
    { id: 'island_exam', name: 'Záverečná skúška: Singularity', desc: 'Postav všetky kybernetické uzly.', target: { built: 28 }, reward: 45000, resGain: 100, final: true }
  ],
  /* Svet 5: Safari */
  [
    { id: 'safari_1', name: 'Prvá expedícia', desc: 'Priprav prvé safari stany.', target: { built: 4, guests: 15 }, reward: 10000, resGain: 30 },
    { id: 'safari_2', name: 'Vodná diera', desc: 'Postav oázu s bazénom a ubytuj 35 hostí.', target: { builtKey: 'pool', guests: 35 }, reward: 26000, resGain: 55 },
    { id: 'safari_3', name: 'Kráľ savany', desc: 'Dosiahni rating ⭐ 4.5 a postav aspoň 16 budov.', target: { built: 16, stars: 4.5 }, reward: 50000, resGain: 90 },
    { id: 'safari_exam', name: 'Záverečná skúška: Pán Savany', desc: 'Dokonči všetky safari vily.', target: { built: 28 }, reward: 90000, resGain: 120, final: true }
  ]
];

const WORLD_DEFS = WORLD_META.map((world, index) => ({
  ...world,
  palette: WORLD_PALETTES[index],
  builds: WORLD_BUILD_DEFS[index],
  rules: WORLD_RULE_DEFS[index],
  guestPool: WORLD_GUEST_POOLS[index],
  resource: WORLD_RESOURCES[index],
  chapters: WORLD_CHAPTER_DEFS[index],
  unlock: index === 0 ? { type: 'start' } : { type: 'prestige', worldId: index - 1 },
  botTick: null
}));
const WORLDS = WORLD_DEFS;
const WORLD_BUILDS = WORLD_DEFS.map(world => world.builds);

const UPS = {
  spd: { name: 'Rýchlosť behu', base: 160, max: 15, tab: 'player', icon: '⚡' },
  cap: { name: 'Kapacita chrbta', base: 140, max: 15, tab: 'player', icon: '🎒' },
  prof: { name: 'Zisk hotela', base: 260, max: 15, tab: 'player', icon: '💎' },
  mag: { name: 'Magnet na peniaze', base: 220, max: 15, tab: 'player', icon: '🧲' }
};

const STAFF = {
  rec: { name: 'Recepčný', icon: '🛎️', max: 1, base: 750, wage: 8, capName: 'Bonus tržby', capIcon: '💰' },
  mai: { name: 'Upratovačka', icon: '🧹', max: 4, base: 900, wage: 9, capName: 'Nosnosť', capIcon: '🎒' },
  bel: { name: 'Poslíček', icon: '🧳', max: 2, base: 850, wage: 8, capName: 'Prepitné', capIcon: '💰' },
  lif: { name: 'Plavčík', icon: '🛟', max: 1, base: 950, wage: 10, capName: 'Rýchlosť hliadky', capIcon: '🏊' },
  wai: { name: 'Čašník & Barman', icon: '🍸', max: 1, base: 1050, wage: 10, reqT: 'rest', capName: 'Prepitné', capIcon: '💰' },
  sec: { name: 'Bezpečnosť', icon: '🛡️', max: 1, base: 1200, wage: 12, capName: 'Dosah chytania', capIcon: '🎯' },
  cin: { name: 'Obsluha kina', icon: '🎬', max: 1, base: 1100, wage: 11, reqT: 'cinema', capName: 'Bonus tržby', capIcon: '💰' },
  lou: { name: 'Obsluha Lounge', icon: '🥂', max: 1, base: 1300, wage: 13, reqT: 'skybar', capName: 'Bonus tržby', capIcon: '💰' },
  hel: { name: 'Obsluha Heliportu', icon: '🚁', max: 1, base: 1600, wage: 16, reqT: 'heli', capName: 'Bonus tržby', capIcon: '💰' },
  tec: { name: 'Technik', icon: '👨‍🔧', max: 1, base: 1150, wage: 13, capName: 'Rýchlosť opráv', capIcon: '🔧' },
  chf: { name: 'Šéfkuchár', icon: '👨‍🍳', max: 1, base: 1250, wage: 14, reqT: 'rest', capName: 'Kvalita jedla', capIcon: '🍽️' },
  atr: { name: 'Obsluha atrakcií', icon: '🎟️', max: 2, base: 1450, wage: 15, reqT: 'aquapark', capName: 'Servis atrakcií', capIcon: '🎡' },
  mgr: { name: 'Vedúci prevádzky', icon: '👔', max: 1, base: 1700, wage: 20, capName: 'Koordinácia tímu', capIcon: '📋' },
  med: { name: 'Zdravotník', icon: '🩺', max: 1, base: 1350, wage: 15, capName: 'Rýchlosť pomoci', capIcon: '💊' }
};
const STAFF_KINDS = Object.keys(STAFF);

const STAFF_ZONES = [
  { id: 'auto', label: '🤖 Automaticky' },
  { id: 'all', label: '🌐 Všetko' },
  { id: 'rooms', label: '🛏️ Izby' },
  { id: 'hygiene', label: '🚻 WC/Sprchy' },
  { id: 'attr', label: '🎪 Atrakcie' }
];

const SHIFT_MODES = {
  eco:     { id: 'eco',     label: '🌱 Šetrná',     speed: 0.90, fatigue: 0.65, wage: 0.80 },
  normal:  { id: 'normal',  label: '⚖️ Normálna',   speed: 1.00, fatigue: 1.00, wage: 1.00 },
  intense: { id: 'intense', label: '🔥 Intenzívna', speed: 1.22, fatigue: 1.45, wage: 1.25 }
};

const PRICE_CONFIG = {
  roomStd: { label: '🛏️ Štandardná izba', opts: { eco: { name: 'Ekonomická', pay: 0.85, demand: 1.22, sat: 8 }, normal: { name: 'Normálna', pay: 1.00, demand: 1.00, sat: 0 }, lux: { name: 'Luxusná', pay: 1.24, demand: 0.82, sat: -8 } } },
  roomVip: { label: '👑 VIP izba', opts: { normal: { name: 'Normálna', pay: 1.00, demand: 1.00, sat: 2 }, prem: { name: 'Prémiová', pay: 1.22, demand: 0.90, sat: -4 }, excl: { name: 'Exkluzívna', pay: 1.45, demand: 0.78, sat: -9 } } },
  rest: { label: '🍽️ Reštaurácia', opts: { cheap: { name: 'Lacné menu', pay: 0.85, demand: 1.15, sat: 6 }, normal: { name: 'Štandardné', pay: 1.00, demand: 1.00, sat: 0 }, prem: { name: 'Prémiové', pay: 1.26, demand: 0.86, sat: -6 } } },
  wellness: { label: '🧖 Wellness & Bazén', opts: { basic: { name: 'Základný', pay: 1.00, demand: 1.00, sat: 0 }, lux: { name: 'Luxusný balík', pay: 1.28, demand: 0.88, sat: -6 } } },
  cinema: { label: '🎬 VIP Kino', opts: { normal: { name: 'Bežné', pay: 1.00, demand: 1.00, sat: 0 }, vip: { name: 'VIP vstupné', pay: 1.30, demand: 0.85, sat: -6 } } }
};

const ACHIEVEMENTS = [
  { id: 'first_10k', name: 'Rozbehnutý biznis', icon: '💵', desc: 'Zarob celkovo $10 000.', pts: 1, cash: 500, check: S => ((S.stats && S.stats.earned) || 0) >= 10000 },
  { id: 'millionaire', name: 'Prvý milión', icon: '💎', desc: 'Zarob celkovo $1 000 000. Odomyká oblek Kyber Manažér & tému Neónový tyrkys!', pts: 6, cash: 15000, check: S => ((S.stats && S.stats.earned) || 0) >= 1000000 },
  { id: 'perfect_hotel', name: 'Dokonalý hotel', icon: '⭐', desc: 'Dosiahni hodnotenie hotela ⭐ 4.9. Odomyká tému Kráľovské zlato!', pts: 3, cash: 2500, check: S => (S.rate || 0) >= 4.9 },
  { id: 'clean_king', name: 'Kráľ čistoty', icon: '🧼', desc: 'Uprac aspoň 100 izieb/WC/spŕch. Odomyká oblek Kráľ čistoty!', pts: 2, cash: 1200, check: S => ((S.stats && S.stats.cleaned) || 0) >= 100 },
  { id: 'vip_expert', name: 'VIP expert', icon: '🧳', desc: 'Doruč aspoň 50 kufrov hostí.', pts: 2, cash: 2000, check: S => ((S.stats && S.stats.bags) || 0) >= 50 },
  { id: 'manager_year', name: 'Manažér roka', icon: '🏆', desc: 'Ubytuj aspoň 100 hostí. Odomyká tému Smaragdový luxus!', pts: 2, cash: 1800, check: S => ((S.stats && S.stats.guests) || 0) >= 100 },
  { id: 'hotel_empire', name: 'Hotelové impérium', icon: '🌍', desc: 'Odomkni aspoň 4 hotelové svety.', pts: 4, cash: 5000, check: S => (S.unlockedWorlds || []).filter(Boolean).length >= 4 },
  { id: 'teamwork', name: 'Tímová práca', icon: '🤝', desc: 'Dokonči aspoň 3 spoločné Co-op úlohy.', pts: 3, cash: 3000, check: S => ((S.stats && S.stats.coopTasks) || 0) >= 3 }
];

const COOP_ROLES = {
  all:     { id: 'all',     label: '⚖️ Univerzál', desc: 'Vyvážený hráč bez obmedzení' },
  front:   { id: 'front',   label: '🛎️ Recepcia & Stavby', desc: '+18 % rýchlejší check-in, stavby a opravy' },
  service: { id: 'service', label: '🧹 Logistika & Servis', desc: '+18 % rýchlejšie upratovanie, práčovňa a recyklácia' }
};
const COOP_TASK_DEFS = [
  { id: 'checkin', label: 'Spoločne ubytujte hostí', target: 5, reward: 220 },
  { id: 'clean',   label: 'Spoločne upracte miestnosti', target: 6, reward: 250 },
  { id: 'recycle', label: 'Zrecyklujte odpadky', target: 4, reward: 200 },
  { id: 'bags',    label: 'Doručte kufre do izieb', target: 3, reward: 240 }
];

const PRESTIGE_BRANCHES = {
  eco: { name: 'Ekonomika', icon: '💰' },
  bot: { name: 'Personál', icon: '🤖' },
  pl: { name: 'Hráč', icon: '🧍' }
};
const PRESTIGE_SKILLS = [
  { id: 'eco_profit', branch: 'eco', name: 'Zlatá ruka', icon: '✨', desc: '+8 % zisk za úroveň', max: 5, cost: [1, 2, 3, 4, 5] },
  { id: 'eco_start', branch: 'eco', name: 'Štartovný kapitál', icon: '🏦', desc: '+1 500 $ na štarte po prestige za úroveň', max: 5, cost: [1, 1, 2, 2, 3] },
  { id: 'eco_build', branch: 'eco', name: 'Lacnejší stavitelia', icon: '🏗️', desc: '-4 % ceny stavieb za úroveň', max: 5, cost: [1, 2, 2, 3, 4], req: { id: 'eco_profit', lvl: 2 } },
  { id: 'eco_rooms', branch: 'eco', name: 'Zľava na izby', icon: '🛏️', desc: '-5 % ceny vylepšení izieb za úroveň', max: 4, cost: [1, 2, 3, 4], req: { id: 'eco_start', lvl: 1 } },
  { id: 'eco_bills', branch: 'eco', name: 'Úsporný hotel', icon: '💡', desc: '-8 % prevádzkové náklady za úroveň', max: 5, cost: [1, 2, 2, 3, 4] },
  { id: 'eco_events', branch: 'eco', name: 'Majster udalostí', icon: '🎉', desc: '+15 % odmeny za udalosti za úroveň', max: 4, cost: [1, 2, 3, 4] },
  { id: 'eco_cap', branch: 'eco', name: 'Hotelový magnát', icon: '👑', desc: '+25 % zisk navyše', max: 1, cost: [8], capstone: true },
  { id: 'bot_spd', branch: 'bot', name: 'Rýchle nohy', icon: '👟', desc: '+6 % rýchlosť pohybu botov za úroveň', max: 5, cost: [1, 2, 3, 4, 5] },
  { id: 'bot_wrk', branch: 'bot', name: 'Pracovná morálka', icon: '⚡', desc: '+8 % rýchlosť práce botov za úroveň', max: 5, cost: [1, 2, 3, 4, 5] },
  { id: 'bot_hire', branch: 'bot', name: 'Lacný nábor', icon: '🧾', desc: '-10 % cena náboru za úroveň', max: 4, cost: [1, 2, 3, 4] },
  { id: 'bot_start', branch: 'bot', name: 'Štartovný personál', icon: '🎒', desc: 'Po prestige začínaš s: 1. recepčný, 2. + upratovačka, 3. + poslíček', max: 3, cost: [2, 3, 4], req: { id: 'bot_hire', lvl: 1 } },
  { id: 'bot_slots', branch: 'bot', name: 'Väčší tím', icon: '👥', desc: '1. +1 miesto pre upratovačku, 2. +1 miesto pre poslíčka', max: 2, cost: [3, 4], req: { id: 'bot_hire', lvl: 2 } },
  { id: 'bot_rest', branch: 'bot', name: 'Rýchla regenerácia', icon: '☕', desc: '+20 % rýchlejší oddych zamestnancov za úroveň', max: 4, cost: [1, 2, 2, 3] },
  { id: 'bot_xp', branch: 'bot', name: 'Rýchle skúsenosti', icon: '📚', desc: '+25 % XP pre zamestnancov za úroveň', max: 4, cost: [1, 2, 3, 4] },
  { id: 'bot_cap', branch: 'bot', name: 'Armáda botov', icon: '🦾', desc: '+15 % rýchlosť pohybu a práce všetkých botov', max: 1, cost: [8], capstone: true },
  { id: 'pl_spd', branch: 'pl', name: 'Rýchle topánky', icon: '🥾', desc: '+4 % rýchlosť hráča za úroveň', max: 5, cost: [1, 1, 2, 3, 4] },
  { id: 'pl_cap', branch: 'pl', name: 'Väčšie ruky', icon: '🧺', desc: '+1 nosnosť inventára za úroveň', max: 5, cost: [1, 2, 2, 3, 4] },
  { id: 'pl_mag', branch: 'pl', name: 'Silný magnet', icon: '🧲', desc: '+12 dosah magnetu za úroveň', max: 5, cost: [1, 1, 2, 3, 4], req: { id: 'pl_spd', lvl: 1 } },
  { id: 'pl_fast', branch: 'pl', name: 'Zručný manažér', icon: '🛠️', desc: '+12 % rýchlosť upratovania a opráv za úroveň', max: 4, cost: [1, 2, 2, 3] },
  { id: 'pl_charm', branch: 'pl', name: 'Šarm & Pohostinnosť', icon: '😊', desc: '+4 počiatočná spokojnosť hostí za úroveň', max: 4, cost: [1, 2, 3, 4] },
  { id: 'pl_legend', branch: 'pl', name: 'Legenda hotela', icon: '🌟', desc: '+10 % rýchlosť a +3 nosnosť', max: 1, cost: [8], capstone: true },
  { id: 'eco_network', branch: 'eco', name: 'Hotelová sieť', icon: '🌐', desc: '+5 % výnos z riadených pobočiek za úroveň', max: 6, cost: [2, 3, 4, 5, 6, 7] }
];
const PRESTIGE_SKILL_MAP = {}; PRESTIGE_SKILLS.forEach(k => { PRESTIGE_SKILL_MAP[k.id] = k; });
const makeDefaultPr = () => ({ pts: 0, total: 0, count: 0, skills: {}, runStart: 0 });

const BOT_UP = {
  spd: { name: 'Rýchlosť pohybu', icon: '👟', max: 5, m: 1.0 },
  wrk: { name: 'Rýchlosť práce', icon: '⚡', max: 5, m: 1.15 },
  cap: { name: 'Špeciálne', icon: '⭐', max: 5, m: 1.3 }
};
const makeDefaultBu = () => { const o = {}; Object.keys(STAFF).forEach(k => { o[k] = { spd: 0, wrk: 0, cap: 0 }; }); return o; };
const makeDefaultStaff = () => { const o = {}; STAFF_KINDS.forEach(k => { o[k] = 0; }); return o; };

const QUEST_DEFS = [
  { id: 'checkin', firstLabel: 'Ubytuj prvého hosťa', label: 'Ubytuj hostí', target: 1, firstTarget: 1, reward: 55, step: 5, inc: 40 },
  { id: 'bellhop', firstLabel: 'Odnes kufor na izbu', label: 'Batožinová služba', target: 1, firstTarget: 1, reward: 75, step: 2, inc: 50 },
  { id: 'wc', firstLabel: 'Doplň papier na WC / uteráky', label: 'Doplň zásoby na WC/sprchách', target: 3, firstTarget: 3, reward: 60, step: 3, inc: 35 },
  { id: 'recycle', firstLabel: 'Zrecykluj odpadky v Recyklovni', label: 'Zrecykluj odpadky', target: 2, firstTarget: 2, reward: 70, step: 2, inc: 45 },
  { id: 'clean', firstLabel: 'Uprac izby, WC alebo sprchy', label: 'Uprac izby a sociálne zariadenia', target: 4, firstTarget: 4, reward: 85, step: 4, inc: 45 },
  { id: 'upgrade', firstLabel: 'Vylepši izbu', label: 'Vylepši izbu', target: 1, firstTarget: 1, reward: 150, step: 1, inc: 120 },
  { id: 'thief', firstLabel: 'Chyť zlodeja', label: 'Chyť zlodeja', target: 1, firstTarget: 1, reward: 120, step: 1, inc: 80 }
];

const DAILY_CHALLENGE_DEFS = [
  { id: 'guests', label: 'Ubytuj hostí', stat: 'guests', target: 8, reward: 300 },
  { id: 'clean', label: 'Uprac miestnosti', stat: 'cleaned', target: 10, reward: 250 },
  { id: 'recycle', label: 'Zrecykluj odpad', stat: 'recycled', target: 6, reward: 220 },
  { id: 'bags', label: 'Doruč batožinu', stat: 'bags', target: 5, reward: 280 },
  { id: 'earn', label: 'Zarob peniaze', stat: 'earned', target: 1800, reward: 350 }
];

const FUNNY_REVIEWS_GOOD = [
  { name: 'Jožo K.', stars: 5, text: '„Rýchlejší check-in než na letisku! A tie voňavé uteráky z práčovne, topka.“' },
  { name: 'Lucia M.', stars: 5, text: '„Drink v Sky Bare ma zachránil, poslíček mi odniesol kufor až do postele!“' },
  { name: 'Pán Novák', stars: 5, text: '„Prílet vrtuľníkom na Strešný Heliport a večer v Kasíne – čistý luxus!“' },
  { name: 'Zuzana V.', stars: 5, text: '„Aquapark a masáže v novom východnom krídle nemajú chybu!“' }
];
const FUNNY_REVIEWS_BAD = [
  { name: 'Fero S.', stars: 2, text: '„Čakal som na recepcii tak dlho, že mi narástla brada.“' },
  { name: 'Elena R.', stars: 1, text: '„Na toaletách došiel papier! Zachránili ma až noviny z recepcie.“' },
  { name: 'Karol T.', stars: 2, text: '„V sprche neboli uteráky, musel som sa sušiť fénom na vlasy.“' },
  { name: 'Mária D.', stars: 2, text: '„Hygienik našiel neporiadok a odpadky pri lobby!“' }
];

const EMOTES = ['🧻 Papier / Sklad!', '🛎️ Recepcia!', '🧹 Upratať!', '♻️ Recyklovňa!', '🧺 Práčovňa!', '🧳 Kufor!'];
const PLAYER_META = [{ name: 'Hráč 1', color: '#2e86de' }, { name: 'Hráč 2', color: '#e84393' }];

let G = null, net = null, role = 'solo', myId = 0, conn = null, nid = 1;
let parts = [], shake = 0, peer = null, code = '', lastRx = 0, lastTry = 0, gseq = 0;
let sv = null, joy = null, jv = [0, 0];
let claimedActionIds = new Set(), chatBubbles = [], activeUpTab = 'player';
const sessionTag = Math.random().toString(36).slice(2, 6);
let connecting = false, autoRetry = false, gotFirstState = false, userPausedInMenu = false;
let upDismissed = false, manualUpOpen = false, lastWorldSig = '', lastWardrobeSig = '', frameDt = 0.016;
let mapPins = [], sprintLocal = { active: 0, cd: 0 }, homeLocal = { cd: 0 };
let lastHudMoney = '', lastHudRate = '', lastHudWorld = '', lastHudRes = '', lastQuestStr = '', lastNetSt = '';
const VM = {};
let debugSimSpeed = 1;

const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const nowt = () => performance.now();

const curWorldId = () => (G && G.S && typeof G.S.worldId === 'number') ? cl(G.S.worldId, 0, WORLDS.length - 1) : 0;
const getWorld = () => WORLDS[curWorldId()] || WORLDS[0];
const getWorldState = (wId = curWorldId()) => { if(!G.S.worlds) G.S.worlds = makeDefaultWorldsState(); return G.S.worlds[wId] || G.S.worlds[0]; };
const bl = () => WORLD_BUILDS[curWorldId()] || WORLD_BUILDS[0];
const curBuilt = () => getWorldState().built || 0;
const curRl = () => getWorldState().rl || [1, 1, 1, 1, 1, 1, 1, 1];
const done = () => bl().slice(0, curBuilt());
const has = n => done().some(b => b[0] === n);
const hasT = t => t === 'w' ? true : done().some(b => b[2] === t);
const inMenu = () => $('menu').style.display !== 'none';
const isModalOpen = () => document.body.classList.contains('modal-audio') || document.body.classList.contains('modal-confirm') || document.body.classList.contains('modal-staff') || document.body.classList.contains('modal-finance') || document.body.classList.contains('modal-ach') || document.body.classList.contains('modal-world') || document.body.classList.contains('modal-prestige') || document.body.classList.contains('modal-wardrobe') || document.body.classList.contains('modal-reviews') || document.body.classList.contains('modal-stats') || document.body.classList.contains('modal-checkin') || document.body.classList.contains('modal-luggage') || document.body.classList.contains('modal-changelog') || document.body.classList.contains('modal-backup') || document.body.classList.contains('modal-daily-calendar');
const buildSpot = () => { const b = bl()[Math.min(curBuilt(), bl().length - 1)]; return [b[3], b[4], b[5], b[6]]; };

function clearVisualCache(){ for(const k in VM) delete VM[k]; markBgDirty(); }