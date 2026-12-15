const ATTR_TYPES = ['cinema','casino','skybar','heli','garden','aquapark','massage','kids','bowling','congress','boutique','nightclub','rooftop','vipwing'];

function makeDefaultWorldEnv(idx){
  if(idx === 0) return { trafficRush: false, rushTimer: 90, rushDuration: 0, congressName: '', congressTimer: 180 };
  if(idx === 1) return { tide: 0, tideDir: 1, tideSpeed: 0.05, partyActive: false, partyRem: 0, rain: false, rainTimer: 140 };
  if(idx === 2) return { heatLevel: 100, frozenPipes: false, blizzard: false, blizzardTimer: 160, blizzardDuration: 0, heliSupplyActive: false };
  return {};
}

function makeDefaultWorldsState(){
  return WORLD_DEFS.map((_, idx) => ({
    built: 0, paid: 0, rl: [1,1,1,1,1,1,1,1], rp: [0,0,0,0,0,0,0,0], bank: 0, resource: 0, manager: false, lastManagedAt: Date.now(), imports: {},
    chaptersClosed: 0, chapterIndex: 0, chapterClaimed: {}, stars: 3, crisis: '',
    env: makeDefaultWorldEnv(idx),
    al: Object.fromEntries(ATTR_TYPES.map(t => [t, 1])), ap: Object.fromEntries(ATTR_TYPES.map(t => [t, 0]))
  }));
}

function makeDefaultHQState(){
  return {
    links: [],
    expo: { timer: 300, active: false, discipline: '', nominee: null, activeFor: 0, lastWinner: null },
    news: { timer: 240, trend: -1 },
    rivals: [
      { id: 'sunrise', name: 'Sunrise Hotels', share: 28, owned: false },
      { id: 'northstar', name: 'Northstar Resorts', share: 24, owned: false },
      { id: 'bluewave', name: 'Bluewave Group', share: 19, owned: false }
    ],
    playerShare: 8,
    coopBranches: [0, 0]
  };
}

/* Dynamické pozície spotov pre atrakcie podľa aktívneho sveta */
function makeShowers(wId = curWorldId()){
  const base = wId === 1 ? [300, 755] : [295, 745];
  return [0,1,2].map(i => ({ id: i, x: base[0] + i * 60, y: base[1], st: 0, t: 0, cash: 0, guestId: null }));
}
function makeGymMachines(wId = curWorldId()){
  const base = wId === 1 ? [300, 1055] : [305, 1045];
  return [
    { id: 0, type: 'treadmill', x: base[0], y: base[1], st: 0, t: 0, cash: 0, guestId: null },
    { id: 1, type: 'weights', x: base[0] + 100, y: base[1], st: 0, t: 0, cash: 0, guestId: null }
  ];
}
function makePoolSpots(wId = curWorldId()){
  const base = wId === 1 ? [280, 185] : [260, 185];
  return [0,1].map(i => ({ id: i, x: base[0] + i * 130, y: base[1], st: 0, t: 0, cash: 0, guestId: null }));
}
function makeSaunaSpots(wId = curWorldId()){
  const base = wId === 2 ? [760, 185] : [770, 185];
  return [0,1].map(i => ({ id: i, x: base[0] + i * 130, y: base[1], st: 0, t: 0, cash: 0, guestId: null }));
}
function makeCinemaSpots(wId = curWorldId()){
  return [0,1].map(i => ({ id: i, x: 1235 + i * 90, y: 315, st: 0, t: 0, cash: 0, guestId: null }));
}
function makeCasinoSpots(wId = curWorldId()){
  return [0,1].map(i => ({ id: i, x: 1235 + i * 90, y: 525, st: 0, t: 0, cash: 0, guestId: null }));
}
function makeSkybarSpots(wId = curWorldId()){
  return [0,1].map(i => ({ id: i, x: 1235 + i * 90, y: 765, st: 0, t: 0, cash: 0, guestId: null }));
}
function makeHeliSpots(wId = curWorldId()){
  return [{ id: 0, x: 1280, y: 1005, st: 0, t: 0, cash: 0, guestId: null }];
}

function makeEastSpots(key, xs, ys){ return xs.map((x, i) => ({ id: i, x, y: ys[i], st: 0, t: 0, cash: 0, guestId: null })); }
function makeAquaparkSpots(){ return makeEastSpots('aquapark', [1600, 1720], [140, 140]); }
function makeMassageSpots(){ return makeEastSpots('massage', [1590, 1710], [360, 360]); }
function makeKidsSpots(){ return makeEastSpots('kids', [1590, 1710], [575, 575]); }
function makeBowlingSpots(){ return makeEastSpots('bowling', [1590, 1710], [790, 790]); }
function makeCongressSpots(){ return makeEastSpots('congress', [1600, 1710], [1015, 1015]); }
function makeBoutiqueSpots(){ return makeEastSpots('boutique', [1990, 2120], [140, 140]); }
function makeNightclubSpots(){ return makeEastSpots('nightclub', [1990, 2120], [360, 360]); }
function makeRooftopSpots(){ return makeEastSpots('rooftop', [1990, 2120], [575, 575]); }
function makeVipWingSpots(){ return makeEastSpots('vipwing', [2000, 2000], [800, 990]); }
function makeGardenSpots(){ return makeEastSpots('garden', [1170, 1290], [125, 125]); }
function makeParkingSpots(){ return [0,1,2].map(i => ({ id: i, x: 1540 + i * 95, y: 1245, st: 0, cash: 0, color: '#a855f7' })); }

function makeWcStalls(){ return WC_STALLS.map(s => ({ ...s })); }
function mk(a, b){ return { x: a, y: b, st: 0, towels: 0, food: 0, trash: 0, bagRoom: -1, bagReward: 0, z: '', pr: 0, ph: 0, mv: 0, j: [0, 0], warn: '', warnT: 0, sprint: 0, upLock: false }; }
function makeQuests(){ return QUEST_DEFS.map(q => ({ id: q.id, firstLabel: q.firstLabel, label: q.label, cur: 0, target: q.firstTarget, reward: q.reward, inc: q.inc, step: q.step, doneCount: 0 })); }
function makeDefaultStats(){ return { guests: 0, earned: 0, cleaned: 0, recycled: 0, thieves: 0, bags: 0, coopTasks: 0, checkinWins: 0, checkinStreak: 0, luggageWins: 0, luggageStreak: 0, rushWins: 0, rushStreak: 0 }; }

function makeDefaultPrices(){ return { roomStd: 'normal', roomVip: 'normal', rest: 'normal', wellness: 'basic', cinema: 'normal' }; }
function makeDefaultEco(){
  return {
    income: { rooms: 0, rest: 0, wellness: 0, gym: 0, cinema: 0, casino: 0, skybar: 0, heli: 0, east: 0, tips: 0, events: 0, recycle: 0 },
    expense: { wages: 0, power: 0, water: 0, food: 0, linen: 0, cleaning: 0, repairs: 0, maint: 0, thief: 0 },
    paidExpense: { wages: 0, power: 0, water: 0, food: 0, linen: 0, cleaning: 0, repairs: 0, maint: 0, thief: 0 },
    liabilities: { wages: 0, power: 0, water: 0, food: 0, linen: 0, cleaning: 0, repairs: 0, maint: 0, thief: 0 },
    billTimer: 25
  };
}
function makeDefaultStaffCfg(){ return { zones: {}, autoBreak: true, shift: 'normal' }; }
function makeDefaultAchievements(){ return { unlocked: {}, claimed: {} }; }
function makeDefaultCoopTask(){ return { id: 'checkin', label: 'Spoločne ubytujte hostí', cur: 0, target: 5, reward: 220, count: 0 }; }

function fresh(){
  const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
  syncWorldLayoutGlobals(0);
  return {
    S: {
      saveVer: sVer,
      money: 1200, rate: 3, wp: 10, towels: 10, worldId: 0, unlockedWorlds: [1,0,0,0,0,0],
      worlds: makeDefaultWorldsState(), outfit: ['manager','manager'], ownedOutfits: ['manager'],
      theme: 'default',
      questStreak: 0,
      hq: makeDefaultHQState(),
      dailyChallenge: null,
      dailyHistory: [],
      clock: { elapsed: 0, dayOffset: 0 },
      tutorial: { step: 0, skipped: false, hqOpened: false },
      settings: { heatmap: false, highContrast: false },
      coopRoles: ['all', 'all'],
      coopTask: makeDefaultCoopTask(),
      up: { spd: 0, cap: 0, prof: 0, mag: 0, rec: 0, mai: 0, bel: 0, lif: 0, wai: 0, sec: 0, cin: 0, lou: 0, hel: 0, tec: 0, chf: 0, atr: 0, mgr: 0, med: 0 },
      staff: makeDefaultStaff(), bu: makeDefaultBu(), pr: makeDefaultPr(),
      staffMeta: {},
      staffCfg: makeDefaultStaffCfg(),
      prices: makeDefaultPrices(),
      eco: makeDefaultEco(),
      achievements: makeDefaultAchievements(),
      stats: makeDefaultStats(),
      returning: [],
      ratingSamples: []
    },
    p: [mk(520, 1020), mk(640, 1020)],
    rooms: ROOMX.map(() => ({ st: 0, t: 0, m: 15, cash: 0, dirtyLinen: false, occupants: [], hasStayed: false })),
    wcStalls: makeWcStalls(),
    showers: makeShowers(0), gym: makeGymMachines(0),
    pool: makePoolSpots(0), sauna: makeSaunaSpots(0),
    cinema: makeCinemaSpots(0), casino: makeCasinoSpots(0), skybar: makeSkybarSpots(0),
    heli: makeHeliSpots(0),
    aquapark: makeAquaparkSpots(), massage: makeMassageSpots(), kids: makeKidsSpots(),
    bowling: makeBowlingSpots(), congress: makeCongressSpots(), boutique: makeBoutiqueSpots(),
    nightclub: makeNightclubSpots(), rooftop: makeRooftopSpots(), vipwing: makeVipWingSpots(),
    parking: makeParkingSpots(), garden: makeGardenSpots(),
    kitchen: { stock: 4, timer: 0 }, tables: TABLES.map(t => ({ ...t })),
    laundry: { dirty: 0, timer: 0, clean: 4 },
    luggage: [],
    reviews: [
      { name: 'Jožo K.', stars: 5, text: '„Vitajte v novom Grand Hoteli! Tešíme sa na prvú noc.“' }
    ],
    trash: [], recycler: { cash: 0, vib: 0, totalBins: 0 },
    suitcase: { active: false, x: 580, y: 740, timer: 75 }, boost: { type: null, rem: 0 },
    fever: { rem: 0, streak: 0, streakT: 0 },
    cars: [{ id: 1, x: -120, y: 1320, targetX: 580, state: 'arrive', color: '#facc15', isTaxi: true, guestPending: true, waitT: 0 }],
    bus: { active: false, x: -180, y: 1320, state: 'idle', timer: 195, waitT: 0, batchId: 0, total: 0, served: 0, rewardGiven: false },
    vip: { active: false, timer: 150, rem: 0, max: 42 },
    rush: { active: false, timer: 120, rem: 0, goals: null },
    party: { active: false, timer: 165, rem: 0 },
    hygiene: { active: false, timer: 140, rem: 0, streak: 0, successCount: 0, failureCount: 0 },
    dynEv: { timer: 55, active: null, weather: 0, history: 0 },
    gs: [], q: [], wq: [], sq: [], desk: 0, tipsJar: 0, th: null, npc: [],
    tt: { t: 65, car: 9, trash: 8 }, fx: [], bl: [], it: [], ev: [], bubbles: [], pins: [],
    quests: makeQuests(), qi: 0, c1: 0
  };
}

function merge(d, s){
  if(!s || typeof s !== 'object') return d;
  for(const k in d){
    if(!(k in s)) continue;
    const a = d[k], b = s[k];
    if(Array.isArray(a)){
      if(Array.isArray(b)) a.forEach((_, i) => {
        if(i >= b.length) return;
        if(typeof a[i] === 'number' && typeof b[i] === 'number' && isFinite(b[i])) a[i] = b[i];
        else if(typeof a[i] === 'string' && typeof b[i] === 'string') a[i] = b[i];
        else if(a[i] && typeof a[i] === 'object' && b[i] && typeof b[i] === 'object') merge(a[i], b[i]);
      });
    }else if(a && typeof a === 'object') merge(a, b);
    else if(typeof a === 'number'){ if(typeof b === 'number' && isFinite(b)) d[k] = b; }
    else if(typeof a === 'string'){ if(typeof b === 'string') d[k] = b; }
  }
  return d;
}

function normalizePR6State(S){
  if(!S.clock || typeof S.clock !== 'object' || Array.isArray(S.clock)) S.clock = {};
  S.clock.elapsed = Number.isFinite(S.clock.elapsed) ? cl(S.clock.elapsed, 0, 1e10) : 0;
  S.clock.dayOffset = Number.isFinite(S.clock.dayOffset) ? cl(Math.floor(S.clock.dayOffset), 0, 365000) : 0;
  if(!S.tutorial || typeof S.tutorial !== 'object' || Array.isArray(S.tutorial)) S.tutorial = {};
  S.tutorial.step = cl(Math.floor(Number(S.tutorial.step) || 0), 0, 4);
  S.tutorial.skipped = S.tutorial.skipped === true;
  S.tutorial.hqOpened = S.tutorial.hqOpened === true;
}

