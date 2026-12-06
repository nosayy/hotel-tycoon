const RATE_DECAY = 0.012;

/* ===== POMOCNÉ PEŇAŽNÉ A ZÁCHRANNÉ FUNKCIE (zaručujú zápis a pripísanie financií) ===== */
function moneyCat(amt, x, y, cat = 'events'){
  if(!Number.isFinite(amt) || amt <= 0) return;
  const val = Math.round(amt);
  if(G && G.S){
    G.S.money = (Number(G.S.money) || 0) + val;
    if(G.S.stats) G.S.stats.earned = (G.S.stats.earned || 0) + val;
    if(typeof recordIncome === 'function') recordIncome(cat, val);
    else if(G.S.eco && G.S.eco.income){
      G.S.eco.income[cat] = (G.S.eco.income[cat] || 0) + val;
    }
    if(typeof progQuest === 'function') progQuest('money', val);
    if(typeof syncCoopMoney === 'function') syncCoopMoney();
  }
  if(typeof fx === 'function') fx(x, y, '+$' + val);
  if(typeof burst === 'function') burst(x, y);
  if(typeof snd === 'function') snd('cash', x, y);
  if(G && Array.isArray(G.bl)){
    G.bl.push({ x, y, t: 0, d: 0.65, v: val, cat, credited: true });
  }
}

function pick(p, x, y, v, cat = 'rooms'){
  if(!Number.isFinite(v) || v <= 0) return;
  const val = Math.round(v);
  if(G && G.S){
    G.S.money = (Number(G.S.money) || 0) + val;
    if(G.S.stats) G.S.stats.earned = (G.S.stats.earned || 0) + val;
    if(typeof recordIncome === 'function') recordIncome(cat, val);
    else if(G.S.eco && G.S.eco.income){
      G.S.eco.income[cat] = (G.S.eco.income[cat] || 0) + val;
    }
    if(typeof progQuest === 'function') progQuest('money', val);
    if(typeof syncCoopMoney === 'function') syncCoopMoney();
  }
  if(typeof fx === 'function') fx(x, y, '+$' + val);
  if(typeof burst === 'function') burst(x, y);
  if(typeof snd === 'function') snd('cash', x, y);
  if(typeof vibe === 'function') vibe(20);
  if(G && Array.isArray(G.bl)){
    G.bl.push({ x, y, t: 0, d: 0.65, v: val, cat, credited: true });
  }
}

function catchThiefReward(tx, ty){
  if(!G || !G.th) return;
  const recovered = (G.th.stole || 0) + (G.th.walletStole || 0);
  const reward = 120 + recovered;
  G.th = null;
  moneyCat(reward, tx, ty, 'events');
  if(G.S && G.S.stats) G.S.stats.thieves = (G.S.stats.thieves || 0) + 1;
  if(typeof fx === 'function') fx(tx, ty - 30, t('🚨 ZLODEJ CHYTENÝ! +${amount}', { amount: reward }));
}

function getHygieneInspectionReward(){
  const base = 220 + (G && G.hygiene ? (G.hygiene.streak || 0) * 60 : 0);
  const mult = typeof getWorld === 'function' && getWorld() ? (getWorld().payMult || 1) : 1;
  return Math.round(base * mult);
}

function recordInvestment(pay){
  if(!G || !G.S || !Number.isFinite(pay) || pay <= 0) return;
  if(typeof recordCapex === 'function') recordCapex(pay);
  else if(G.S.eco){
    if(!G.S.eco.investments) G.S.eco.investments = 0;
    G.S.eco.investments += pay;
  }
}

function spawnTrash(){
  if(!G) return;
  if(!Array.isArray(G.trash)) G.trash = [];
  if(G.trash.length >= 10) return;
  const kinds = ['can', 'cup', 'trash', 'paper', 'banana', 'bottle'];
  const k = kinds[Math.floor(Math.random() * kinds.length)];
  const ob = typeof obs === 'function' ? obs() : [];
  const spots = [
    [580 + (Math.random() - 0.5) * 200, 980 + (Math.random() - 0.5) * 160],
    [450 + (Math.random() - 0.5) * 150, 850 + (Math.random() - 0.5) * 120],
    [720 + (Math.random() - 0.5) * 150, 950 + (Math.random() - 0.5) * 140],
    [520 + (Math.random() - 0.5) * 220, 640 + (Math.random() - 0.5) * 80]
  ];
  const chosen = spots[Math.floor(Math.random() * spots.length)];
  const [tx, ty] = (typeof findNearestFree === 'function')
    ? findNearestFree(chosen[0], chosen[1], ob, 12)
    : chosen;
  if(typeof nid === 'undefined') window.nid = 100;
  G.trash.push({ id: nid++, x: Math.round(tx), y: Math.round(ty), k, kind: k });
}

