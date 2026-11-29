function getFrontReadyGuest(){
  if(!G) return null;
  G.q = G.q.filter(id => G.gs.some(g => g.id === id && g.mode === 'q'));
  if(!G.q.length) return null;
  const g = G.gs.find(a => a.id === G.q[0]);
  return (!g || g.y > 1060) ? null : g;
}
const hasValidWaitingGuest = () => !!getFrontReadyGuest();
const hasFreeBuiltRoom = () => !!G && G.rooms.some((r, i) => i < nrooms() && r.st === 0);
const hasDirtyBuiltRoom = () => !!G && G.rooms.some((r, i) => i < nrooms() && r.st === 2);

function isNearDesk(px, py){ return Math.abs(px - DESK[0]) <= 76 && py >= 810 && py <= 865; }

function pickBestFreeRoomForGuest(g){
  const prof = ensureGuestProfile(g);
  const rl = curRl();
  let bestIdx = -1, bestScore = -1;
  for(let i = 0; i < nrooms(); i++){
    if(G.rooms[i].st !== 0) continue;
    const isVipSuite = (i === 3 || i === 7);
    let score = (rl[i] || 1) * 2 + (isVipSuite ? 1 : 0);
    if((prof.t === 'business' || prof.t === 'millionaire' || g.vip || g.celeb) && isVipSuite) score += 20;
    if(score > bestScore){ bestScore = score; bestIdx = i; }
  }
  return bestIdx;
}

function serve(byPlayer = false){
  const S = G.S, g = getFrontReadyGuest();
  if(!g) return false;
  const ri = pickBestFreeRoomForGuest(g);
  if(ri < 0) return false;
  G.rooms[ri].st = 1; G.rooms[ri].t = -1;
  g.room = ri; g.mode = 'go'; g.navKey = ''; g.wps = []; g.wantIcon = '🛏️';
  G.q.shift();

  applyCheckinSatisfaction(g, ri);

  const rl = curRl();
  const vipRoomBonus = (ri === 3 || ri === 7) ? 1.4 : 1.0;
  g.pay = Math.round(pr() * vipRoomBonus * (g.bus ? 1.45 : 1) * getGuestPayMult(g, ri) * (.55 + .15 * S.rate) * (1 + .50 * ((rl[ri] || 1) - 1)));
  G.desk += Math.max(4, Math.round(g.pay * .30));
  if(S.stats) S.stats.guests = (S.stats.guests || 0) + 1;
  if(g.wt < 10) mood(g, 1); else if(g.wt > 26) mood(g, 0);

  if(typeof progCoopTask === 'function') progCoopTask('checkin', 1);

  if(byPlayer && role === 'host' && connected() && G.fever){
    G.fever.streak = (G.fever.streak || 0) + 1;
    G.fever.streakT = 18;
    if(G.fever.streak >= 4 && G.fever.rem <= 0){
      G.fever.streak = 0;
      G.fever.rem = 18;
      snd('boost', 580, 885);
      burst(580, 885);
      fx(580, 830, '🔥 CO-OP FEVER! 2x ZISK & RÝCHLOSŤ!');
    }
  }

  if(Array.isArray(G.luggage) && G.luggage.length < 4 && (g.rich || g.vip || Math.random() < 0.72)){
    const slotIdx = G.luggage.length;
    G.luggage.push({ id: nid++, room: ri, x: LUGGAGE_PAD[0] - 12 + (slotIdx * 16), y: LUGGAGE_PAD[1], reward: Math.round(g.pay * 0.55 + 25), ttl: 60 });
    fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 25, '🧳 Kufor -> Izba ' + (ri + 1));
  }

  progQuest('checkin', 1); snd('pick');
  return true;
}

function recordBusGuestCompleted(g){
  if(!g || !g.bus || !G.bus || G.bus.batchId !== g.busBatch) return;
  G.bus.served = (G.bus.served || 0) + 1;
  if(G.bus.served >= G.bus.total && !G.bus.rewardGiven){
    G.bus.rewardGiven = true; G.bus.active = false;
    const teamBonus = Math.round(300 * getWorld().payMult);
    G.S.rate = cl(G.S.rate + .3, 1, 5);
    moneyCat(teamBonus, 580, 960, 'events');
    fx(580, 920, '🚌 TÍMOVÝ BONUS +$' + teamBonus + ' & +0.3 ⭐!');
    burst(580, 960); snd('boost', 580, 960);
  }
}

function recordVipGuestCompleted(g){
  if(!g || !g.vip || !G.vip || !G.vip.active) return;
  G.vip.active = false;
  const vipBonus = Math.round(380 * getWorld().payMult);
  G.S.rate = cl(G.S.rate + .25, 1, 5);
  moneyCat(vipBonus, g.x, g.y - 30, 'events');
  fx(g.x, g.y - 62, '👑 VIP INŠPEKCIA SPLNENÁ! +$' + vipBonus + ' & +0.25 ⭐');
  burst(g.x, g.y - 20); snd('boost', g.x, g.y - 20);
}

function pick(p, px, py, v, cat = 'rooms'){
  moneyCat(v, p.x, p.y - 24, cat);
  const n = Math.min(8, 2 + Math.floor(v / 60));
  for(let k = 0; k < n; k++){
    if(G.bl.length > 45) G.bl.shift();
    G.bl.push({ x: px, y: py, p: p.id, t: -k * .05, d: .38 });
  }
  spawnSparks(px, py, 8, 'cash'); snd('cash', px, py);
}
function item(p, tx, ty, kind = 'item'){
  if(G.it.length > 30) G.it.shift();
  G.it.push({ x: p.x, y: p.y - 12, tx, ty, t: 0, kind });
  spawnSparks(tx, ty, 8, kind === 'recycle' ? 'recycle' : 'star');
}
function spawnGuestAtEntrance(rich = false, isBus = false, busBatch = 0, isVip = false){
  if(G.q.length >= 8 && !isVip) return false;
  const gid = nid++;
  const prof = createGuestProfile({ rich, isBus, isVip });
  const isRich = rich || prof.t === 'millionaire';
  const want = isVip ? '👑' : (prof.t === 'business' || prof.t === 'millionaire') ? '🛏️★' : '🛎️';
  G.gs.push({
    id: gid, x: 580 + (Math.random() - .5) * 20, y: 1205,
    mode: 'q', rich: isRich, bus: isBus, busBatch, vip: isVip,
    pt: isBus ? 55 : 0, wt: 0, inZone: '', wps: [], navKey: '',
    prof, wantIcon: want
  });
  if(isVip) G.q.unshift(gid);
  else G.q.push(gid);
  return true;
}
function spawnTrash(){
  if(!Array.isArray(G.trash)) G.trash = [];
  if(G.trash.length >= 10) return;
  const cands = TRASH_SPOTS.filter(([tx, ty]) => {
    if(ty < 480 && nrooms() < 2) return false;
    return !G.trash.some(t => Math.hypot(t.x - tx, t.y - ty) < 42);
  });
  if(!cands.length) return;
  const spot = cands[Math.floor(Math.random() * cands.length)], kinds = ['can', 'cup', 'box'];
  G.trash.push({ id: nid++, x: spot[0] + (Math.random() - .5) * 18, y: spot[1] + (Math.random() - .5) * 10, k: kinds[Math.floor(Math.random() * kinds.length)] });
}

const ATTEND = {
  cin: { arr: 'cinema', type: 'cinema', cat: 'cinema', key: 'cin_', entry: [1125, 320], door: [1145, 320], dy: 38, idle: [1365, 390] },
  lou: { arr: 'skybar', type: 'skybar', cat: 'skybar', key: 'lou_', entry: [1125, 775], door: [1145, 775], dy: 40, idle: [1365, 840] },
  hel: { arr: 'heli',   type: 'heli',   cat: 'heli',   key: 'hel_', entry: [1125, 1015], door: [1145, 1015], dy: 42, idle: [1215, 1090] }
};