function normalizePR7State(S){
  if(!S.settings || typeof S.settings !== 'object' || Array.isArray(S.settings)) S.settings = {};
  S.settings.heatmap = S.settings.heatmap === true;
  S.settings.highContrast = S.settings.highContrast === true;
}

function migrateSave(raw){
  if(!raw || typeof raw !== 'object' || !raw.S || typeof raw.S !== 'object') return null;
  let data;
  try{ data = JSON.parse(JSON.stringify(raw)); }catch(_){ return null; }
  const S = data.S;
  normalizePR6State(S);
  normalizePR7State(S);
  const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
  const ver = Math.max(1, Math.floor(Number(data.saveVersion || S.saveVer || 1) || 1));

  if(ver < 4){
    if(!S.theme) S.theme = 'default';
    if(!Array.isArray(S.coopRoles) || S.coopRoles.length < 2) S.coopRoles = ['all', 'all'];
    if(!S.coopTask || typeof S.coopTask !== 'object') S.coopTask = makeDefaultCoopTask();
  }

  const savedUnlocks = Array.isArray(S.unlockedWorlds) ? S.unlockedWorlds : [];
  S.unlockedWorlds = WORLD_DEFS.map((_, idx) => idx === 0 || !!savedUnlocks[idx] ? 1 : 0);
  const savedWorlds = Array.isArray(S.worlds) ? S.worlds : [];
  const defaultWorlds = makeDefaultWorldsState();
  S.worlds = WORLD_DEFS.map((_, idx) => {
    const savedWorld = savedWorlds[idx];
    if(!savedWorld || typeof savedWorld !== 'object') return defaultWorlds[idx];
    const worldState = Object.assign(defaultWorlds[idx], savedWorld);
    if(!Number.isFinite(savedWorld.stars)) worldState.stars = idx === S.worldId ? (Number(S.rate) || 3) : 3;
    if(typeof worldState.resource !== 'number' || !isFinite(worldState.resource) || worldState.resource < 0) worldState.resource = 0;
    if(typeof worldState.manager !== 'boolean') worldState.manager = false;
    if(!Number.isFinite(worldState.lastManagedAt) || worldState.lastManagedAt < 0) worldState.lastManagedAt = Date.now();
    if(!worldState.imports || typeof worldState.imports !== 'object' || Array.isArray(worldState.imports)) worldState.imports = {};
    if(!Number.isFinite(worldState.chaptersClosed) || worldState.chaptersClosed < 0) worldState.chaptersClosed = 0;
    worldState.chapterIndex = cl(Number.isFinite(worldState.chapterIndex) ? Math.floor(worldState.chapterIndex) : 0,
      0, Math.max(0, (WORLD_DEFS[idx].chapters || []).length - 1));
    if(!worldState.chapterClaimed || typeof worldState.chapterClaimed !== 'object') worldState.chapterClaimed = {};
    if(!worldState.env || typeof worldState.env !== 'object') worldState.env = makeDefaultWorldEnv(idx);
    worldState.stars = cl(worldState.stars, 1, 5);
    if(typeof worldState.crisis !== 'string') worldState.crisis = '';
    return worldState;
  });
  if(!S.hq || typeof S.hq !== 'object') S.hq = makeDefaultHQState();
  else S.hq = Object.assign(makeDefaultHQState(), S.hq);
  if(!Array.isArray(S.hq.links)) S.hq.links = [];
  S.hq.links = S.hq.links.filter(link => link && Number.isInteger(link.source) && Number.isInteger(link.target)
    && link.source >= 0 && link.source < WORLD_DEFS.length && link.target >= 0 && link.target < WORLD_DEFS.length
    && link.source !== link.target && ['contacts-manager', 'sun-occupancy', 'energy-cost', 'reputation-income', 'technology-build', 'trophies-demand'].includes(link.type));
  if(!Array.isArray(S.hq.coopBranches)) S.hq.coopBranches = [0, 0];
  if(!S.hq.expo || typeof S.hq.expo !== 'object') S.hq.expo = makeDefaultHQState().expo;
  else S.hq.expo = Object.assign(makeDefaultHQState().expo, S.hq.expo);
  if(!S.hq.news || typeof S.hq.news !== 'object') S.hq.news = makeDefaultHQState().news;
  else S.hq.news = Object.assign(makeDefaultHQState().news, S.hq.news);
  if(!Array.isArray(S.hq.rivals)) S.hq.rivals = makeDefaultHQState().rivals;
  if(!Number.isFinite(S.hq.playerShare)) S.hq.playerShare = 8;

  if(!S.staff || typeof S.staff !== 'object') S.staff = makeDefaultStaff();
  STAFF_KINDS.forEach(k => { if(typeof S.staff[k] !== 'number') S.staff[k] = 0; });
  if(!S.bu || typeof S.bu !== 'object') S.bu = makeDefaultBu();
  STAFF_KINDS.forEach(k => { if(!S.bu[k]) S.bu[k] = { spd: 0, wrk: 0, cap: 0 }; });

  if(!S.staffMeta || typeof S.staffMeta !== 'object') S.staffMeta = {};
  if(!S.staffCfg || typeof S.staffCfg !== 'object') S.staffCfg = makeDefaultStaffCfg();
  if(!S.prices || typeof S.prices !== 'object') S.prices = makeDefaultPrices();
  if(!S.eco || typeof S.eco !== 'object') S.eco = makeDefaultEco();
  if(S.eco.expense && typeof S.eco.expense.thief !== 'number') S.eco.expense.thief = 0;
  if(!S.achievements || typeof S.achievements !== 'object') S.achievements = makeDefaultAchievements();
  if(!Array.isArray(S.returning)) S.returning = [];
  if(!Array.isArray(S.ratingSamples)) S.ratingSamples = [];
  if(!S.stats || typeof S.stats !== 'object') S.stats = makeDefaultStats();
  if(!isFinite(S.stats.checkinWins)) S.stats.checkinWins = 0;
  if(!isFinite(S.stats.checkinStreak)) S.stats.checkinStreak = 0;
  if(!isFinite(S.stats.luggageWins)) S.stats.luggageWins = 0;
  if(!isFinite(S.stats.luggageStreak)) S.stats.luggageStreak = 0;
  if(!isFinite(S.stats.rushWins)) S.stats.rushWins = 0;
  if(!isFinite(S.stats.rushStreak)) S.stats.rushStreak = 0;
  if(!S.dailyChallenge || typeof S.dailyChallenge !== 'object') S.dailyChallenge = null;
  if(!Array.isArray(S.dailyHistory)) S.dailyHistory = [];
  S.dailyHistory = S.dailyHistory.filter(item => item && /^\d{4}-\d{2}-\d{2}$/.test(item.day)).slice(-60);
  if(!S.pr || typeof S.pr !== 'object') S.pr = makeDefaultPr();
  if(ver < 7){
    if(!S.pr.skills || typeof S.pr.skills !== 'object') S.pr.skills = {};
    S.pr.skills.eco_network = Math.max(
      Math.round(Number(S.pr.skills.eco_network) || 0),
      Math.min(6, Math.max(0, Math.floor(Number(S.pr.count) || 0)))
    );
  }
  if(typeof S.questStreak !== 'number') S.questStreak = 0;

  S.saveVer = sVer;
  data.saveVersion = sVer;
  return data;
}

