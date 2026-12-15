/* =========================================================
   ETAPA 1 + VÝCHODNÉ KRÍDLO + BUBLINY PRIANÍ HOSTÍ
   ========================================================= */

function pickGuestType(rich, isBus, isVip){
  if(isVip) return 'millionaire';
  if(isBus){
    const r = Math.random();
    return r < 0.48 ? 'tourist' : r < 0.85 ? 'family' : 'athlete';
  }
  if(rich){
    const r = Math.random();
    return r < 0.50 ? 'millionaire' : r < 0.85 ? 'business' : 'family';
  }
  const rate = (G && G.S) ? G.S.rate : 3.0;
  const built = (typeof curBuilt === 'function') ? curBuilt() : 0;
  const weights = [
    ['tourist', 34],
    ['family', 20 + (built >= 3 ? 4 : 0)],
    ['athlete', 18],
    ['business', 14 + (rate >= 3.8 ? 8 : 0)],
    ['millionaire', rate >= 4.1 ? 10 : rate >= 3.4 ? 5 : 2],
    ['grumpy', rate < 2.7 ? 16 : rate >= 4.2 ? 5 : 9]
  ];
  const total = weights.reduce((a, w) => a + w[1], 0);
  let roll = Math.random() * total;
  for(let i = 0; i < weights.length; i++){
    roll -= weights[i][1];
    if(roll <= 0) return weights[i][0];
  }
  return 'tourist';
}

function createGuestProfile(opts = {}){
  const rich = !!opts.rich, isBus = !!opts.isBus, isVip = !!opts.isVip;
  const S = G && G.S ? G.S : null;
  let typeKey = '';
  let name = '';
  let isRet = false;
  let visits = 1;

  if(!isBus && !isVip && S && Array.isArray(S.returning) && S.returning.length > 0){
    const retChance = S.rate >= 4.2 ? 0.28 : 0.18;
    if(Math.random() < retChance){
      const picked = S.returning[Math.floor(Math.random() * S.returning.length)];
      if(picked && GUEST_TYPES[picked.type]){
        typeKey = picked.type;
        name = picked.name || GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)];
        isRet = true;
        visits = Math.min(99, (picked.visits || 1) + 1);
      }
    }
  }

  if(!typeKey) typeKey = pickGuestType(rich, isBus, isVip);
  if(!name) name = GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)];

  const def = GUEST_TYPES[typeKey] || GUEST_TYPES.tourist;
  const trashCnt = (G && Array.isArray(G.trash)) ? G.trash.length : 0;
  const built = (typeof curBuilt === 'function') ? curBuilt() : 0;
  const prefsAvail = def.prefs.filter(p => p === 'wc' || (p === 'shower' ? hasT('shw') : hasT(p))).length;

  const cleanStart = cl(86 - Math.max(0, trashCnt - 1) * 6, 52, 95);
  const funStart = cl(64 + prefsAvail * 7 + (built === 0 ? 10 : 0), 55, 92);
  const priceMod = (typeof getPriceSatMod === 'function') ? getPriceSatMod('roomStd') : 0;
  const charmBonus = (typeof sk === 'function' ? sk('pl_charm') : 0) * 4;
  const baseBudget = rich ? Math.max(1.75, def.budget) : def.budget;
  const appearance = {
    palette: ['#0ea5e9','#10b981','#f59e0b','#ef4444','#a855f7','#ec4899','#14b8a6','#64748b'][Math.floor(Math.random() * 8)],
    hair: ['#1e293b','#78350f','#fef3c7','#475569','#7c2d12','#111827'][Math.floor(Math.random() * 6)],
    skin: ['#fed7aa','#f1b98a','#d58b65','#b96f43','#87533a','#603827'][Math.floor(Math.random() * 6)],
    style: Math.floor(Math.random() * 4)
  };

  return {
    t: typeKey,
    nm: name,
    appearance,
    b: +(baseBudget * (isRet ? 1.18 : 1)).toFixed(2),
    pat: def.patience + (isRet ? 6 : 0),
    stay: def.stay,
    pick: def.pick,
    ret: isRet,
    vis: visits,
    sat: {
      c: cleanStart,
      k: cl(74 + charmBonus, 50, 100),
      s: cl(84 + charmBonus, 50, 100),
      f: funStart,
      p: cl(82 + priceMod, 40, 98)
    }
  };
}

