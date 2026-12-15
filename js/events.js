/* =========================================================
   ETAPA 4: DYNAMICKÉ UDALOSTI & EVENT MANAGER
   ========================================================= */

function ensureDynEvents(){
  if(!G) return null;
  if(!G.dynEv || typeof G.dynEv !== 'object'){
    G.dynEv = { timer: 55, active: null, weather: 0, history: 0 };
  }
  if(!isFinite(G.dynEv.timer)) G.dynEv.timer = 55;
  if(!isFinite(G.dynEv.weather)) G.dynEv.weather = 0;
  if(!G.dynEv.successByType || typeof G.dynEv.successByType !== 'object') G.dynEv.successByType = {};
  if(!G.dynEv.failureByType || typeof G.dynEv.failureByType !== 'object') G.dynEv.failureByType = {};
  if(!Number.isFinite(G.dynEv.successCount)) G.dynEv.successCount = 0;
  if(!Number.isFinite(G.dynEv.failureCount)) G.dynEv.failureCount = 0;
  if(!G.dynEv.weddingDiagnostics || typeof G.dynEv.weddingDiagnostics !== 'object'){
    G.dynEv.weddingDiagnostics = {
      checks: 0, blockedByBuild: 0, waitingForRooms: 0, blockedByQueue: 0,
      blockedByBus: 0, eligible: 0, offered: 0, selected: 0,
      spawnAttempts: 0, spawnedGuests: 0, started: 0
    };
  }
  if(!Number.isFinite(G.dynEv.weddingDiagnostics.waitingForRooms)) G.dynEv.weddingDiagnostics.waitingForRooms = 0;
  return G.dynEv;
}

const isPowerOut = () => !!(G && G.dynEv && G.dynEv.active && G.dynEv.active.type === 'blackout');
const isWaterOut = () => !!(G && G.dynEv && G.dynEv.active && G.dynEv.active.type === 'water');
const isFireActive = () => !!(G && G.dynEv && G.dynEv.active && G.dynEv.active.type === 'fire');
const isStormActive = () => !!(G && G.dynEv && G.dynEv.weather > 0);
const getWeatherIndoorMult = () => isStormActive() ? 1.45 : 1.0;

function getEventTargetSpot(ev){
  if(!ev) return null;
  if(ev.type === 'blackout') return ELEC_BOX;
  if(ev.type === 'water') return WATER_VALVE;
  if(ev.type === 'fire') return FIRE_SPOT;
  if(ev.type === 'medical' || ev.type === 'pool_rescue'){
    const g = G && G.gs ? G.gs.find(x => x.id === ev.guestId) : null;
    return g ? [g.x, g.y] : [ev.x || 580, ev.y || 960];
  }
  return null;
}

function getEventBannerText(){
  const d = G && G.dynEv;
  if(!d) return '';
  if(d.active){
    const ev = d.active;
    const rem = Math.max(0, Math.ceil(ev.rem || 0));
    if(ev.type === 'blackout') return t('⚡ VÝPADOK ELEKTRINY · {seconds}s', { seconds: rem });
    if(ev.type === 'water') return t('🚰 PORUCHA VODY · {seconds}s', { seconds: rem });
    if(ev.type === 'fire') return t('🔥 POŽIAR PRI REŠTAURÁCII · {seconds}s', { seconds: rem });
    if(ev.type === 'medical') return t('🩺 HOSŤ POTREBUJE POMOC · {seconds}s', { seconds: rem });
    if(ev.type === 'pool_rescue') return t('🛟 ZÁCHRANA PRI BAZÉNE · {seconds}s', { seconds: rem });
    if(ev.type === 'wedding') return t('💍 SVADBA ({served}/{total}) · {seconds}s', { served: ev.served || 0, total: ev.total || 3, seconds: rem });
  }
  if(d.weather > 0) return t('⛈️ BÚRKA (+45% VNÚTRI) · {seconds}s', { seconds: Math.ceil(d.weather) });
  return '';
}

function getRepairCostForEvent(ev){
  if(!ev || !G) return 0;
  const repairCosts = { blackout: 60, water: 55, fire: 100, medical: 45, pool_rescue: 0 };
  const repairBase = repairCosts[ev.type] ?? 220;
  if(repairBase <= 0) return 0;
  return typeof getScaledFine === 'function'
    ? Math.min(Math.floor(G.S.money), getScaledFine(repairBase))
    : Math.round(repairBase * getWorld().payMult);
}