function moneyX(v, px, py, mult, cat = 'rooms'){
  return moneyCat(mult === 1 ? v : Math.round(v * mult), px, py, cat);
}

function sim(dt){
  const S = G.S, OB = obs(), ws = getWorldState();
  const stfAll = S.staff || {};

  if(typeof updateEconomy === 'function') updateEconomy(dt);
  if(typeof updateDynamicEvents === 'function') updateDynamicEvents(dt);

  const pwrOut = typeof isPowerOut === 'function' && isPowerOut();
  const wtrOut = typeof isWaterOut === 'function' && isWaterOut();
  const inMult = typeof getWeatherIndoorMult === 'function' ? getWeatherIndoorMult() : 1;

  WORLDS.forEach(w => {
    if(w.id !== curWorldId() && S.unlockedWorlds[w.id]){
      const ows = getWorldState(w.id);
      if((ows.built || 0) > 0) ows.bank = Math.min(35000, (ows.bank || 0) + (2.0 + ows.built * 1.8) * w.payMult * dt);
    }
  });

  if(!G.fever) G.fever = { rem: 0, streak: 0, streakT: 0 };
  if(G.fever.rem > 0) G.fever.rem = Math.max(0, G.fever.rem - dt);
  if(G.fever.streakT > 0){
    G.fever.streakT = Math.max(0, G.fever.streakT - dt);
    if(G.fever.streakT === 0) G.fever.streak = 0;
  }

  if(!G.rush) G.rush = { active: false, timer: 120, rem: 0 };
  if(!G.rush.active){
    G.rush.timer -= dt;
    if(G.rush.timer <= 0 && curBuilt() >= 1 && (!G.bus || !G.bus.active) && (!G.party || !G.party.active)){
      G.rush.timer = 135; G.rush.active = true; G.rush.rem = 28;
      snd('alarm'); fx(580, 1110, '🔥 RUSH HOUR! Rýchly príliv hostí!');
    }
  }else{
    G.rush.rem -= dt;
    if(G.rush.rem <= 0) G.rush.active = false;
  }

  if(!G.party) G.party = { active: false, timer: 165, rem: 0 };
  if(!G.party.active){
    G.party.timer -= dt;
    if(G.party.timer <= 0 && curBuilt() >= 3 && !G.rush.active && (!G.bus || !G.bus.active)){
      G.party.timer = 175; G.party.active = true; G.party.rem = 25;
      snd('boost', 580, 960); burst(580, 960);
      fx(580, 1110, '🎉 VIP PÁRTY! +50% ZISK HOTELA!');
    }
  }else{
    G.party.rem -= dt;
    if(G.q.length < 5 && Math.random() < 0.35 * dt) spawnGuestAtEntrance(true, false, 0, false);
    if(G.party.rem <= 0) G.party.active = false;
  }

  if(!G.hygiene) G.hygiene = { active: false, timer: 140, rem: 0 };
  if(!G.hygiene.active){
    G.hygiene.timer -= dt;
    if(G.hygiene.timer <= 0 && curBuilt() >= 2){
      G.hygiene.timer = 155; G.hygiene.active = true; G.hygiene.rem = 18;
      snd('alarm'); fx(580, 1110, '🧼 HYGIENICKÁ KONTROLA ZA 18s!');
    }
  }else{
    G.hygiene.rem -= dt;
    if(G.hygiene.rem <= 0){
      G.hygiene.active = false;
      const dirtyWc = G.wcStalls.filter(s => s.dirty).length;
      const dirtyShw = hasT('shw') ? G.showers.filter(s => s.st === 2).length : 0;
      const dirtyRm = G.rooms.filter((r, i) => i < nrooms() && r.st === 2).length;
      const trashCnt = (G.trash || []).length;
      if(dirtyWc === 0 && dirtyShw === 0 && S.wp > 0 && trashCnt <= 2 && dirtyRm <= 1){
        const bonus = Math.round(350 * getWorld().payMult);
        S.rate = cl(S.rate + .20, 1, 5);
        moneyCat(bonus, 580, 930, 'events');
        addGuestReview(true);
        burst(580, 930); snd('boost', 580, 930);
        fx(580, 895, '🧼 KONTROLA OK! +$' + bonus + ' & +0.2 ⭐');
      }else{
        const fine = Math.min(Math.floor(S.money), Math.round(110 * getWorld().payMult));
        S.money -= fine;
        if(typeof recordExpense === 'function') recordExpense('cleaning', fine);
        S.rate = cl(S.rate - .18, 1, 5);
        addGuestReview(false);
        snd('alarm');
        fx(580, 895, '🧼 POKUTA HYGIENY -$' + fine + ' & -⭐');
      }
    }
  }

  if(!G.laundry) G.laundry = { dirty: 0, timer: 0, clean: 4 };
  if(G.laundry.dirty > 0 && !wtrOut){
    G.laundry.timer += dt;
    if(G.laundry.timer >= 2.8){
      G.laundry.timer = 0;
      G.laundry.dirty--;
      G.laundry.clean = Math.min(10, (G.laundry.clean || 0) + 1);
      spawnSparks(LAUNDRY_WASHERS[0][0], LAUNDRY_WASHERS[0][1], 8, 'bubble');
    }
  }else if(G.laundry.dirty === 0) G.laundry.timer = 0;

  if(!Array.isArray(G.luggage)) G.luggage = [];
  for(let li = G.luggage.length - 1; li >= 0; li--){
    G.luggage[li].ttl -= dt;
    if(G.luggage[li].ttl <= 0) G.luggage.splice(li, 1);
  }

  if(hasT('parking') && Array.isArray(G.parking)){
    if(!G.parkTimer) G.parkTimer = 8;
    G.parkTimer -= dt;
    if(G.parkTimer <= 0){
      G.parkTimer = 14 + Math.random() * 10;
      const freeSpot = G.parking.find(p => p.st === 0);
      if(freeSpot){
        freeSpot.st = 1;
        freeSpot.stay = 18;
        spawnSparks(freeSpot.x, freeSpot.y, 8, 'star');
      }
    }
    G.parking.forEach(p => {
      if(p.st === 1){
        p.stay = (p.stay || 18) - dt;
        if(p.stay <= 0){
          p.st = 0;
          const fee = Math.round(240 * getWorld().payMult + pr() * 0.4);
          p.cash = (p.cash || 0) + fee;
          snd('cash', p.x, p.y);
          fx(p.x, p.y - 20, `🅿️ Parkovné +$${fee}`);
        }
      }
    });
  }

  if(!Array.isArray(G.cars)) G.cars = [];
  const demandMult = typeof getPriceDemandMult === 'function' ? getPriceDemandMult() : 1;
  G.tt.car = (G.tt.car || 5) - dt * (G.rush.active ? 2.1 : 1.0) * demandMult;
  if(G.tt.car <= 0 && G.cars.length < 2 && G.q.length < 6 && (!G.bus || G.bus.state === 'idle')){
    G.tt.car = Math.max(4.5, 10.5 - curBuilt() * .35);
    const isTaxi = Math.random() < .55, cols = ['#facc15','#38bdf8','#f87171','#a855f7','#4ade80'];
    const stopX = G.cars.some(c => Math.abs(c.targetX - 580) < 60) ? 410 : 580;
    G.cars.push({ id: nid++, x: -110, y: 1320, targetX: stopX, state: 'arrive', color: isTaxi ? '#facc15' : cols[Math.floor(Math.random() * cols.length)], isTaxi, guestPending: true, waitT: 0 });
  }
  G.cars.forEach(car => {
    if(car.state === 'arrive'){
      car.x += 230 * dt;
      if(car.x >= car.targetX){
        car.x = car.targetX; car.state = 'drop'; car.waitT = 1.1;
        if(car.guestPending){ car.guestPending = false; spawnGuestAtEntrance(S.rate >= 3.8 && Math.random() < .24, false, 0, false); }
      }
    }else if(car.state === 'drop'){ car.waitT -= dt; if(car.waitT <= 0) car.state = 'leave'; }
    else{ car.x += 270 * dt; if(car.x > WORLD_W + 140) car.dead = true; }
  });
  G.cars = G.cars.filter(c => !c.dead);

  if(!G.bus) G.bus = { active: false, x: -180, y: 1320, state: 'idle', timer: 195, waitT: 0, batchId: 0, total: 0, served: 0, rewardGiven: false };
  if(G.bus.state === 'idle'){
    G.bus.timer -= dt;
    if(G.bus.timer <= 0 && curBuilt() > 0){
      G.bus.timer = 195; G.bus.state = 'arrive'; G.bus.x = -190; G.bus.y = 1320; G.bus.active = true;
      G.bus.batchId = nid++; G.bus.total = 4 + Math.floor(Math.random() * 2); G.bus.served = 0; G.bus.rewardGiven = false;
      snd('bus'); fx(580, 1110, '🚌 TURISTICKÝ AUTOBUS PRICHÁDZA!');
    }
  }else if(G.bus.state === 'arrive'){
    G.bus.x += 190 * dt;
    if(G.bus.x >= 580){
      G.bus.x = 580; G.bus.state = 'drop'; G.bus.waitT = 1.6;
      let sp = 0; for(let k = 0; k < G.bus.total; k++) if(spawnGuestAtEntrance(false, true, G.bus.batchId, false)) sp++;
      G.bus.total = Math.max(1, sp); spawnSparks(580, 1260, 16, 'star');
    }
  }else if(G.bus.state === 'drop'){ G.bus.waitT -= dt; if(G.bus.waitT <= 0) G.bus.state = 'leave'; }
  else{
    G.bus.x += 210 * dt;
    if(G.bus.x > WORLD_W + 220){ G.bus.state = 'idle'; if(G.bus.served >= G.bus.total || !G.gs.some(g => g.bus && g.busBatch === G.bus.batchId)) G.bus.active = false; }
  }

  if(!G.vip) G.vip = { active: false, timer: 150, rem: 0, max: 42 };
  if(!G.vip.active){
    G.vip.timer -= dt;
    if(G.vip.timer <= 0 && curBuilt() >= 2 && (!G.bus || !G.bus.active)){
      G.vip.timer = 155;
      if(spawnGuestAtEntrance(true, false, 0, true)){
        G.vip.active = true; G.vip.rem = 48; G.vip.max = 48;
        snd('boost'); fx(580, 1110, '👑 PRICHÁDZA VIP INŠPEKTOR!');
      }
    }
  }else{
    G.vip.rem -= dt;
    const vg = G.gs.find(g => g.vip);
    if(!vg){ G.vip.active = false; }
    else if(G.vip.rem <= 0){
      G.vip.active = false;
      mood(vg, 0);
      finishGuestSatisfaction(vg, 'vypršal čas VIP inšpekcie');
      G.q = G.q.filter(i => i !== vg.id);
      vg.mode = 'leave'; vg.navKey = ''; vg.wps = [];
      fx(vg.x, vg.y - 40, '👑 VIP odišiel nespokojný!');
    }
  }

  if(!Array.isArray(G.trash)) G.trash = [];
  if(!G.recycler) G.recycler = { cash: 0, vib: 0, totalBins: 0 };
  if(G.recycler.vib > 0) G.recycler.vib = Math.max(0, G.recycler.vib - dt);
  G.tt.trash = (G.tt.trash ?? 8) - dt;
  if(G.tt.trash <= 0){ G.tt.trash = Math.max(6.5, 11.5 - curBuilt() * .35); spawnTrash(); }
  if(G.trash.length >= 3) S.rate = cl(S.rate - .012 * (G.trash.length - 2) * dt, 1, 5);

  if(G.boost && G.boost.rem > 0){ G.boost.rem = Math.max(0, G.boost.rem - dt); if(G.boost.rem === 0) G.boost.type = null; }
  if(!G.suitcase.active){
    G.suitcase.timer -= dt;
    if(G.suitcase.timer <= 0){
      G.suitcase.timer = 75;
      const [sxP, syP] = findNearestFree(380 + Math.random() * 400, 640 + Math.random() * 320, OB, 12);
      G.suitcase.active = true; G.suitcase.x = sxP; G.suitcase.y = syP; snd('pick');
    }
  }

  if(!G.kitchen) G.kitchen = { stock: 4, timer: 0 };
  const hasChef = (stfAll.chf || 0) > 0;
  const maxKit = hasChef ? 10 : 6;
  const chefWrk = hasChef ? (1.45 + 0.16 * ((S.bu && S.bu.chf && S.bu.chf.wrk) || 0)) : 1.0;
  const chefPay = hasChef ? (1.22 + 0.08 * ((S.bu && S.bu.chf && S.bu.chf.cap) || 0)) : 1.0;
  if(hasT('rest')){
    if(G.kitchen.stock < maxKit){
      G.kitchen.timer += dt * chefWrk;
      if(G.kitchen.timer >= 2.6){ G.kitchen.timer = 0; G.kitchen.stock++; if(hasChef) addStaffXp('chf', 0, 2); }
    }else G.kitchen.timer = 0;
  }

  G.tt.t -= dt;
  if(G.tt.t <= 0 && !G.th && curBuilt() > 0){
    G.tt.t = 65 + Math.random() * 45;
    G.th = { x: 580, y: 1205, fl: 0, inZone: '', wps: [], navKey: '' };
    snd('alarm'); vibe([80, 50, 80]);
  }

  const restPriceM = typeof getPricePayMult === 'function' ? getPricePayMult('rest') : 1;
  const wellPriceM = typeof getPricePayMult === 'function' ? getPricePayMult('wellness') : 1;
  const cinPriceM = typeof getPricePayMult === 'function' ? getPricePayMult('cinema') : 1;
  const stormPoolM = (typeof isStormActive === 'function' && isStormActive()) ? 0.85 : 1.0;

  (G.tables || []).forEach(tbl => {
    if(tbl.guestId && tbl.dish){
      tbl.waitEatT = (tbl.waitEatT || 0) + dt;
      if(tbl.waitEatT > 35){
        const g = G.gs.find(a => a.id === tbl.guestId);
        tbl.guestId = null; tbl.dish = false; tbl.waitEatT = 0;
        if(g){
          mood(g, 0);
          finishGuestSatisfaction(g, 'dlhé čakanie na jedlo v reštaurácii');
          if(g.vip && G.vip) G.vip.active = false;
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
    if(tbl.guestId && !tbl.dish && !tbl.dirty && tbl.eatT > 0){
      tbl.eatT -= dt;
      if(tbl.eatT <= 0){
        tbl.eatT = 0; tbl.waitEatT = 0; tbl.dirty = true;
        tbl.cash = Math.round((pr() * .75 + 16) * restPriceM * chefPay * inMult);
        const g = G.gs.find(a => a.id === tbl.guestId);
        if(g){
          adjGuestSat(g, 'f', 12); adjGuestSat(g, 's', 8);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
        tbl.guestId = null;
      }
    }
  });

  if(!Array.isArray(G.showers)) G.showers = makeShowers();
  if(hasT('shw')) G.showers.forEach(sh => {
    if(sh.st === 1 && !wtrOut){
      if(Math.random() < .25) spawnSparks(sh.x, sh.y - 16, 1, 'water');
      sh.t -= dt;
      if(sh.t <= 0){
        sh.st = 2; sh.cash += Math.round((pr() * .65 + 12) * wellPriceM);
        if(G.laundry) G.laundry.dirty = Math.min(10, (G.laundry.dirty || 0) + 1);
        const g = G.gs.find(a => a.id === sh.guestId); sh.guestId = null;
        if(g){
          adjGuestSat(g, 'c', 8); adjGuestSat(g, 'f', 8);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.gym)) G.gym = makeGymMachines();
  if(hasT('gym')) G.gym.forEach(gm => {
    if(gm.st === 1){
      gm.t -= dt;
      if(gm.t <= 0){
        gm.st = 0; gm.cash += Math.round(pr() * .85 + 20);
        const g = G.gs.find(a => a.id === gm.guestId); gm.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 14);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.pool)) G.pool = makePoolSpots();
  if(hasT('pool')) G.pool.forEach(pl => {
    if(pl.st === 1){
      if(Math.random() < .2) spawnSparks(pl.x, pl.y - 45, 1, 'water');
      pl.t -= dt;
      if(pl.t <= 0){
        pl.st = 0; pl.cash += Math.round((pr() * 1.15 + 35) * wellPriceM * stormPoolM);
        const g = G.gs.find(a => a.id === pl.guestId); pl.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 16);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.sauna)) G.sauna = makeSaunaSpots();
  if(hasT('sauna')) G.sauna.forEach(sn => {
    if(sn.st === 1 && !pwrOut){
      if(Math.random() < .25) spawnSparks(sn.x, sn.y - 45, 1, 'steam');
      sn.t -= dt;
      if(sn.t <= 0){
        sn.st = 0; sn.cash += Math.round((pr() * 1.35 + 48) * wellPriceM * inMult);
        const g = G.gs.find(a => a.id === sn.guestId); sn.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 14); adjGuestSat(g, 'k', 8);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.cinema)) G.cinema = makeCinemaSpots();
  if(hasT('cinema')) G.cinema.forEach(cn => {
    if(cn.st === 1 && !pwrOut){
      if(Math.random() < .14) spawnSparks(cn.x, cn.y - 40, 1, 'star');
      cn.t -= dt;
      if(cn.t <= 0){
        cn.st = 0; cn.cash += Math.round((pr() * 1.65 + 65) * cinPriceM * inMult);
        const g = G.gs.find(a => a.id === cn.guestId); cn.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 16);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.casino)) G.casino = makeCasinoSpots();
  if(hasT('casino')) G.casino.forEach(cs => {
    if(cs.st === 1 && !pwrOut){
      if(Math.random() < .18) spawnSparks(cs.x, cs.y - 10, 1, 'cash');
      cs.t -= dt;
      if(cs.t <= 0){
        cs.st = 0; cs.cash += Math.round((pr() * 2.10 + 95) * inMult);
        const g = G.gs.find(a => a.id === cs.guestId); cs.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 16);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.skybar)) G.skybar = makeSkybarSpots();
  if(hasT('skybar')) G.skybar.forEach(sb => {
    if(sb.st === 1){
      if(Math.random() < .18) spawnSparks(sb.x, sb.y - 12, 1, 'bubble');
      sb.t -= dt;
      if(sb.t <= 0){
        sb.st = 0; sb.cash += Math.round((pr() * 2.50 + 130) * inMult);
        const g = G.gs.find(a => a.id === sb.guestId); sb.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 18);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.heli)) G.heli = makeHeliSpots();
  if(hasT('heli')){
    if(!G.heliEv) G.heliEv = { timer: 45 };
    G.heliEv.timer -= dt;
    if(G.heliEv.timer <= 0){
      const pad = G.heli.find(h => h.st === 0 && !h.guestId);
      if(pad && G.gs.length < 40){
        G.heliEv.timer = 70 + Math.random() * 30;
        const gid = nid++;
        const prof = createGuestProfile({ rich: true, isBus: false, isVip: false });
        G.gs.push({ id: gid, x: pad.x, y: pad.y + 32, mode: 'heli', heliIdx: pad.id, rich: true, heliVip: true, pt: 0, wt: 0, inZone: 'heli', wps: [], navKey: '', prof, wantIcon: '🚁' });
        pad.guestId = gid;
        snd('boost', pad.x, pad.y); spawnSparks(pad.x, pad.y, 16, 'star');
        fx(pad.x, pad.y - 40, '🚁 VIP hosť priletel vrtuľníkom!');
      }else G.heliEv.timer = 8;
    }
  }
  if(hasT('heli')) G.heli.forEach(hl => {
    if(hl.st === 1){
      if(Math.random() < .25) spawnSparks(hl.x, hl.y - 10, 1, 'star');
      hl.t -= dt;
      if(hl.t <= 0){
        hl.st = 0;
        const g = G.gs.find(a => a.id === hl.guestId); hl.guestId = null;
        hl.cash += Math.round((pr() * 4.0 + 350) * (g && g.heliVip ? 1.5 : 1));
        if(g){
          adjGuestSat(g, 'f', 18);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  const simEastSpot = (arr, typeName, baseRew, satKey, satAmt, catName = 'east') => {
    if(!Array.isArray(arr) || !hasT(typeName)) return;
    arr.forEach(sp => {
      if(sp.st === 1){
        sp.t -= dt;
        if(sp.t <= 0){
          sp.st = 0;
          sp.cash = (sp.cash || 0) + Math.round((pr() * baseRew + 45) * inMult);
          const g = G.gs.find(a => a.id === sp.guestId); sp.guestId = null;
          if(g){
            adjGuestSat(g, satKey, satAmt);
            mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
            if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
            finishGuestSatisfaction(g);
            g.mode = 'leave'; g.navKey = ''; g.wps = [];
          }
        }
      }
    });
  };

  simEastSpot(G.aquapark, 'aquapark', 1.8, 'f', 18);
  simEastSpot(G.massage,  'massage',  2.0, 'k', 15);
  simEastSpot(G.kids,     'kids',     1.6, 'f', 16);
  simEastSpot(G.bowling,  'bowling',  2.2, 'f', 18);
  simEastSpot(G.congress, 'congress', 2.6, 'k', 14);
  simEastSpot(G.boutique, 'boutique', 1.9, 'f', 15);
  if(!pwrOut) simEastSpot(G.nightclub, 'nightclub', 2.9, 'f', 22);
  simEastSpot(G.rooftop,  'rooftop',  3.2, 'f', 18);
  simEastSpot(G.vipwing,  'vipwing',  4.2, 'k', 25);

  if(!Array.isArray(G.wcStalls)) G.wcStalls = makeWcStalls();

  G.gs.forEach(g => {
    if(g.medLock){ g.w = 0; return; }
    if(g.mode === 'q'){
      const qx = 580, qy = Math.min(1190, 965 + G.q.indexOf(g.id) * 28), dq = dist(g.x, g.y, qx, qy);
      if(dq > 3){ const step = Math.min(dq, 135 * dt); g.x += (qx - g.x) / dq * step; g.y += (qy - g.y) / dq * step; g.w = (g.w || 0) + dt * 11; }
      else{ g.x = qx; g.y = qy; g.w = 0; }
      g.wt += dt;
      if(g.bus){
        g.pt -= dt;
        if(g.pt <= 0){
          adjGuestSat(g, 's', -45); mood(g, 0);
          finishGuestSatisfaction(g, 'čakanie v rade autobusu');
          g.mode = 'leave'; g.navKey = ''; g.wps = []; G.q = G.q.filter(i => i !== g.id);
        }
      }else if(!g.vip && g.wt > getGuestPatienceLimit(g)){
        adjGuestSat(g, 's', -55);
        finishGuestSatisfaction(g, 'dlhé čakanie na recepcii');
        G.q = G.q.filter(i => i !== g.id);
        g.mode = 'leave'; g.navKey = ''; g.wps = [];
        fx(g.x, g.y - 46, '😠 Dlhé čakanie!');
      }
      return;
    }
    if(g.mode === 'go'){
      const validRoomIdx = typeof g.room === 'number' && Number.isInteger(g.room) && g.room >= 0 && g.room < nrooms();
      let rm = validRoomIdx ? G.rooms[g.room] : null;
      if(!rm || rm.st !== 1){
        const fi = G.rooms.findIndex((r, i) => i < nrooms() && r.st === 0);
        if(fi >= 0){ g.room = fi; rm = G.rooms[fi]; rm.st = 1; rm.t = -1; g.navKey = ''; g.wps = []; }
        else{ finishGuestSatisfaction(g); g.mode = 'leave'; g.navKey = ''; g.wps = []; return; }
      }
      setNavTarget(g, 'go_' + g.room, { zone: 'r' + g.room, entry: ROOM_ENTRY(g.room), door: ROOM_DOOR(g.room), target: BED_SPOT(g.room) });
      if(followWaypoints(g, 142, dt)) g.w = (g.w || 0) + dt * 11;
      else{
        const [bx, by] = BED_SPOT(g.room); g.x = bx; g.y = by; g.inZone = 'r' + g.room; g.mode = 'sleep'; g.w = 0; g.wantIcon = '💤';
        const stayM = (g.prof && g.prof.stay) ? g.prof.stay : 1;
        const baseSleep = g.vip ? 10 : g.bus ? 11 : 15;
        if(rm){ rm.st = 1; rm.t = rm.m = Math.max(6, Math.round(baseSleep * stayM)); }
      }
      return;
    }
    if(g.mode === 'sleep'){
      if(g.room !== undefined && G.rooms[g.room] && G.rooms[g.room].st === 1){ const [bx, by] = BED_SPOT(g.room); g.x = bx; g.y = by; }
      else{ finishGuestSatisfaction(g); g.mode = 'leave'; g.navKey = ''; g.wps = []; }
      return;
    }

    const handleAttractionArrival = (spKey, idxKey, spotArr, defTarget, entryPt, doorPt, zName, duration, checkPwr = false, checkWtr = false) => {
      const sp = spotArr ? spotArr[g[idxKey]] : null;
      if(!sp || sp.guestId !== g.id){ finishGuestSatisfaction(g); g.mode = 'leave'; g.navKey = ''; g.wps = []; return; }
      setNavTarget(g, `${spKey}_${g[idxKey]}`, { zone: zName, entry: entryPt, door: doorPt, target: defTarget ? defTarget(sp) : [sp.x, sp.y] });
      if(followWaypoints(g, 138, dt)) g.w = (g.w || 0) + dt * 11;
      else{
        g.x = defTarget ? defTarget(sp)[0] : sp.x; g.y = defTarget ? defTarget(sp)[1] : sp.y;
        g.inZone = zName; g.w = 0;
        if(sp.st === 0 && (!checkPwr || !pwrOut) && (!checkWtr || !wtrOut)){ sp.st = 1; sp.t = duration; }
      }
    };

    if(g.mode === 'shower') return handleAttractionArrival('shw', 'showerIdx', G.showers, s => [s.x, 755], [355, 955], [355, 827], 'sh0', 5.0, false, true);
    if(g.mode === 'gym')    return handleAttractionArrival('gym', 'gymIdx', G.gym, s => [s.x, s.y + 24], [355, 955], [355, 978], 'gm0', 5.5);
    if(g.mode === 'pool')   return handleAttractionArrival('pool', 'poolIdx', G.pool, null, [325, 200], null, 'pool', 6.0);
    if(g.mode === 'sauna')  return handleAttractionArrival('sauna', 'saunaIdx', G.sauna, null, [835, 200], null, 'sauna', 6.0, true);
    if(g.mode === 'cinema') return handleAttractionArrival('cinema', 'cinemaIdx', G.cinema, s => [s.x, s.y + 22], [1125, 320], [1145, 320], 'cinema', 6.0, true);
    if(g.mode === 'casino') return handleAttractionArrival('casino', 'casinoIdx', G.casino, s => [s.x, s.y + 28], [1125, 545], [1145, 545], 'casino', 6.0, true);
    if(g.mode === 'skybar') return handleAttractionArrival('skybar', 'skybarIdx', G.skybar, s => [s.x, s.y + 24], [1125, 775], [1145, 775], 'skybar', 6.0);
    if(g.mode === 'heli')   return handleAttractionArrival('heli', 'heliIdx', G.heli, s => [s.x, s.y + 32], [1125, 1015], [1145, 1015], 'heli', 6.5);

    if(g.mode === 'aquapark') return handleAttractionArrival('aqua', 'aquaIdx', G.aquapark, null, [1445, 165], [1490, 165], 'aquapark', 6.0);
    if(g.mode === 'massage')  return handleAttractionArrival('msg',  'massageIdx', G.massage, null, [1445, 360], [1490, 360], 'massage', 6.0);
    if(g.mode === 'kids')     return handleAttractionArrival('kid',  'kidsIdx', G.kids, null, [1445, 575], [1490, 575], 'kids', 6.0);
    if(g.mode === 'bowling')  return handleAttractionArrival('bwl',  'bowlingIdx', G.bowling, null, [1445, 790], [1490, 790], 'bowling', 6.0);
    if(g.mode === 'congress') return handleAttractionArrival('cng',  'congIdx', G.congress, null, [1445, 1015], [1490, 1015], 'congress', 6.5);
    if(g.mode === 'boutique') return handleAttractionArrival('btq',  'boutiqueIdx', G.boutique, null, [1850, 140], [1895, 140], 'boutique', 5.5);
    if(g.mode === 'nightclub')return handleAttractionArrival('nc',   'clubIdx', G.nightclub, null, [1850, 360], [1895, 360], 'nightclub', 6.5, true);
    if(g.mode === 'rooftop')  return handleAttractionArrival('rt',   'roofIdx', G.rooftop, null, [1850, 575], [1895, 575], 'rooftop', 6.5);
    if(g.mode === 'vipwing')  return handleAttractionArrival('vw',   'vipwIdx', G.vipwing, null, [1850, 910], [1895, 910], 'vipwing', 7.0);

    if(g.mode === 'eat'){
      const tIdx = (G.tables || []).findIndex(t => t.guestId === g.id);
      if(tIdx < 0){ finishGuestSatisfaction(g); g.mode = 'leave'; g.navKey = ''; g.wps = []; return; }
      const tbl = G.tables[tIdx];
      setNavTarget(g, 'eat_' + tIdx, { zone: 'rest_t' + tIdx, entry: [785, 855], door: [815, 855], target: [tbl.x, tbl.y + 34] });
      if(followWaypoints(g, 138, dt)) g.w = (g.w || 0) + dt * 11;
      else{ g.x = tbl.x; g.y = tbl.y + 34; g.inZone = 'rest_t' + tIdx; g.w = 0; }
      return;
    }
    if(g.mode === 'wc'){
      const stallIdx = g.wcStall !== undefined ? g.wcStall : 0;
      const stall = G.wcStalls[stallIdx] || G.wcStalls[0];
      setNavTarget(g, 'wc_stall_' + stallIdx, { zone: 'wc', entry: [246, 865], door: [217, 865], target: [stall.x, stall.y] });
      if(followWaypoints(g, 138, dt)) g.w = (g.w || 0) + dt * 11;
      else{
        g.x = stall.x; g.y = stall.y; g.inZone = 'wc'; g.w = 0;
        if(!wtrOut && S.wp > 0 && !stall.dirty){
          g.u = (g.u || 0) + dt;
          if(g.u > 2.2){
            S.wp--;
            stall.guestId = null;
            if(Math.random() < 0.45) stall.dirty = true;
            G.wq = G.wq.filter(i => i !== g.id);
            moneyCat(Math.max(8, Math.round(pr() * .4)), g.x, g.y - 24, 'wellness');
            adjGuestSat(g, 'c', 6);
            recordBusGuestCompleted(g); recordVipGuestCompleted(g);
            if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
            finishGuestSatisfaction(g);
            g.mode = 'leave'; g.navKey = ''; g.wps = [];
          }
        }else{
          g.v = (g.v || 0) + dt;
          if(g.v > 10){
            stall.guestId = null;
            G.wq = G.wq.filter(i => i !== g.id);
            if(g.vip && G.vip) G.vip.active = false;
            adjGuestSat(g, 'c', -30); mood(g, 0);
            finishGuestSatisfaction(g, wtrOut ? 'porucha vody na toaletách' : 'na toaletách chýbal papier alebo čistota');
            g.mode = 'leave'; g.navKey = ''; g.wps = [];
          }
        }
      }
      return;
    }
    if(g.room !== undefined && G.rooms[g.room] && G.rooms[g.room].st === 1 && G.rooms[g.room].t === -1){ G.rooms[g.room].st = 0; G.rooms[g.room].t = 0; }
    if(!g.ratedDone) finishGuestSatisfaction(g);
    setNavTarget(g, 'leave', { zone: '', entry: [580, 1095], target: [580, 1225] });
    if(followWaypoints(g, 144, dt)) g.w = (g.w || 0) + dt * 11;
    else if(g.y >= 1210) g.dead = 1;
  });

  G.gs = G.gs.filter(g => !g.dead);
  G.wq = G.wq.filter(i => G.gs.find(g => g.id === i && g.mode === 'wc'));
  G.wcStalls.forEach(st => { if(st.guestId && !G.gs.find(g => g.id === st.guestId && g.mode === 'wc')) st.guestId = null; });
  G.showers.forEach(sh => { if(sh.guestId && !G.gs.find(g => g.id === sh.guestId && g.mode === 'shower')){ sh.guestId = null; if(sh.st === 1) sh.st = 0; } });
  G.gym.forEach(gm => { if(gm.guestId && !G.gs.find(g => g.id === gm.guestId && g.mode === 'gym')){ gm.guestId = null; if(gm.st === 1) gm.st = 0; } });
  G.pool.forEach(pl => { if(pl.guestId && !G.gs.find(g => g.id === pl.guestId && g.mode === 'pool')){ pl.guestId = null; if(pl.st === 1) pl.st = 0; } });
  G.sauna.forEach(sn => { if(sn.guestId && !G.gs.find(g => g.id === sn.guestId && g.mode === 'sauna')){ sn.guestId = null; if(sn.st === 1) sn.st = 0; } });
  G.cinema.forEach(cn => { if(cn.guestId && !G.gs.find(g => g.id === cn.guestId && g.mode === 'cinema')){ cn.guestId = null; if(cn.st === 1) cn.st = 0; } });
  G.casino.forEach(cs => { if(cs.guestId && !G.gs.find(g => g.id === cs.guestId && g.mode === 'casino')){ cs.guestId = null; if(cs.st === 1) cs.st = 0; } });
  G.skybar.forEach(sb => { if(sb.guestId && !G.gs.find(g => g.id === sb.guestId && g.mode === 'skybar')){ sb.guestId = null; if(sb.st === 1) sb.st = 0; } });
  G.heli.forEach(hl => { if(hl.guestId && !G.gs.find(g => g.id === hl.guestId && g.mode === 'heli')){ hl.guestId = null; if(hl.st === 1) hl.st = 0; } });
  (G.tables || []).forEach(tbl => { if(tbl.guestId && !G.gs.find(g => g.id === tbl.guestId && g.mode === 'eat')){ tbl.guestId = null; tbl.dish = false; tbl.eatT = 0; tbl.waitEatT = 0; } });

  const clearEastDead = (arr, mName) => { if(Array.isArray(arr)) arr.forEach(sp => { if(sp.guestId && !G.gs.find(g => g.id === sp.guestId && g.mode === mName)){ sp.guestId = null; if(sp.st === 1) sp.st = 0; } }); };
  clearEastDead(G.aquapark, 'aquapark');
  clearEastDead(G.massage,  'massage');
  clearEastDead(G.kids,     'kids');
  clearEastDead(G.bowling,  'bowling');
  clearEastDead(G.congress, 'congress');
  clearEastDead(G.boutique, 'boutique');
  clearEastDead(G.nightclub,'nightclub');
  clearEastDead(G.rooftop,  'rooftop');
  clearEastDead(G.vipwing,  'vipwing');

  G.rooms.forEach((r, i) => {
    if(r.st === 1 && r.t >= 0){
      r.t -= dt;
      if(r.t <= 0){
        r.st = 2; r.dirtyLinen = true;
        if(G.laundry) G.laundry.dirty = Math.min(10, (G.laundry.dirty || 0) + 1);
        const g = G.gs.find(a => a.room === i && (a.mode === 'sleep' || a.mode === 'go'));
        r.cash += g ? g.pay : Math.round(pr());
        if(g){
          g.navKey = ''; g.wps = [];
          if(!pickNextActivityForGuest(g)){
            recordBusGuestCompleted(g); recordVipGuestCompleted(g);
            if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
            finishGuestSatisfaction(g);
            g.mode = 'leave';
          }
        }
      }
    }
  });

  if(G.bus && G.bus.active && !G.gs.some(g => g.bus && g.busBatch === G.bus.batchId)) G.bus.active = false;

  const th = G.th;
  if(th){
    if(!th.fl){
      setNavTarget(th, 'th_in', { zone: '', entry: [580, 1095], target: [580, 915] });
      if(followWaypoints(th, 138, dt)) th.w = (th.w || 0) + dt * 12;
      else{
        th.fl = 1; th.navKey = ''; th.wps = [];
        if(G.desk > 0) G.desk = 0;
        else{ const rrRm = G.rooms.find(r => r.cash > 0); if(rrRm) rrRm.cash = Math.floor(rrRm.cash * .5); }
      }
    }else{
      setNavTarget(th, 'th_out', { zone: '', entry: [580, 1095], target: [580, 1225] });
      if(followWaypoints(th, 152, dt)) th.w = (th.w || 0) + dt * 12;
      else if(th.y > 1210) G.th = null;
    }
  }

  const magR = magnetRadius();
  const coopActive = role === 'host' && connected();
  const coopClose = coopActive && dist(G.p[0].x, G.p[0].y, G.p[1].x, G.p[1].y) < 125;

  G.p.forEach((p, i) => {
    if(i === 1 && (!net || !connected())) return;
    p.id = i;
    if(p.sprint > 0) p.sprint = Math.max(0, p.sprint - dt);
    const sp = spd(i), totalCap = cap(i);
    const [jx, jy] = p.j, m = Math.hypot(jx, jy);
    if(m > .05){
      const k = Math.min(1, m);
      p.x += jx / m * sp * k * dt; p.y += jy / m * sp * k * dt;
      p.ph += dt * 13; p.mv = 1;
    }else if(!p.botMove) p.mv = 0;
    col(p, OB, 9);

    if(p.warnT > 0){ p.warnT = Math.max(0, p.warnT - dt); if(p.warnT === 0) p.warn = ''; }

    if(p.bagRoom === undefined) p.bagRoom = -1;
    if(p.bagRoom < 0 && Array.isArray(G.luggage)){
      const lIdx = G.luggage.findIndex(lg => dist(p.x, p.y, lg.x, lg.y) < 34);
      if(lIdx >= 0){
        const lg = G.luggage.splice(lIdx, 1)[0];
        p.bagRoom = lg.room;
        p.bagReward = lg.reward;
        fx(p.x, p.y - 34, '🧳 Zanes do Izby ' + (lg.room + 1) + '!');
        snd('pick');
      }
    }

    if(G.suitcase && G.suitcase.active && dist(p.x, p.y, G.suitcase.x, G.suitcase.y) < 34){
      G.suitcase.active = false;
      const bType = Math.random() < .5 ? 'speed' : 'money';
      G.boost = { type: bType, rem: 25 };
      fx(p.x, p.y - 38, bType === 'speed' ? '⚡ 2x RÝCHLOSŤ!' : '💰 2x ZÁROBOK!');
      spawnSparks(p.x, p.y - 14, 18, 'star'); snd('boost', p.x, p.y - 14); vibe([40, 25, 40]);
    }
    if(G.th && dist(p.x, p.y, G.th.x, G.th.y) < 34){
      moneyCat(Math.round(55 * pr() / 14 * 10), G.th.x, G.th.y, 'events');
      if(S.stats) S.stats.thieves = (S.stats.thieves || 0) + 1;
      spawnSparks(G.th.x, G.th.y, 18, 'star'); progQuest('thief', 1);
      snd('cash', G.th.x, G.th.y); G.th = null; vibe([40, 30, 40]);
    }

    const handlingEvent = (typeof tryPlayerHandleEvent === 'function') ? tryPlayerHandleEvent(p, dt) : false;

    for(let ti = G.trash.length - 1; ti >= 0; ti--){
      const tr = G.trash[ti];
      if(dist(p.x, p.y, tr.x, tr.y) < 34){
        if(((p.st || 0) + (p.towels || 0) + (p.food || 0) + (p.trash || 0)) >= totalCap){ p.warn = 'PLNO!'; p.warnT = .6; }
        else{ p.trash = (p.trash || 0) + 1; G.trash.splice(ti, 1); spawnSparks(tr.x, tr.y, 6, 'recycle'); snd('pick'); }
      }
    }

    G.wcStalls.forEach(st => {
      if(st.dirty && dist(p.x, p.y, st.x + 28, st.y) < 42){
        if((p.st || 0) === 0){ p.warn = 'Chýba 🧻 zo Skladu!'; p.warnT = .6; }
        else{
          p.st--; st.dirty = false;
          if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1;
          progQuest('clean', 1);
          if(typeof progCoopTask === 'function') progCoopTask('clean', 1);
          item(p, st.x, st.y);
          spawnSparks(st.x, st.y, 10, 'star'); snd('clean', st.x, st.y);
        }
      }
    });

    if(hasT('shw')) G.showers.forEach(sh => {
      if(dist(p.x, p.y, sh.x, sh.y + 42) < 44){
        const needsTowels = (S.towels || 0) < 10, needsMop = sh.st === 2;
        if(needsTowels || needsMop){
          if((p.towels || 0) === 0 && (p.st || 0) === 0){ p.warn = 'Chýbajú 🧺 z Práčovne!'; p.warnT = .6; }
          else{
            if(needsTowels && ((p.towels || 0) > 0 || (p.st || 0) > 0)){
              if((p.towels || 0) > 0) p.towels--; else p.st--;
              S.towels = Math.min(10, (S.towels || 0) + 5); progQuest('wc', 1); item(p, sh.x, sh.y); snd('pick');
            }
            if(needsMop && ((p.towels || 0) > 0 || (p.st || 0) > 0)){
              if((p.towels || 0) > 0) p.towels--; else p.st--;
              sh.st = 0; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; progQuest('clean', 1);
              if(typeof progCoopTask === 'function') progCoopTask('clean', 1);
              item(p, sh.x, sh.y); spawnSparks(sh.x, sh.y, 12, 'star'); snd('clean', sh.x, sh.y);
            }
          }
        }
      }
    });

    if(hasT('rest')){
      if(dist(p.x, p.y, KITCHEN[0], KITCHEN[1] + 34) < 50 && G.kitchen && G.kitchen.stock > 0){
        if(((p.st || 0) + (p.towels || 0) + (p.food || 0) + (p.trash || 0)) >= totalCap){ p.warn = 'PLNO!'; p.warnT = .6; p.kitT = 0; }
        else{ p.kitT = (p.kitT || 0) + dt; if(p.kitT >= .25){ p.kitT = 0; G.kitchen.stock--; p.food = (p.food || 0) + 1; snd('pick'); } }
      }else p.kitT = 0;

      (G.tables || []).forEach(tbl => {
        if(dist(p.x, p.y, tbl.x, tbl.y + 24) < 46){
          if(tbl.dish && tbl.guestId && (p.food || 0) > 0){
            p.food--; tbl.dish = false; tbl.eatT = 3.5; fx(tbl.x, tbl.y - 20, '🍸🍽️'); spawnSparks(tbl.x, tbl.y - 8, 6, 'steam'); snd('pick');
          }
          if(tbl.dirty){ tbl.dirty = false; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; spawnSparks(tbl.x, tbl.y, 8, 'star'); snd('clean', tbl.x, tbl.y); }
        }
      });
    }

    let z = '';
    if(p.x > SUP_ROOM.x && p.x < SUP_ROOM.x + SUP_ROOM.w && p.y > SUP_ROOM.y && p.y < SUP_ROOM.y + SUP_ROOM.h) z = 'sup';
    else if(p.x > LAUN_ROOM.x && p.x < LAUN_ROOM.x + LAUN_ROOM.w && p.y > LAUN_ROOM.y && p.y < LAUN_ROOM.y + LAUN_ROOM.h) z = 'laun';
    else if(p.x > WC_ROOM.x && p.x < WC_ROOM.x + WC_ROOM.w && p.y > WC_ROOM.y && p.y < WC_ROOM.y + WC_ROOM.h && dist(p.x, p.y, WC_PAPER_RACK[0], WC_PAPER_RACK[1]) < 56) z = 'wc';
    else if(p.x > RECYC_ROOM.x && p.x < RECYC_ROOM.x + RECYC_ROOM.w && p.y > RECYC_ROOM.y && p.y < RECYC_ROOM.y + RECYC_ROOM.h && dist(p.x, p.y, RECYCLER_BINS[0], RECYCLER_BINS[1]) < 68) z = 'recyc';
    else if(dist(p.x, p.y, OFF_ZONE[0], OFF_ZONE[1]) < 56) z = 'off';
    else if(isNearDesk(p.x, p.y)) z = 'desk';
    else if(ws.built < bl().length && Math.abs(p.x - buildSpot()[0]) < buildSpot()[2] / 2 + 12 && Math.abs(p.y - buildSpot()[1]) < buildSpot()[3] / 2 + 12) z = 'bld';
    else{
      const rl = curRl();
      for(let r = 0; r < nrooms(); r++) if((rl[r] || 1) < 3 && dist(p.x, p.y, PAD(r)[0], PAD(r)[1]) < 34){ z = 'u' + r; break; }
      if(!z) for(let r = 0; r < nrooms(); r++) if(Math.abs(p.x - ROOMX[r][0]) < ROOM_W / 2 - 8 && Math.abs(p.y - ROOMX[r][1]) < ROOM_H / 2 - 8){ z = 'r' + r; break; }
    }
    if(z !== p.z){ p.z = z; if(!handlingEvent) p.pr = 0; }

    if(p.bagRoom >= 0 && p.bagRoom < nrooms() && (z === ('r' + p.bagRoom) || dist(p.x, p.y, ROOM_DOOR(p.bagRoom)[0], ROOM_DOOR(p.bagRoom)[1]) < 38)){
      const rIdx = p.bagRoom, rew = p.bagReward || 35;
      p.bagRoom = -1; p.bagReward = 0;
      moneyCat(rew, p.x, p.y - 30, 'tips');
      if(S.stats) S.stats.bags = (S.stats.bags || 0) + 1;
      const bagGuest = G.gs.find(a => a.room === rIdx);
      if(bagGuest) adjGuestSat(bagGuest, 's', 12);
      S.rate = cl(S.rate + .06, 1, 5);
      progQuest('bellhop', 1);
      if(typeof progCoopTask === 'function') progCoopTask('bags', 1);
      spawnSparks(p.x, p.y - 12, 12, 'star');
      fx(p.x, p.y - 46, '🧳 DORUČENÉ! +$' + rew);
      snd('cash', p.x, p.y);
    }

    if(handlingEvent){ /* riadené v tryPlayerHandleEvent */ }
    else if(!z) p.pr = 0;
    else if(z === 'bld' || z[0] === 'u'){
      p.pr = 0;
      const isb = z === 'bld', r = +z.slice(1), c = isb ? bcost(bl()[ws.built]) : ucost(r);
      const curPaid = isb ? (ws.paid || 0) : (ws.rp[r] || 0), pay = Math.min(c / 1.4 * dt, S.money, c - curPaid);
      if(pay > 0){
        S.money -= pay;
        if(isb) ws.paid = curPaid + pay; else ws.rp[r] = curPaid + pay;
        p.buildFxT = (p.buildFxT || 0) - dt;
        if(p.buildFxT <= 0){ const sp = isb ? buildSpot() : PAD(r); G.it.push({ x: p.x, y: p.y - 12, tx: sp[0], ty: sp[1], t: 0 }); p.buildFxT = .12; }
        if(Math.random() < .35) fx(p.x, p.y, '-');
      }
      if((isb ? (ws.paid || 0) : (ws.rp[r] || 0)) >= c - .01){
        if(isb){ ws.paid = 0; const b = bl()[ws.built]; snd('build', b[3], b[4]); burst(b[3], b[4]); ws.built++; markBgDirty(); }
        else{ ws.rp[r] = 0; const pad = PAD(r); snd('build', pad[0], pad[1]); burst(pad[0], pad[1]); ws.rl[r] = (ws.rl[r] || 1) + 1; progQuest('upgrade', 1); markBgDirty(); }
      }
    }else{
      let canAct = false;
      const curCarried = (p.st || 0) + (p.towels || 0) + (p.food || 0) + (p.trash || 0);
      if(z === 'sup'){ if(curCarried >= totalCap){ p.warn = 'PLNO!'; p.warnT = .6; } else canAct = true; }
      else if(z === 'laun'){ if(G.laundry && G.laundry.clean > 0 && curCarried < totalCap) canAct = true; else if(G.laundry && G.laundry.clean === 0){ p.warn = 'Práčovňa perie...'; p.warnT = .5; } }
      else if(z === 'recyc'){ if((p.trash || 0) > 0) canAct = true; }
      else if(z === 'wc'){ if(S.wp < 15){ if((p.st || 0) === 0){ p.warn = 'Chýba 🧻 zo Skladu!'; p.warnT = .6; } else canAct = true; } }
      else if(z === 'desk'){ if(hasValidWaitingGuest()){ if(hasFreeBuiltRoom()) canAct = true; else{ p.warn = hasDirtyBuiltRoom() ? 'Uprac izbu!' : 'Izby plné!'; p.warnT = .6; } } }
      else if(z === 'off') canAct = true;
      else if(z[0] === 'r'){
        const rm = G.rooms[+z.slice(1)];
        if(rm && rm.st === 2){
          if((p.towels || 0) === 0 && (p.st || 0) === 0){ p.warn = 'Chýba 🧺 z Práčovne!'; p.warnT = .6; }
          else canAct = true;
        }
      }

      if(!canAct) p.pr = 0;
      else{
        const myRole = (G.S.coopRoles && G.S.coopRoles[i]) || 'all';
        let roleMult = 1.0;
        if(role === 'host' && connected() && net){
          if(myRole === 'front' && (z === 'desk' || z === 'bld' || z[0] === 'u')) roleMult = 1.18;
          if(myRole === 'service' && (z === 'recyc' || z[0] === 'r' || z === 'laun' || z === 'wc')) roleMult = 1.18;
        }

        const baseNeed = { sup: .14, laun: .15, desk: .22, off: .35, wc: .18, recyc: .14 }[z] ?? .30;
        const teamworkSpeed = (coopClose && z !== 'off') ? 1.55 : 1.0;
        p.pr += (dt * teamworkSpeed * roleMult) / baseNeed;

        if(p.pr >= 1){
          p.pr = 0;
          if(z === 'sup' && curCarried < totalCap){ p.st = (p.st || 0) + 1; snd('pick'); }
          else if(z === 'laun' && G.laundry && G.laundry.clean > 0 && curCarried < totalCap){
            G.laundry.clean--; p.towels = (p.towels || 0) + 2;
            fx(LAUNDRY_SHELF[0], LAUNDRY_SHELF[1] - 32, '🧺 Čisté prádlo +2!');
            snd('pick');
          }else if(z === 'recyc' && (p.trash || 0) > 0){
            p.trash--; G.recycler.vib = .5;
            G.recycler.totalBins = (G.recycler.totalBins || 0) + 1;
            const bonus = (G.recycler.totalBins % 5 === 0) ? Math.round(pr() * 1.5) : 0;
            G.recycler.cash += Math.round(pr() * .65 + 16) + bonus;
            if(S.stats) S.stats.recycled = (S.stats.recycled || 0) + 1;
            S.rate = cl(S.rate + .06, 1, 5); progQuest('recycle', 1);
            if(typeof progCoopTask === 'function') progCoopTask('recycle', 1);
            item(p, RECYCLER_BINS[0], RECYCLER_BINS[1] - 6, 'recycle');
            fx(RECYCLER_BINS[0], RECYCLER_BINS[1] - 42, bonus > 0 ? '♻️ EKO BONUS +⭐!' : '♻️ +⭐');
            vibe(25); snd('recycle', RECYCLER_BINS[0], RECYCLER_BINS[1] - 6);
          }else if(z === 'off'){ if(i === myId && !manualUpOpen && !upDismissed && !p.botMove){ manualUpOpen = true; renderUpgradesList(); } }
          else if(z === 'desk') serve(true);
          else if(z === 'wc' && (p.st || 0) > 0 && S.wp < 15){ p.st--; S.wp = Math.min(15, S.wp + 5); progQuest('wc', 1); item(p, WC_PAPER_RACK[0], WC_PAPER_RACK[1]); snd('clean', WC_PAPER_RACK[0], WC_PAPER_RACK[1]); }
          else if(z[0] === 'r'){
            const k = +z.slice(1), r = G.rooms[k];
            if(r.st === 2 && ((p.towels || 0) > 0 || (p.st || 0) > 0)){
              if((p.towels || 0) > 0) p.towels--; else p.st--;
              r.st = 0; r.dirtyLinen = false;
              if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1;
              progQuest('clean', 1);
              if(typeof progCoopTask === 'function') progCoopTask('clean', 1);
              item(p, ROOMX[k][0] - 35, ROOMX[k][1]);
              spawnSparks(ROOMX[k][0], ROOMX[k][1], 14, 'star'); snd('clean', ROOMX[k][0], ROOMX[k][1]);
            }
          }
        }
      }
    }

    if(G.desk > 0 && dist(p.x, p.y, 655, 855) < magR){ const v = G.desk; G.desk = 0; pick(p, 655, 855, v, 'rooms'); }
    if((G.tipsJar || 0) > 0 && dist(p.x, p.y, TIPS_JAR[0], TIPS_JAR[1]) < magR){ const v = G.tipsJar; G.tipsJar = 0; pick(p, TIPS_JAR[0], TIPS_JAR[1], v, 'tips'); }
    if(G.recycler && G.recycler.cash > 0 && dist(p.x, p.y, RECYCLER_CASH[0], RECYCLER_CASH[1]) < magR){ const v = G.recycler.cash; G.recycler.cash = 0; pick(p, RECYCLER_CASH[0], RECYCLER_CASH[1], v, 'recycle'); }
    for(let k = 0; k < nrooms(); k