function ensureGuestProfile(g){
  if(!g) return null;
  if(!g.prof || typeof g.prof !== 'object' || !GUEST_TYPES[g.prof.t]){
    g.prof = createGuestProfile({ rich: !!g.rich, isBus: !!g.bus, isVip: !!g.vip });
    return g.prof;
  }
  const def = GUEST_TYPES[g.prof.t];
  if(!g.prof.nm) g.prof.nm = GUEST_NAMES[0];
  if(!g.prof.appearance || typeof g.prof.appearance !== 'object'){
    g.prof.appearance = { palette: '#64748b', hair: '#1e293b', skin: '#fed7aa', style: 0 };
  }
  if(!isFinite(g.prof.b) || g.prof.b <= 0) g.prof.b = def.budget;
  if(!isFinite(g.prof.pat) || g.prof.pat <= 0) g.prof.pat = def.patience;
  if(!isFinite(g.prof.stay) || g.prof.stay <= 0) g.prof.stay = def.stay;
  if(!isFinite(g.prof.pick) || g.prof.pick <= 0) g.prof.pick = def.pick;
  if(!g.prof.sat || typeof g.prof.sat !== 'object'){
    g.prof.sat = { c: 80, k: 74, s: 82, f: 72, p: 82 };
  }
  ['c', 'k', 's', 'f', 'p'].forEach(k => {
    const v = Number(g.prof.sat[k]);
    g.prof.sat[k] = isFinite(v) ? cl(v, 0, 100) : 75;
  });
  return g.prof;
}

function getGuestTypeDef(g){
  const prof = ensureGuestProfile(g);
  return GUEST_TYPES[prof.t] || GUEST_TYPES.tourist;
}

function adjGuestSat(g, key, delta){
  const prof = ensureGuestProfile(g);
  if(!prof || !prof.sat || !(key in prof.sat)) return;
  const scaled = delta < 0 ? delta * (prof.pick || 1) : delta;
  prof.sat[key] = cl(Math.round(prof.sat[key] + scaled), 0, 100);
}

function applyServicePriceSatisfaction(g, key){
  if(!g || typeof getPriceSatMod !== 'function') return;
  const mod = getPriceSatMod(key);
  if(mod) adjGuestSat(g, 'p', mod);
}

function getGuestSatAvg(g){
  const prof = ensureGuestProfile(g);
  const s = prof.sat;
  return (s.c + s.k + s.s + s.f + s.p) / 5;
}

function getGuestPatienceLimit(g){
  const prof = ensureGuestProfile(g);
  const starterGrace = (typeof curBuilt === 'function' && curBuilt() < 2) ? 14 : 0;
  const standardLimit = (prof.pat || 30) + starterGrace;
  // Wedding guests hold their place until the event has enough time to finish.
  return g && g.wedBatch ? Math.max(standardLimit, 360) : standardLimit;
}

function getGuestPayMult(g, roomIdx = -1){
  const prof = ensureGuestProfile(g);
  const base = g.rich ? Math.max(1.75, prof.b || 1.75) : (prof.b || 1);
  const avg = getGuestSatAvg(g);
  const satBonus = avg >= 82 ? 1.15 : avg < 50 ? 0.85 : 1.0;
  const isVipSuite = (roomIdx === 3 || roomIdx === 7);
  const priceMult = (typeof getPricePayMult === 'function')
    ? getPricePayMult(isVipSuite ? 'roomVip' : 'roomStd') : 1;
  return base * satBonus * priceMult;
}