function completeDynamicEventSuccess(ev, px, py){
  if(!ev || !G) return;
  const d = ensureDynEvents();
  const wMult = getWorld().payMult;
  const repairCost = getRepairCostForEvent(ev);
  const repairCategory = ev.type === 'blackout'
    ? 'power'
    : ev.type === 'water'
      ? 'water'
      : ev.type === 'fire' ? 'repairs' : 'maint';
  const actualRepairCost = Math.min(Math.floor(G.S.money), repairCost);
  if(actualRepairCost > 0){
    G.S.money -= actualRepairCost;
    if(typeof recordExpense === 'function') recordExpense(repairCategory, actualRepairCost, true);
  }
  let rew = typeof getScaledTaskReward === 'function'
    ? getScaledTaskReward(ev.reward || 120, 18)
    : Math.round((ev.reward || 120) * wMult);
  if(typeof sk === 'function' && sk('eco_profit') > 0) rew = Math.round(rew * (1 + 0.08 * sk('eco_profit')));

  const sx = px !== undefined ? px : (ev.x || 580);
  const sy = py !== undefined ? py : (ev.y || 900);

  if(typeof moneyCat === 'function') rew = moneyCat(rew, sx, sy - 20, 'events');
  else money(rew, sx, sy - 20);

  G.S.rate = cl(G.S.rate + (ev.repGain || 0.10), 1, 5);
  spawnSparks(sx, sy, 18, 'star');
  snd('boost', sx, sy);
  vibe([30, 20, 40]);

  if(ev.type === 'blackout') fx(sx, sy - 44, t('⚡ ELEKTRINA OPRAVENÁ! +${amount}', { amount: rew }));
  else if(ev.type === 'water') fx(sx, sy - 44, t('🚰 VODA OPRAVENÁ! +${amount}', { amount: rew }));
  else if(ev.type === 'fire') fx(sx, sy - 44, t('🔥 POŽIAR UHASENÝ! +${amount}', { amount: rew }));
  else if(ev.type === 'medical' || ev.type === 'pool_rescue'){
    const g = G.gs.find(x => x.id === ev.guestId);
    if(g){
      g.medLock = false;
      if(typeof adjGuestSat === 'function'){ adjGuestSat(g, 's', 25); adjGuestSat(g, 'c', 10); }
    }
    fx(sx, sy - 44, ev.type === 'pool_rescue'
      ? t('🛟 PLAVČÍK ZACHRÁNIL HOSŤA! +${amount}', { amount: rew })
      : t('🩺 HOSŤ ZACHRÁNENÝ! +${amount}', { amount: rew }));
  }else if(ev.type === 'wedding'){
    fx(580, 910, t('💍 SVADBA ÚSPEŠNÁ! +${amount} & +⭐', { amount: rew }));
    burst(580, 930);
  }

  d.history = (d.history || 0) + 1;
  d.successCount++;
  d.successByType[ev.type] = (d.successByType[ev.type] || 0) + 1;
  d.active = null;
}

function failDynamicEvent(ev){
  if(!ev || !G) return;
  const d = ensureDynEvents();
  const fine = typeof getScaledFine === 'function'
    ? Math.min(Math.floor(G.S.money), getScaledFine(ev.fine || 70))
    : Math.min(Math.floor(G.S.money), Math.round((ev.fine || 70) * getWorld().payMult));
  if(fine > 0){
    G.S.money -= fine;
    if(typeof recordExpense === 'function'){
      const fineCategory = ev.type === 'blackout'
        ? 'power'
        : ev.type === 'water'
          ? 'water'
          : ev.type === 'fire' ? 'repairs' : 'maint';
      recordExpense(fineCategory, fine, true);
    }
  }
  G.S.rate = cl(G.S.rate - (ev.repLoss || 0.14), 1, 5);
  d.failureCount++;
  d.failureByType[ev.type] = (d.failureByType[ev.type] || 0) + 1;
  snd('alarm');

  if(ev.type === 'medical' || ev.type === 'pool_rescue'){
    const g = G.gs.find(x => x.id === ev.guestId);
    if(g){
      g.medLock = false;
      if(typeof finishGuestSatisfaction === 'function') finishGuestSatisfaction(g, ev.type === 'pool_rescue' ? 'neúspešná záchrana pri bazéne' : 'chýbajúca zdravotná pomoc');
      G.q = G.q.filter(i => i !== g.id);
      g.mode = 'leave'; g.navKey = ''; g.wps = [];
    }
  }
  fx(ev.x || 580, (ev.y || 900) - 35, t('⚠️ UDALOSŤ NEVYRIEŠENÁ -${amount}', { amount: fine }));
  d.active = null;
}

function canStartWedding(queueLength, busState){
  // Wedding guests may wait in the reception queue until a room becomes available.
  // Bus guests may remain in the hotel; only block while the bus is unloading.
  return queueLength <= 4 && busState !== 'arrive' && busState !== 'drop';
}

