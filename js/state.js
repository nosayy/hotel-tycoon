function makeDefaultWorldsState(){ return [0,1,2,3].map(() => ({ built: 0, paid: 0, rl: [1,1,1,1,1,1,1,1], rp: [0,0,0,0,0,0,0,0], bank: 0 })); }
function makeShowers(){ return [0,1,2].map(i => ({ id: i, x: 295 + i * 60, y: 745, st: 0, t: 0, cash: 0, guestId: null })); }
function makeGymMachines(){ return [{ id: 0, type: 'treadmill', x: 305, y: 1045, st: 0, t: 0, cash: 0, guestId: null }, { id: 1, type: 'weights', x: 405, y: 1045, st: 0, t: 0, cash: 0, guestId: null }]; }
function makePoolSpots(){ return [0,1].map(i => ({ id: i, x: 260 + i * 130, y: 185, st: 0, t: 0, cash: 0, guestId: null })); }
function makeSaunaSpots(){ return [0,1].map(i => ({ id: i, x: 770 + i * 130, y: 185, st: 0, t: 0, cash: 0, guestId: null })); }
function makeWcStalls(){ return WC_STALLS.map(s => ({ ...s })); }
function mk(a, b){ return { x: a, y: b, st: 0, towels: 0, food: 0, trash: 0, bagRoom: -1, bagReward: 0, z: '', pr: 0, ph: 0, mv: 0, j: [0, 0], warn: '', warnT: 0, sprint: 0 }; }
function makeQuests(){ return QUEST_DEFS.map(q => ({ id: q.id, firstLabel: q.firstLabel, label: q.label, cur: 0, target: q.firstTarget, reward: q.reward, inc: q.inc, step: q.step, doneCount: 0 })); }
function makeDefaultStats(){ return { guests: 0, earned: 0, cleaned: 0, recycled: 0, thieves: 0, bags: 0 }; }

