function chooseStaffTaskCandidate(candidates, x, y){
  let best = null, bestScore = -Infinity;
  for(const candidate of candidates || []){
    if(!candidate || !candidate.target) continue;
    const value = Math.max(0, Number(candidate.value) || 0);
    const urgency = Math.max(0.1, Number(candidate.urgency) || 1);
    const distance = Math.hypot(x - candidate.target.x, y - candidate.target.y);
    const score = value * urgency / (1 + distance / 420);
    if(score > bestScore){ best = candidate; bestScore = score; }
  }
  return best;
}

function staffTaskIsFree(npcs, current, key){
  const sharedTableCleanup = String(key).startsWith('rest_tbl_clean_');
  return !(npcs || []).some(other => other !== current && (sharedTableCleanup || other.k === current.k) && other.navKey === key);
}

function staffTaskIsCoolingDown(current, key){
  const now = Math.max(0, Number(G && G.S && G.S.clock && G.S.clock.elapsed) || 0);
  return !!(current && current.blockedNavKey === key && (Number(current.blockedNavUntil) || 0) > now);
}

const ATTEND = {
  cin: { arr: 'cinema', type: 'cinema', cat: 'cinema', key: 'cin_', entry: [1125, 320], door: [1145, 320], dy: 38, idle: [1365, 390] },
  lou: { arr: 'skybar', type: 'skybar', cat: 'skybar', key: 'lou_', entry: [1125, 775], door: [1145, 775], dy: 40, idle: [1365, 840] },
  hel: { arr: 'heli',   type: 'heli',   cat: 'heli',   key: 'hel_', entry: [1125, 1015], door: [1145, 1015], dy: 42, idle: [1215, 1090] }
};

function setStaffNavTarget(n, key, dest){
  const now = Math.max(0, Number(G && G.S && G.S.clock && G.S.clock.elapsed) || 0);
  if(n.blockedNavKey === key && (n.blockedNavUntil || 0) > now){
    // Keep the failed task from reserving its target while its route is cooling down.
    n.navKey = '';
    n.wps = [];
    n.navBlocked = true;
    return;
  }
  setNavTarget(n, key, dest);
  if(n.navBlocked){
    n.blockedNavKey = key;
    n.blockedNavUntil = now + 10;
    n.navKey = '';
    n.wps = [];
  }else if(n.blockedNavKey === key){
    n.blockedNavKey = '';
    n.blockedNavUntil = 0;
  }
}