function triggerDynamicEvent(forcedType, debugRequest = false){
  const d = ensureDynEvents();
  const built = curBuilt();
  const weddingDiagnostics = d.weddingDiagnostics;
  weddingDiagnostics.checks++;
  if(built < 3) weddingDiagnostics.blockedByBuild++;
  const forced = debugRequest && typeof debugEnabled === 'function' && debugEnabled()
    && role !== 'guest' && ['blackout', 'water', 'fire', 'weather', 'pool_rescue'].includes(forcedType);
  if(built < 1 && !forced) return;

  const pool = [];
  if(built >= 1) pool.push('water');
  if(built >= 2) pool.push('blackout');
  if(built >= 2 && G.gs.some(g => g.mode !== 'leave' && !g.vip)) pool.push('medical');
  if(built >= 2 && hasT('pool') && (G.S.staff.lif || 0) > 0 && G.gs.some(g => g.mode === 'pool' && !g.medLock)) pool.push('pool_rescue');
  if(hasT('rest') || built >= 3) pool.push('fire');
  const weddingFreeRooms = G.rooms.reduce((count, room, index) => count + (index < nrooms() && room.st === 0 ? 1 : 0), 0);
  const weddingQueueLength = G.q.length;
  const weddingBusState = G.bus ? G.bus.state : 'idle';
  if(built >= 3){
    if(weddingFreeRooms === 0) weddingDiagnostics.waitingForRooms++;
    if(weddingQueueLength > 4) weddingDiagnostics.blockedByQueue++;
    if(weddingBusState === 'arrive' || weddingBusState === 'drop') weddingDiagnostics.blockedByBus++;
    if(canStartWedding(weddingQueueLength, weddingBusState)){
      weddingDiagnostics.eligible++;
      weddingDiagnostics.offered++;
      pool.push('wedding');
    }
  }
  if(built >= 4 && G.q.length <= 5) pool.push('celebrity');
  if(built >= 4 && d.weather <= 0) pool.push('weather');

  if(!pool.length && !forced) return;
  const pick = forced ? forcedType : pool[Math.floor(Math.random() * pool.length)];
  if(pick === 'wedding') weddingDiagnostics.selected++;

  if(pick === 'blackout'){
    d.active = { type: 'blackout', rem: 42, max: 42, x: ELEC_BOX[0], y: ELEC_BOX[1], prog: 0, reward: 140, fine: 75, repGain: 0.08, repLoss: 0.12 };
    snd('alarm'); fx(ELEC_BOX[0], ELEC_BOX[1] - 42, '⚡ VÝPADOK ELEKTRINY!');
  }else if(pick === 'water'){
    d.active = { type: 'water', rem: 42, max: 42, x: WATER_VALVE[0], y: WATER_VALVE[1], prog: 0, reward: 130, fine: 70, repGain: 0.08, repLoss: 0.12 };
    snd('alarm'); fx(WATER_VALVE[0], WATER_VALVE[1] - 42, '🚰 PORUCHA VODY!');
  }else if(pick === 'fire'){
    d.active = { type: 'fire', rem: 34, max: 34, x: FIRE_SPOT[0], y: FIRE_SPOT[1], prog: 0, reward: 220, fine: 120, repGain: 0.12, repLoss: 0.20 };
    snd('alarm'); vibe([80, 40, 80]); fx(FIRE_SPOT[0], FIRE_SPOT[1] - 42, '🔥 POŽIAR! RÝCHLO UHASIŤ!');
  }else if(pick === 'medical'){
    const cand = G.gs.find(g => g.mode !== 'leave' && !g.vip && g.y < 1180);
    if(!cand) return;
    cand.medLock = true;
    d.active = { type: 'medical', rem: 36, max: 36, guestId: cand.id, x: cand.x, y: cand.y, prog: 0, reward: 180, fine: 90, repGain: 0.12, repLoss: 0.16 };
    snd('alarm'); fx(cand.x, cand.y - 45, '🩺 HOSŤ POTREBUJE POMOC!');
  }else if(pick === 'pool_rescue'){
    const cand = G.gs.find(g => g.mode === 'pool' && !g.medLock);
    if(!cand) return;
    cand.medLock = true;
    d.active = { type: 'pool_rescue', rem: 28, max: 28, guestId: cand.id, x: cand.x, y: cand.y, prog: 0, reward: 150, fine: 85, repGain: 0.12, repLoss: 0.18 };
    snd('alarm'); vibe([80, 40, 80]); fx(cand.x, cand.y - 45, '🛟 HOSŤ V NEBEZPEČENSTVE! PLAVČÍK!');
  }else if(pick === 'celebrity'){
    if(spawnGuestAtEntrance(true, false, 0, false)){
      const g = G.gs[G.gs.length - 1];
      if(g){
        g.celeb = true;
        if(g.prof){ g.prof.t = 'millionaire'; g.prof.b = 2.4; g.prof.nm = '🌟 Celebrita'; }
      }
      snd('boost', 580, 1110); fx(580, 1100, '🌟 PRIŠLA CELEBRITA! (2.4× zisk)');
    }
  }else if(pick === 'wedding'){
    const batchId = nid++;
    let cnt = 0;
    for(let k = 0; k < Math.min(3, Math.max(2, weddingFreeRooms)); k++){
      weddingDiagnostics.spawnAttempts++;
      if(spawnGuestAtEntrance(true, false, 0, false)){
        weddingDiagnostics.spawnedGuests++;
        const g = G.gs[G.gs.length - 1];
        if(g){ g.wedBatch = batchId; if(g.prof) g.prof.b = Math.max(g.prof.b, 1.45); cnt++; }
      }
    }
    if(cnt > 0){
      weddingDiagnostics.started++;
      if(!d.startedByType || typeof d.startedByType !== 'object') d.startedByType = {};
      d.startedByType.wedding = (d.startedByType.wedding || 0) + 1;
      d.active = { type: 'wedding', batchId, total: cnt, served: 0, rem: 300, max: 300, x: 580, y: 920, reward: 320, fine: 40, repGain: 0.18, repLoss: 0.08 };
      snd('boost', 580, 960); fx(580, 1100, '💍 SVADOBNÁ SKUPINA PRICHÁDZA!');
    }
  }else if(pick === 'weather'){
    d.weather = 34;
    snd('alarm'); fx(580, 1100, '⛈️ BÚRKA! Hostia idú do vnútra (+45%)');
  }
}