function applyCheckinSatisfaction(g, roomIdx){
  const prof = ensureGuestProfile(g);
  if(g.wt < 10) adjGuestSat(g, 's', 12);
  else if(g.wt > 18) adjGuestSat(g, 's', -12);

  const rl = curRl();
  const lvl = rl[roomIdx] || 1;
  const isVipSuite = (roomIdx === 3 || roomIdx === 7);
  let comf = 66 + (lvl - 1) * 13 + (isVipSuite ? 15 : 0);
  if((prof.t === 'business' || prof.t === 'millionaire') && lvl === 1 && !isVipSuite) comf -= 7;
  prof.sat.k = cl(comf, 0, 100);

  if(typeof getPriceSatMod === 'function'){
    prof.sat.p = cl(82 + getPriceSatMod(isVipSuite ? 'roomVip' : 'roomStd'), 35, 100);
  }

  if(G && Array.isArray(G.trash) && G.trash.length >= 3) adjGuestSat(g, 'c', -8);
  if(G && Array.isArray(G.wcStalls) && G.wcStalls.every(s => s.dirty)) adjGuestSat(g, 'c', -10);
  if(typeof isFireActive === 'function' && isFireActive()) adjGuestSat(g, 'c', -12);
  if(prof.ret){
    fx(g.x, g.y - 44, t('🔄 Stály hosť {name}!', { name: prof.nm }));
  }else if(isVipSuite && (prof.t === 'millionaire' || prof.t === 'business')){
    fx(g.x, g.y - 44, '✨ VIP komfort!');
  }
}

/* Guest decision model: choose activities that address current needs while avoiding repetitive behavior. */
function getGuestActivityNeedMult(g, typeKey){
  const prof = ensureGuestProfile(g);
  const sat = prof && prof.sat ? prof.sat : { c: 75, k: 75, s: 75, f: 75, p: 75 };
  const cleanActivities = ['wc', 'shower'];
  const comfortActivities = ['rest', 'sauna', 'massage', 'garden', 'pool', 'aquapark'];
  const funActivities = ['heli', 'skybar', 'casino', 'cinema', 'gym', 'aquapark', 'garden', 'massage', 'kids', 'bowling', 'congress', 'boutique', 'nightclub', 'rooftop', 'vipwing'];
  let mult = 1;
  if(cleanActivities.includes(typeKey)) mult *= 1 + cl((72 - sat.c) / 55, 0, 0.9);
  if(comfortActivities.includes(typeKey)) mult *= 1 + cl((70 - sat.k) / 60, 0, 0.75);
  if(funActivities.includes(typeKey)) mult *= 1 + cl((72 - sat.f) / 55, 0, 0.85);
  const history = g && g.activityHistory && Number(g.activityHistory[typeKey]) || 0;
  mult *= Math.max(0.55, 1 - history * 0.12);
  if(g && g.lastActivity === typeKey) mult *= 0.72;
  return cl(mult, 0.4, 2.4);
}