function updateStaffSimulation(dt, S, stfAll, OB){
  npcSync();
  const hasMgr = (stfAll.mgr || 0) > 0;
  const shiftDef = typeof getShiftDef === 'function' ? getShiftDef() : { speed: 1, fatigue: 1 };
  const autoBreak = !(S.staffCfg && S.staffCfg.autoBreak === false);

  G.npc.forEach(n => {
    n.t -= dt;
    const ni = n.i || 0;
    const meta = getStaffMeta(n.k, ni);
    const eff = getStaffEffMult(n.k, ni);
    const bu = (S.bu && S.bu[n.k]) || { spd: 0, wrk: 0, cap: 0 };
    const u = (1 + 0.5 * (bu.wrk || 0)) * botWorkMult() * eff;
    const npcSpeed = 124 * (1 + 0.14 * (bu.spd || 0)) * botSpeedMult() * eff;
    const stf = stfAll;
    const capX = bu.cap || 0, maxTrash = 4 + capX, capSup = 2 + capX, capTow = 2 + capX;
    const payMul = (n.k === 'mai' || n.k === 'sec' || n.k === 'tec' || n.k === 'med' || n.k === 'chf' || n.k === 'mgr') ? 1 : 1 + 0.1 * capX;
    const money = (v, px, py, cat = 'rooms') => moneyX(v, px, py, payMul, cat);
    let atTarget = false, wantToMove = true;

    if(meta.rest){
      const [hx, hy] = npcHome(n.k, ni);
      setStaffNavTarget(n, 'rest_' + n.k + '_' + ni, { zone: '', entry: NAV_NODES[nearestNavNode(hx, hy)], target: [hx, hy] });
      if(followWaypoints(n, npcSpeed * 1.1, dt)) n.w = (n.w || 0) + dt * 11;
      else{ n.w = 0; wantToMove = false; atTarget = true; }
      meta.energy = Math.min(100, meta.energy + (hasMgr ? 26 : 20) * (1 + 0.20 * sk('bot_rest')) * dt);
      if(n.navBlocked){
        // A failed route to the break point must not trap this employee in rest mode.
        meta.rest = false;
        n.navBlocked = false;
        n.navKey = '';
        n.wps = [];
        n.t = Math.max(n.t || 0, 1);
        n.actIcon = '';
        return;
      }
      if(meta.energy >= 96){ meta.rest = false; n.navKey = ''; n.wps = []; }
      n.actIcon = '💤';
      recordStaffActivity(n.k, ni, n, dt);
      return;
    }

    const free = key => staffTaskIsFree(G.npc, n, key) && !staffTaskIsCoolingDown(n, key);

    if(n.k === 'rec'){
      n.actIcon = '🛎️';
      setStaffNavTarget(n, 'rec_desk', { zone: 'deskback', entry: [690, 845], target: [545, 845] });
      if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
      else{
        n.w = 0; wantToMove = false; atTarget = true;
        if(n.t <= 0){
          n.t = 3.5 / u;
          if(serve(false)){ addStaffXp('rec', ni, 4, n.x, n.y); }
          else if(G.desk > 0){ money(G.desk, n.x, n.y, 'rooms'); G.desk = 0; snd('cash', n.x, n.y); addStaffXp('rec', ni, 2, n.x, n.y); }
        }
      }
    }else if(n.k === 'bel'){
      n.actIcon = '🧳';
      if(n.bagRoom === undefined) n.bagRoom = -1;
      if(n.bagRoom >= 0){
        if(n.bagRoom >= nrooms()){
          n.bagRoom = -1; n.navKey = ''; n.wps = [];
        }else{
          const rIdx = n.bagRoom, [rx, ry] = ROOMX[rIdx];
          setStaffNavTarget(n, 'bel_rm_' + rIdx, { zone: 'r' + rIdx, entry: ROOM_ENTRY(rIdx), door: ROOM_DOOR(rIdx), target: [rx + 15, ry + 20] });
          if(followWaypoints(n, npcSpeed * 1.15, dt)) n.w = (n.w || 0) + dt * 12;
          else{
            n.w = 0; wantToMove = false;
            const rew = n.bagReward || 30;
            n.bagRoom = -1; n.bagReward = 0; n.navKey = ''; n.wps = [];
            money(rew, n.x, n.y - 26, 'tips');
            if(S.stats) S.stats.bags = (S.stats.bags || 0) + 1;
            const bagGuest = G.gs.find(a => a.room === rIdx);
            if(bagGuest) adjGuestSat(bagGuest, 's', 10);
            S.rate = cl(S.rate + .04, 1, 5);
            if(typeof progCoopTask === 'function') progCoopTask('bags', 1);
            spawnSparks(n.x, n.y - 10, 10, 'star');
            snd('cash', n.x, n.y); addStaffXp('bel', ni, 6, n.x, n.y);
          }
        }
      }else if(Array.isArray(G.luggage) && G.luggage.some(b => free('bel_pick_' + b.id) && !staffTaskIsCoolingDown(n, 'bel_pick_' + b.id))){
        const bagCandidates = G.luggage
          .filter(b => free('bel_pick_' + b.id) && !staffTaskIsCoolingDown(n, 'bel_pick_' + b.id))
          .map(item => ({ item, value: 1, urgency: 1, target: item }));
        const bagTask = chooseStaffTaskCandidate(bagCandidates, n.x, n.y);
        const bag = bagTask && bagTask.item;
        setStaffNavTarget(n, 'bel_pick_' + bag.id, { zone: '', entry: [485, 955], target: [bag.x, bag.y] });
        if(followWaypoints(n, npcSpeed * 1.15, dt)) n.w = (n.w || 0) + dt * 12;
        else{
          n.w = 0; wantToMove = false;
          const idx = G.luggage.findIndex(b => b.id === bag.id);
          if(idx >= 0){
            const picked = G.luggage.splice(idx, 1)[0];
            n.bagRoom = picked.room; n.bagReward = picked.reward; n.navKey = ''; n.wps = [];
            snd('pick');
          }else{ n.navKey = ''; n.wps = []; }
        }
      }else{
        setStaffNavTarget(n, 'bel_idle' + ni, { zone: '', entry: [485, 955], target: [460 + ni * 34, 920] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'lif'){
      n.actIcon = '🏊';
      const cashCandidates = [];
      const addCashCandidates = (kind, items, reservationKey) => {
        (items || []).forEach(item => {
          if(item && item.cash > 0 && free(reservationKey(item))){
            cashCandidates.push({ kind, item, value: item.cash, target: item });
          }
        });
      };
      if(hasT('pool')) addCashCandidates('pool', G.pool, item => 'lif_pool_' + item.id);
      if(hasT('sauna')) addCashCandidates('sauna', G.sauna, item => 'lif_sauna_' + item.id);
      if(hasT('gym')) addCashCandidates('gym', G.gym, item => 'lif_gym_' + item.id);
      if(hasT('aquapark')) addCashCandidates('aqua', G.aquapark, item => 'lif_aqua_' + item.id);
      const selectedCashTask = chooseStaffTaskCandidate(cashCandidates, n.x, n.y);
      const poolCash = selectedCashTask && selectedCashTask.kind === 'pool' ? selectedCashTask.item : null;
      const saunaCash = selectedCashTask && selectedCashTask.kind === 'sauna' ? selectedCashTask.item : null;
      const gymCash = selectedCashTask && selectedCashTask.kind === 'gym' ? selectedCashTask.item : null;
      const aquaCash = selectedCashTask && selectedCashTask.kind === 'aqua' ? selectedCashTask.item : null;
      const dirtyShw = hasT('shw') ? G.showers.find(s => (s.st === 2 || s.cash > 0) && free('lif_shw_' + s.id)) : null;
      const needShwTowels = hasT('shw') && (S.towels || 0) <= 4;

      if(aquaCash){
        setStaffNavTarget(n, 'lif_aqua_' + aquaCash.id, { zone: 'aquapark', entry: [1445, 165], door: [1490, 165], target: [aquaCash.x, aquaCash.y + 20] });
        if(followWaypoints(n, npcSpeed * 1.1, dt)) n.w = (n.w || 0) + dt * 12;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.22 / u; money(aquaCash.cash, n.x, n.y, 'east'); aquaCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('lif', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(poolCash){
        setStaffNavTarget(n, 'lif_pool_' + poolCash.id, { zone: 'pool', entry: [325, 200], target: [poolCash.x, poolCash.y + 10] });
        if(followWaypoints(n, npcSpeed * 1.1, dt)) n.w = (n.w || 0) + dt * 12;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.22 / u; money(poolCash.cash, n.x, n.y, 'wellness'); poolCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('lif', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(saunaCash){
        setStaffNavTarget(n, 'lif_sauna_' + saunaCash.id, { zone: 'sauna', entry: [835, 200], target: [saunaCash.x, saunaCash.y + 10] });
        if(followWaypoints(n, npcSpeed * 1.1, dt)) n.w = (n.w || 0) + dt * 12;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.22 / u; money(saunaCash.cash, n.x, n.y, 'wellness'); saunaCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('lif', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(gymCash){
        setStaffNavTarget(n, 'lif_gym_' + gymCash.id, { zone: 'gm' + gymCash.id, entry: [355, 955], door: [355, 978], target: [gymCash.x, gymCash.y + 42] });
        if(followWaypoints(n, npcSpeed * 1.1, dt)) n.w = (n.w || 0) + dt * 12;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.22 / u; money(gymCash.cash, n.x, n.y, 'gym'); gymCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('lif', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(needShwTowels && (n.towels || 0) === 0 && G.laundry && G.laundry.clean > 0 && free('lif_laun')){
        setStaffNavTarget(n, 'lif_laun', { zone: 'laun', entry: [246, 1050], door: [217, 1050], target: [168, 1075] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0 && G.laundry.clean > 0){ n.t = 0.8 / u; G.laundry.clean--; n.towels = (n.towels || 0) + 2; snd('pick'); } }
      }else if(needShwTowels && (n.towels || 0) > 0 && free('lif_towels')){
        setStaffNavTarget(n, 'lif_towels', { zone: 'sh0', entry: [355, 955], door: [355, 827], target: [355, 795] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.8 / u; n.towels--; S.towels = Math.min(10, (S.towels || 0) + 5); spawnSparks(SHOWER_ZONE[0], SHOWER_ZONE[1], 8, 'star'); snd('clean', SHOWER_ZONE[0], SHOWER_ZONE[1]); addStaffXp('lif', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(dirtyShw){
        setStaffNavTarget(n, 'lif_shw_' + dirtyShw.id, { zone: 'sh' + dirtyShw.id, entry: [355, 955], door: [355, 827], target: [dirtyShw.x, 785] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.1 / u; if(dirtyShw.cash > 0){ money(dirtyShw.cash, n.x, n.y, 'wellness'); dirtyShw.cash = 0; snd('cash', n.x, n.y); } if(dirtyShw.st === 2){ dirtyShw.st = 0; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; spawnSparks(dirtyShw.x, dirtyShw.y, 10, 'star'); snd('clean', dirtyShw.x, dirtyShw.y); addStaffXp('lif', ni, 5, n.x, n.y); } n.navKey = ''; } }
      }else{
        const waitTop = hasT('pool') || hasT('sauna') || hasT('aquapark');
        setStaffNavTarget(n, waitTop ? 'lif_idle_top' : 'lif_idle_mid', { zone: '', entry: waitTop ? [580, 200] : [355, 955], target: waitTop ? [580, 200] : [355, 955] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'mai'){
      n.actIcon = '🧹';
      const zMode = getMaidZone(ni);
      const allowRooms = zMode === 'all' || zMode === 'rooms';
      const allowHyg   = zMode === 'all' || zMode === 'hygiene';
      const allowAttr  = zMode === 'all' || zMode === 'attr';
      const allowCommon = zMode === 'all';

      if(allowCommon && (n.trash || 0) < maxTrash){
        for(let ti = G.trash.length - 1; ti >= 0; ti--){
          if(dist(n.x, n.y, G.trash[ti].x, G.trash[ti].y) < 30){
            n.trash = (n.trash || 0) + 1; G.trash.splice(ti, 1); snd('pick');
            if(n.trash >= maxTrash) break;
          }
        }
      }
      const hasLif = (stf.lif || 0) > 0;
      const needSupply = allowHyg && ((S.wp <= 4) || G.wcStalls.some(s => s.dirty));
      const dirtyWcTask = allowHyg ? chooseStaffTaskCandidate(G.wcStalls
        .filter(s => s.dirty && free('mai_wc_clean_' + s.id) && !staffTaskIsCoolingDown(n, 'mai_wc_clean_' + s.id))
        .map(item => ({ item, value: 1, target: item })), n.x, n.y) : null;
      const dirtyWc = dirtyWcTask ? dirtyWcTask.item : null;
      const dirtyShwTask = (allowHyg && !hasLif && hasT('shw')) ? chooseStaffTaskCandidate(G.showers
        .filter(s => (s.st === 2 || s.cash > 0) && free('mai_shw_' + s.id) && !staffTaskIsCoolingDown(n, 'mai_shw_' + s.id))
        .map(item => ({ item, value: 1, target: item })), n.x, n.y) : null;
      const dirtyShw = dirtyShwTask ? dirtyShwTask.item : null;
      const dirtyRoomTask = allowRooms ? chooseStaffTaskCandidate(G.rooms
        .map((item, index) => ({ item, index, value: 1, target: ROOMX[index] ? { x: ROOMX[index][0] + 20, y: ROOMX[index][1] + 26 } : { x: n.x, y: n.y } }))
        .filter(task => task.index < nrooms() && (task.item.st === 2 || task.item.cash > 0) && free('mai_rm_' + task.index) && !staffTaskIsCoolingDown(n, 'mai_rm_' + task.index)), n.x, n.y) : null;
      const dirtyRoomIdx = dirtyRoomTask ? dirtyRoomTask.index : -1;
      const gymCashTask = (allowAttr && !hasLif && hasT('gym')) ? chooseStaffTaskCandidate(G.gym.filter(g => g.cash > 0 && free('mai_gym_' + g.id) && !staffTaskIsCoolingDown(n, 'mai_gym_' + g.id)).map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item })), n.x, n.y) : null;
      const gymCash = gymCashTask ? gymCashTask.item : null;
      const poolCashTask = (allowAttr && !hasLif && hasT('pool')) ? chooseStaffTaskCandidate(G.pool.filter(p => p.cash > 0 && free('mai_pool_' + p.id) && !staffTaskIsCoolingDown(n, 'mai_pool_' + p.id)).map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item })), n.x, n.y) : null;
      const poolCash = poolCashTask ? poolCashTask.item : null;
      const saunaCashTask = (allowAttr && !hasLif && hasT('sauna')) ? chooseStaffTaskCandidate(G.sauna.filter(s => s.cash > 0 && free('mai_sauna_' + s.id) && !staffTaskIsCoolingDown(n, 'mai_sauna_' + s.id)).map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item })), n.x, n.y) : null;
      const saunaCash = saunaCashTask ? saunaCashTask.item : null;
      const cinemaCashTask = (allowAttr && hasT('cinema') && !stf.cin) ? chooseStaffTaskCandidate(G.cinema.filter(c => c.cash > 0 && free('mai_cin_' + c.id) && !staffTaskIsCoolingDown(n, 'mai_cin_' + c.id)).map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item })), n.x, n.y) : null;
      const cinemaCash = cinemaCashTask ? cinemaCashTask.item : null;
      const casinoCashTask = (allowAttr && hasT('casino')) ? chooseStaffTaskCandidate(G.casino.filter(c => c.cash > 0 && free('mai_cas_' + c.id) && !staffTaskIsCoolingDown(n, 'mai_cas_' + c.id)).map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item })), n.x, n.y) : null;
      const casinoCash = casinoCashTask ? casinoCashTask.item : null;
      const skybarCashTask = (allowAttr && hasT('skybar') && !stf.lou) ? chooseStaffTaskCandidate(G.skybar.filter(b => b.cash > 0 && free('mai_sky_' + b.id) && !staffTaskIsCoolingDown(n, 'mai_sky_' + b.id)).map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item })), n.x, n.y) : null;
      const skybarCash = skybarCashTask ? skybarCashTask.item : null;
      const heliCashTask = (allowAttr && hasT('heli') && !stf.hel) ? chooseStaffTaskCandidate(G.heli.filter(h => h.cash > 0 && free('mai_heli_' + h.id) && !staffTaskIsCoolingDown(n, 'mai_heli_' + h.id)).map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item })), n.x, n.y) : null;
      const heliCash = heliCashTask ? heliCashTask.item : null;
      const dirtyTblTask = (allowAttr && hasT('rest')) ? chooseStaffTaskCandidate((G.tables || []).map((item, index) => ({ item, index, key: item.dirty ? 'rest_tbl_clean_' + index : 'mai_tbl_cash_' + index, value: item.cash || 1, target: { x: item.x, y: item.y } })).filter(task => (task.item.dirty || task.item.cash > 0) && free(task.key) && !staffTaskIsCoolingDown(n, task.key)), n.x, n.y) : null;
      const dirtyTbl = dirtyTblTask ? dirtyTblTask.item : null;

      const eastCashOptions = [];
      if(allowAttr){
        const eastDefs = [
          ['garden', G.garden, 25], ['massage', G.massage, 30], ['kids', G.kids, 30], ['bowling', G.bowling, 30],
          ['congress', G.congress, 35], ['boutique', G.boutique, 28], ['nightclub', G.nightclub, 32],
          ['rooftop', G.rooftop, 30], ['vipwing', G.vipwing, 45], ['parking', G.parking, 25]
        ];
        eastDefs.forEach(([kind, items, offset]) => {
          if(!hasT(kind) || !Array.isArray(items)) return;
          items.forEach(item => {
            if(item && item.cash > 0 && free(`mai_e_${kind}_${item.id}`) && !staffTaskIsCoolingDown(n, `mai_e_${kind}_${item.id}`)){
              eastCashOptions.push({ kind, item, offset, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item });
            }
          });
        });
      }
      const eastCashCandidate = chooseStaffTaskCandidate(eastCashOptions, n.x, n.y);

      const floorTrashCandidates = allowCommon ? G.trash
        .filter(item => {
          const key = 'mai_tr_' + item.id;
          return free(key) && !staffTaskIsCoolingDown(n, key);
        })
        .map(item => ({ item, value: 1, target: item })) : [];
      const floorTrashTask = chooseStaffTaskCandidate(floorTrashCandidates, n.x, n.y);
      const floorTrash = floorTrashTask ? floorTrashTask.item : null;
      const urgent = dirtyWc || dirtyShw || dirtyRoomIdx >= 0 || (allowHyg && S.wp <= 4) || (allowHyg && !hasLif && hasT('shw') && (S.towels || 0) <= 4);

      if((n.trash || 0) >= maxTrash - 1 || ((n.trash || 0) > 0 && !urgent && !poolCash && !saunaCash && !cinemaCash && !casinoCash && !skybarCash && !heliCash && !eastCashCandidate && !floorTrash)){
        setStaffNavTarget(n, 'mai_recyc', { zone: 'recyc', entry: [785, 1055], door: [815, 1055], target: [865, 1035] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{
          n.w = 0; wantToMove = false; atTarget = true;
          if(n.t <= 0){
            n.t = .25;
            const dumped = Math.max(1, n.trash || 1);
            n.trash = 0; G.recycler.vib = .45;
            G.recycler.cash += Math.round((pr() * .6 + 14) * dumped);
            if(S.stats) S.stats.recycled = (S.stats.recycled || 0) + dumped;
            S.rate = cl(S.rate + .04 * dumped, 1, 5);
            spawnSparks(RECYCLER_BINS[0], RECYCLER_BINS[1], 10, 'recycle');
            snd('recycle', RECYCLER_BINS[0], RECYCLER_BINS[1]);
            if(G.recycler.cash > 0){ money(G.recycler.cash, n.x, n.y, 'recycle'); G.recycler.cash = 0; snd('cash', n.x, n.y); }
            addStaffXp('mai', ni, 4 * dumped, n.x, n.y);
            n.inZone = 'recyc'; n.navKey = ''; n.wps = [];
          }
        }
      }else if(n.y < 430 && poolCash){
        setStaffNavTarget(n, 'mai_pool_' + poolCash.id, { zone: 'pool', entry: [325, 200], target: [poolCash.x, poolCash.y + 10] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(poolCash.cash, n.x, n.y, 'wellness'); poolCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('mai', ni, 3, n.x, n.y); n.navKey = ''; } }
      }else if(n.y < 430 && saunaCash){
        setStaffNavTarget(n, 'mai_sauna_' + saunaCash.id, { zone: 'sauna', entry: [835, 200], target: [saunaCash.x, saunaCash.y + 10] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(saunaCash.cash, n.x, n.y, 'wellness'); saunaCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('mai', ni, 3, n.x, n.y); n.navKey = ''; } }
      }else if(needSupply && (n.carry || 0) < capSup){
        setStaffNavTarget(n, 'mai_sup', { zone: 'sup', entry: [246, 715], door: [217, 715], target: [165, 715] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.0 / u; n.carry = (n.carry || 0) + 1; snd('pick'); } }
      }else if(dirtyWc && (n.carry || 0) > 0){
        setStaffNavTarget(n, 'mai_wc_clean_' + dirtyWc.id, { zone: 'wc', entry: [246, 865], door: [217, 865], target: [dirtyWc.x + 35, dirtyWc.y] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.1 / u; n.carry--; dirtyWc.dirty = false; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; spawnSparks(dirtyWc.x, dirtyWc.y, 10, 'star'); snd('clean', dirtyWc.x, dirtyWc.y); addStaffXp('mai', ni, 5, n.x, n.y); n.navKey = ''; } }
      }else if(allowHyg && S.wp <= 4 && (n.carry || 0) > 0){
        setStaffNavTarget(n, 'mai_wc', { zone: 'wc', entry: [246, 865], door: [217, 865], target: [168, 845] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.0 / u; n.carry--; S.wp = Math.min(15, S.wp + 5); spawnSparks(WC_PAPER_RACK[0], WC_PAPER_RACK[1], 8, 'star'); snd('clean', WC_PAPER_RACK[0], WC_PAPER_RACK[1]); addStaffXp('mai', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(G.laundry && G.laundry.clean > 0 && (n.towels || 0) < capTow && ((allowHyg && !hasLif && hasT('shw') && (S.towels || 0) <= 4) || dirtyRoomIdx >= 0)){
        setStaffNavTarget(n, 'mai_laun', { zone: 'laun', entry: [246, 1050], door: [217, 1050], target: [168, 1075] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0 && G.laundry.clean > 0){ n.t = 0.9 / u; G.laundry.clean--; n.towels = (n.towels || 0) + 2; snd('pick'); } }
      }else if(allowHyg && !hasLif && hasT('shw') && (S.towels || 0) <= 4 && ((n.towels || 0) > 0 || (n.carry || 0) > 0)){
        setStaffNavTarget(n, 'mai_towels', { zone: 'sh0', entry: [355, 955], door: [355, 827], target: [355, 795] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.0 / u; if((n.towels || 0) > 0) n.towels--; else n.carry--; S.towels = Math.min(10, (S.towels || 0) + 5); spawnSparks(SHOWER_ZONE[0], SHOWER_ZONE[1], 8, 'star'); snd('clean', SHOWER_ZONE[0], SHOWER_ZONE[1]); addStaffXp('mai', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(dirtyShw){
        setStaffNavTarget(n, 'mai_shw_' + dirtyShw.id, { zone: 'sh' + dirtyShw.id, entry: [355, 955], door: [355, 827], target: [dirtyShw.x, 785] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.6 / u; if(dirtyShw.cash > 0){ money(dirtyShw.cash, n.x, n.y, 'wellness'); dirtyShw.cash = 0; snd('cash', n.x, n.y); } if(dirtyShw.st === 2){ dirtyShw.st = 0; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; spawnSparks(dirtyShw.x, dirtyShw.y, 10, 'star'); snd('clean', dirtyShw.x, dirtyShw.y); addStaffXp('mai', ni, 5, n.x, n.y); } n.navKey = ''; } }
      }else if(dirtyRoomIdx >= 0){
        const [rx, ry] = ROOMX[dirtyRoomIdx];
        setStaffNavTarget(n, 'mai_rm_' + dirtyRoomIdx, { zone: 'r' + dirtyRoomIdx, entry: ROOM_ENTRY(dirtyRoomIdx), door: ROOM_DOOR(dirtyRoomIdx), target: [rx + 20, ry + 26] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.8 / u; const r = G.rooms[dirtyRoomIdx]; if(r.cash > 0){ money(r.cash, n.x, n.y, 'rooms'); r.cash = 0; snd('cash', n.x, n.y); } if(r.st === 2){ r.st = 0; r.dirtyLinen = false; if((n.towels || 0) > 0) n.towels--; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; spawnSparks(rx, ry, 12, 'star'); snd('clean', rx, ry); addStaffXp('mai', ni, 6, n.x, n.y); } n.navKey = ''; } }
      }else if(eastCashCandidate){
        const { kind: kName, item: targetSpot, offset: oy } = eastCashCandidate;
        setStaffNavTarget(n, `mai_e_${kName}_${targetSpot.id}`, { zone: kName, entry: [targetSpot.x, targetSpot.y + oy], target: [targetSpot.x, targetSpot.y + oy] });
        if(followWaypoints(n, npcSpeed * 1.1, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(targetSpot.cash, n.x, n.y, 'east'); targetSpot.cash = 0; snd('cash', n.x, n.y); addStaffXp('mai', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(heliCash){
        setStaffNavTarget(n, 'mai_heli_' + heliCash.id, { zone: 'heli', entry: [1125, 1015], door: [1145, 1015], target: [heliCash.x, heliCash.y + 42] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(heliCash.cash, n.x, n.y, 'heli'); heliCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('mai', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(cinemaCash){
        setStaffNavTarget(n, 'mai_cin_' + cinemaCash.id, { zone: 'cinema', entry: [1125, 320], door: [1145, 320], target: [cinemaCash.x, cinemaCash.y + 38] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(cinemaCash.cash, n.x, n.y, 'cinema'); cinemaCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('mai', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(casinoCash){
        setStaffNavTarget(n, 'mai_cas_' + casinoCash.id, { zone: 'casino', entry: [1125, 545], door: [1145, 545], target: [casinoCash.x, casinoCash.y + 42] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(casinoCash.cash, n.x, n.y, 'casino'); casinoCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('mai', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(skybarCash){
        setStaffNavTarget(n, 'mai_sky_' + skybarCash.id, { zone: 'skybar', entry: [1125, 775], door: [1145, 775], target: [skybarCash.x, skybarCash.y + 40] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(skybarCash.cash, n.x, n.y, 'skybar'); skybarCash.cash = 0; snd('cash', n.x, n.y); addStaffXp('mai', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else if(dirtyTbl){
        const tIdx = G.tables.indexOf(dirtyTbl);
        setStaffNavTarget(n, dirtyTbl.dirty ? 'rest_tbl_clean_' + tIdx : 'mai_tbl_cash_' + tIdx, { zone: 'rest_t' + tIdx, entry: [785, 855], door: [815, 855], target: [dirtyTbl.x, dirtyTbl.y + 28] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.5 / u; if(dirtyTbl.cash > 0){ money(dirtyTbl.cash, n.x, n.y, 'rest'); dirtyTbl.cash = 0; snd('cash', n.x, n.y); } if(dirtyTbl.dirty){ dirtyTbl.dirty = false; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; spawnSparks(dirtyTbl.x, dirtyTbl.y, 8, 'star'); snd('clean', dirtyTbl.x, dirtyTbl.y); addStaffXp('mai', ni, 4, n.x, n.y); } n.navKey = ''; } }
      }else if(floorTrash && (n.trash || 0) < maxTrash){
        const trNode = NAV_NODES[nearestNavNode(floorTrash.x, floorTrash.y)];
        setStaffNavTarget(n, 'mai_tr_' + floorTrash.id, { zone: '', entry: trNode, target: [floorTrash.x, floorTrash.y] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{
          n.w = 0; wantToMove = false;
          const idx = G.trash.findIndex(t => t.id === floorTrash.id);
          if(idx >= 0){ G.trash.splice(idx, 1); n.trash = (n.trash || 0) + 1; snd('pick'); }
          n.navKey = ''; n.wps = [];
        }
      }else{
        setStaffNavTarget(n, 'mai_idle' + ni, { zone: '', entry: [485, 955], target: [435 + ni * 30, 955] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'wai'){
      n.actIcon = '🍸';
      const waiterTables = hasT('rest') ? (G.tables || []).map((tb, i) => ({
        item: tb, index: i, value: 100,
        urgency: 1 + Math.min(1.5, Math.max(0, Number(tb.waitEatT) || 0) / 20),
        target: tb
      })).filter(task => task.item.guestId && task.item.dish && free('wai_tbl_' + task.index) && !staffTaskIsCoolingDown(n, 'wai_tbl_' + task.index)) : [];
      const waiterTask = chooseStaffTaskCandidate(waiterTables, n.x, n.y);
      const hIdx = waiterTask ? waiterTask.index : -1;
      const dirtyTables = hasT('rest') ? (G.tables || []).map((tb, i) => ({
        item: tb, index: i, value: 55,
        urgency: 1.25,
        target: tb,
        key: 'rest_tbl_clean_' + i
      })).filter(task => task.item.dirty && free(task.key) && !staffTaskIsCoolingDown(n, task.key)) : [];
      const dirtyTask = chooseStaffTaskCandidate(dirtyTables, n.x, n.y);
      const dirtyIdx = dirtyTask ? dirtyTask.index : -1;
      const skyCashWai = (n.carry || 0) === 0 && hasT('skybar') && !stf.lou ? G.skybar.find(b => b.cash > 0 && free('wai_sky_' + b.id) && !staffTaskIsCoolingDown(n, 'wai_sky_' + b.id)) : null;
      if(hasT('rest') && hIdx >= 0){
        const hTbl = G.tables[hIdx];
        if((n.carry || 0) === 0){
          setStaffNavTarget(n, 'wai_tbl_' + hIdx, { zone: 'rest_k', entry: [785, 855], door: [815, 855], target: [960, 765] });
          if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
          else{ n.w = 0; wantToMove = false; atTarget = true; if(n.t <= 0 && G.kitchen && G.kitchen.stock > 0){ n.t = 1.3 / u; G.kitchen.stock--; n.carry = 1; n.wps = []; snd('pick'); } }
        }else{
          setStaffNavTarget(n, 'wai_tbl_' + hIdx, { zone: 'rest_t' + hIdx, entry: [785, 855], door: [815, 855], target: [hTbl.x, hTbl.y + 28] });
          if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
          else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.3 / u; n.carry = 0; hTbl.dish = false; hTbl.eatT = 3.5; fx(hTbl.x, hTbl.y - 20, '🍸🍽️'); spawnSparks(hTbl.x, hTbl.y - 8, 6, 'steam'); snd('pick'); addStaffXp('wai', ni, 5, n.x, n.y); n.navKey = ''; } }
        }
      }else if(dirtyIdx >= 0){
        const dirtyTbl = G.tables[dirtyIdx];
        setStaffNavTarget(n, 'rest_tbl_clean_' + dirtyIdx, { zone: 'rest_t' + dirtyIdx, entry: [785, 855], door: [815, 855], target: [dirtyTbl.x, dirtyTbl.y + 28] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{
          n.w = 0; wantToMove = false;
          if(n.t <= 0){
            n.t = 1.5 / u;
            if(dirtyTbl.cash > 0){ money(dirtyTbl.cash, n.x, n.y, 'rest'); dirtyTbl.cash = 0; snd('cash', n.x, n.y); }
            if(dirtyTbl.dirty){
              dirtyTbl.dirty = false;
              if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1;
              spawnSparks(dirtyTbl.x, dirtyTbl.y, 8, 'star'); snd('clean', dirtyTbl.x, dirtyTbl.y);
              addStaffXp('wai', ni, 4, n.x, n.y);
            }
            n.navKey = ''; n.wps = [];
          }
        }
      }else if(skyCashWai){
        setStaffNavTarget(n, 'wai_sky_' + skyCashWai.id, { zone: 'skybar', entry: [1125, 775], door: [1145, 775], target: [skyCashWai.x, skyCashWai.y + 40] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(skyCashWai.cash, n.x, n.y, 'skybar'); skyCashWai.cash = 0; snd('cash', n.x, n.y); addStaffXp('wai', ni, 3, n.x, n.y); n.navKey = ''; } }
      }else{
        setStaffNavTarget(n, 'wai_idle', { zone: 'rest_k', entry: [785, 855], door: [815, 855], target: [865, 775] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'cin' || n.k === 'lou' || n.k === 'hel'){
      n.actIcon = n.k === 'cin' ? '🎬' : n.k === 'lou' ? '🥂' : '🚁';
      const A = ATTEND[n.k], spots = G[A.arr] || [], built = hasT(A.type);
      const spot = built ? spots.find(sp => sp.cash > 0 && free(A.key + sp.id)) : null;
      if(spot){
        setStaffNavTarget(n, A.key + spot.id, { zone: A.type === 'skybar' ? 'skybar' : A.type, entry: A.entry, door: A.door, target: [spot.x, spot.y + A.dy] });
        if(followWaypoints(n, npcSpeed * 1.1, dt)) n.w = (n.w || 0) + dt * 12;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.25 / u; money(spot.cash, n.x, n.y, A.cat); spot.cash = 0; snd('cash', n.x, n.y); addStaffXp(n.k, ni, 4, n.x, n.y); n.navKey = ''; } }
      }else{
        setStaffNavTarget(n, A.key + 'idle', { zone: A.type, entry: A.entry, door: A.door, target: A.idle });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'atr'){
      n.actIcon = '🎟️';
      const eastAreas = [
        ['aquapark', G.aquapark, AQUA_ROOM, [1445,165]],
        ['massage', G.massage, MASSAGE_ROOM, [1445,360]],
        ['kids', G.kids, KIDS_ROOM, [1445,575]],
        ['bowling', G.bowling, BOWL_ROOM, [1445,790]],
        ['congress', G.congress, CONG_ROOM, [1445,1015]],
        ['boutique', G.boutique, BOUTIQUE_ROOM, [1850,140]],
        ['nightclub', G.nightclub, CLUB_ROOM, [1850,360]],
        ['rooftop', G.rooftop, ROOF_ROOM, [1850,575]],
        ['vipwing', G.vipwing, VIPW_ROOM, [1850,910]]
      ];
      const attractionTasks = [];
      for(const [zone, spots, room, entry] of eastAreas){
        if(!Array.isArray(spots)) continue;
        for(const spot of spots){
          if(!spot || (spot.cash || 0) <= 0) continue;
          const taskKey = 'atr_' + zone + '_' + spot.id;
          if(!free(taskKey) || staffTaskIsCoolingDown(n, taskKey)) continue;
          attractionTasks.push({
            zone, spot, room, entry,
            value: spot.cash,
            urgency: 1 + Math.min(1, spot.cash / 150),
            target: spot
          });
        }
      }
      const found = chooseStaffTaskCandidate(attractionTasks, n.x, n.y);
      if(found){
        setStaffNavTarget(n, 'atr_' + found.zone + '_' + found.spot.id, {
          zone: found.zone,
          entry: found.entry,
          door: [found.room.doorX, found.room.doorY],
          target: [found.spot.x, found.spot.y]
        });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 12;
        else{
          n.w = 0; wantToMove = false;
          if(n.t <= 0){ n.t = 0.8 / u; money(found.spot.cash, n.x, n.y, 'east'); found.spot.cash = 0; snd('cash', n.x, n.y); addStaffXp('atr', ni, 5, n.x, n.y); n.navKey = ''; }
        }
      }else{
        setStaffNavTarget(n, 'atr_idle_' + ni, { zone: '', entry: [1445,1122], target: [1660 + ni * 28, 1122] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 10;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; if(n.t <= 0){ n.t = 8; addStaffXp('atr', ni, 2); } }
      }
    }else if(n.k === 'tec'){
      n.actIcon = '🔧';
      const ev = G.dynEv && G.dynEv.active;
      const fixable = ev && (ev.type === 'blackout' || ev.type === 'water' || ev.type === 'fire');
      if(fixable && free('tec_' + ev.type) && !staffTaskIsCoolingDown(n, 'tec_' + ev.type)){
        const spot = getEventTargetSpot(ev);
        const node = NAV_NODES[nearestNavNode(spot[0], spot[1])];
        setStaffNavTarget(n, 'tec_' + ev.type, { zone: '', entry: node, target: [spot[0], spot[1]] });
        if(followWaypoints(n, npcSpeed * 1.25, dt)) n.w = (n.w || 0) + dt * 13;
        else{
          n.w = 0; wantToMove = false;
          ev.prog = (ev.prog || 0) + (dt * u * (1 + capX * 0.2)) / 1.4;
          if(Math.random() < 0.25) spawnSparks(spot[0], spot[1], 2, ev.type === 'fire' ? 'water' : 'star');
          if(ev.prog >= 1){
            completeDynamicEventSuccess(ev, spot[0], spot[1]);
            addStaffXp('tec', ni, 10, n.x, n.y);
            n.navKey = ''; n.wps = [];
          }
        }
      }else{
        setStaffNavTarget(n, 'tec_idle_' + ni, { zone: '', entry: [485, 845], target: [465 + ni * 26, 845] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'chf'){
      n.actIcon = '🍽️';
      const chefTableTask = hasT('rest') ? chooseStaffTaskCandidate((G.tables || []).map((item, index) => ({ item, index, value: 55, urgency: 1.1, target: item, key: 'rest_tbl_clean_' + index })).filter(task => task.item.dirty && free(task.key) && !staffTaskIsCoolingDown(n, task.key)), n.x, n.y) : null;
      const dirtyTbl = chefTableTask ? chefTableTask.item : null;
      if(dirtyTbl && !stf.wai){
        const tIdx = chefTableTask.index;
        setStaffNavTarget(n, 'rest_tbl_clean_' + tIdx, { zone: 'rest_t' + tIdx, entry: [785, 855], door: [815, 855], target: [dirtyTbl.x, dirtyTbl.y + 28] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 1.2 / u; dirtyTbl.dirty = false; if(S.stats) S.stats.cleaned = (S.stats.cleaned || 0) + 1; spawnSparks(dirtyTbl.x, dirtyTbl.y, 8, 'star'); snd('clean', dirtyTbl.x, dirtyTbl.y); addStaffXp('chf', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else{
        setStaffNavTarget(n, 'chf_kit', { zone: 'rest_k', entry: [785, 855], door: [815, 855], target: [960, 765] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'mgr'){
      n.actIcon = '👔';
      if((G.tipsJar || 0) > 0){
        setStaffNavTarget(n, 'mgr_tips', { zone: '', entry: [690, 845], target: [TIPS_JAR[0] + 15, TIPS_JAR[1] + 20] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; if(n.t <= 0){ n.t = 0.4; money(G.tipsJar, n.x, n.y, 'tips'); G.tipsJar = 0; snd('cash', n.x, n.y); addStaffXp('mgr', ni, 4, n.x, n.y); n.navKey = ''; } }
      }else{
        setStaffNavTarget(n, 'mgr_idle', { zone: '', entry: [690, 965], target: [655, 920] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; if(n.t <= 0){ n.t = 8; addStaffXp('mgr', ni, 3); } n.actIcon = ''; }
      }
    }else if(n.k === 'med'){
      n.actIcon = '🩺';
      const ev = G.dynEv && G.dynEv.active;
      if(ev && ev.type === 'medical' && free('med_help_' + ev.guestId) && !staffTaskIsCoolingDown(n, 'med_help_' + ev.guestId)){
        const spot = getEventTargetSpot(ev);
        const node = NAV_NODES[nearestNavNode(spot[0], spot[1])];
        setStaffNavTarget(n, 'med_help_' + ev.guestId, { zone: '', entry: node, target: [spot[0], spot[1]] });
        if(followWaypoints(n, npcSpeed * 1.25, dt)) n.w = (n.w || 0) + dt * 13;
        else{
          n.w = 0; wantToMove = false;
          ev.prog = (ev.prog || 0) + (dt * u * (1 + capX * 0.2)) / 1.1;
          if(Math.random() < 0.25) spawnSparks(spot[0], spot[1], 2, 'star');
          if(ev.prog >= 1){
            completeDynamicEventSuccess(ev, spot[0], spot[1]);
            addStaffXp('med', ni, 10, n.x, n.y);
            n.navKey = ''; n.wps = [];
          }
        }
      }else{
        setStaffNavTarget(n, 'med_idle', { zone: '', entry: [580, 965], target: [530, 955] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else if(n.k === 'sec'){
      n.actIcon = '🛡️';
      const evFire = (G.dynEv && G.dynEv.active && G.dynEv.active.type === 'fire') ? G.dynEv.active : null;
      if(G.th && free('sec_thief')){
        const catchRadius = 40 + u * 5 + capX * 8;
        const pursueSpeed = npcSpeed * (1.55 + u * 0.08);
        const dxTh = G.th.x - n.x, dyTh = G.th.y - n.y, dTh = Math.hypot(dxTh, dyTh);
        if(dTh <= catchRadius){
          catchThiefReward(G.th.x, G.th.y);
          n.navKey = ''; n.wps = []; n.w = 0; wantToMove = false;
          addStaffXp('sec', ni, 8, n.x, n.y);
        }else if(n.y < 885 && Math.abs(n.x - 580) < 75){
          setStaffNavTarget(n, 'sec_thief', { zone: '', entry: [690, 965], target: [690, 965] });
          if(followWaypoints(n, pursueSpeed, dt)) n.w = (n.w || 0) + dt * 13;
        }else{
          n.navKey = 'sec_thief'; n.wps = [];
          const step = Math.min(dTh, pursueSpeed * dt);
          if(dTh > 0.01){ n.x += (dxTh / dTh) * step; n.y += (dyTh / dTh) * step; }
          col(n, OB, 9);
          n.w = (n.w || 0) + dt * 14;
          if(Math.hypot(G.th.x - n.x, G.th.y - n.y) <= catchRadius){
            catchThiefReward(G.th.x, G.th.y);
            n.w = 0; wantToMove = false;
            addStaffXp('sec', ni, 8, n.x, n.y);
          }
        }
      }else if(evFire && !(stf.tec > 0) && !staffTaskIsCoolingDown(n, 'sec_fire')){
        setStaffNavTarget(n, 'sec_fire', { zone: '', entry: [785, 855], target: [FIRE_SPOT[0], FIRE_SPOT[1]] });
        if(followWaypoints(n, npcSpeed * 1.2, dt)) n.w = (n.w || 0) + dt * 12;
        else{
          n.w = 0; wantToMove = false;
          evFire.prog = (evFire.prog || 0) + (dt * u) / 1.8;
          if(evFire.prog >= 1){ completeDynamicEventSuccess(evFire, FIRE_SPOT[0], FIRE_SPOT[1]); addStaffXp('sec', ni, 8, n.x, n.y); n.navKey = ''; }
        }
      }else{
        setStaffNavTarget(n, 'sec_idle', { zone: '', entry: [580, 965], target: [645, 1005] });
        if(followWaypoints(n, npcSpeed, dt)) n.w = (n.w || 0) + dt * 11;
        else{ n.w = 0; wantToMove = false; atTarget = true; n.actIcon = ''; }
      }
    }else{
      n.actIcon = '';
      n.w = 0; wantToMove = false; atTarget = true;
    }

    if(n.navBlocked){
      n.w = 0;
      wantToMove = false;
      atTarget = false;
    }

    if(!n.navBlocked && !atTarget){
      const drainRate = 1.25 * shiftDef.fatigue * (hasMgr ? 0.75 : 1.0);
      meta.energy = Math.max(0, meta.energy - drainRate * dt);
      if(autoBreak && meta.energy <= 12 && (n.bagRoom === undefined || n.bagRoom < 0)){
        meta.rest = true; n.navKey = ''; n.wps = [];
      }
    }else if(!n.navBlocked){
      meta.energy = Math.min(100, meta.energy + 3.5 * dt);
    }

    if(wantToMove && !atTarget){
      if(dist(n.x, n.y, n.chkX ?? n.x, n.chkY ?? n.y) < 3.5){
        n.chkT = (n.chkT || 0) + dt;
        if(n.chkT >= 1.8){ n.x = 580; n.y = 965; n.inZone = ''; n.wps = []; n.navKey = ''; n.chkX = 580; n.chkY = 965; n.chkT = 0; }
      }else{ n.chkX = n.x; n.chkY = n.y; n.chkT = 0; }
    }else{ n.chkX = n.x; n.chkY = n.y; n.chkT = 0; }

    recordStaffActivity(n.k, ni, n, dt);
  });

}