function recordWeddingGuestCompleted(g){
  const d = ensureDynEvents();
  if(!g || !g.wedBatch || g.wedCompleted || !d || !d.active || d.active.type !== 'wedding' || d.active.batchId !== g.wedBatch) return;
  g.wedCompleted = true;
  d.active.served = (d.active.served || 0) + 1;
  if(d.active.served >= d.active.total){
    completeDynamicEventSuccess(d.active, 580, 920);
  }
}

function tryPlayerHandleEvent(p, dt){
  const d = G && G.dynEv;
  if(!d || !d.active || !p) return false;
  const ev = d.active;
  if(!['blackout', 'water', 'fire', 'medical', 'pool_rescue'].includes(ev.type)) return false;
  const spot = getEventTargetSpot(ev);
  if(!spot) return false;

  if(dist(p.x, p.y, spot[0], spot[1]) < 48){
    const needTime = ev.type === 'fire' ? 1.5 : 1.25;
    const workMult = ev.type === 'medical' ? 1 : (typeof playerWorkMult === 'function' ? playerWorkMult() : 1);
    ev.prog = (ev.prog || 0) + (dt * workMult) / needTime;
    p.pr = Math.max(p.pr || 0, cl(ev.prog, 0, 1));
    if(Math.random() < 0.3) spawnSparks(spot[0], spot[1], 2, ev.type === 'fire' ? 'water' : 'star');
    if(ev.prog >= 1){
      p.pr = 0;
      completeDynamicEventSuccess(ev, spot[0], spot[1]);
    }
    return true;
  }
  return false;
}

function updateDynamicEvents(dt){
  const d = ensureDynEvents();
  if(!d) return;

  if(d.weather > 0) d.weather = Math.max(0, d.weather - dt);

  if(d.active){
    const ev = d.active;
    ev.rem -= dt;
    if(ev.type === 'medical' || ev.type === 'pool_rescue'){
      const g = G.gs.find(x => x.id === ev.guestId);
      if(!g){ d.active = null; return; }
      ev.x = g.x; ev.y = g.y;
      if(Math.random() < 0.08) spawnSparks(g.x, g.y - 16, 1, 'star');
    }else if(ev.type === 'fire'){
      if(Math.random() < 0.35) spawnSparks(ev.x, ev.y - 10, 2, 'confetti');
    }else if(ev.type === 'wedding'){
      if(!G.gs.some(g => g.wedBatch === ev.batchId && g.mode !== 'leave')){
        if((ev.served || 0) >= (ev.total || 0) && ev.total > 0) completeDynamicEventSuccess(ev, 580, 920);
        else failDynamicEvent(ev);
        return;
      }
    }
    if(ev.rem <= 0){
      failDynamicEvent(ev);
    }
  }else{
    d.timer -= dt;
    if(d.timer <= 0){
      d.timer = Math.max(38, 68 - curBuilt() * 1.4);
      triggerDynamicEvent();
    }
  }
}