function fresh(){
  return {
    S: {
      money: 0, rate: 3, wp: 10, towels: 10, worldId: 0, unlockedWorlds: [1,0,0,0],
      worlds: makeDefaultWorldsState(), outfit: ['manager','manager'], ownedOutfits: ['manager'],
      up: { spd: 0, cap: 0, prof: 0, mag: 0, rec: 0, mai: 0, bel: 0, wai: 0, sec: 0 },
      stats: makeDefaultStats()
    },
    p: [mk(520, 1020), mk(640, 1020)],
    rooms: ROOMX.map(() => ({ st: 0, t: 0, m: 15, cash: 0, dirtyLinen: false })),
    wcStalls: makeWcStalls(),
    showers: makeShowers(), gym: makeGymMachines(),
    pool: makePoolSpots(), sauna: makeSaunaSpots(),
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
    rush: { active: false, timer: 120, rem: 0 },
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

function readSaved(isCoop = false){
  try{
    const key = isCoop ? 'mph_ult_1160_coop' : 'mph_ult_1160';
    const raw = JSON.parse(localStorage.getItem(key));
    return (raw && raw.S) ? raw : null;
  }catch(_){ return null; }
}
function refreshSaveButton(){ sv = readSaved(false); $('bc').style.display = sv ? 'block' : 'none'; }

function save(){
  if(!G || (role !== 'solo' && role !== 'host')) return;
  try{
    const key = role === 'host' ? 'mph_ult_1160_coop' : 'mph_ult_1160';
    localStorage.setItem(key, JSON.stringify({ S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }));
    if(role === 'solo') refreshSaveButton();
  }catch(_){}
}

function loadSavedDataIntoG(savedObj){
  if(!savedObj) return;
  merge(G.S, savedObj.S);
  if(Array.isArray(savedObj.quests)){
    savedObj.quests.forEach(sq => {
      const tgt = G.quests.find(gq => gq.id === sq.id);
      if(tgt) merge(tgt, sq);
    });
  }
  if(Array.isArray(savedObj.reviews) && savedObj.reviews.length) G.reviews = savedObj.reviews.slice(0, 10);
  if(typeof savedObj.qi === 'number' && isFinite(savedObj.qi)) G.qi = Math.max(0, Math.floor(savedObj.qi)) % G.quests.length;
  const S = G.S;
  S.rate = cl(S.rate, 1, 5); S.worldId = cl(Math.round(S.worldId || 0), 0, WORLDS.length - 1);
  if(!Array.isArray(S.unlockedWorlds) || S.unlockedWorlds.length !== 4) S.unlockedWorlds = [1,0,0,0];
  S.unlockedWorlds[0] = 1;
  if(!Array.isArray(S.worlds) || S.worlds.length !== 4) S.worlds = makeDefaultWorldsState();
  S.worlds.forEach((ws, idx) => {
    ws.built = cl(Math.round(ws.built || 0), 0, WORLD_BUILDS[idx].length);
    ws.paid = Math.max(0, +ws.paid || 0); ws.bank = Math.max(0, +ws.bank || 0);
    if(!Array.isArray(ws.rl) || ws.rl.length !== 8) ws.rl = [1,1,1,1,1,1,1,1];
    ws.rl = ws.rl.map(v => cl(Math.round(v), 1, 3));
    if(!Array.isArray(ws.rp) || ws.rp.length !== 8) ws.rp = [0,0,0,0,0,0,0,0];
  });
  if(!Array.isArray(S.outfit) || S.outfit.length < 2) S.outfit = ['manager', 'manager'];
  if(!Array.isArray(S.ownedOutfits) || !S.ownedOutfits.length) S.ownedOutfits = ['manager'];
  if(!S.stats) S.stats = makeDefaultStats();
  if(S.up.bel === undefined) S.up.bel = 0;
}

const getOutfit = pid => OUTFITS.find(o => o.id === ((G && G.S && G.S.outfit && G.S.outfit[pid]) || 'manager')) || OUTFITS[0];
const nrooms = () => Math.min(8, 1 + done().filter(b => b[2] === 'r').length);
const pr = () => {
  const s = G.S;
  const boostMult = (G.boost && G.boost.rem > 0 && G.boost.type === 'money') ? 2 : 1;
  const feverMult = (G.fever && G.fever.rem > 0) ? 2 : 1;
  const prestigeMult = s.rate >= 4.5 ? 1.25 : 1.0;
  return (15 + curBuilt() * 4.5) * (1 + .16 * (s.up.prof || 0) + .09 * done().filter(b => b[2] === 'pool' || b[2] === 'sauna' || b[2] === 'shw' || b[2] === 'gym').length) * getWorld().payMult * boostMult * feverMult * prestigeMult;
};
const spd = (pid = myId) => {
  const spMult = ((G.p[pid] && G.p[pid].sprint > 0) || (pid === myId && sprintLocal.active > 0)) ? 1.65 : 1;
  const feverSpd = (G.fever && G.fever.rem > 0) ? 1.35 : 1;
  return (182 + (G.S.up.spd || 0) * 14) * (1 + (getOutfit(pid).spdBonus || 0)) * ((G.boost && G.boost.rem > 0 && G.boost.type === 'speed') ? 2 : 1) * spMult * feverSpd;
};
const cap = (pid = myId) => 5 + (G.S.up.cap || 0) * 2 + (has('Sklad 2 (Rozšírenie)') ? 3 : 0) + (getOutfit(pid).capBonus || 0);
const magnetRadius = () => 64 + (G.S.up.mag || 0) * 20;
const ucost = r => Math.round(450 * (1 + r * .35) * getWorld().payMult * Math.pow(2.5, (curRl()[r] || 1) - 1));

function claimId(aid){
  if(!aid) return true;
  if(claimedActionIds.has(aid)) return false;
  if(claimedActionIds.size > 500) claimedActionIds.clear();
  claimedActionIds.add(aid);
  return true;
}

function snd(n, bx, by){
  if(sfx[n]) sfx[n]();
  if(role === 'host') G.ev.push(bx !== undefined ? { n, x: bx, y: by } : n);
}
function fx(px, py, v){
  if(G.fx.length >= 28) G.fx.shift();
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
    const spdP = kind === 'steam' ? (8 + Math.random() * 18) : kind === 'water' ? (12 + Math.random() * 26) : (40 + Math.random() * 140);
    parts.push({
      x: px + (kind === 'steam' || kind === 'water' ? (Math.random() - .5) * 24 : 0), y: py,
      vx: kind === 'steam' ? (Math.random() - .5) * 12 : Math.cos(ang) * spdP,
      vy: kind === 'steam' ? (-22 - Math.random() * 20) : kind === 'water' ? (14 + Math.random() * 28) : (Math.sin(ang) * spdP - 65),
      t: kind === 'confetti' ? (0.95 + Math.random() * .55) : (.55 + Math.random() * .35),
      rot: Math.random() * Math.PI * 2, vrot: (Math.random() - .5) * 12, size: 4 + Math.random() * 4, kind,
      c: kind === 'cash' ? '#22c55e' : kind === 'recycle' ? (k % 2 ? '#4ade80' : '#38bdf8') : kind === 'water' ? '#38bdf8' : kind === 'bubble' ? 'rgba(186,230,253,.95)' : kind === 'steam' ? 'rgba(255,255,255,.78)' : kind === 'star' ? (k % 2 ? '#fde047' : '#facc15')