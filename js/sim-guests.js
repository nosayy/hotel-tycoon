function getFrontReadyGuest(){
  if(!G) return null;
  G.q = G.q.filter(id => G.gs.some(g => g.id === id && g.mode === 'q'));
  if(!G.q.length) return null;
  const g = G.gs.find(a => a.id === G.q[0]);
  return (!g || g.y > 1060) ? null : g;
}
const hasValidWaitingGuest = () => !!getFrontReadyGuest();

function getRoomBedCapacity(roomIndex){
  if(!Number.isInteger(roomIndex) || roomIndex < 0 || roomIndex >= nrooms()) return 0;
  return roomIndex === 3 || roomIndex === 7 || (curRl()[roomIndex] || 1) >= 2 ? 2 : 1;
}
function ensureRoomOccupants(roomIndex){
  const room=G&&G.rooms&&G.rooms[roomIndex];
  if(!room)return [];
  // Rebuild occupancy once for saves created before bed-level tracking existed.
  if(!Array.isArray(room.occupants)){
    room.occupants=[];
    (Array.isArray(G.gs)?G.gs:[]).forEach(guest=>{
      if(!guest||guest.room!==roomIndex||guest.bedIndex===-1||!['go','sleep'].includes(guest.mode))return;
      const used=new Set(room.occupants.map(item=>item&&item.bedIndex).filter(Number.isInteger));
      let bedIndex=Number.isInteger(guest.bedIndex)&&guest.bedIndex>=0&&guest.bedIndex<getRoomBedCapacity(roomIndex)&&!used.has(guest.bedIndex)?guest.bedIndex:-1;
      if(bedIndex<0)for(let index=0;index<getRoomBedCapacity(roomIndex);index++)if(!used.has(index)){bedIndex=index;break;}
      if(bedIndex<0)return;
      guest.bedIndex=bedIndex;
      room.occupants.push({guestId:guest.id,bedIndex,remaining:guest.mode==='sleep'?Math.max(0,Number(room.t)||0):-1,started:guest.mode==='sleep'});
      if(guest.mode==='sleep')room.hasStayed=true;
    });
    if(room.st===1&&room.occupants.length===0&&Number(room.t)>=0){
      room.occupants.push({guestId:null,bedIndex:0,remaining:Math.max(0,Number(room.t)||0),started:true});
      room.hasStayed=true;
    }
  }
  if(room.occupants.length&&room.st!==2)room.st=1;
  return room.occupants;
}
function getRoomFreeBedIndex(roomIndex){
  const room=G&&G.rooms&&G.rooms[roomIndex];
  if(!room||room.st===2)return -1;
  const used=new Set(ensureRoomOccupants(roomIndex).map(item=>item&&item.bedIndex).filter(Number.isInteger));
  for(let i=0;i<getRoomBedCapacity(roomIndex);i++)if(!used.has(i))return i;
  return -1;
}
function getRoomFreeBedCount(roomIndex){
  return getRoomFreeBedIndex(roomIndex)<0?0:getRoomBedCapacity(roomIndex)-ensureRoomOccupants(roomIndex).length;
}
function getFreeBuiltBedCount(){
  let total=0;for(let i=0;i<nrooms();i++)total+=getRoomFreeBedCount(i);return total;
}
function reserveGuestRoom(g,roomIndex){
  if(!g||!Number.isInteger(roomIndex)||roomIndex<0||roomIndex>=nrooms())return false;
  const room=G.rooms[roomIndex],occupants=ensureRoomOccupants(roomIndex);
  const existing=occupants.find(item=>item&&item.guestId===g.id);
  if(existing){g.room=roomIndex;g.bedIndex=existing.bedIndex;return true;}
  const bedIndex=getRoomFreeBedIndex(roomIndex);
  if(bedIndex<0)return false;
  occupants.push({guestId:g.id,bedIndex,remaining:-1,started:false});
  room.st=1;room.t=-1;g.room=roomIndex;g.bedIndex=bedIndex;return true;
}
function releaseRoomBed(roomIndex,guestId){
  const room=G&&G.rooms&&G.rooms[roomIndex];if(!room)return false;
  const occupants=ensureRoomOccupants(roomIndex),index=occupants.findIndex(item=>item&&item.guestId===guestId);
  if(index<0)return false;
  const [released]=occupants.splice(index,1);
  if(occupants.length){
    room.st=1;
    const active=occupants.filter(item=>Number(item.remaining)>=0).map(item=>Number(item.remaining));
    room.t=active.length?Math.max(...active):-1;
  }else if(room.hasStayed||(released&&released.started)){
    room.st=2;room.t=0;room.dirtyLinen=true;room.hasStayed=true;
    if(G.laundry)G.laundry.dirty=Math.min(10,(G.laundry.dirty||0)+1);
  }else{room.st=0;room.t=0;room.hasStayed=false;}
  return true;
}
function releaseGuestRoom(g){
  if(!g||!Number.isInteger(g.room))return false;
  const roomIndex=g.room,room=G&&G.rooms&&G.rooms[roomIndex];
  if(!room)return false;
  // Mark the guest's slot as released before legacy-save migration can rebuild it.
  g.bedIndex=-1;
  const released=releaseRoomBed(roomIndex,g.id);
  if(!released&&room.st===1&&room.t===-1&&(!Array.isArray(room.occupants)||room.occupants.length===0)){
    room.st=0;room.t=0;room.hasStayed=false;
  }
  return released;
}
const hasFreeBuiltRoom=()=>!!G&&Array.from({length:nrooms()},(_,i)=>i).some(i=>getRoomFreeBedIndex(i)>=0);
const hasDirtyBuiltRoom=()=>!!G&&G.rooms.some((r,i)=>i<nrooms()&&r.st===2);