function verifyStateIntegrity(g = G){
  if(!g || !g.S) return 0;
  let fixes = 0;
  const S = g.S;
  normalizePR6State(S);
  normalizePR7State(S);
  const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
  const fixNum = (obj, k, def, min = 0, max = Infinity) => {
    const v = Number(obj[k]);
    if(!isFinite(v) || v < min || v > max){
      obj[k] = isFinite(v) ? cl(v, min, max) : def;
      fixes++;
    }
  };

  S.saveVer = sVer;
  fixNum(S, 'money', 0, 0, 1e12);
  fixNum(S, 'rate', 3, 1, 5);
  fixNum(S, 'wp', 10, 0, 15);
  fixNum(S, 'towels', 10, 0, 10);
  fixNum(S, 'worldId', 0, 0, WORLDS.length - 1);
  fixNum(S, 'questStreak', 0, 0, 1e6);
  S.worldId = Math.round(S.worldId);
  S.questStreak = Math.round(S.questStreak);

  const savedUnlocks = Array.isArray(S.unlockedWorlds) ? S.unlockedWorlds : [];
  const normalizedUnlocks = WORLD_DEFS.map((_, idx) => idx === 0 || !!savedUnlocks[idx] ? 1 : 0);
  if(!Array.isArray(S.unlockedWorlds) || normalizedUnlocks.some((value, idx) => value !== S.unlockedWorlds[idx]) || S.unlockedWorlds.length !== WORLD_DEFS.length) fixes++;
  S.unlockedWorlds = normalizedUnlocks;

  const savedWorlds = Array.isArray(S.worlds) ? S.worlds : [];
  const defaultWorlds = makeDefaultWorldsState();
  if(!Array.isArray(S.worlds) || S.worlds.length !== WORLD_DEFS.length) fixes++;
  S.worlds = WORLD_DEFS.map((_, idx) => {
    const ws = savedWorlds[idx];
    if(!ws || typeof ws !== 'object'){ fixes++; return defaultWorlds[idx]; }
    const normalized = Object.assign(defaultWorlds[idx], ws);
    if(typeof normalized.resource !== 'number' || !isFinite(normalized.resource) || normalized.resource < 0){ normalized.resource = 0; fixes++; }
    if(typeof normalized.manager !== 'boolean'){ normalized.manager = false; fixes++; }
    if(!Number.isFinite(normalized.lastManagedAt) || normalized.lastManagedAt < 0){ normalized.lastManagedAt = Date.now(); fixes++; }
    if(!normalized.imports || typeof normalized.imports !== 'object' || Array.isArray(normalized.imports)){ normalized.imports = {}; fixes++; }
    if(!Number.isFinite(normalized.chaptersClosed) || normalized.chaptersClosed < 0){ normalized.chaptersClosed = 0; fixes++; }
    const chapterIndex = cl(Number.isFinite(normalized.chapterIndex) ? Math.floor(normalized.chapterIndex) : 0,
      0, Math.max(0, (WORLD_DEFS[idx].chapters || []).length - 1));
    if(chapterIndex !== normalized.chapterIndex){ normalized.chapterIndex = chapterIndex; fixes++; }
    if(!normalized.chapterClaimed || typeof normalized.chapterClaimed !== 'object'){ normalized.chapterClaimed = {}; fixes++; }
    if(!normalized.env || typeof normalized.env !== 'object'){ normalized.env = makeDefaultWorldEnv(idx); fixes++; }
    if(!Number.isFinite(normalized.stars)){ normalized.stars = idx === S.worldId ? S.rate : 3; fixes++; }
    const worldStars = cl(normalized.stars, 1, 5);
    if(worldStars !== normalized.stars){ normalized.stars = worldStars; fixes++; }
    if(typeof normalized.crisis !== 'string'){ normalized.crisis = ''; fixes++; }
    return normalized;
  });
  S.worlds.forEach((ws, idx) => {
    if(!ws || typeof ws !== 'object'){ S.worlds[idx] = makeDefaultWorldsState()[idx]; fixes++; return; }
    const maxB = (WORLD_DEFS[idx] && WORLD_DEFS[idx].builds || []).length;
    const b = Math.round(Number(ws.built) || 0);
    if(b !== ws.built || b < 0 || b > maxB){ ws.built = cl(b, 0, maxB); fixes++; }
    fixNum(ws, 'paid', 0, 0, 1e12);
    const bankMax = Math.round(35000 * ((WORLD_DEFS[idx] && WORLD_DEFS[idx].payMult) || 1));
    fixNum(ws, 'bank', 0, 0, bankMax);
    fixNum(ws, 'resource', 0, 0, 1e6);
    const savedImports = ws.imports;
    ws.imports = Object.fromEntries(Object.entries(savedImports).filter(([key, amount]) =>
      WORLD_DEFS.some(world => world.resource.id === key) && Number.isFinite(amount) && amount >= 0
    ).map(([key, amount]) => [key, Math.min(1e6, amount)]));
    if(Object.keys(savedImports).length !== Object.keys(ws.imports).length) fixes++;
    if(!Array.isArray(ws.rl) || ws.rl.length !== 8){ ws.rl = [1,1,1,1,1,1,1,1]; fixes++; }
    ws.rl = ws.rl.map(v => cl(Math.round(Number(v) || 1), 1, 3));
    if(!Array.isArray(ws.rp) || ws.rp.length !== 8){ ws.rp = [0,0,0,0,0,0,0,0]; fixes++; }
    ws.rp = ws.rp.map(v => (isFinite(v) && v >= 0) ? v : 0);
  });
  if(!S.hq || typeof S.hq !== 'object'){ S.hq = makeDefaultHQState(); fixes++; }
  else{
    const defaults = makeDefaultHQState();
    S.hq = Object.assign(defaults, S.hq);
    if(!Array.isArray(S.hq.links)){ S.hq.links = []; fixes++; }
    const savedLinks = S.hq.links;
    S.hq.links = savedLinks.filter(link => link && Number.isInteger(link.source) && Number.isInteger(link.target)
      && link.source >= 0 && link.source < WORLD_DEFS.length && link.target >= 0 && link.target < WORLD_DEFS.length
      && link.source !== link.target && ['contacts-manager', 'sun-occupancy', 'energy-cost', 'reputation-income', 'technology-build', 'trophies-demand'].includes(link.type));
    if(savedLinks.length !== S.hq.links.length) fixes++;
    if(!S.hq.expo || typeof S.hq.expo !== 'object'){ S.hq.expo = defaults.expo; fixes++; }
    else S.hq.expo = Object.assign(defaults.expo, S.hq.expo);
    if(!S.hq.news || typeof S.hq.news !== 'object'){ S.hq.news = defaults.news; fixes++; }
    else S.hq.news = Object.assign(defaults.news, S.hq.news);
    if(!Array.isArray(S.hq.rivals)){ S.hq.rivals = defaults.rivals; fixes++; }
    if(!Array.isArray(S.hq.coopBranches) || S.hq.coopBranches.length !== 2){ S.hq.coopBranches = [S.worldId, S.worldId]; fixes++; }
    S.hq.coopBranches = S.hq.coopBranches.map(id => Number.isInteger(id) && id >= 0 && id < WORLD_DEFS.length ? id : 0);
    fixNum(S.hq, 'playerShare', 8, 0, 100);
    fixNum(S.hq.expo, 'timer', 300, 0, 1e9);
    fixNum(S.hq.expo, 'activeFor', 0, 0, 1e9);
    if(typeof S.hq.expo.active !== 'boolean'){ S.hq.expo.active = false; fixes++; }
    fixNum(S.hq.news, 'timer', 240, 0, 1e9);
    fixNum(S.hq.news, 'trend', -1, -1, WORLD_DEFS.length - 1);
    S.hq.news.trend = Math.round(S.hq.news.trend);
    S.hq.rivals = S.hq.rivals.filter(rival => rival && typeof rival.id === 'string')
      .map(rival => ({ id: rival.id, name: String(rival.name || rival.id), share: cl(Number(rival.share) || 0, 0, 100), owned: !!rival.owned }));
  }

  if(!Array.isArray(S.outfit) || S.outfit.length < 2){ S.outfit = ['manager','manager']; fixes++; }
  if(!Array.isArray(S.ownedOutfits) || !S.ownedOutfits.length){ S.ownedOutfits = ['manager']; fixes++; }
  if(!S.theme || !HOTEL_THEMES.some(t => t.id === S.theme)) S.theme = 'default';
  if(!Array.isArray(S.coopRoles) || S.coopRoles.length < 2) S.coopRoles = ['all', 'all'];
  if(!S.coopTask || typeof S.coopTask !== 'object') S.coopTask = makeDefaultCoopTask();

  if(!S.stats || typeof S.stats !== 'object'){ S.stats = makeDefaultStats(); fixes++; }
  if(!isFinite(S.stats.checkinWins)){ S.stats.checkinWins = 0; fixes++; }
  if(!isFinite(S.stats.checkinStreak)){ S.stats.checkinStreak = 0; fixes++; }
  if(!isFinite(S.stats.luggageWins)){ S.stats.luggageWins = 0; fixes++; }
  if(!isFinite(S.stats.luggageStreak)){ S.stats.luggageStreak = 0; fixes++; }
  if(!isFinite(S.stats.rushWins)){ S.stats.rushWins = 0; fixes++; }
  if(!isFinite(S.stats.rushStreak)){ S.stats.rushStreak = 0; fixes++; }
  if(!S.staff || typeof S.staff !== 'object'){ S.staff = makeDefaultStaff(); fixes++; }
  STAFF_KINDS.forEach(k => {
    const m = staffMax(k);
    const v = cl(Math.round(Number(S.staff[k]) || 0), 0, m);
    if(v !== S.staff[k]){ S.staff[k] = v; fixes++; }
  });
  if(!S.bu || typeof S.bu !== 'object'){ S.bu = makeDefaultBu(); fixes++; }
  STAFF_KINDS.forEach(k => {
    if(!S.bu[k] || typeof S.bu[k] !== 'object'){ S.bu[k] = { spd: 0, wrk: 0, cap: 0 }; fixes++; }
    ['spd','wrk','cap'].forEach(t => { S.bu[k][t] = cl(Math.round(Number(S.bu[k][t]) || 0), 0, BOT_UP[t].max); });
  });
  if(!S.pr || typeof S.pr !== 'object'){ S.pr = makeDefaultPr(); fixes++; }
  if(!S.pr.skills || typeof S.pr.skills !== 'object'){ S.pr.skills = {}; fixes++; }
  if(!S.staffMeta || typeof S.staffMeta !== 'object'){ S.staffMeta = {}; fixes++; }
  if(!S.staffCfg || typeof S.staffCfg !== 'object'){ S.staffCfg = makeDefaultStaffCfg(); fixes++; }
  if(!S.staffCfg.zones || typeof S.staffCfg.zones !== 'object'){ S.staffCfg.zones = {}; fixes++; }
  if(typeof S.staffCfg.autoBreak !== 'boolean') S.staffCfg.autoBreak = true;
  if(!SHIFT_MODES[S.staffCfg.shift]) S.staffCfg.shift = 'normal';

  if(typeof ensurePriceState === 'function') ensurePriceState();
  if(typeof ensureEcoState === 'function') ensureEcoState();
  if(typeof ensureDynEvents === 'function') ensureDynEvents();

  if(!S.achievements || typeof S.achievements !== 'object'){ S.achievements = makeDefaultAchievements(); fixes++; }
  if(!Array.isArray(S.returning)){ S.returning = []; fixes++; }

  const curW = S.worldId || 0;
  syncWorldLayoutGlobals(curW);

  const ensureSpots = (key, fn) => {
    if(!Array.isArray(g[key]) || !g[key].length){ g[key] = fn(); fixes++; }
  };
  ensureSpots('aquapark', makeAquaparkSpots);
  ensureSpots('massage', makeMassageSpots);
  ensureSpots('kids', makeKidsSpots);
  ensureSpots('bowling', makeBowlingSpots);
  ensureSpots('congress', makeCongressSpots);
  ensureSpots('boutique', makeBoutiqueSpots);
  ensureSpots('nightclub', makeNightclubSpots);
  ensureSpots('rooftop', makeRooftopSpots);
  ensureSpots('vipwing', makeVipWingSpots);
  ensureSpots('parking', makeParkingSpots);
  ensureSpots('garden', makeGardenSpots);

  if(!Array.isArray(g.rooms) || g.rooms.length !== ROOMX.length){
    g.rooms = ROOMX.map(() => ({ st: 0, t: 0, m: 15, cash: 0, dirtyLinen: false, occupants: [], hasStayed: false })); fixes++;
  }else{
    g.rooms.forEach(r => {
      if(![0,1,2].includes(r.st)){ r.st = 0; fixes++; }
      if(!isFinite(r.cash) || r.cash < 0){ r.cash = 0; fixes++; }
      if(!isFinite(r.t)){ r.t = 0; fixes++; }
    });
  }

  if(!Array.isArray(g.p) || g.p.length < 2){ g.p = [mk(520, 1020), mk(640, 1020)]; fixes++; }
  g.p.forEach((p, idx) => {
    if(!p || !isFinite(p.x) || !isFinite(p.y)){ g.p[idx] = mk(idx ? 640 : 520, 1020); fixes++; return; }
    const cx = cl(p.x, 30, WORLD_W - 30), cy = cl(p.y, 35, WORLD_H - 20);
    if(cx !== p.x || cy !== p.y){ p.x = cx; p.y = cy; fixes++; }
    ['st','towels','food','trash'].forEach(k => { if(!isFinite(p[k]) || p[k] < 0){ p[k] = 0; fixes++; } });
    if(typeof p.upLock !== 'boolean') p.upLock = false;
    if(p.bagRoom === undefined || !isFinite(p.bagRoom) || p.bagRoom >= nrooms()){ p.bagRoom = -1; }
  });

  if(Array.isArray(g.npc)){
    g.npc.forEach(n => {
      if(!isFinite(n.x) || !isFinite(n.y)){
        const [hx, hy] = npcHome(n.k, n.i || 0);
        n.x = hx; n.y = hy; n.wps = []; n.navKey = ''; fixes++;
      }
      if(n.bagRoom !== undefined && n.bagRoom >= nrooms()){ n.bagRoom = -1; fixes++; }
    });
  }
  if(Array.isArray(g.gs)){
    const before = g.gs.length;
    g.gs = g.gs.filter(gs => gs && isFinite(gs.x) && isFinite(gs.y));
    if(g.gs.length !== before) fixes++;
    if(typeof ensureGuestProfile === 'function') g.gs.forEach(gs => ensureGuestProfile(gs));
  }
  if(!isFinite(g.desk) || g.desk < 0){ g.desk = 0; fixes++; }
  if(!isFinite(g.tipsJar) || g.tipsJar < 0){ g.tipsJar = 0; fixes++; }
  return fixes;
}

/* ===== SYSTÉM KAPITOL A MÍĽNIKOV (PR 4) ===== */
function getCurrentChapter(wId = curWorldId()){
  const world = WORLDS[wId] || WORLDS[0];
  const chapters = world.chapters || [];
  const ws = getWorldState(wId);
  const chIdx = cl(ws.chapterIndex || 0, 0, Math.max(0, chapters.length - 1));
  return chapters[chIdx] || null;
}

function getChapterObjectiveProgress(wId = curWorldId()){
  const ch = getCurrentChapter(wId);
  if(!ch || !ch.target) return { done: false, pct: 100, label: 'Hotovo' };
  const ws = getWorldState(wId);
  const stat = G && G.S && G.S.stats ? G.S.stats : makeDefaultStats();
  const tgt = ch.target;
  let checks = 0, passed = 0;

  if(tgt.built !== undefined){
    checks++;
    if((ws.built || 0) >= tgt.built) passed++;
  }
  if(tgt.builtKey !== undefined){
    checks++;
    if(hasT(tgt.builtKey)) passed++;
  }
  if(tgt.guests !== undefined){
    checks++;
    if((stat.guests || 0) >= tgt.guests) passed++;
  }
  if(tgt.resource !== undefined){
    checks++;
    if((ws.resource || 0) >= tgt.resource) passed++;
  }
  if(tgt.stars !== undefined){
    checks++;
    if((G && G.S ? G.S.rate : 3) >= tgt.stars) passed++;
  }

  const pct = checks > 0 ? Math.round((passed / checks) * 100) : 100;
  return { done: checks > 0 && passed >= checks, pct, checks, passed };
}

function doClaimChapter(wId, aid){
  if(!G || !G.S || !['solo', 'host'].includes(role) || !Number.isInteger(wId) || wId !== curWorldId() || !claimId(aid)) return false;
  const world = WORLDS[wId] || WORLDS[0];
  const chapters = world.chapters || [];
  const ws = getWorldState(wId);
  const ch = getCurrentChapter(wId);
  if(!ch || (ws.chapterClaimed && ws.chapterClaimed[ch.id])) return false;
  const prog = getChapterObjectiveProgress(wId);
  if(!prog.done) return false;

  const reward = typeof getScaledTaskReward === 'function' ? getScaledTaskReward(ch.reward, 18) : ch.reward;
  moneyCat(reward, 580, 930, 'events');
  if(ch.resGain){
    ws.resource = (ws.resource || 0) + ch.resGain;
    const resDef = world.resource || { name: 'Zásoby', icon: '📦' };
    fx(580, 890, t('{icon} +{amount} {name}!', { icon: resDef.icon, amount: ch.resGain, name: t(resDef.name) }));
  }

  snd('quest', 580, 930);
  burst(580, 930);
  fx(580, 850, t('🏆 Kapitola splnená: {name}! +${amount}', { name: t(ch.name), amount: reward }));

  if(!ws.chapterClaimed) ws.chapterClaimed = {};
  ws.chapterClaimed[ch.id] = true;
  ws.chaptersClosed = (ws.chaptersClosed || 0) + 1;

  if(ch.final){
    fx(580, 810, t('👑 ZÁVEREČNÁ SKÚŠKA DOKONČENÁ!'));
    G.S.pr.pts += 2; G.S.pr.total += 2;
  }else if(ws.chapterIndex < chapters.length - 1){
    ws.chapterIndex++;
  }
  save();
  return true;
}

function claimChapter(wId = curWorldId()){
  const a = 'ch_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){
    if(conn && conn.open){ conn.send({ claimChapter: wId, aid: a }); return true; }
    return false;
  }else{
    return doClaimChapter(wId, a);
  }
}