function sim(dt){
  const S = G.S, OB = obs(), ws = getWorldState();
  const stfAll = S.staff || {};
  const wId = curWorldId();

  if(!S.clock || typeof S.clock !== 'object') S.clock = { elapsed: 0, dayOffset: 0 };
  S.clock.elapsed = Math.max(0, Number(S.clock.elapsed) || 0) + dt;
  if(typeof updateTutorial === 'function') updateTutorial();
  if(typeof updateEconomy === 'function') updateEconomy(dt);
  if(typeof updateHQ === 'function') updateHQ(dt);
  if(typeof updateDynamicEvents === 'function') updateDynamicEvents(dt);
  updateHotSpot(dt);
  S.rate = cl(S.rate - RATE_DECAY * worldRule().decay * Math.min(1, Math.max(0, (curBuilt() - 6) / 12)) * (S.rate - 1) * dt, 1, 5);
  ws.stars = S.rate;

  const pwrOut = typeof isPowerOut === 'function' && isPowerOut();
  const wtrOut = (typeof isWaterOut === 'function' && isWaterOut()) || (wId === 2 && ws.env && ws.env.frozenPipes);
  const inMult = typeof getWeatherIndoorMult === 'function' ? getWeatherIndoorMult() : 1;

  if(!G.fever) G.fever = { rem: 0, streak: 0, streakT: 0 };
  if(G.fever.rem > 0) G.fever.rem = Math.max(0, G.fever.rem - dt);
  if(G.fever.streakT > 0){
    G.fever.streakT = Math.max(0, G.fever.streakT - dt);
    if(G.fever.streakT === 0) G.fever.streak = 0;
  }

  if(!G.rush) G.rush = { active: false, timer: 120, rem: 0, goals: null };
  if(!G.rush.active){
    G.rush.timer -= dt;
    if(G.rush.timer <= 0 && curBuilt() >= 1 && (!G.bus || !G.bus.active) && (!G.party || !G.party.active)){
      const stat = S.stats || makeDefaultStats();
      G.rush.timer = 135; G.rush.active = true; G.rush.rem = 60;
      G.rush.goals = {
        guests: { base: stat.guests || 0, target: 4 },
        cleaned: { base: stat.cleaned || 0, target: 3 },
        bags: { base: stat.bags || 0, target: 2 }
      };
      snd('alarm'); fx(580, 1110, '🔥 RUSH HOUR! Rýchly príliv hostí!');
    }
  }else{
    G.rush.rem -= dt;
    if(G.rush.rem <= 0){
      const goals = G.rush.goals;
      if(goals && S.stats){
        const guestDone = (S.stats.guests || 0) - goals.guests.base >= goals.guests.target;
        const cleanDone = (S.stats.cleaned || 0) - goals.cleaned.base >= goals.cleaned.target;
        const bagDone = (S.stats.bags || 0) - goals.bags.base >= goals.bags.target;
        const completed = [guestDone, cleanDone, bagDone].filter(Boolean).length;
        if(completed >= 2){
          S.stats.rushStreak = (S.stats.rushStreak || 0) + 1;
          S.stats.rushWins = (S.stats.rushWins || 0) + 1;
          const rewardBase = 300 + Math.min(5, S.stats.rushStreak) * 70;
          const reward = typeof getScaledTaskReward === 'function' ? getScaledTaskReward(rewardBase, 18) : Math.round(rewardBase * getWorld().payMult);
          moneyCat(reward, 580, 930, 'events');
          S.rate = cl(S.rate + 0.12, 1, 5);
          fx(580, 895, t('🔥 RUSH SPLNENÝ! +${amount}', { amount: reward }));
          burst(580, 930); snd('boost', 580, 930);
        }else{
          S.stats.rushStreak = 0;
          fx(580, 895, t('🔥 RUSH NEÚPLNÝ · skús to znova'));
        }
      }
      G.rush.active = false;
      G.rush.goals = null;
    }
  }

  const isWorldParty = (wId === 1 && ws.env && ws.env.partyActive);
  if(!G.party) G.party = { active: false, timer: 165, rem: 0 };
  if(!G.party.active && !isWorldParty){
    G.party.timer -= dt;
    if(G.party.timer <= 0 && curBuilt() >= 3 && !G.rush.active && (!G.bus || !G.bus.active)){
      G.party.timer = 175; G.party.active = true; G.party.rem = 25;
      snd('boost', 580, 960); burst(580, 960);
      fx(580, 1110, '🎉 VIP PÁRTY! +50% ZISK HOTELA!');
    }
  }else if(G.party.active){
    G.party.rem -= dt;
    if(G.q.length < 5 && Math.random() < 0.35 * dt) spawnGuestAtEntrance(true, false, 0, false);
    if(G.party.rem <= 0) G.party.active = false;
  }

  if(!G.hygiene) G.hygiene = { active: false, timer: 140, rem: 0, streak: 0 };
  if(!isFinite(G.hygiene.streak)) G.hygiene.streak = 0;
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
        G.hygiene.streak = Math.min(5, (G.hygiene.streak || 0) + 1);
        const bonus = getHygieneInspectionReward();
        S.rate = cl(S.rate + .20, 1, 5);
        moneyCat(bonus, 580, 930, 'events');
        addGuestReview(true);
        burst(580, 930); snd('boost', 580, 930);
        fx(580, 895, t('🧼 KONTROLA OK! +${amount} & +0.2 ⭐', { amount: bonus }));
      }else{
        G.hygiene.streak = 0;
        const fine = typeof getScaledFine === 'function'
          ? getScaledFine(110)
          : Math.min(Math.floor(S.money), Math.round(110 * getWorld().payMult));
        S.money -= fine;
        if(typeof recordExpense === 'function') recordExpense('cleaning', fine);
        S.rate = cl(S.rate - .18, 1, 5);
        addGuestReview(false);
        snd('alarm');
        fx(580, 895, t('🧼 POKUTA HYGIENY -${amount} & -⭐', { amount: fine }));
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
        const vipCols = ['#facc15', '#a855f7', '#0ea5e9', '#ef4444', '#f8fafc'];
        freeSpot.st = 1;
        freeSpot.stay = 18;
        freeSpot.color = vipCols[Math.floor(Math.random() * vipCols.length)];
        spawnSparks(freeSpot.x, freeSpot.y, 10, 'star');
        if(G.q.length < 7 && (!G.bus || !G.bus.active)){
          if(spawnGuestAtEntrance(true, false, 0, false, freeSpot.x, 1205)){
            fx(freeSpot.x, freeSpot.y - 26, '🚘 VIP hosť zaparkoval!');
          }
        }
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
          fx(p.x, p.y - 20, t('🅿️ Parkovné +${amount}', { amount: fee }));
        }
      }
    });
  }

  const isBlizzard = (wId === 2 && ws.env && ws.env.blizzard);
  if(!Array.isArray(G.cars)) G.cars = [];
  const demandMult = typeof getPriceDemandMult === 'function' ? getPriceDemandMult() : 1;
  G.tt.car = (G.tt.car || 5) - dt * (G.rush.active ? 2.1 : 1.0) * demandMult;
  if(G.tt.car <= 0 && G.cars.length < 2 && G.q.length < 6 && (!G.bus || G.bus.state === 'idle') && !isBlizzard){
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
    if(G.bus.timer <= 0 && curBuilt() > 0 && !isBlizzard){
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
    G.th = { x: 580, y: 1205, fl: 0, stole: 0, inZone: '', wps: [], navKey: '' };
    snd('alarm'); vibe([80, 50, 80]);
  }

  updateServiceOperations(dt, S, pwrOut, wtrOut, inMult, chefPay);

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
    if(g.mode === 'garden')   return handleAttractionArrival('gdn',  'gardenIdx', G.garden, null, [1230, 200], null, 'garden', 7.0);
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
    const exit = getGuestExitDestination(g);
    setNavTarget(g, 'leave_' + g.entrance, { zone: '', entry: exit.entry, target: exit.target });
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
  clearEastDead(G.garden,   'garden');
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
        let stolen = 0, walletLoss = 0;
        if(G.desk > 0){ stolen = G.desk; G.desk = 0; }
        else{ const rrRm = G.rooms.find(r => r.cash > 0); if(rrRm){ stolen = Math.floor(rrRm.cash * .5); rrRm.cash -= stolen; } }
        if(stolen <= 0){
          stolen = Math.min(Math.floor(G.S.money), typeof getScaledTheftAmount === 'function' ? getScaledTheftAmount() : 100);
          walletLoss = stolen;
          G.S.money -= walletLoss;
        }
        if(stolen > 0){
          th.stole = (th.stole || 0) + stolen;
          th.walletStole = (th.walletStole || 0) + walletLoss;
          if(!S.eco.expense.thief) S.eco.expense.thief = 0;
          S.eco.expense.thief += walletLoss;
          fx(th.x, th.y - 35, t('🚨 Krádež -${amount}!', { amount: stolen }));
        }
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
        const prompted = typeof requestReceptionPrompt === 'function'
          ? requestReceptionPrompt(i, 'luggage')
          : i === myId && typeof openLuggageMinigame === 'function'
            ? (openLuggageMinigame(), true)
            : false;
        if(!prompted && i === myId){
          const lg = G.luggage[lIdx];
          p.bagRoom = lg.room;
          p.bagReward = lg.reward;
          G.luggage.splice(lIdx, 1);
          fx(p.x, p.y - 34, t('🧳 Zanes do izby {room}!', { room: lg.room + 1 }));
        }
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
      catchThiefReward(G.th.x, G.th.y);
      vibe([40, 30, 40]);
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
          if(typeof item === 'function') item(p, st.x, st.y);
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
              S.towels = Math.min(10, (S.towels || 0) + 5); progQuest('wc', 1); if(typeof item === 'function') item(p, sh.x, sh.y); snd('pick');
            }
            if(needsMop && ((p.towels || 0) > 0 || (p.st || 0) > 0)){
              if((p.towels || 0) > 0) p.towels--; else p.st--;
              sh.st = 0; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; progQuest('clean', 1);
              if(typeof progCoopTask === 'function') progCoopTask('clean', 1);
              if(typeof item === 'function') item(p, sh.x, sh.y); spawnSparks(sh.x, sh.y, 12, 'star'); snd('clean', sh.x, sh.y);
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
      for(const t of ATTR_TYPES){ if(!hasT(t) || attrLvl(t) >= 3) continue; const pd = attrPad(t); if(pd && dist(p.x, p.y, pd[0], pd[1]) < 34){ z = 'at:' + t; break; } }
      if(!z) for(let r = 0; r < nrooms(); r++) if((rl[r] || 1) < 3 && dist(p.x, p.y, PAD(r)[0], PAD(r)[1]) < 34){ z = 'u' + r; break; }
      const rw = getRoomW(), rh = getRoomH();
      if(!z) for(let r = 0; r < nrooms(); r++){
        const [rx, ry] = getRoomPos(r);
        if(Math.abs(p.x - rx) < rw / 2 - 8 && Math.abs(p.y - ry) < rh / 2 - 8){ z = 'r' + r; break; }
      }
    }
    if(z !== p.z){ p.z = z; p.upLock = false; if(!handlingEvent) p.pr = 0; }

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
      fx(p.x, p.y - 46, t('🧳 DORUČENÉ! +${amount}', { amount: rew }));
    }

    if(handlingEvent){ /* riadené v tryPlayerHandleEvent */ }
    else if(!z) p.pr = 0;
    else if(z.startsWith('at:')){
      p.pr = 0;
      const typeKey = z.slice(3), c = attrCost(typeKey), cp = (ws.ap && ws.ap[typeKey]) || 0, pay = Math.min(c / 1.4 * dt, S.money, c - cp);
      if(canContinueUpgrade(p) && pay > 0){
        S.money -= pay; recordInvestment(pay); ws.ap[typeKey] = cp + pay;
        p.buildFxT = (p.buildFxT || 0) - dt;
        if(p.buildFxT <= 0){ const pd = attrPad(typeKey); G.it.push({ x: p.x, y: p.y - 12, tx: pd[0], ty: pd[1], t: 0 }); p.buildFxT = .12; }
        if(Math.random() < .35) fx(p.x, p.y, '-');
      }
      if((ws.ap[typeKey] || 0) >= c - .01){
        const pd = attrPad(typeKey); ws.ap[typeKey] = 0; ws.al[typeKey] = attrLvl(typeKey) + 1;
        p.upLock = true;
        snd('build', pd[0], pd[1]); burst(pd[0], pd[1]); progQuest('upgrade', 1); markBgDirty();
        fx(pd[0], pd[1] - 30, t('⭐ Úroveň {level}!', { level: ws.al[typeKey] }));
      }
    }
    else if(z === 'bld' || z[0] === 'u'){
      p.pr = 0;
      const isb = z === 'bld', r = +z.slice(1), c = isb ? bcost(bl()[ws.built]) : ucost(r);
      const curPaid = isb ? (ws.paid || 0) : (ws.rp[r] || 0), pay = Math.min(c / 1.4 * dt, S.money, c - curPaid);
      if(canContinueUpgrade(p) && pay > 0){
        S.money -= pay;
        recordInvestment(pay);
        if(isb) ws.paid = curPaid + pay; else ws.rp[r] = curPaid + pay;
        p.buildFxT = (p.buildFxT || 0) - dt;
        if(p.buildFxT <= 0){ const sp = isb ? buildSpot() : PAD(r); G.it.push({ x: p.x, y: p.y - 12, tx: sp[0], ty: sp[1], t: 0 }); p.buildFxT = .12; }
        if(Math.random() < .35) fx(p.x, p.y, '-');
      }
      if((isb ? (ws.paid || 0) : (ws.rp[r] || 0)) >= c - .01){
        p.upLock = true;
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
        const playerSpeed = z[0] === 'r' && typeof playerWorkMult === 'function' ? playerWorkMult() : 1;
        p.pr += (dt * teamworkSpeed * roleMult * playerSpeed) / baseNeed;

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
            if(typeof item === 'function') item(p, RECYCLER_BINS[0], RECYCLER_BINS[1] - 6, 'recycle');
            fx(RECYCLER_BINS[0], RECYCLER_BINS[1] - 42, bonus > 0 ? '♻️ EKO BONUS +⭐!' : '♻️ +⭐');
            vibe(25); snd('recycle', RECYCLER_BINS[0], RECYCLER_BINS[1] - 6);
          }else if(z === 'off'){ if(i === myId && !manualUpOpen && !upDismissed && !p.botMove){ manualUpOpen = true; renderUpgradesList(); } }
          else if(z === 'desk'){
            const prompted = typeof requestReceptionPrompt === 'function'
              ? requestReceptionPrompt(i, 'checkin')
              : i === myId && typeof openCheckinMinigame === 'function'
                ? (openCheckinMinigame(), true)
                : false;
            if(!prompted && i === myId) serve(true);
          }
          else if(z === 'wc' && (p.st || 0) > 0 && S.wp < 15){ p.st--; S.wp = Math.min(15, S.wp + 5); progQuest('wc', 1); if(typeof item === 'function') item(p, WC_PAPER_RACK[0], WC_PAPER_RACK[1]); snd('clean', WC_PAPER_RACK[0], WC_PAPER_RACK[1]); }
          else if(z[0] === 'r'){
            const k = +z.slice(1), r = G.rooms[k];
            if(r.st === 2 && ((p.towels || 0) > 0 || (p.st || 0) > 0)){
              if((p.towels || 0) > 0) p.towels--; else p.st--;
              r.st = 0; r.dirtyLinen = false;
              if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1;
              progQuest('clean', 1);
              if(typeof progCoopTask === 'function') progCoopTask('clean', 1);
              if(typeof item === 'function') item(p, getRoomPos(k)[0] - 35, getRoomPos(k)[1]);
              spawnSparks(getRoomPos(k)[0], getRoomPos(k)[1], 14, 'star'); snd('clean', getRoomPos(k)[0], getRoomPos(k)[1]);
            }
          }
        }
      }
    }

    if(G.desk > 0 && dist(p.x, p.y, 655, 855) < magR){ const v = G.desk; G.desk = 0; pick(p, 655, 855, v, 'rooms'); }
    if((G.tipsJar || 0) > 0 && dist(p.x, p.y, TIPS_JAR[0], TIPS_JAR[1]) < magR){ const v = G.tipsJar; G.tipsJar = 0; pick(p, TIPS_JAR[0], TIPS_JAR[1], v, 'tips'); }
    if(G.recycler && G.recycler.cash > 0 && dist(p.x, p.y, RECYCLER_CASH[0], RECYCLER_CASH[1]) < magR){ const v = G.recycler.cash; G.recycler.cash = 0; pick(p, RECYCLER_CASH[0], RECYCLER_CASH[1], v, 'recycle'); }
    for(let k = 0; k < nrooms(); k++){ const r = G.rooms[k]; if(r.cash > 0 && dist(p.x, p.y, PILE(k)[0], PILE(k)[1]) < magR){ const v = r.cash; r.cash = 0; pick(p, PILE(k)[0], PILE(k)[1], v, 'rooms'); } }
    if(hasT('shw')) G.showers.forEach(sh => { if(sh.cash > 0 && dist(p.x, p.y, sh.x, sh.y + 42) < magR){ const v = sh.cash; sh.cash = 0; pick(p, sh.x, sh.y + 42, v, 'wellness'); } });
    if(hasT('gym')) G.gym.forEach(gm => { if(gm.cash > 0 && dist(p.x, p.y, gm.x, gm.y + 42) < magR){ const v = gm.cash; gm.cash = 0; pick(p, gm.x, gm.y + 42, v, 'gym'); } });
    if(hasT('pool')) G.pool.forEach(pl => { if(pl.cash > 0 && dist(p.x, p.y, pl.x, pl.y + 15) < magR){ const v = pl.cash; pl.cash = 0; pick(p, pl.x, pl.y + 15, v, 'wellness'); } });
    if(hasT('sauna')) G.sauna.forEach(sn => { if(sn.cash > 0 && dist(p.x, p.y, sn.x, sn.y + 15) < magR){ const v = sn.cash; sn.cash = 0; pick(p, sn.x, sn.y + 15, v, 'wellness'); } });
    if(hasT('cinema')) G.cinema.forEach(cn => { if(cn.cash > 0 && dist(p.x, p.y, cn.x, cn.y + 38) < magR){ const v = cn.cash; cn.cash = 0; pick(p, cn.x, cn.y + 38, v, 'cinema'); } });
    if(hasT('casino')) G.casino.forEach(cs => { if(cs.cash > 0 && dist(p.x, p.y, cs.x, cs.y + 42) < magR){ const v = cs.cash; cs.cash = 0; pick(p, cs.x, cs.y + 42, v, 'casino'); } });
    if(hasT('skybar')) G.skybar.forEach(sb => { if(sb.cash > 0 && dist(p.x, p.y, sb.x, sb.y + 40) < magR){ const v = sb.cash; sb.cash = 0; pick(p, sb.x, sb.y + 40, v, 'skybar'); } });
    if(hasT('heli')) G.heli.forEach(hl => { if(hl.cash > 0 && dist(p.x, p.y, hl.x, hl.y + 42) < magR){ const v = hl.cash; hl.cash = 0; pick(p, hl.x, hl.y + 42, v, 'heli'); } });
    if(hasT('rest')) (G.tables || []).forEach(tbl => { if(tbl.cash > 0 && dist(p.x, p.y, tbl.x + 18, tbl.y - 16) < magR){ const v = tbl.cash; tbl.cash = 0; pick(p, tbl.x + 18, tbl.y - 16, v, 'rest'); } });

    const pickEastCash = (arr, oy = 25) => {
      if(Array.isArray(arr)) arr.forEach(sp => {
        if(sp.cash > 0 && dist(p.x, p.y, sp.x, sp.y + oy) < magR){
          const v = sp.cash; sp.cash = 0; pick(p, sp.x, sp.y + oy, v, 'east');
        }
      });
    };
    if(hasT('aquapark')) pickEastCash(G.aquapark, 20);
    if(hasT('garden')) pickEastCash(G.garden, 25);
    if(hasT('massage')) pickEastCash(G.massage, 30);
    if(hasT('kids')) pickEastCash(G.kids, 30);
    if(hasT('bowling')) pickEastCash(G.bowling, 30);
    if(hasT('congress')) pickEastCash(G.congress, 35);
    if(hasT('boutique')) pickEastCash(G.boutique, 28);
    if(hasT('nightclub')) pickEastCash(G.nightclub, 32);
    if(hasT('rooftop')) pickEastCash(G.rooftop, 30);
    if(hasT('vipwing')) pickEastCash(G.vipwing, 45);
    if(hasT('parking')) pickEastCash(G.parking, -22);
  });

  updateStaffSimulation(dt, S, stfAll, OB);

  G.fx.forEach(f => f.t += dt); G.fx = G.fx.filter(f => f.t < 1);

  /* Bezpečné dokončenie letu mincí do počítadla */
  G.bl.forEach(b => {
    b.t += dt;
    if(!b.credited && b.t >= (b.d || 0.65)){
      b.credited = true;
      if(G.S){
        const val = Number(b.v) || 0;
        G.S.money = (Number(G.S.money) || 0) + val;
        if(G.S.stats) G.S.stats.earned = (G.S.stats.earned || 0) + val;
        if(typeof recordIncome === 'function') recordIncome(b.cat || 'rooms', val);
      }
    }
  });
  G.bl = G.bl.filter(b => b.t < (b.d || 0.65));
  G.it.forEach(i => i.t += dt); G.it = G.it.filter(i => i.t < .45);
      }