/* Výber ďalšej aktivity vrátane VŠETKÝCH nových budov Východného krídla */
function pickNextActivityForGuest(g){
  const def = getGuestTypeDef(g);
  const prefs = def.prefs || [];
  const opts = [];
  let prefMatched = 0;
  const pwrOut = (typeof isPowerOut === 'function' && isPowerOut());
  const wtrOut = (typeof isWaterOut === 'function' && isWaterOut());
  const storm = (typeof isStormActive === 'function' && isStormActive());

  const pushOpt = (typeKey, baseWeight, fn) => {
    const isPref = prefs.includes(typeKey);
    if(isPref) prefMatched++;
    let w = baseWeight * (isPref ? 3.5 : 1.0) * ((G.hot && G.hot.type === typeKey) ? 2.5 : 1) * ((G.season && G.season.types.includes(typeKey)) ? 1.6 : 1) * ((typeKey === 'cinema' && g.prof && filmLikes(g.prof.t)) ? 1.8 : 1);
    if(['rest', 'cinema', 'sauna', 'pool', 'shower'].includes(typeKey) && typeof getPriceDemandMult === 'function'){
      w *= getPriceDemandMult(typeKey);
    }
    if(storm){
      if(typeKey === 'pool' || typeKey === 'aquapark') w *= 0.3;
      else if(['cinema', 'casino', 'rest', 'sauna', 'skybar', 'bowling', 'nightclub', 'kids', 'massage'].includes(typeKey)) w *= 1.7;
    }
    w *= getGuestActivityNeedMult(g, typeKey);
    fn.w = w;
    fn.activityType = typeKey;
    opts.push(fn);
  };

  /* Pôvodné atrakcie */
  if(hasT('heli')){ const s = G.heli.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('heli', 3, () => { g.mode = 'heli'; g.heliIdx = s.id; s.guestId = g.id; g.wantIcon = '🚁'; }); }
  if(hasT('skybar')){ const s = G.skybar.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('skybar', 2.5, () => { g.mode = 'skybar'; g.skybarIdx = s.id; s.guestId = g.id; g.wantIcon = '🍸'; }); }
  if(hasT('casino') && !pwrOut){ const s = G.casino.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('casino', 2.5, () => { g.mode = 'casino'; g.casinoIdx = s.id; s.guestId = g.id; g.wantIcon = '🎰'; }); }
  if(hasT('cinema') && !pwrOut){ const s = G.cinema.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('cinema', 2, () => { g.mode = 'cinema'; g.cinemaIdx = s.id; s.guestId = g.id; g.wantIcon = '🍿'; }); }
  if(hasT('sauna') && !pwrOut){ const s = G.sauna.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('sauna', 1.5, () => { g.mode = 'sauna'; g.saunaIdx = s.id; s.guestId = g.id; g.wantIcon = '🧖'; }); }
  if(hasT('pool')){ const s = G.pool.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('pool', 1.5, () => { g.mode = 'pool'; g.poolIdx = s.id; s.guestId = g.id; g.wantIcon = '🏊'; }); }
  if(hasT('shw') && !wtrOut){ const s = G.showers.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('shower', 1, () => { g.mode = 'shower'; g.showerIdx = s.id; s.guestId = g.id; g.wantIcon = '🚿'; }); }
  if(hasT('rest')){ const s = (G.tables || []).find(t => !t.guestId && !t.dirty && !t.dish && t.cash <= 0); if(s) pushOpt('rest', 1.5, () => { g.mode = 'eat'; s.guestId = g.id; s.dish = true; s.eatT = 0; s.waitEatT = 0; g.wantIcon = '🍽️'; }); }
  if(hasT('gym')){ const s = G.gym.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('gym', 1.2, () => { g.mode = 'gym'; g.gymIdx = s.id; s.guestId = g.id; g.wantIcon = '💪'; }); }

  /* Nové budovy Východného krídla */
  if(hasT('aquapark')){ const s = (G.aquapark || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('aquapark', 2.8, () => { g.mode = 'aquapark'; g.aquaIdx = s.id; s.guestId = g.id; g.wantIcon = '🌊'; }); }
  if(hasT('garden')){ const s = (G.garden || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('garden', 2.0, () => { g.mode = 'garden'; g.gardenIdx = s.id; s.guestId = g.id; g.wantIcon = '🌿'; }); }
  if(hasT('massage')){ const s = (G.massage || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('massage', 2.4, () => { g.mode = 'massage'; g.massageIdx = s.id; s.guestId = g.id; g.wantIcon = '💆'; }); }
  if(hasT('kids')){ const s = (G.kids || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('kids', 2.2, () => { g.mode = 'kids'; g.kidsIdx = s.id; s.guestId = g.id; g.wantIcon = '🎈'; }); }
  if(hasT('bowling')){ const s = (G.bowling || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('bowling', 2.6, () => { g.mode = 'bowling'; g.bowlingIdx = s.id; s.guestId = g.id; g.wantIcon = '🎳'; }); }
  if(hasT('congress')){ const s = (G.congress || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('congress', 2.5, () => { g.mode = 'congress'; g.congIdx = s.id; s.guestId = g.id; g.wantIcon = '🏛️'; }); }
  if(hasT('boutique')){ const s = (G.boutique || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('boutique', 2.2, () => { g.mode = 'boutique'; g.boutiqueIdx = s.id; s.guestId = g.id; g.wantIcon = '🛍️'; }); }
  if(hasT('nightclub') && !pwrOut){ const s = (G.nightclub || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('nightclub', 2.8, () => { g.mode = 'nightclub'; g.clubIdx = s.id; s.guestId = g.id; g.wantIcon = '🪩'; }); }
  if(hasT('rooftop')){ const s = (G.rooftop || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('rooftop', 2.8, () => { g.mode = 'rooftop'; g.roofIdx = s.id; s.guestId = g.id; g.wantIcon = '🍷'; }); }
  if(hasT('vipwing')){ const s = (G.vipwing || []).find(x => x.st === 0 && !x.guestId); if(s) pushOpt('vipwing', 3.5, () => { g.mode = 'vipwing'; g.vipwIdx = s.id; s.guestId = g.id; g.wantIcon = '👑'; }); }

  if(!wtrOut){
    const freeWc = G.wcStalls.find(s => !s.guestId && !s.dirty);
    if(freeWc) pushOpt('wc', 1, () => { g.mode = 'wc'; g.wcStall = freeWc.id; freeWc.guestId = g.id; G.wq.push(g.id); g.wantIcon = '🚻'; });
  }

  if(prefMatched === 0 && curBuilt() >= 2){
    adjGuestSat(g, 'f', -6);
  }

  const wantExtra = g.vip ? 1.0 : (def.id === 'tourist' || def.id === 'family' || def.id === 'millionaire') ? 0.82 : 0.68;
  if(opts.length && Math.random() < wantExtra){
    const total = opts.reduce((a, o) => a + (o.w || 1), 0);
    let roll = Math.random() * total, chosen = opts[opts.length - 1];
    for(const o of opts){ roll -= (o.w || 1); if(roll <= 0){ chosen = o; break; } }
    chosen();
    if(!g.journey || typeof g.journey !== 'object') g.journey = { selectedActivities: 0, completedActivities: 0 };
    g.journey.selectedActivities = (g.journey.selectedActivities || 0) + 1;
    const chosenType = chosen.activityType;
    if(chosenType){
      if(!g.activityHistory || typeof g.activityHistory !== 'object') g.activityHistory = {};
      g.activityHistory[chosenType] = (g.activityHistory[chosenType] || 0) + 1;
      g.lastActivity = chosenType;
    }
    return true;
  }
  g.wantIcon = '👋';
  return false;
}

const MAX_GUEST_STAY_ACTIVITIES = 3;

function continueGuestStay(g){
  if(!g || g.ratedDone) return false;
  if(!g.journey || typeof g.journey !== 'object'){
    g.journey = { selectedActivities: 0, completedActivities: 0 };
  }
  if(g.journey.selectedActivities >= MAX_GUEST_STAY_ACTIVITIES || !pickNextActivityForGuest(g)){
    recordBusGuestCompleted(g);
    recordVipGuestCompleted(g);
    if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
    finishGuestSatisfaction(g);
    g.mode = 'leave';
    g.navKey = '';
    g.wps = [];
    return false;
  }
  return true;
}

function completeGuestActivity(g, reason = ''){
  if(!g || g.ratedDone) return false;
  if(!g.journey || typeof g.journey !== 'object'){
    g.journey = { selectedActivities: 0, completedActivities: 0 };
  }
  const selectedCompleted = Math.max(0, Number(g.journey.completedSelectedActivities) || 0);
  if((Number(g.journey.selectedActivities) || 0) > selectedCompleted){
    g.journey.completedSelectedActivities = selectedCompleted + 1;
  }
  g.journey.completedActivities = (g.journey.completedActivities || 0) + 1;
  if(continueGuestStay(g)) return true;
  if(reason && !g.ratedDone) finishGuestSatisfaction(g, reason);
  return false;
}

function buildDetailedReview(g, avg, reason = ''){
  if(!G) return;
  if(!Array.isArray(G.reviews)) G.reviews = [];
  const prof = ensureGuestProfile(g);
  const def = getGuestTypeDef(g);
  const s = prof.sat;
  const stars = avg >= 84 ? 5 : avg >= 70 ? 4 : avg >= 52 ? 3 : avg >= 36 ? 2 : 1;

  const entries = [
    ['c', s.c, 'čistota v hoteli bola perfektná', 'čistota by potrebovala zlepšiť'],
    ['k', s.k, 'izba bola veľmi pohodlná', 'izba pôsobila trochu skromne'],
    ['s', s.s, 'personál bol bleskový', 'čakanie na obsluhu trvalo pridlho'],
    ['f', s.f, 'atrakcie boli skvelé', 'chýbali mi moje obľúbené atrakcie'],
    ['p', s.p, 'pomer ceny a kvality super', 'ceny mohli byť priaznivejšie']
  ];
  entries.sort((a, b) => a[1] - b[1]);
  const worst = entries[0];
  const best = entries[entries.length - 1];

  let textKey;
  let textVars;
  if(reason){
    textKey = '„Odišiel som predčasne – {reason}.“';
    textVars = { reason };
  }else if(stars >= 4){
    textKey = '„{best}! {returnText}“';
    textVars = {
      best: best[2].charAt(0).toUpperCase() + best[2].slice(1),
      returnText: prof.ret ? 'Rád sa sem opäť vraciam.' : 'Určite sa vrátim.'
    };
  }else if(stars === 3){
    textKey = '„Celkom fajn pobyt, {best}, ale {worst}.“';
    textVars = { best: best[2], worst: worst[3] };
  }else{
    textKey = '„Som sklamaný – {worst}.“';
    textVars = { worst: worst[3] };
  }

  const nameKey = g.celeb ? '🌟 {name} ({type})' : '{icon} {name}{returning} ({type})';
  const nameVars = g.celeb
    ? { name: prof.nm, type: 'Celebrita' }
    : { icon: def.icon, name: prof.nm, returning: prof.ret ? ' 🔄' : '', type: def.name };
  const label = g.celeb ? `🌟 ${prof.nm} (Celebrita)` : `${def.icon} ${prof.nm}${prof.ret ? ' 🔄' : ''} (${def.name})`;
  const translatedVars = Object.fromEntries(Object.entries(textVars).map(([key, value]) => [key, t(value)]));
  G.reviews.unshift({ id: nid++, name: label, nameKey, nameVars, stars, textKey, textVars, text: t(textKey, translatedVars) });
  if(G.reviews.length > 10) G.reviews.length = 10;
}

function registerReturningGuest(g, avg){
  if(!G || !G.S || g.bus || g.vip || g.celeb || avg < 76) return;
  if(!Array.isArray(G.S.returning)) G.S.returning = [];
  const prof = ensureGuestProfile(g);
  const existing = G.S.returning.find(r => r.name === prof.nm && r.type === prof.t);
  if(existing){
    existing.visits = Math.min(99, (existing.visits || 1) + 1);
    existing.lastSat = Math.round(avg);
    return;
  }
  if(Math.random() < 0.48){
    G.S.returning.unshift({ type: prof.t, name: prof.nm, visits: prof.vis || 1, lastSat: Math.round(avg) });
    if(G.S.returning.length > 20) G.S.returning.length = 20;
  }
}

function getRatingTrend(){
  const samples = G && G.S && Array.isArray(G.S.ratingSamples) ? G.S.ratingSamples : [];
  if(samples.length < 2) return { label: 'stabilné', score: G && G.S ? G.S.rate : 3, change: 0 };
  const recent = samples.slice(-3).reduce((sum, value) => sum + value, 0) / Math.min(3, samples.length);
  const prior = samples.slice(0, -3).reduce((sum, value) => sum + value, 0) / Math.max(1, samples.length - Math.min(3, samples.length));
  const change = recent - prior;
  return {
    label: change >= 6 ? 'rastúce' : change <= -6 ? 'klesajúce' : 'stabilné',
    score: G.S.rate,
    change: Math.round(change)
  };
}

function recordGuestJourneyOutcome(g, reason = ''){
  if(!G || !g || !g.journey || typeof g.journey !== 'object' || g.journey.statsRecorded) return;
  g.journey.statsRecorded = true;
  const selected = Math.max(0, Math.floor(Number(g.journey.selectedActivities) || 0));
  const completed = Math.max(0, Math.floor(Number(g.journey.completedSelectedActivities) || 0));
  if(!G.guestJourneyStats || typeof G.guestJourneyStats !== 'object'){
    G.guestJourneyStats = {
      stays: 0, selectedActivities: 0, completedActivities: 0,
      multiActivityStays: 0, incompleteActivities: 0, reasonedFinishes: 0,
      totalStaySeconds: 0, minStaySeconds: null, maxStaySeconds: 0, departureReasons: {},
      activityCounts: { 0: 0, 1: 0, 2: 0, 3: 0 }
    };
  }
  const stats = G.guestJourneyStats;
  const bucket = String(Math.min(MAX_GUEST_STAY_ACTIVITIES, selected));
  const now = Math.max(0, Number(G.S && G.S.clock && G.S.clock.elapsed) || 0);
  const startedAt = Math.max(0, Number(g.journey.startedAt) || 0);
  const duration = Math.max(0, now - startedAt);
  const departureReason = reason || 'normal_checkout';
  stats.stays++;
  stats.totalStaySeconds += duration;
  stats.minStaySeconds = stats.minStaySeconds === null ? duration : Math.min(stats.minStaySeconds, duration);
  stats.maxStaySeconds = Math.max(stats.maxStaySeconds, duration);
  stats.departureReasons[departureReason] = (stats.departureReasons[departureReason] || 0) + 1;
  stats.selectedActivities += selected;
  stats.completedActivities += completed;
  stats.activityCounts[bucket] = (stats.activityCounts[bucket] || 0) + 1;
  if(selected >= 2) stats.multiActivityStays++;
  stats.incompleteActivities += Math.max(0, selected - completed);
  if(reason) stats.reasonedFinishes++;
}
function finishGuestSatisfaction(g, reason = ''){
  if(!g || g.ratedDone) return;
  g.ratedDone = true;
  recordGuestJourneyOutcome(g, reason);
  g.wantIcon = '👋';
  const prof = ensureGuestProfile(g);
  const avg = getGuestSatAvg(g);

  if(!Array.isArray(G.S.ratingSamples)) G.S.ratingSamples = [];
  G.S.ratingSamples.push(Math.round(avg));
  if(G.S.ratingSamples.length > 12) G.S.ratingSamples.shift();
  const hasEnoughSamples = G.S.ratingSamples.length >= 4;
  const recentAvg = G.S.ratingSamples.reduce((sum, value) => sum + value, 0) / G.S.ratingSamples.length;
  const targetRating = cl(1 + recentAvg / 25, 1.2, 5);

  if(avg >= 82){
    G.S.rate = cl(G.S.rate + (hasEnoughSamples ? (targetRating - G.S.rate) * 0.12 : 0.06), 1, 5);
    fx(g.x, g.y - 36, prof.ret ? '😍 🔄 +⭐' : '😍 +⭐');
  }else if(avg >= 66){
    G.S.rate = cl(G.S.rate + (hasEnoughSamples ? (targetRating - G.S.rate) * 0.10 : 0.03), 1, 5);
    fx(g.x, g.y - 36, '😊 +⭐');
  }else if(avg >= 48){
    if(hasEnoughSamples) G.S.rate = cl(G.S.rate + (targetRating - G.S.rate) * 0.08, 1, 5);
    fx(g.x, g.y - 36, '😐');
  }else{
    G.S.rate = cl(G.S.rate + (hasEnoughSamples ? (targetRating - G.S.rate) * 0.12 : -0.12), 1, 5);
    fx(g.x, g.y - 36, '😡 -⭐');
  }

  if(g.celeb && avg >= 68){
    const celebBon = typeof getScaledTaskReward === 'function'
      ? getScaledTaskReward(320, 18)
      : Math.round(320 * getWorld().payMult);
    if(typeof moneyCat === 'function') moneyCat(celebBon, g.x, g.y - 54, 'events');
    else money(celebBon, g.x, g.y - 54);
    fx(g.x, g.y - 72, t('🌟 CELEBRITA NADŠENÁ!'));
  }

  if(avg >= 72 || G.S.rate >= 4.5){
    const tipMult = avg >= 86 ? 0.38 : 0.22;
    const retMult = prof.ret ? 1.4 : 1.0;
    const tipAmt = Math.max(6, Math.round(pr() * tipMult * (prof.b || 1) * retMult));
    G.tipsJar = (G.tipsJar || 0) + tipAmt;
  }

  registerReturningGuest(g, avg);
  if(reason || g.celeb || avg < 50 || Math.random() < 0.42){
    buildDetailedReview(g, avg, reason);
  }
}