/* ===== UKLADANIE, NAČÍTANIE A AUTOMATICKÉ ZÁLOHY ===== */
const SAVE_BACKUP_KEY = 'mph_ult_1160_backup_v3';
const SAVE_SLOT_COUNT = 3;
const SAVE_SLOT_POINTER_KEY = 'hotel_tycoon_active_slot_v1';
const COOP_SAVE_SLOT_POINTER_KEY = 'hotel_tycoon_active_coop_slot_v1';
const LEGACY_SOLO_MIGRATED_KEY = 'hotel_tycoon_legacy_solo_migrated_v1';
const LEGACY_COOP_MIGRATED_KEY = 'hotel_tycoon_legacy_coop_migrated_v1';
let activeSaveSlot = 0;
let activeCoopSaveSlot = 0;
try{
  const savedSlot = Number(localStorage.getItem(SAVE_SLOT_POINTER_KEY));
  if(Number.isInteger(savedSlot) && savedSlot >= 0 && savedSlot < SAVE_SLOT_COUNT) activeSaveSlot = savedSlot;
}catch(_){}
try{
  const savedSlot = Number(localStorage.getItem(COOP_SAVE_SLOT_POINTER_KEY));
  if(Number.isInteger(savedSlot) && savedSlot >= 0 && savedSlot < SAVE_SLOT_COUNT) activeCoopSaveSlot = savedSlot;
}catch(_){}
function saveSlotKey(slot = activeSaveSlot){
  const safe = Number.isInteger(Number(slot)) ? cl(Number(slot), 0, SAVE_SLOT_COUNT - 1) : 0;
  return `mph_ult_1160_slot_${safe + 1}`;
}
function coopSaveSlotKey(slot = activeCoopSaveSlot){
  const safe = Number.isInteger(Number(slot)) ? cl(Number(slot), 0, SAVE_SLOT_COUNT - 1) : 0;
  return `mph_ult_1160_coop_slot_${safe + 1}`;
}
function getActiveSaveSlot(){ return activeSaveSlot; }
function getActiveCoopSaveSlot(){ return activeCoopSaveSlot; }
function selectSaveSlot(slot){
  const parsed = Number(slot);
  if(!Number.isInteger(parsed) || parsed < 0 || parsed >= SAVE_SLOT_COUNT || role === 'host' || role === 'guest') return false;
  if(G && role === 'solo' && !save()) return false;
  const previous=activeSaveSlot;
  activeSaveSlot = parsed;
  try{ localStorage.setItem(SAVE_SLOT_POINTER_KEY, String(parsed)); }catch(_){ activeSaveSlot=previous;return false; }
  if(parsed!==previous)G=null;
  const selectedSave = readSaved(false, parsed);
  applyWorldTheme(selectedSave ? selectedSave.S.worldId : 0);
  if(typeof refreshSaveButton === 'function') refreshSaveButton();
  return true;
}
function selectCoopSaveSlot(slot){
  const parsed = Number(slot);
  if(!Number.isInteger(parsed) || parsed < 0 || parsed >= SAVE_SLOT_COUNT || role === 'host' || role === 'guest') return false;
  if(G && role === 'solo' && !save()) return false;
  const previous=activeCoopSaveSlot;
  activeCoopSaveSlot=parsed;
  try{localStorage.setItem(COOP_SAVE_SLOT_POINTER_KEY,String(parsed));}
  catch(_){activeCoopSaveSlot=previous;return false;}
  if(parsed!==previous)G=null;
  const selectedSave = readSaved(true, parsed);
  applyWorldTheme(selectedSave ? selectedSave.S.worldId : 0);
  if(typeof refreshCoopSaveButton==='function')refreshCoopSaveButton();
  return true;
}
function getSaveSlotSummaries(){
  return Array.from({length:SAVE_SLOT_COUNT},(_,slot)=>{
    let raw=null;
    try{raw=localStorage.getItem(saveSlotKey(slot));}catch(_){}
    const data=raw?(()=>{try{return migrateSave(JSON.parse(raw));}catch(_){return null;}})():null;
    const rawPresent=raw!==null;
    return { slot, active:slot===activeSaveSlot, occupied:rawPresent||!!(data&&data.S),corrupt:rawPresent&&!(data&&data.S),
      world:data&&data.S?Math.max(0,Math.min(WORLDS.length-1,Number(data.S.worldId)||0)):0,
      money:data&&data.S?Math.max(0,Math.floor(Number(data.S.money)||0)):0 };
  });
}
function getCoopSaveSlotSummaries(){
  // Import the old single Co-op save into slot one before drawing the picker.
  readSaved(true,0);
  return Array.from({length:SAVE_SLOT_COUNT},(_,slot)=>{
    const data=readSaved(true,slot);
    let rawPresent=false;
    try{rawPresent=localStorage.getItem(coopSaveSlotKey(slot))!==null;}catch(_){}
    return {slot,active:slot===activeCoopSaveSlot,occupied:rawPresent||!!(data&&data.S),corrupt:rawPresent&&!(data&&data.S),
      world:data&&data.S?Math.max(0,Math.min(WORLDS.length-1,Number(data.S.worldId)||0)):0,
      money:data&&data.S?Math.max(0,Math.floor(Number(data.S.money)||0)):0};
  });
}
function deleteSaveSlot(slot = activeSaveSlot, isCoop = false){
  const parsed=Number(slot);
  if(!inMenu() || (G && !userPausedInMenu && G._menuPreview !== true) || role === 'host' || role === 'guest' || !Number.isInteger(parsed)
    || parsed < 0 || parsed >= SAVE_SLOT_COUNT) return false;
  const key=isCoop?coopSaveSlotKey(parsed):saveSlotKey(parsed);
  try{
    localStorage.removeItem(key);
    localStorage.removeItem(key+'_auto');
    if(parsed===0){
      if(isCoop){
        localStorage.removeItem('mph_ult_1160_coop');
        localStorage.setItem(LEGACY_COOP_MIGRATED_KEY,'1');
      }else{
        localStorage.removeItem('mph_ult_1160');
        localStorage.setItem(LEGACY_SOLO_MIGRATED_KEY,'1');
      }
    }
  }catch(_){return false;}
  if(!isCoop && parsed===activeSaveSlot){
    sv=null;
    if(G && role==='solo')G=null;
    if(typeof refreshSaveButton==='function')refreshSaveButton();
  }
  if(isCoop && typeof refreshCoopSaveButton==='function')refreshCoopSaveButton();
  return true;
}
function storedSaveVersion(raw){
  try{
    const data = JSON.parse(raw);
    return Math.max(1, Math.floor(Number(data.saveVersion || (data.S && data.S.saveVer) || 1) || 1));
  }catch(_){
    return SAVE_VERSION;
  }
}
function persistSaveData(key, data, originalRaw = null){
  if(originalRaw !== null && storedSaveVersion(originalRaw) < SAVE_VERSION){
    localStorage.setItem(SAVE_BACKUP_KEY, originalRaw);
  }
  localStorage.setItem(key, JSON.stringify(data));
}

function readSaved(isCoop = false, slot = isCoop ? activeCoopSaveSlot : activeSaveSlot){
  try{
    const key = isCoop ? coopSaveSlotKey(slot) : saveSlotKey(slot);
    let rawString = localStorage.getItem(key);
    // Copy legacy saves into slot one once and keep the source until the slot is deleted.
    if(!rawString && Number(slot) === 0){
      const marker=isCoop?LEGACY_COOP_MIGRATED_KEY:LEGACY_SOLO_MIGRATED_KEY;
      const legacyKey=isCoop?'mph_ult_1160_coop':'mph_ult_1160';
      if(localStorage.getItem(marker)!=='1'){
        const legacy=localStorage.getItem(legacyKey);
        if(legacy){
          localStorage.setItem(key,legacy);
          localStorage.setItem(marker,'1');
          rawString=legacy;
        }
      }
    }
    if(!rawString) return null;
    const migrated = migrateSave(JSON.parse(rawString));
    if(migrated && storedSaveVersion(rawString) < SAVE_VERSION){
      try{
        persistSaveData(key, migrated, rawString);
      }catch(error){
        console.warn('Migrated save could not be persisted; the original save remains unchanged.', error);
      }
    }
    return migrated;
  }catch(_){ return null; }
}

function refreshSaveButton(){
  sv = readSaved(false, activeSaveSlot);
  applyWorldTheme(sv ? sv.S.worldId : (G && G.S ? G.S.worldId : 0));
  if($('bc')) $('bc').style.display = sv ? 'block' : 'none';
  const selected=activeSaveSlot;
  const summaries=getSaveSlotSummaries(),selectedSummary=summaries[selected];
  document.querySelectorAll('[data-save-slot]').forEach(button=>{
    const slot=Number(button.dataset.saveSlot), row=summaries[slot];
    button.classList.toggle('active',slot===selected);
    button.setAttribute('aria-pressed',String(slot===selected));
    button.textContent=`${slot+1}${row.occupied?' · '+row.money.toLocaleString()+' $':''}`;
  });
  const status=$('saveSlotStatus');
  if(status)status.textContent=selectedSummary.corrupt
    ? t('Slot {slot}: poškodený save · možno vymazať',{slot:selected+1})
    : sv
    ? t('Slot {slot}: uložený hotel · {world}',{slot:selected+1,world:t(WORLDS[cl(Number(sv.S.worldId)||0,0,WORLDS.length-1)].name)})
    : t('Slot {slot}: prázdny · nová hra',{slot:selected+1});
  const deleteButton=$('deleteSaveBtn');
  if(deleteButton)deleteButton.disabled=!selectedSummary.occupied;
}
function refreshCoopSaveButton(){
  const saves=getCoopSaveSlotSummaries();
  const selected=activeCoopSaveSlot,row=saves[selected];
  document.querySelectorAll('[data-coop-save-slot]').forEach(button=>{
    const slot=Number(button.dataset.coopSaveSlot),summary=saves[slot];
    button.classList.toggle('active',slot===selected);
    button.setAttribute('aria-pressed',String(slot===selected));
    button.textContent=`${slot+1}${summary.occupied?' · '+summary.money.toLocaleString()+' $':''}`;
    button.setAttribute('aria-label',summary.occupied
      ? t('Co-op slot {slot}: uložený hotel · {world}',{slot:slot+1,world:t(WORLDS[summary.world].name)})
      : t('Co-op slot {slot}: prázdny',{slot:slot+1}));
  });
  const status=$('coopSaveSlotStatus');
  if(status)status.textContent=row.corrupt
    ? t('Co-op slot {slot}: poškodený save · možno vymazať',{slot:selected+1})
    : row.occupied
    ? t('Co-op slot {slot}: uložený hotel · {world}',{slot:selected+1,world:t(WORLDS[row.world].name)})
    : t('Co-op slot {slot}: prázdny',{slot:selected+1});
  const deleteButton=$('deleteCoopSaveBtn');
  if(deleteButton)deleteButton.disabled=!row.occupied;
  const continueButton=$('continueCoopBtn');
  if(continueButton)continueButton.style.display=row.occupied&&!row.corrupt?'block':'none';
}

const AUTO_BACKUP_INTERVAL_MS = 2 * 60 * 1000;
const AUTO_BACKUP_LIMIT = 5;

function readAutoBackups(saveKey = role === 'host' ? coopSaveSlotKey() : saveSlotKey()){
  try{
    const backups = JSON.parse(localStorage.getItem(saveKey + '_auto') || '[]');
    return Array.isArray(backups) ? backups.filter(b => b && Number.isFinite(b.savedAt) && b.data && b.data.S) : [];
  }catch(error){
    console.warn('Automatic save backup history could not be read.', error);
    return [];
  }
}

function createAutoBackup(saveKey, data, now = Date.now()){
  const backups = readAutoBackups(saveKey);
  if(backups.length && now - backups[0].savedAt < AUTO_BACKUP_INTERVAL_MS) return false;
  backups.unshift({ savedAt: now, data });
  try{
    localStorage.setItem(saveKey + '_auto', JSON.stringify(backups.slice(0, AUTO_BACKUP_LIMIT)));
    return true;
  }catch(error){
    console.warn('Automatic save backup could not be written.', error);
    return false;
  }
}

function save(){
  if(!G || (role !== 'solo' && role !== 'host')) return false;
  // The menu uses a temporary game snapshot to draw the hotel preview.
  // Closing the page must not turn that preview into a real save slot.
  if(G._menuPreview === true) return true;
  try{
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.12.0';
    G.S.saveVer = sVer;
    const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
    const data = {
      saveVersion: sVer,
      appVersion: aVer,
      S: G.S,
      quests: G.quests,
      qi: G.qi,
      reviews: G.reviews
    };
    persistSaveData(key, data, localStorage.getItem(key));
    createAutoBackup(key, data);
    if(role === 'solo' && typeof refreshSaveButton === 'function') refreshSaveButton();
    if(role === 'host' && typeof refreshCoopSaveButton === 'function') refreshCoopSaveButton();
    return true;
  }catch(error){
    console.warn('Game save could not be written.', error);
    if(typeof $ === 'function'){
      const toast = $('alertToast');
      if(toast) toast.textContent = '⚠️ Save could not be written. Export a backup if storage is unavailable.';
    }
    return false;
  }
}

