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

function serve(byPlayer = false, chosenRoom = -1){
  const S = G.S, g = getFrontReadyGuest();
  if(!g) return false;
  const ri = (Number.isInteger(chosenRoom) && chosenRoom >= 0 && chosenRoom < nrooms() && G.rooms[chosenRoom].st === 0)
    ? chosenRoom
    : pickBestFreeRoomForGuest(g);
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
    const luggageBase = Math.round(g.pay * 0.55 + 25);
    G.luggage.push({ id: nid++, room: ri, x: LUGGAGE_PAD[0] - 12 + (slotIdx * 16), y: LUGGAGE_PAD[1],
      reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(luggageBase, 8) : luggageBase, ttl: 60 });
    fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 25, t('🧳 Kufor → izba {room}', { room: ri + 1 }));
  }

  progQuest('checkin', 1); snd('pick');
  return true;
}

function recordBusGuestCompleted(g){
  if(!g || !g.bus || !G.bus || G.bus.batchId !== g.busBatch) return;
  G.bus.served = (G.bus.served || 0) + 1;
  if(G.bus.served >= G.bus.total && !G.bus.rewardGiven){
    G.bus.rewardGiven = true; G.bus.active = false;
    const teamBonus = typeof getScaledTaskReward === 'function' ? getScaledTaskReward(300, 15) : Math.round(300 * getWorld().payMult);
    G.S.rate = cl(G.S.rate + .3, 1, 5);
    moneyCat(teamBonus, 580, 960, 'events');
    fx(580, 920, t('🚌 TÍMOVÝ BONUS +${amount} & +0.3 ⭐!', { amount: teamBonus }));
    burst(580, 960); snd('boost', 580, 960);
  }
}

function recordVipGuestCompleted(g){
  if(!g || !g.vip || !G.vip || !G.vip.active) return;
  G.vip.active = false;
  const vipBonus = typeof getScaledTaskReward === 'function' ? getScaledTaskReward(380, 15) : Math.round(380 * getWorld().payMult);
  G.S.rate = cl(G.S.rate + .25, 1, 5);
  moneyCat(vipBonus, g.x, g.y - 30, 'events');
  fx(g.x, g.y - 62, t('👑 VIP INŠPEKCIA SPLNENÁ! +${amount} & +0.25 ⭐', { amount: vipBonus }));
  burst(g.x, g.y - 20); snd('boost', g.x, g.y - 20);
}

function pick(p, px, py, v, cat = 'rooms'){
  moneyCat(v, p.x, p.y - 24, cat);
  const n = Math.min(8, 2 + Math.floor(v / 60));
  for(let k = 0; k < n; k++){
    if(G.bl.length > 45) G.bl.shift();
    G.bl.push({ x: px, y: py, p: p.id, t: -k * .05, d: .62 });
  }
  spawnSparks(px, py, 8, 'cash'); snd('cash', px, py);
}
function item(p, tx, ty, kind = 'item'){
  if(G.it.length > 30) G.it.shift();
  G.it.push({ x: p.x, y: p.y - 12, tx, ty, t: 0, kind });
  spawnSparks(tx, ty, 8, kind === 'recycle' ? 'recycle' : 'star');
}
function spawnGuestAtEntrance(rich = false, isBus = false, busBatch = 0, isVip = false, startX = null, startY = null){
  if(G.q.length >= 8 && !isVip) return false;
  const gid = nid++;
  const prof = createGuestProfile({ rich, isBus, isVip });
  const isRich = rich || prof.t === 'millionaire';
  const want = isVip ? '👑' : (prof.t === 'business' || prof.t === 'millionaire') ? '🛏️★' : '🛎️';
  let spawnX = startX !== null ? startX : 580 + (Math.random() - .5) * 20;
  let spawnY = startY !== null ? startY : 1205;
  if(startX === null && startY === null && hasT('parking') && (isVip || rich || Math.random() < 0.18)){
    spawnX = 1850 + (Math.random() - .5) * 40;
    spawnY = 1205;
  }
  G.gs.push({
    id: gid,
    x: spawnX,
    y: spawnY,
    mode: 'q', rich: isRich, bus: isBus, busBatch, vip: isVip,
    entrance: spawnX > 1500 ? 'east' : 'front',
    pt: isBus ? 55 : 0, wt: 0, inZone: '', wps: [], navKey: '',
    prof, wantIcon: want
  });
  if(isVip) G.q.unshift(gid);
  else G.q.push(gid);
  return true;
}

function getGuestExitDestination(g){
  return g && g.entrance === 'east'
    ? { entry: [1850, 1095], target: [1850, 1225] }
    : { entry: [580, 1095], target: [580, 1225] };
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

function catchThiefReward(cx, cy){
  if(!G || !G.th) return;
  const rec = Math.max(0, Math.round(G.th.stole || 0));
  if(rec > 0){
    G.S.money += rec;
    const walletRefund = Number.isFinite(G.th.walletStole)
      ? Math.min(rec, G.th.walletStole) : Math.min(rec, G.S.eco.expense.thief || 0);
    if(G.S.eco && G.S.eco.expense && G.S.eco.expense.thief > 0){
      G.S.eco.expense.thief = Math.max(0, G.S.eco.expense.thief - walletRefund);
    }
    const recoveredRevenue = rec - walletRefund;
    recordIncome('rooms', recoveredRevenue);
    G.S.stats.earned += recoveredRevenue;
  }
  const rew = typeof getScaledTaskReward === 'function'
    ? getScaledTaskReward(55, 12)
    : Math.round(55 * pr() / 14 * 10);
  moneyCat(rew, cx, cy, 'events');
  if(G.S.stats) G.S.stats.thieves = (G.S.stats.thieves || 0) + 1;
  spawnSparks(cx, cy, 18, 'star');
  progQuest('thief', 1);
  fx(cx, cy - 30, rec > 0 ? t('🚨 CHYTENÝ! Vrátené +${amount}', { amount: rec }) : t('🚨 ZLODEJ CHYTENÝ!'));
  snd('cash', cx, cy);
  G.th = null;
}

