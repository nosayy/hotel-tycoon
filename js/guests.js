/* =========================================================
   ETAPA 1 + NAPOJENIE CIEN (ETAPA 3) A UDALOSTÍ (ETAPA 4)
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
    const retChance = S.rate >= 4.2 ? 0.26 : 0.16;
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
  const baseBudget = rich ? Math.max(1.75, def.budget) : def.budget;

  return {
    t: typeKey,
    nm: name,
    b: +(baseBudget * (isRet ? 1.18 : 1)).toFixed(2),
    pat: def.patience + (isRet ? 5 : 0),
    stay: def.stay,
    pick: def.pick,
    ret: isRet,
    vis: visits,
    sat: {
      c: cleanStart,
      k: 74,
      s: 84,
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

function getGuestSatAvg(g){
  const prof = ensureGuestProfile(g);
  const s = prof.sat;
  return (s.c + s.k + s.s + s.f + s.p) / 5;
}

function getGuestPatienceLimit(g){
  const prof = ensureGuestProfile(g);
  const starterGrace = (typeof curBuilt === 'function' && curBuilt() < 2) ? 12 : 0;
  return (prof.pat || 30) + starterGrace;
}

function getGuestPayMult(g, roomIdx = -1){
  const prof = ensureGuestProfile(g);
  const base = g.rich ? Math.max(1.75, prof.b || 1.75) : (prof.b || 1);
  const avg = getGuestSatAvg(g);
  const satBonus = avg >= 82 ? 1.12 : avg < 50 ? 0.88 : 1.0;
  const isVipSuite = (roomIdx === 3 || roomIdx === 7);
  const priceMult = (typeof getPricePayMult === 'function')
    ? getPricePayMult(isVipSuite ? 'roomVip' : 'roomStd') : 1;
  return base * satBonus * priceMult;
}

function applyCheckinSatisfaction(g, roomIdx){
  const prof = ensureGuestProfile(g);
  if(g.wt < 10) adjGuestSat(g, 's', 10);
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
    fx(g.x, g.y - 44, `🔄 Stály hosť ${prof.nm}!`);
  }else if(isVipSuite && (prof.t === 'millionaire' || prof.t === 'business')){
    fx(g.x, g.y - 44, '✨ VIP komfort!');
  }
}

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
    let w = baseWeight * (isPref ? 3 : 1);
    if(storm){
      if(typeKey === 'pool') w *= 0.4;
      else if(['cinema', 'casino', 'rest', 'sauna', 'skybar'].includes(typeKey)) w *= 1.6;
    }
    fn.w = w;
    opts.push(fn);
  };

  if(hasT('heli')){ const s = G.heli.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('heli', 3, () => { g.mode = 'heli'; g.heliIdx = s.id; s.guestId = g.id; }); }
  if(hasT('skybar')){ const s = G.skybar.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('skybar', 2, () => { g.mode = 'skybar'; g.skybarIdx = s.id; s.guestId = g.id; }); }
  if(hasT('casino') && !pwrOut){ const s = G.casino.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('casino', 2, () => { g.mode = 'casino'; g.casinoIdx = s.id; s.guestId = g.id; }); }
  if(hasT('cinema') && !pwrOut){ const s = G.cinema.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('cinema', 2, () => { g.mode = 'cinema'; g.cinemaIdx = s.id; s.guestId = g.id; }); }
  if(hasT('sauna') && !pwrOut){ const s = G.sauna.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('sauna', 1, () => { g.mode = 'sauna'; g.saunaIdx = s.id; s.guestId = g.id; }); }
  if(hasT('pool')){ const s = G.pool.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('pool', 1, () => { g.mode = 'pool'; g.poolIdx = s.id; s.guestId = g.id; }); }
  if(hasT('shw') && !wtrOut){ const s = G.showers.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('shower', 1, () => { g.mode = 'shower'; g.showerIdx = s.id; s.guestId = g.id; }); }
  if(hasT('rest')){ const s = (G.tables || []).find(t => !t.guestId && !t.dirty && !t.dish && t.cash <= 0); if(s) pushOpt('rest', 1, () => { g.mode = 'eat'; s.guestId = g.id; s.dish = true; s.eatT = 0; s.waitEatT = 0; }); }
  if(hasT('gym')){ const s = G.gym.find(x => x.st === 0 && !x.guestId); if(s) pushOpt('gym', 1, () => { g.mode = 'gym'; g.gymIdx = s.id; s.guestId = g.id; }); }
  if(!wtrOut){
    const freeWc = G.wcStalls.find(s => !s.guestId && !s.dirty);
    if(freeWc) pushOpt('wc', 1, () => { g.mode = 'wc'; g.wcStall = freeWc.id; freeWc.guestId = g.id; G.wq.push(g.id); });
  }

  if(prefMatched === 0 && curBuilt() >= 2){
    adjGuestSat(g, 'f', -8);
  }

  const wantExtra = g.vip ? 1.0 : (def.id === 'tourist' || def.id === 'family') ? 0.74 : 0.62;
  if(opts.length && Math.random() < wantExtra){
    const total = opts.reduce((a, o) => a + (o.w || 1), 0);
    let roll = Math.random() * total, chosen = opts[opts.length - 1];
    for(const o of opts){ roll -= (o.w || 1); if(roll <= 0){ chosen = o; break; } }
    chosen();
    return true;
  }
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

  let txt = '';
  if(reason){
    txt = `„Odišiel som predčasne – ${reason}.“`;
  }else if(stars >= 4){
    txt = `„${best[2].charAt(0).toUpperCase() + best[2].slice(1)}!` + (prof.ret ? ' Rád sa sem opäť vraciam.' : ' Určite sa vrátim.') + `“`;
  }else if(stars === 3){
    txt = `„Celkom fajn pobyt, ${best[2]}, ale ${worst[3]}.“`;
  }else{
    txt = `„Som sklamaný – ${worst[3]}.“`;
  }

  const label = g.celeb ? `🌟 ${prof.nm} (Celebrita)` : `${def.icon} ${prof.nm}${prof.ret ? ' 🔄' : ''} (${def.name})`;
  G.reviews.unshift({ id: nid++, name: label, stars, text: txt });
  if(G.reviews.length > 10) G.reviews.length = 10;
}

function registerReturningGuest(g, avg){
  if(!G || !G.S || g.bus || g.vip || g.celeb || avg < 78) return;
  if(!Array.isArray(G.S.returning)) G.S.returning = [];
  const prof = ensureGuestProfile(g);
  const existing = G.S.returning.find(r => r.name === prof.nm && r.type === prof.t);
  if(existing){
    existing.visits = Math.min(99, (existing.visits || 1) + 1);
    existing.lastSat = Math.round(avg);
    return;
  }
  if(Math.random() < 0.45){
    G.S.returning.unshift({ type: prof.t, name: prof.nm, visits: prof.vis || 1, lastSat: Math.round(avg) });
    if(G.S.returning.length > 20) G.S.returning.length = 20;
  }
}

function finishGuestSatisfaction(g, reason = ''){
  if(!g || g.ratedDone) return;
  g.ratedDone = true;
  const prof = ensureGuestProfile(g);
  const avg = getGuestSatAvg(g);

  if(avg >= 82){
    G.S.rate = cl(G.S.rate + 0.06, 1, 5);
    fx(g.x, g.y - 36, prof.ret ? '😍 🔄 +⭐' : '😍 +⭐');
  }else if(avg >= 66){
    G.S.rate = cl(G.S.rate + 0.03, 1, 5);
    fx(g.x, g.y - 36, '😊 +⭐');
  }else if(avg >= 48){
    fx(g.x, g.y - 36, '😐');
  }else{
    G.S.rate = cl(G.S.rate - 0.12, 1, 5);
    fx(g.x, g.y - 36, '😡 -⭐');
  }

  if(g.celeb && avg >= 68){
    const celebBon = Math.round(280 * getWorld().payMult);
    if(typeof moneyCat === 'function') moneyCat(celebBon, g.x, g.y - 54, 'events');
    else money(celebBon, g.x, g.y - 54);
    G.S.rate = cl(G.S.rate + 0.18, 1, 5);
    fx(g.x, g.y - 72, `🌟 CELEBRITA NADŠENÁ! +$${celebBon}`);
  }

  if(avg >= 74 || G.S.rate >= 4.5){
    const tipMult = avg >= 86 ? 0.32 : 0.18;
    const retMult = prof.ret ? 1.3 : 1.0;
    const tipAmt = Math.max(4, Math.round(pr() * tipMult * (prof.b || 1) * retMult));
    G.tipsJar = (G.tipsJar || 0) + tipAmt;
  }

  registerReturningGuest(g, avg);
  if(reason || g.celeb || avg < 50 || Math.random() < 0.42){
    buildDetailedReview(g, avg, reason);
  }
}