function loadSavedDataIntoG(savedObj){
  const migrated = migrateSave(savedObj);
  if(!migrated) return;
  merge(G.S, migrated.S);
  // The legacy merge copies numbers/strings, not booleans or dynamic map keys.
  // Restore these normalized PR6 values explicitly, including final claims.
  G.S.clock = { ...migrated.S.clock };
  G.S.tutorial = { ...migrated.S.tutorial };
  G.S.settings = { ...migrated.S.settings };
  G.S.debugUsed = migrated.S.debugUsed === true;
  G.S.worlds = migrated.S.worlds;
  if(migrated.S.prices) Object.assign(G.S.prices, migrated.S.prices);
  if(migrated.S.eco){
    G.S.eco.investments = Math.max(0, Number(migrated.S.eco.investments) || 0);
    if(migrated.S.eco.income) Object.assign(G.S.eco.income, migrated.S.eco.income);
    if(migrated.S.eco.expense) Object.assign(G.S.eco.expense, migrated.S.eco.expense);
    if(isFinite(migrated.S.eco.billTimer)) G.S.eco.billTimer = migrated.S.eco.billTimer;
  }
  if(migrated.S.staffCfg){
    if(migrated.S.staffCfg.zones) G.S.staffCfg.zones = Object.assign({}, migrated.S.staffCfg.zones);
    if(typeof migrated.S.staffCfg.autoBreak === 'boolean') G.S.staffCfg.autoBreak = migrated.S.staffCfg.autoBreak;
    if(typeof migrated.S.staffCfg.shift === 'string') G.S.staffCfg.shift = migrated.S.staffCfg.shift;
  }
  if(migrated.S.staffMeta && typeof migrated.S.staffMeta === 'object'){
    G.S.staffMeta = Object.assign({}, migrated.S.staffMeta);
  }
  if(migrated.S.achievements){
    if(migrated.S.achievements.unlocked) G.S.achievements.unlocked = Object.assign({}, migrated.S.achievements.unlocked);
    if(migrated.S.achievements.claimed) G.S.achievements.claimed = Object.assign({}, migrated.S.achievements.claimed);
  }
  if(migrated.S.theme) G.S.theme = migrated.S.theme;
  if(Array.isArray(migrated.S.coopRoles)) G.S.coopRoles = migrated.S.coopRoles.slice(0, 2);
  if(migrated.S.coopTask) G.S.coopTask = Object.assign({}, migrated.S.coopTask);
  if(migrated.S.dailyChallenge && typeof migrated.S.dailyChallenge === 'object'){
    G.S.dailyChallenge = Object.assign({}, migrated.S.dailyChallenge);
  }
  if(Array.isArray(migrated.S.dailyHistory)) G.S.dailyHistory = migrated.S.dailyHistory.slice(-60);
  if(Array.isArray(migrated.S.returning)) G.S.returning = migrated.S.returning.slice(0, 20);

  if(Array.isArray(migrated.quests)){
    migrated.quests.forEach(sq => {
      const tgt = G.quests.find(gq => gq.id === sq.id);
      if(tgt) merge(tgt, sq);
    });
  }
  if(Array.isArray(migrated.reviews) && migrated.reviews.length) G.reviews = migrated.reviews.slice(0, 10);
  if(typeof migrated.qi === 'number' && isFinite(migrated.qi)) G.qi = Math.max(0, Math.floor(migrated.qi)) % G.quests.length;

  const S = G.S;
  if(S.up.bel === undefined) S.up.bel = 0;
  if(S.up.lif === undefined) S.up.lif = 0;
  STAFF_KINDS.forEach(k => { if(typeof S.up[k] !== 'number') S.up[k] = 0; });

  const oldStaff = migrated.S && migrated.S.staff;
  if(!oldStaff || typeof oldStaff !== 'object'){
    S.staff = makeDefaultStaff();
    STAFF_KINDS.forEach(k => { if((S.up[k] || 0) > 0) S.staff[k] = 1; });
  }
  const savedSkills = migrated.S && migrated.S.pr && migrated.S.pr.skills;
  S.pr.skills = (savedSkills && typeof savedSkills === 'object') ? Object.assign({}, savedSkills) : {};
  Object.keys(S.pr.skills).forEach(id => {
    if(!PRESTIGE_SKILL_MAP[id]) delete S.pr.skills[id];
    else S.pr.skills[id] = cl(Math.round(+S.pr.skills[id] || 0), 0, PRESTIGE_SKILL_MAP[id].max);
  });

  const oldBu = migrated.S && migrated.S.bu;
  if(!oldBu || typeof oldBu !== 'object'){
    S.bu = makeDefaultBu();
    STAFF_KINDS.forEach(k => { const L = Math.max(0, Math.round(+(S.up[k]) || 0) - 1); S.bu[k] = { spd: Math.min(5, L), wrk: Math.min(5, L), cap: 0 }; });
  }
  STAFF_KINDS.forEach(k => { S.up[k] = 0; });

  syncWorldLayoutGlobals(S.worldId || 0);
  verifyStateIntegrity(G);
  if(typeof applyHQOfflineEarnings === 'function') applyHQOfflineEarnings(Date.now());
}

function loadCoopSaveIntoG(continueSaved = false){
  if(!continueSaved || role !== 'host' || !G) return false;
  const saved=readSaved(true,activeCoopSaveSlot);
  if(!saved) return false;
  loadSavedDataIntoG(saved);
  return true;
}

/* ===== MINIHRA CHECK-IN, LUGGAGE, DENNÁ VÝZVA ===== */
function getDailyChallenge(now = Date.now()){
  if(typeof readDailyChallenge === 'function') return readDailyChallenge(now);
  if(!G || !G.S) return null;
  const date = new Date(now);
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const defs = DAILY_CHALLENGE_DEFS;
  let challenge = G.S.dailyChallenge;
  let def = challenge && defs.find(item => item.id === challenge.id);
  if(!def || challenge.day !== day){
    const index = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) % defs.length;
    def = defs[index];
    const stats = G.S.stats || makeDefaultStats();
    challenge = G.S.dailyChallenge = {
      day, id: def.id, baseline: Math.max(0, Number(stats[def.stat]) || 0),
      progress: 0, claimed: false
    };
  }
  const stats = G.S.stats || makeDefaultStats();
  const current = Math.max(0, Number(stats[def.stat]) || 0);
  challenge.progress = Math.min(def.target, Math.max(0, current - (Number(challenge.baseline) || 0)));
  challenge.claimed = challenge.claimed === true;
  return { ...def, ...challenge };
}

function doClaimDailyChallenge(aid){
  if(!claimId(aid) || !G || !G.S || (role !== 'solo' && role !== 'host')) return false;
  const challenge = getDailyChallenge();
  if(!challenge || challenge.claimed || challenge.progress < challenge.target) return false;
  G.S.dailyChallenge.claimed = true;
  if(challenge.resourceReward){
    const worldId = Number.isInteger(challenge.rewardWorld) && WORLD_DEFS[challenge.rewardWorld]
      ? challenge.rewardWorld : curWorldId();
    getWorldState(worldId).resource += challenge.resourceReward;
  }
  const reward = getScaledTaskReward(challenge.reward, 18);
  moneyCat(reward, 580, 930, 'events');
  snd('quest', 580, 930);
  fx(580, 895, t('🎯 Denná výzva splnená! +${amount}', { amount: reward }));
  save();
  return true;
}

function claimDailyChallenge(){
  const aid = 'dc_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){
    if(conn && conn.open){ conn.send({ dc: 1, aid }); return true; }
    return false;
  }
  return doClaimDailyChallenge(aid);
}

function getCheckinChallenge(){
  if(!G) return null;
  const guest = getFrontReadyGuest();
  if(!guest) return null;
  const prof = ensureGuestProfile(guest);
  const bestRoom = pickBestFreeRoomForGuest(guest);
  if(bestRoom < 0) return null;
  return {
    guestId: guest.id,
    guestName: prof.nm,
    guestType: prof.t,
    rich: !!guest.rich,
    vip: !!guest.vip,
    room: bestRoom,
    roomLabel: t('Izba {room}', { room: bestRoom + 1 })
  };
}

function doCheckinAnswer(chosenRoom, aid){
  if(!claimId(aid) || !G) return false;
  const challenge = getCheckinChallenge();
  if(!challenge) return false;
  const success = chosenRoom === challenge.room;
  G.S.stats.checkinStreak = success ? (G.S.stats.checkinStreak || 0) + 1 : 0;
  if(success){
    G.S.stats.checkinWins = (G.S.stats.checkinWins || 0) + 1;
    const streak = G.S.stats.checkinStreak;
    const reward = getScaledTaskReward(45 + Math.min(8, streak) * 12, 10);
    if(serve(false, chosenRoom)) moneyCat(reward, 580, 860, 'rooms');
  }else{
    serve(false);
  }
  save();
  return success;
}

function answerCheckin(room){
  const aid = 'ck_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ ck: room, aid, pid: myId });
  }else{
    doCheckinAnswer(room, aid);
  }
}

function getLuggageChallenge(){
  if(!G || !Array.isArray(G.luggage) || G.luggage.length === 0) return null;
  const bag = G.luggage[0];
  if(!Number.isInteger(bag.room) || bag.room < 0 || bag.room >= nrooms()) return null;
  const guest = G.gs.find(item => item.room === bag.room);
  const prof = guest ? ensureGuestProfile(guest) : null;
  return {
    bagId: bag.id,
    room: bag.room,
    guestName: prof ? prof.nm : t('Hosť'),
    reward: bag.reward || 35
  };
}

function doLuggageAnswer(chosenRoom, aid, actorId = myId){
  if(!claimId(aid) || !G) return false;
  const challenge = getLuggageChallenge();
  if(!challenge) return false;
  const success = chosenRoom === challenge.room;
  G.S.stats.luggageStreak = success ? (G.S.stats.luggageStreak || 0) + 1 : 0;
  if(success){
    G.S.stats.luggageWins = (G.S.stats.luggageWins || 0) + 1;
    const bagIndex = G.luggage.findIndex(bag => bag.id === challenge.bagId);
    if(bagIndex >= 0){
      const bag = G.luggage.splice(bagIndex, 1)[0];
      const streak = G.S.stats.luggageStreak;
      const bonus = Math.round((Math.min(10, streak) * 8) * getWorld().payMult);
      const recipient = Number.isInteger(actorId) && actorId >= 0 && actorId < G.p.length ? actorId : myId;
      G.p[recipient].bagRoom = bag.room;
      G.p[recipient].bagReward = getScaledTaskReward(bag.reward + bonus, 8);
      fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 30, t('🧳 Správna trieda: izba {room}', { room: bag.room + 1 }));
    }
  }
  save();
  return success;
}

function answerLuggage(room){
  const aid = 'lg_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ lg: room, aid, pid: myId });
  }else{
    doLuggageAnswer(room, aid, myId);
  }
}

function restoreAutoBackup(index){
  if((role !== 'solo' && role !== 'host') || !Number.isInteger(index) || index < 0) return false;
  const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
  const entry = readAutoBackups(key)[index];
  if(!entry) return false;
  const migrated = migrateSave(entry.data);
  if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)) return false;
  G = fresh();
  loadSavedDataIntoG(migrated);
  if(typeof clearVisualCache === 'function') clearVisualCache();
  save();
  if(role === 'solo') refreshSaveButton();
  return true;
}

/* ===== MANAŽMENT PERSONÁLU (XP, energia, zóny, smeny) ===== */
function getStaffMeta(k, i = 0){
  if(!G || !G.S) return { xp: 0, lvl: 1, energy: 100, rest: false, tasks: 0 };
  if(!G.S.staffMeta) G.S.staffMeta = {};
  const key = `${k}_${i}`;
  let m = G.S.staffMeta[key];
  if(!m || typeof m !== 'object'){
    m = G.S.staffMeta[key] = { xp: 0, lvl: 1, energy: 100, rest: false, tasks: 0 };
  }
  if(!isFinite(m.xp) || m.xp < 0) m.xp = 0;
  if(!isFinite(m.lvl) || m.lvl < 1) m.lvl = 1;
  if(!isFinite(m.energy)) m.energy = 100;
  m.energy = cl(m.energy, 0, 100);
  if(!isFinite(m.tasks) || m.tasks < 0) m.tasks = 0;
  if(!m.activity || typeof m.activity !== 'object') m.activity = {};
  ['working','moving','idle','resting','blocked'].forEach(key => {
    if(!isFinite(m.activity[key]) || m.activity[key] < 0) m.activity[key] = 0;
  });
  return m;
}

function staffHasActiveWork(k, npc){
  if(!npc) return false;
  const navKey = String(npc.navKey || '');
  if(!navKey || navKey.includes('idle')) return false;
  if(k === 'rec' && navKey === 'rec_desk'){
    const now = Math.max(0, Number(G && G.S && G.S.clock && G.S.clock.elapsed) || 0);
    return (Number(npc.workUntil) || 0) > now;
  }
  if(k === 'chf' && navKey === 'chf_kit'){
    return !!(G && G.kitchen && G.kitchen.stock < 10 && G.S && G.S.staff && G.S.staff.chf > 0 && typeof hasT === 'function' && hasT('rest'));
  }
  return true;
}