// Capture the actual hotel capacity and desk state when a guest abandons the
// reception queue. This is diagnostic only; it never changes queue behavior.
function recordReceptionTimeoutDiagnostics(g){
  if(!G || !g) return;
  const rooms = (G.rooms || []).slice(0, nrooms());
  const freeRooms = rooms.filter((room,index)=>getRoomFreeBedIndex(index)>=0).length;
  const freeBeds = rooms.reduce((sum,room,index)=>sum+getRoomFreeBedCount(index),0);
  const totalBeds = rooms.reduce((sum,room,index)=>sum+getRoomBedCapacity(index),0);
  const occupiedRooms = rooms.filter(room => room.st === 1).length;
  const dirtyRooms = rooms.filter(room => room.st === 2).length;
  const receptionists = (G.npc || []).filter(worker => worker && worker.k === 'rec');
  const atDesk = receptionists.filter(worker => Math.hypot((worker.x || 0) - 545, (worker.y || 0) - 845) <= 55).length;
  const blocked = receptionists.filter(worker => !!worker.navBlocked).length;
  const position = Math.max(0, (G.q || []).indexOf(g.id));
  const stats = G.receptionTimeoutStats || (G.receptionTimeoutStats = {
    timeouts: 0, withFreeRoom: 0, withoutFreeRoom: 0,
    queueLengthTotal: 0, queuePositionTotal: 0,
    freeRoomsTotal: 0, freeBedsTotal: 0, totalBedsTotal: 0,
    occupiedRoomsTotal: 0, dirtyRoomsTotal: 0,
    receptionistsTotal: 0, receptionistsAtDeskTotal: 0, receptionistsBlockedTotal: 0
  });
  stats.freeBedsTotal = Number(stats.freeBedsTotal) || 0;
  stats.totalBedsTotal = Number(stats.totalBedsTotal) || 0;
  stats.timeouts++;
  if(freeRooms > 0) stats.withFreeRoom++;
  else stats.withoutFreeRoom++;
  stats.queueLengthTotal += (G.q || []).length;
  stats.queuePositionTotal += position;
  stats.freeRoomsTotal += freeRooms;
  stats.freeBedsTotal += freeBeds;
  stats.totalBedsTotal += totalBeds;
  stats.occupiedRoomsTotal += occupiedRooms;
  stats.dirtyRoomsTotal += dirtyRooms;
  stats.receptionistsTotal += receptionists.length;
  stats.receptionistsAtDeskTotal += atDesk;
  stats.receptionistsBlockedTotal += blocked;
}

function pickBestFreeRoomForGuest(g){
  const prof = ensureGuestProfile(g);
  const rl = curRl();
  let bestIdx = -1, bestScore = -1;
  for(let i = 0; i < nrooms(); i++){
    if(getRoomFreeBedIndex(i) < 0) continue;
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
  const ri=(Number.isInteger(chosenRoom)&&chosenRoom>=0&&chosenRoom<nrooms()&&getRoomFreeBedIndex(chosenRoom)>=0)
    ?chosenRoom:pickBestFreeRoomForGuest(g);
  if(ri<0||!reserveGuestRoom(g,ri))return false;
  g.mode='go';g.navKey='';g.wps=[];g.wantIcon='🛏️';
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
    moneyCat(teamBonus, 580, 960, 'events');
    fx(580, 920, t('🚌 TÍMOVÝ BONUS +${amount}!', { amount: teamBonus }));
    burst(580, 960); snd('boost', 580, 960);
  }
}

function recordVipGuestCompleted(g){
  if(!g || !g.vip || !G.vip || !G.vip.active) return;
  G.vip.active = false;
  const vipBonus = typeof getScaledTaskReward === 'function' ? getScaledTaskReward(380, 15) : Math.round(380 * getWorld().payMult);
  moneyCat(vipBonus, g.x, g.y - 30, 'events');
  fx(g.x, g.y - 62, t('👑 VIP INŠPEKCIA SPLNENÁ! +${amount}', { amount: vipBonus }));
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
    prof, wantIcon: want,
    journey: { selectedActivities: 0, completedActivities: 0, completedSelectedActivities: 0,
      startedAt: Math.max(0, Number(G.S && G.S.clock && G.S.clock.elapsed) || 0) }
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

function catchThiefReward(cx, cy){
  if(!G || !G.th) return;
  const rec = Math.max(0, Math.round(G.th.stole || 0));
  if(rec > 0){
    G.S.money += rec;
    const walletRefund = Number.isFinite(G.th.walletStole)
      ? Math.min(rec, G.th.walletStole) : Math.min(rec, G.S.eco.expense.thief || 0);
    if(G.S.eco && G.S.eco.expense && G.S.eco.expense.thief > 0){
      G.S.eco.expense.thief = Math.max(0, G.S.eco.expense.thief - walletRefund);
      if(G.S.eco.paidExpense){
        G.S.eco.paidExpense.thief = Math.max(0, (G.S.eco.paidExpense.thief || 0) - walletRefund);
      }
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