function recordStaffActivity(k, i = 0, npc, dt = 0){
  if(!npc || !Number.isFinite(dt) || dt <= 0) return;
  const meta = getStaffMeta(k, i);
  const activity = meta.activity;
  let key = 'idle';
  if(npc.actIcon === '💤') key = 'resting';
  else if(npc.navBlocked) key = 'blocked';
  else if(npc.navKey && !String(npc.navKey).includes('idle')){
    if((npc.w || 0) > 0) key = 'moving';
    else if(staffHasActiveWork(k, npc)) key = 'working';
  }
  activity[key] = (activity[key] || 0) + dt;
}

function recordStaffTask(k, i = 0, taskType = 'other'){
  const m = getStaffMeta(k, i);
  if(!m.completedTasks || typeof m.completedTasks !== 'object') m.completedTasks = { total: 0, byType: {} };
  if(!m.completedTasks.byType || typeof m.completedTasks.byType !== 'object') m.completedTasks.byType = {};
  if(!Number.isFinite(m.completedTasks.total) || m.completedTasks.total < 0) m.completedTasks.total = 0;
  const type = /^[a-z0-9_]{1,48}$/.test(String(taskType)) ? String(taskType) : 'other';
  m.completedTasks.total++;
  m.completedTasks.byType[type] = (Number(m.completedTasks.byType[type]) || 0) + 1;
  m.completedTasks.lastAt = Math.max(0, Number(G && G.S && G.S.clock && G.S.clock.elapsed) || 0);
  return m.completedTasks.total;
}

function addStaffXp(k, i = 0, gain = 5, px, py, taskType){
  const m = getStaffMeta(k, i);
  m.tasks = (m.tasks || 0) + 1;
  if(taskType) recordStaffTask(k, i, taskType);
  if(m.lvl >= 10) return;
  const xpBonus = 1 + 0.25 * (typeof sk === 'function' ? sk('bot_xp') : 0);
  m.xp += Math.round(gain * xpBonus);
  const need = m.lvl * 25;
  if(m.xp >= need){
    m.xp -= need;
    m.lvl++;
    if(px !== undefined) fx(px, py - 34, t('{icon} LVL {level}!', { icon: STAFF[k].icon, level: m.lvl }));
  }
}

function getMgrTeamBonus(){
  if(!G || !G.S || !G.S.staff || !(G.S.staff.mgr > 0)) return 0;
  const buCap = (G.S.bu && G.S.bu.mgr && G.S.bu.mgr.cap) || 0;
  const meta = getStaffMeta('mgr', 0);
  return 0.12 + buCap * 0.04 + (meta.lvl - 1) * 0.02;
}

function getStaffEffMult(k, i = 0){
  const m = getStaffMeta(k, i);
  const shift = (typeof getShiftDef === 'function') ? getShiftDef() : { speed: 1 };
  const lvlMult = 1 + (m.lvl - 1) * 0.05;
  const mgrMult = (k !== 'mgr') ? (1 + getMgrTeamBonus()) : 1;
  const tiredMult = (!m.rest && m.energy <= 0) ? 0.68 : 1.0;
  return lvlMult * shift.speed * mgrMult * tiredMult;
}

function getMaidZoneSetting(i = 0){
  const zones = G && G.S && G.S.staffCfg && G.S.staffCfg.zones ? G.S.staffCfg.zones : {};
  return zones['mai_' + i] || zones.mai_0 || 'all';
}

function getMaidZone(i = 0){
  const z = getMaidZoneSetting(i);
  if(z === 'auto'){
    const count = Math.max(1, Number(G && G.S && G.S.staff && G.S.staff.mai) || 1);
    if(count <= 1) return 'all';
    return ['rooms', 'hygiene', 'attr'][Math.max(0, i) % 3];
  }
  return ['all', 'rooms', 'hygiene', 'attr'].includes(z) ? z : 'all';
}

function getStaffTaskLabelKey(n){
  if(!n) return 'Čaká na úlohu';
  if(n.actIcon === '💤') return 'Oddychuje';
  if(!n.navKey || String(n.navKey).includes('idle')) return 'Čaká na úlohu';
  const key = String(n.navKey);
  if(n.k === 'rec') return 'Obsluhuje recepciu';
  if(n.k === 'bel') return key.startsWith('bel_pick_') ? 'Zbiera batožinu' : 'Doručuje batožinu';
  if(n.k === 'lif'){
    if(key.includes('towel') || key.includes('laun')) return 'Dopĺňa uteráky';
    if(key.includes('shw')) return 'Upratuje sprchy';
    if(key.includes('idle')) return 'Čaká na úlohu';
    return 'Vyberá tržby z atrakcie';
  }
  if(n.k === 'mai'){
    if(key.startsWith('mai_rm_')) return 'Upratuje izbu';
    if(key.startsWith('mai_wc')) return 'Upratuje WC';
    if(key.startsWith('mai_shw')) return 'Upratuje sprchy';
    if(key.startsWith('mai_tbl_')) return 'Upratuje reštauráciu';
    if(key.startsWith('mai_tr_') || key === 'mai_recyc') return 'Zbiera odpad';
    if(key === 'mai_sup') return 'Dopĺňa zásoby';
    if(key === 'mai_laun' || key === 'mai_towels') return 'Dopĺňa uteráky';
    if(key.includes('idle')) return 'Čaká na úlohu';
    return 'Vyberá tržby z atrakcie';
  }
  if(n.k === 'wai'){
    if(key.startsWith('wai_clean_')) return 'Upratuje reštauráciu';
    if(key === 'wai_kit') return 'Pripravuje jedlo';
    if(key.startsWith('wai_tbl_')) return 'Podáva jedlo';
    if(key.startsWith('wai_sky_')) return 'Vyberá tržby z atrakcie';
    return 'Obsluhuje hostí';
  }
  if(n.k === 'tec') return key.includes('idle') ? 'Čaká na úlohu' : 'Opravuje poruchu';
  if(n.k === 'chf') return key === 'chf_kit' ? 'Pripravuje jedlo' : 'Upratuje reštauráciu';
  if(n.k === 'mgr') return key === 'mgr_tips' ? 'Zbiera prepitné' : 'Koordinuje tím';
  if(n.k === 'med') return key.startsWith('med_help_') ? 'Pomáha hosťovi' : 'Čaká na úlohu';
  if(n.k === 'sec'){
    if(key === 'sec_fire') return 'Rieši požiar';
    if(key === 'sec_around' || G && G.th) return 'Prenasleduje zlodeja';
    return 'Stráži hotel';
  }
  if(['cin', 'lou', 'hel'].includes(n.k)) return key.includes('idle') ? 'Čaká na úlohu' : 'Vyberá tržby z atrakcie';
  return 'Pracuje';
}

function doSetStaffZone(key, zone, aid){
  if(!claimId(aid) || !G || !G.S) return;
  if(!['all', 'rooms', 'hygiene', 'attr'].includes(zone)) return;
  if(!G.S.staffCfg) G.S.staffCfg = makeDefaultStaffCfg();
  if(!G.S.staffCfg.zones) G.S.staffCfg.zones = {};
  G.S.staffCfg.zones[key] = zone;
  snd('pick'); save();
  if(typeof renderStaffModal === 'function' && document.body.classList.contains('modal-staff')) renderStaffModal();
}
function setStaffZone(key, zone){
  const a = 'sz_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){ if(conn && conn.open) conn.send({ sz: [key, zone], aid: a }); }
  else doSetStaffZone(key, zone, a);
}

function doToggleAutoBreak(aid){
  if(!claimId(aid) || !G || !G.S) return;
  if(!G.S.staffCfg) G.S.staffCfg = makeDefaultStaffCfg();
  G.S.staffCfg.autoBreak = !G.S.staffCfg.autoBreak;
  snd('pick'); save();
  if(typeof renderStaffModal === 'function' && document.body.classList.contains('modal-staff')) renderStaffModal();
}
function toggleAutoBreak(){
  const a = 'ab_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){ if(conn && conn.open) conn.send({ ab: 1, aid: a }); }
  else doToggleAutoBreak(a);
}

function doSetShift(shiftId, aid){
  if(!claimId(aid) || !G || !G.S || !SHIFT_MODES[shiftId]) return;
  if(!G.S.staffCfg) G.S.staffCfg = makeDefaultStaffCfg();
  G.S.staffCfg.shift = shiftId;
  snd('pick'); save();
  if(typeof renderStaffModal === 'function' && document.body.classList.contains('modal-staff')) renderStaffModal();
}
function setShift(shiftId){
  const a = 'sh_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){ if(conn && conn.open) conn.send({ shf: shiftId, aid: a }); }
  else doSetShift(shiftId, a);
}

/* ===== ÚSPECHY A FARBY HOTELA ===== */
function checkAchievements(){
  if(!G || !G.S || !G.S.achievements) return;
  const ach = G.S.achievements;
  if(!ach.unlocked) ach.unlocked = {};
  ACHIEVEMENTS.forEach(ac => {
    if(!ach.unlocked[ac.id] && ac.check(G.S)){
      ach.unlocked[ac.id] = true;
      fx(580, 890, t('🏆 ÚSPECH: {name}!', { name: t(ac.name) }));
      spawnSparks(580, 920, 16, 'star');
      snd('quest');
    }
  });
}

function doClaimAchievement(id, aid){
  if(!claimId(aid) || !G || !G.S) return;
  const ach = G.S.achievements;
  if(!ach || !ach.unlocked || !ach.unlocked[id] || (ach.claimed && ach.claimed[id])) return;
  const def = ACHIEVEMENTS.find(a => a.id === id);
  if(!def) return;
  if(!ach.claimed) ach.claimed = {};
  ach.claimed[id] = true;
  if(def.pts){ G.S.pr.pts += def.pts; G.S.pr.total += def.pts; }
  if(def.cash){
    const reward = typeof getScaledTaskReward === 'function'
      ? getScaledTaskReward(def.cash, 18)
      : def.cash;
    if(typeof moneyCat === 'function') moneyCat(reward, 580, 930, 'events');
    else money(reward, 580, 930);
  }
  burst(580, 930);
  snd('boost', 580, 930);
  save();
  if(typeof renderAchModal === 'function' && document.body.classList.contains('modal-ach')) renderAchModal();
}
function claimAchievement(id){
  const a = 'ac_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){ if(conn && conn.open) conn.send({ ac: id, aid: a }); }
  else doClaimAchievement(id, a);
}

function doEquipTheme(themeId, aid){
  if(!claimId(aid) || !G || !G.S) return;
  const th = HOTEL_THEMES.find(t => t.id === themeId);
  if(!th) return;
  if(th.reqAch && !(G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[th.reqAch])) return;
  G.S.theme = themeId;
  snd('build');
  markBgDirty();
  save();
  if(typeof renderAchModal === 'function' && document.body.classList.contains('modal-ach')) renderAchModal();
}
function equipTheme(themeId){
  const a = 'th_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){ if(conn && conn.open) conn.send({ thm: themeId, aid: a }); }
  else doEquipTheme(themeId, a);
}

/* ===== CO-OP ROLE & ÚLOHY ===== */
function doSetCoopRole(pid, roleId, aid){
  if(!claimId(aid) || !G || !G.S || !COOP_ROLES[roleId]) return;
  if(!Array.isArray(G.S.coopRoles)) G.S.coopRoles = ['all', 'all'];
  G.S.coopRoles[pid] = roleId;
  const def = COOP_ROLES[roleId];
  const pl = G.p[pid];
  if(pl) fx(pl.x, pl.y - 48, `${t(def.label)}: ${t(def.desc)}`);
  snd('pick');
  save();
}
function cycleCoopRole(){
  if(!G || inMenu()) return;
  const cur = (G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
  const keys = Object.keys(COOP_ROLES);
  const next = keys[(keys.indexOf(cur) + 1) % keys.length];
  const def = COOP_ROLES[next];
  const a = 'cr_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ cr: next, pid: myId, aid: a });
    const me = (typeof VM !== 'undefined' && VM['p' + myId]) || G.p[myId];
    if(me) fx(me.x, me.y - 48, `${t(def.label)}: ${t(def.desc)}`);
    if(sfx.emote) sfx.emote();
  }else{
    doSetCoopRole(myId, next, a);
  }
}

function progCoopTask(taskKind, delta = 1){
  if(!G || !net || role !== 'host' || !connected()) return;
  const ct = G.S.coopTask;
  if(!ct || ct.id !== taskKind) return;
  ct.cur += delta;
  if(ct.cur >= ct.target){
    const rew = getScaledTaskReward(ct.reward, 15);
    if(typeof moneyCat === 'function') moneyCat(rew, 580, 930, 'events');
    else money(rew, 580, 930);
    if(G.S.stats) G.S.stats.coopTasks = (G.S.stats.coopTasks || 0) + 1;
    burst(580, 930);
    snd('quest', 580, 930);
    fx(580, 895, t('🤝 CO-OP ÚLOHA SPLNENÁ! +${amount}', { amount: rew }));
    ct.count = (ct.count || 0) + 1;
    const nextDef = COOP_TASK_DEFS[ct.count % COOP_TASK_DEFS.length];
    ct.id = nextDef.id;
    ct.label = nextDef.label;
    ct.cur = 0;
    ct.target = nextDef.target + Math.floor(ct.count / 4) * 2;
    ct.reward = nextDef.reward + Math.floor(ct.count / 4) * 60;
  }
}

const getOutfit = pid => OUTFITS.find(o => o.id === ((G && G.S && G.S.outfit && G.S.outfit[pid]) || 'manager')) || OUTFITS[0];
const nrooms = () => Math.min(8, 1 + done().filter(b => b[2] === 'r').length);
const sk = id => (G && G.S && G.S.pr && G.S.pr.skills && G.S.pr.skills[id]) || 0;
const prProfitMult = () => 1 + .08 * sk('eco_profit') + (sk('eco_cap') > 0 ? .25 : 0);
const playerWorkMult = () => 1 + .12 * sk('pl_fast');
const buildDiscount = () => Math.max(.4, 1 - .04 * sk('eco_build') - (typeof getWorldSynergyBonus === 'function' ? getWorldSynergyBonus(curWorldId(), 'technology-build') : 0));
const roomDiscount = () => Math.max(.4, 1 - .05 * sk('eco_rooms'));
const botSpeedMult = () => 1 + .06 * sk('bot_spd') + (sk('bot_cap') > 0 ? .15 : 0);
const botWorkMult = () => 1 + .08 * sk('bot_wrk') + (sk('bot_cap') > 0 ? .15 : 0);
const hireDiscount = () => Math.max(.3, 1 - .10 * sk('bot_hire'));
const bcost = b => Math.max(1, Math.round(b[1] * buildDiscount()));
const staffExpansionSlots = () => Math.min(3, Math.floor(Math.max(0, curBuilt()) / 6));
const STAFF_FIXED_CAPS = new Set(['rec','lif','sec','cin','lou','hel','tec','chf','mgr','med']);
const staffMax = k => STAFF[k].max + (STAFF_FIXED_CAPS.has(k) ? 0 : staffExpansionSlots())
  + (k === 'mai' && sk('bot_slots') >= 1 ? 1 : 0)
  + (k === 'bel' && sk('bot_slots') >= 2 ? 1 : 0);

const pr = () => {
  const s = G.S;
  const boostMult = (G.boost && G.boost.rem > 0 && G.boost.type === 'money') ? 2 : 1;
  const feverMult = (G.fever && G.fever.rem > 0) ? 2 : 1;
  const partyMult = (G.party && G.party.active) ? 1.5 : 1;
  const ratingMult = s.rate >= 4.5 ? 1.25 : 1.0;
  const luxCount = done().filter(b => ['pool','sauna','shw','gym','cinema','casino','skybar','heli','aquapark','massage','kids','bowling','congress','boutique','nightclub','rooftop','vipwing'].includes(b[2])).length;
  return (15 + curBuilt() * 4.5) * (1 + .16 * (s.up.prof || 0) + .07 * luxCount) * getWorld().payMult * boostMult * feverMult * partyMult * ratingMult * prProfitMult();
};
const getScaledTaskReward = (base, seconds = 12) => {
  if(!G || !G.S) return Math.max(1, Math.round(base));
  const baseValue = Math.max(1, Math.round(base));
  const incomePressure = pr();
  const pressurePart = incomePressure * seconds * (baseValue / 300);
  const reward = baseValue * 0.35 + pressurePart;
  return Math.max(baseValue, Math.round(reward));
};
const getScaledFine = (base) => {
  if(!G || !G.S) return Math.max(1, Math.round(base));
  const baseValue = Math.max(1, Math.round(base));
  return Math.max(baseValue, Math.round(Math.min(G.S.money, getScaledTaskReward(baseValue, 4))));
};
const getScaledTheftAmount = () => {
  if(!G || !G.S) return 100;
  const cashPart = Math.round(G.S.money * 0.012);
  return Math.max(250, Math.min(5000, cashPart || getScaledTaskReward(100, 3)));
};
const spd = (pid = myId) => {
  const spMult = ((G.p[pid] && G.p[pid].sprint > 0) || (pid === myId && sprintLocal.active > 0)) ? 1.65 : 1;
  const feverSpd = (G.fever && G.fever.rem > 0) ? 1.35 : 1;
  return (182 + (G.S.up.spd || 0) * 14) * (1 + (getOutfit(pid).spdBonus || 0) + .04 * sk('pl_spd') + (sk('pl_legend') > 0 ? .10 : 0)) * ((G.boost && G.boost.rem > 0 && G.boost.type === 'speed') ? 2 : 1) * spMult * feverSpd;
};
const cap = (pid = myId) => 5 + (G.S.up.cap || 0) * 2 + (has('Sklad 2 (Rozšírenie)') || has('Sklad 2 (Plážový Sklad)') || has('Zásobovací Sklad 2') ? 3 : 0) + (getOutfit(pid).capBonus || 0) + sk('pl_cap') + (sk('pl_legend') > 0 ? 3 : 0);
const magnetRadius = () => 64 + (G.S.up.mag || 0) * 20 + sk('pl_mag') * 12;

const worldRule = () => WORLD_DEFS[curWorldId()]?.rules || WORLD_DEFS[0].rules;
const attrLvl = t => { const a = getWorldState().al; return Math.min(3, Math.max(1, (a && a[t]) || 1)); };
const attrMult = t => [1, 1.6, 2.4][attrLvl(t) - 1] * ((G && G.hot && G.hot.type === t) ? 2 : 1) * ((G && G.season && G.season.types.includes(t)) ? 1.5 : 1) * ((worldRule().attr || {})[t] || 1);
const attrBuild = t => bl().find(b => b[2] === t);
const attrPad = t => { const b = attrBuild(t); return b ? [b[3] + b[5] / 2 - 42, b[4] + b[6] / 2 - 26] : null; };
const attrCost = t => { const b = attrBuild(t); return b ? Math.round(bcost(b) * 0.5 * Math.pow(2.2, attrLvl(t) - 1)) : 0; };
const ucost = r => Math.round(450 * (1 + r * .35) * getWorld().payMult * Math.pow(2.5, (curRl()[r] || 1) - 1) * roomDiscount());

const claimedActionQueue = [];
function claimId(aid){
  if(!aid) return true;
  if(claimedActionIds.has(aid)) return false;
  claimedActionIds.add(aid);
  claimedActionQueue.push(aid);
  while(claimedActionQueue.length > 600){
    const old = claimedActionQueue.shift();
    claimedActionIds.delete(old);
  }
  return true;
}
function clearClaimedIds(){
  claimedActionIds.clear();
  claimedActionQueue.length = 0;
}

function snd(n, bx, by){
  if(sfx[n]) sfx[n]();
  if(role === 'host') G.ev.push(bx !== undefined ? { n, x: bx, y: by } : n);
}
function fx(px, py, v){
  if(G.fx.length >= 28) G.fx.shift();
  if(typeof v === 'string' && typeof t === 'function') v = t(v);
  G.fx.push({ x: px, y: py, t: 0, v });
}
function money(v, px, py){
  const amt = Math.max(0, Math.round(v));
  G.S.money += amt;
  if(G.S.stats) G.S.stats.earned = (G.S.stats.earned || 0) + amt;
  fx(px, py, amt);
}

function spawnSparks(px, py, count = 10, kind = 'star'){
  if(parts.length > 110) parts.splice(0, count);
  for(let k = 0; k < count; k++){
    const ang = Math.random() * Math.PI * 2;
    const spdP = kind === 'dust' || kind === 'steam' ? (6 + Math.random() * 14) : kind === 'water' ? (12 + Math.random() * 26) : (40 + Math.random() * 140);
    parts.push({
      x: px + (kind === 'steam' || kind === 'water' ? (Math.random() - .5) * 24 : kind === 'dust' ? (Math.random() - .5) * 10 : 0), y: py,
      vx: kind === 'steam' ? (Math.random() - .5) * 12 : kind === 'dust' ? (Math.random() - .5) * 22 : Math.cos(ang) * spdP,
      vy: kind === 'steam' || kind === 'dust' ? (-12 - Math.random() * 20) : kind === 'water' ? (14 + Math.random() * 28) : (Math.sin(ang) * spdP - 65),
      t: kind === 'dust' ? (.24 + Math.random() * .16) : kind === 'confetti' ? (0.95 + Math.random() * .55) : (.55 + Math.random() * .35),
      rot: Math.random() * Math.PI * 2, vrot: kind === 'dust' ? (Math.random() - .5) * 2 : (Math.random() - .5) * 12, size: kind === 'dust' ? 2.5 + Math.random() * 3.5 : 4 + Math.random() * 4, kind,
      c: kind === 'dust' ? 'rgba(126,91,55,.46)' : kind === 'cash' ? '#22c55e' : kind === 'recycle' ? (k % 2 ? '#4ade80' : '#38bdf8') : kind === 'water' ? '#38bdf8' : kind === 'bubble' ? 'rgba(186,230,253,.95)' : kind === 'steam' ? 'rgba(255,255,255,.78)' : kind === 'star' ? (k % 2 ? '#fde047' : '#facc15') : 'hsl(' + Math.floor(Math.random() * 360) + ',92%,60%)'
    });
  }
}
function burst(bx, by){
  shake = .38; vibe([35, 30, 55]);
  const spot = bx !== undefined ? [bx, by] : buildSpot();
  spawnSparks(spot[0], spot[1], 24, 'confetti'); spawnSparks(spot[0], spot[1], 10, 'star');
}

function addGuestReview(good){
  if(!G) return;
  if(!Array.isArray(G.reviews)) G.reviews = [];
  const pool = good ? FUNNY_REVIEWS_GOOD : FUNNY_REVIEWS_BAD;
  const pickRev = pool[Math.floor(Math.random() * pool.length)];
  G.reviews.unshift({ ...pickRev, textKey: pickRev.text, id: nid++ });
  if(G.reviews.length > 10) G.reviews.length = 10;
}

function mood(g, good){
  if(typeof adjGuestSat === 'function'){
    adjGuestSat(g, 's', good ? 8 : -18);
    if(good) adjGuestSat(g, 'f', 6);
  }
  fx(g.x, g.y - 36, good ? '😊' : '😡');
  if(!good && Math.random() < 0.45) addGuestReview(false);
}

function progQuest(qId, delta = 1){
  if(!G || !Array.isArray(G.quests) || !G.quests.length) return;
  const q = G.quests[G.qi % G.quests.length];
  if(!q || q.id !== qId) return;
  q.cur += delta;
  if(q.cur >= q.target){
    const rew = getScaledTaskReward(q.reward, 12);
    if(typeof moneyCat === 'function') moneyCat(rew, G.p[0].x, G.p[0].y - 44, 'events');
    else money(rew, G.p[0].x, G.p[0].y - 44);
    fx(G.p[0].x, G.p[0].y - 64, '🎯 +' + rew);
    spawnSparks(G.p[0].x, G.p[0].y - 20, 16, 'star');
    snd('quest', G.p[0].x, G.p[0].y - 20); vibe(45);
    q.doneCount = (q.doneCount || 0) + 1; q.cur = 0; q.target += (q.step || 1); q.reward += (q.inc || 40);
    G.qi = (G.qi + 1) % G.quests.length;

    G.S.questStreak = (G.S.questStreak || 0) + 1;
    if(G.S.questStreak % 5 === 0){
      const chestCash = getScaledTaskReward(250, 18);
      if(typeof moneyCat === 'function') moneyCat(chestCash, G.p[0].x, G.p[0].y - 82, 'events');
      else money(chestCash, G.p[0].x, G.p[0].y - 82);
      G.S.pr.pts += 1; G.S.pr.total += 1;
      burst(G.p[0].x, G.p[0].y - 30);
      snd('boost', G.p[0].x, G.p[0].y - 30);
      fx(G.p[0].x, G.p[0].y - 102, t('🎁 SÉRIA 5 ÚLOH! +${amount} & +1 🌟', { amount: chestCash }));
    }
  }
}

function updateQuestUI(){
  if(inMenu() || !G || !Array.isArray(G.quests) || !G.quests.length) return;
  const q = G.quests[G.qi % G.quests.length];
  const isFirst = (!q.doneCount && q.cur === 0 && q.firstLabel);
  const streak = (G.S && G.S.questStreak) ? (G.S.questStreak % 5) : 0;
  const str = t('🎯 {quest}: {current}/{target} (+${reward}) · 🔥{streak}/5', {
    quest: t(isFirst ? q.firstLabel : q.label), current: Math.min(q.cur, q.target),
    target: q.target, reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(q.reward, 12) : q.reward, streak
  });
  if(str !== lastQuestStr){ lastQuestStr = str; $('quest').textContent = str; }
}

function updateTopBarsVisibility(){
  const activeGame = !inMenu() && !!G;
  document.body.classList.toggle('game-active', activeGame);
  document.body.classList.toggle('has-net', activeGame && !!net);
  if(!activeGame) document.body.classList.remove('has-chapter','has-coop-task','has-boost','has-bus','has-vip','has-rush','has-fever','has-party','has-hygiene','has-event','has-alert','up-open','emote-open');
  else updateQuestUI();
}

function resetWorldEntities(wId = curWorldId()){
  syncWorldLayoutGlobals(wId);
  G.rooms = ROOMX.map(() => ({ st: 0, t: 0, m: 15, cash: 0, dirtyLinen: false }));
  G.wcStalls = makeWcStalls();
  G.showers = makeShowers(wId); G.gym = makeGymMachines(wId);
  G.pool = makePoolSpots(wId); G.sauna = makeSaunaSpots(wId);
  G.cinema = makeCinemaSpots(wId); G.casino = makeCasinoSpots(wId); G.skybar = makeSkybarSpots(wId);
  G.heli = makeHeliSpots(wId);
  G.aquapark = makeAquaparkSpots(); G.massage = makeMassageSpots(); G.kids = makeKidsSpots();
  G.bowling = makeBowlingSpots(); G.congress = makeCongressSpots(); G.boutique = makeBoutiqueSpots();
  G.nightclub = makeNightclubSpots(); G.rooftop = makeRooftopSpots(); G.vipwing = makeVipWingSpots();
  G.parking = makeParkingSpots(); G.garden = makeGardenSpots();
  G.tables = TABLES.map(t => ({ ...t }));
  G.laundry = { dirty: 0, timer: 0, clean: 4 };
  G.luggage = [];
  G.trash = []; G.recycler = { cash: 0, vib: 0, totalBins: 0 };
  G.gs = []; G.q = []; G.wq = []; G.sq = []; G.th = null; G.desk = 0; G.tipsJar = 0;
  G.bus = { active: false, x: -180, y: 1320, state: 'idle', timer: 195, waitT: 0, batchId: 0, total: 0, served: 0, rewardGiven: false };
  G.vip = { active: false, timer: 150, rem: 0, max: 42 };
  G.rush = { active: false, timer: 120, rem: 0, goals: null };
  G.party = { active: false, timer: 165, rem: 0 };
  G.hygiene = { active: false, timer: 140, rem: 0, streak: 0 };
  G.dynEv = { timer: 55, active: null, weather: 0, history: 0 };
  G.fever = { rem: 0, streak: 0, streakT: 0 };
  (G.npc || []).forEach(n => {
    const [sx, sy] = npcHome(n.k, n.i || 0);
    n.x = sx; n.y = sy; n.t = 0;
    n.carry = 0; n.towels = 0; n.trash = 0;
    n.bagRoom = -1; n.bagReward = 0;
    n.inZone = ''; n.wps = []; n.navKey = ''; n.actIcon = '';
    n.chkX = sx; n.chkY = sy; n.chkT = 0;
  });
  G.p[0] = mk(520, 1020);
  G.p[1] = mk(640, 1020);
}

function doSelectWorld(wId, aid){
  if(!claimId(aid)) return;
  if(!G || !WORLDS[wId]) return;
  if(!G.S.unlockedWorlds[wId]) return;
  if(G.S.worldId === wId) return;
  getWorldState(G.S.worldId).stars = G.S.rate;
  G.S.worldId = wId;
  syncWorldLayoutGlobals(wId);
  clearVisualCache();
  const ws = getWorldState(wId), passiveEarnings = Math.floor(ws.bank || 0);
  G.S.rate = cl(Number(ws.stars) || 3, 1, 5);
  ws.lastManagedAt = Date.now();
  ws.bank = 0;
  resetWorldEntities(wId);
  snd('build', 580, 900); burst(580, 900);
  if(passiveEarnings > 0){
    if(typeof moneyCat === 'function') moneyCat(passiveEarnings, 580, 930, 'events');
    else money(passiveEarnings, 580, 930);
    fx(580, 895, t('🏦 Zisk z rezortu +${amount}', { amount: passiveEarnings }));
  }
  save(); renderWorldModal();
}

const prestigeReady = () => !!G && curBuilt() >= bl().length;
function prestigeGain(){
  const S = G.S, runEarned = Math.max(0, ((S.stats && S.stats.earned) || 0) - (S.pr.runStart || 0));
  return 3 + Math.floor(Math.sqrt(runEarned / 8000)) + 3 * curWorldId();
}

function doPrestige(aid){
  if(!claimId(aid)) return;
  if(!G || !prestigeReady()) return;
  const S = G.S, wId = curWorldId(), gain = prestigeGain();
  const next = Math.min(wId + 1, WORLDS.length - 1);
  S.pr.pts += gain; S.pr.total += gain; S.pr.count++;
  const completedWorld = getWorldState(wId);
  completedWorld.chaptersClosed = (completedWorld.chaptersClosed || 0) + 1;
  S.pr.skills.eco_network = Math.min(6, (S.pr.skills.eco_network || 0) + 1);
  S.unlockedWorlds[next] = 1; S.worldId = next;
  syncWorldLayoutGlobals(next);
  const nw = getWorldState(next);
  nw.lastManagedAt = Date.now();
  S.money = 400 + 1500 * sk('eco_start');
  S.wp = 10; S.towels = 10;
  S.staff = makeDefaultStaff(); S.bu = makeDefaultBu();
  S.staffMeta = {};
  const ss = sk('bot_start');
  if(ss >= 1) S.staff.rec = 1;
  if(ss >= 2) S.staff.mai = 1;
  if(ss >= 3) S.staff.bel = 1;
  S.pr.runStart = (S.stats && S.stats.earned) || 0;
  clearVisualCache(); markBgDirty();
  npcSync();
  resetWorldEntities(next);
  snd('build', 580, 900); burst(580, 900);
  fx(580, 880, t('🌟 PRESTIGE! +{amount} bodov', { amount: gain }));
  save(); renderWorldModal(); renderUpgradesList();
}

function prestige(){
  if(role === 'guest') return false;
  return doPrestige();
}

function skillAvailable(sd){
  const S = G.S, lvl = sk(sd.id);
  if(lvl >= sd.max) return { ok: false, why: 'MAX' };
  if(sd.req && sk(sd.req.id) < sd.req.lvl) return { ok: false, why: `Vyžaduje: ${PRESTIGE_SKILL_MAP[sd.req.id].name} ${sd.req.lvl}` };
  if(sd.capstone){
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === sd.branch && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    if(sum < 8) return { ok: false, why: `Vyžaduje 8 úrovní vo vetve (máš ${sum})` };
  }
  if(S.pr.pts < sd.cost[lvl]) return { ok: false, why: 'Málo bodov', canBuy: false, cost: sd.cost[lvl] };
  return { ok: true, cost: sd.cost[lvl] };
}

function doSkill(id, aid){
  if(!claimId(aid)) return;
  if(!G || !Object.prototype.hasOwnProperty.call(PRESTIGE_SKILL_MAP, id)) return;
  const sd = PRESTIGE_SKILL_MAP[id], av = skillAvailable(sd);
  if(!av.ok) return;
  G.S.pr.pts -= av.cost; G.S.pr.skills[id] = sk(id) + 1;
  snd('build'); npcSync(); save(); renderPrestigeModal(); renderUpgradesList();
}

function skill(id){
  if(role === 'guest'){ if(conn && conn.open) conn.send({ ps: id, aid: 'g_' + sessionTag + '_' + myId + '_' + (++gseq) }); }
  else doSkill(id);
}

function doEquipOrBuyOutfit(oid, pid, aid){
  if(!claimId(aid)) return;
  const out = OUTFITS.find(o => o.id === oid);
  if(!G || !out) return;
  if(!G.S.ownedOutfits.includes(oid)){
    if(out.costType === 'money'){ if(G.S.money < out.cost) return; G.S.money -= out.cost; }
    else if(out.costType === 'stars'){ if(G.S.rate < out.cost) return; }
    else if(out.costType === 'ach'){ if(!(G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[out.cost])) return; }
    G.S.ownedOutfits.push(oid);
  }
  G.S.outfit[pid] = oid; snd('pick'); save(); renderWardrobeModal();
}

function npcHome(k, i){
  const base = {
    wai: [785, 855], rec: [690, 845], bel: [485, 955], lif: [355, 955],
    mai: [580, 995], sec: [580, 995], cin: [1125, 320], lou: [1125, 775], hel: [1125, 1015],
    tec: [465, 845], chf: [960, 765], atr: [1660, 1122], mgr: [645, 905], med: [535, 955]
  }[k] || [580, 995];
  return [base[0] + (i || 0) * 24, base[1] + ((i || 0) % 2) * 12];
}

function npcSync(){
  if(!G.S.staff) G.S.staff = makeDefaultStaff();
  const st = G.S.staff, next = [];
  STAFF_KINDS.forEach(k => {
    const want = Math.min(st[k] || 0, staffMax(k));
    const have = G.npc.filter(n => n.k === k).sort((p, q) => (p.i || 0) - (q.i || 0));
    for(let i = 0; i < want; i++){
      let n = have[i];
      if(!n){
        const [sx, sy] = npcHome(k, i);
        n = {
          k, i, x: sx, y: sy, t: 0, carry: 0, towels: 0, trash: 0, bagRoom: -1, bagReward: 0,
          appearance: {
            palette: ['#0284c7','#ec4899','#10b981','#f59e0b','#7c3aed','#14b8a6'][Math.floor(Math.random() * 6)],
            style: Math.floor(Math.random() * 4)
          },
          inZone: '', wps: [], navKey: '', actIcon: '', chkX: sx, chkY: sy, chkT: 0
        };
      }
      n.i = i;
      getStaffMeta(k, i);
      next.push(n);
    }
  });
  if(next.length !== G.npc.length || next.some((n, idx) => n !== G.npc[idx])) G.npc = next;
}

const cost = k => Math.round(UPS[k].base * Math.pow(1.82, G.S.up[k] || 0));
function doBuy(k, actionId){
  if(!claimId(actionId)) return;
  const S = G.S;
  if(UPS[k] && (S.up[k] || 0) < UPS[k].max && S.money >= cost(k)){
    recordInvestment(cost(k)); S.money -= cost(k); S.up[k] = (S.up[k] || 0) + 1;
    snd('build'); renderUpgradesList();
  }
}
function buy(k){
  if(role === 'guest'){ if(conn && conn.open) conn.send({ b: k, aid: 'g_' + sessionTag + '_' + myId + '_' + (++gseq) }); }
  else doBuy(k);
}

const hireCost = k => Math.round(STAFF[k].base * Math.pow(2, (G.S.staff && G.S.staff[k]) || 0) * hireDiscount());
function doHire(k, aid){
  if(!claimId(aid)) return;
  const S = G.S, def = Object.prototype.hasOwnProperty.call(STAFF, k) ? STAFF[k] : null;
  if(!def) return;
  if(def.reqT && !hasT(def.reqT)) return;
  if(!S.staff) S.staff = makeDefaultStaff();
  if((S.staff[k] || 0) >= staffMax(k) || S.money < hireCost(k)) return;
  recordInvestment(hireCost(k)); S.money -= hireCost(k); S.staff[k] = (S.staff[k] || 0) + 1;
  snd('build'); npcSync(); renderUpgradesList();
}
function hire(k){
  if(role === 'guest'){ if(conn && conn.open) conn.send({ h: k, aid: 'g_' + sessionTag + '_' + myId + '_' + (++gseq) }); }
  else doHire(k);
}

const botUpCost = (k, t) => Math.round(STAFF[k].base * 0.9 * BOT_UP[t].m * Math.pow(1.85, (G.S.bu && G.S.bu[k] && G.S.bu[k][t]) || 0));
function doBotUp(k, t, aid){
  if(!claimId(aid)) return;
  const S = G.S, has = Object.prototype.hasOwnProperty;
  if(!has.call(STAFF, k) || !has.call(BOT_UP, t)) return;
  if(!((S.staff && S.staff[k]) > 0)) return;
  if(!S.bu) S.bu = makeDefaultBu();
  const lvl = (S.bu[k] && S.bu[k][t]) || 0;
  if(lvl >= BOT_UP[t].max || S.money < botUpCost(k, t)) return;
  recordInvestment(botUpCost(k, t)); S.money -= botUpCost(k, t); S.bu[k][t] = lvl + 1;
  snd('build'); renderUpgradesList();
}
function botUp(k, t){
  if(role === 'guest'){ if(conn && conn.open) conn.send({ bu: [k, t], aid: 'g_' + sessionTag + '_' + myId + '_' + (++gseq) }); }
  else doBotUp(k, t);
}

function doClearInv(pid, aid){
  if(!claimId(aid) || !G) return;
  const p = G.p[pid]; if(!p) return;
  const n = (p.st || 0) + (p.towels || 0) + (p.food || 0) + (p.trash || 0);
  p.st = 0; p.towels = 0; p.food = 0; p.trash = 0; p.kitT = 0;
  if(n > 0){ fx(p.x, p.y - 40, '🗑️ Inventár vyprázdnený'); snd('pick'); }
}
function clearInv(){
  if(!G || inMenu()) return;
  if(role === 'guest'){ if(conn && conn.open) conn.send({ ci: 1, aid: 'g_' + sessionTag + '_' + myId + '_' + (++gseq) }); }
  else doClearInv(myId);
}