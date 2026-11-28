let lastFrame = nowt(), lastNetSend = 0, lastUiTick = 0, loopRunning = false;

function loop0(){
  lastFrame = nowt();
  if(!loopRunning){ loopRunning = true; requestAnimationFrame(loop); }
}

function loop(now){
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now; frameDt = dt;

  if(sprintLocal.active > 0) sprintLocal.active = Math.max(0, sprintLocal.active - dt);
  if(sprintLocal.cd > 0){
    sprintLocal.cd = Math.max(0, sprintLocal.cd - dt);
    $('sprintBtn').classList.add('cooling');
    $('sprintBtn').textContent = Math.ceil(sprintLocal.cd) + 's';
  }else{
    $('sprintBtn').classList.remove('cooling');
    $('sprintBtn').textContent = '⚡';
  }

  chatBubbles.forEach(b => b.t += dt); chatBubbles = chatBubbles.filter(b => b.t < b.ttl);
  mapPins.forEach(p => p.t += dt); mapPins = mapPins.filter(p => p.t < p.ttl);

  if(G && !inMenu()){
    if(role === 'solo'){
      G.p[0].j = jv;
      const steps = debugSimSpeed || 1;
      for(let s = 0; s < steps; s++) sim(dt);
    }else if(role === 'host'){
      G.p[0].j = jv;
      G.c1 = connected() ? 1 : 0;
      sim(dt);
      if(connected() && now - lastNetSend >= 45){
        lastNetSend = now;
        try{ conn.send({ s: packState(G) }); }catch(_){}
        G.ev = []; G.bubbles = []; G.pins = [];
      }
    }else if(role === 'guest'){
      if(connected() && now - lastNetSend >= 45){
        lastNetSend = now;
        try{ conn.send({ j: jv }); }catch(_){}
      }
      if(!connected() && autoRetry && now - lastTry > 4500) gConnect();
    }
  }else if(role === 'guest' && autoRetry && !connected() && now - lastTry > 4500){
    gConnect();
  }

  draw(dt);

  if(now - lastUiTick >= 150){
    lastUiTick = now;
    upUI();
    if(net) netUI();
  }
}

/* ---------- DEBUG & AUTONOMOUS TEST BOT (?debug=1) ---------- */
(function(){
  const params = new URLSearchParams(window.location.search);
  const DEBUG_MODE = params.get('debug') === '1' || params.get('bot') === '1';
  if(!DEBUG_MODE) return;

  const panel = $('dbgPanel');
  const logEl = $('dbgLog');
  panel.style.display = 'block';

  const speedParam = parseInt(params.get('speed') || '2', 10);
  const speeds = [1, 2, 4, 8];
  let speedIdx = speeds.includes(speedParam) ? speeds.indexOf(speedParam) : 1;
  debugSimSpeed = speeds[speedIdx];

  const dbg = {
    active: true,
    startTime: performance.now(),
    errors: [],
    warnings: [],
    lastUpgradeT: 0,
    lastPos: { x: 0, y: 0 },
    stuckT: 0,
    unstickT: 0,
    unstickDir: [0, 1],
    fpsAcc: 0,
    fpsFrames: 0,
    fpsVal: 60,
    lastUi: 0,
    lastTaskKey: '',
    taskFailStreak: 0,
    skippedTasks: {}
  };

  function fmtTime(sec){
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function recordError(kind, msg){
    const elapsed = fmtTime((performance.now() - dbg.startTime) / 1000);
    const entry = `[${elapsed}] ${kind}: ${msg}`;
    if(dbg.errors[dbg.errors.length - 1] === entry) return;
    dbg.errors.push(entry);
    if(dbg.errors.length > 80) dbg.errors.shift();
    panel.classList.add('has-err');
    renderLog();
  }

  function recordWarn(msg){
    const elapsed = fmtTime((performance.now() - dbg.startTime) / 1000);
    const entry = `[${elapsed}] WARN: ${msg}`;
    if(dbg.warnings[dbg.warnings.length - 1] === entry) return;
    dbg.warnings.push(entry);
    if(dbg.warnings.length > 40) dbg.warnings.shift();
    renderLog();
  }

  function renderLog(){
    const lines = [];
    dbg.errors.forEach(e => lines.push(`<div class="dbg-err">${e.replace(/</g,'&lt;')}</div>`));
    dbg.warnings.slice(-8).forEach(w => lines.push(`<div class="dbg-warn">${w.replace(/</g,'&lt;')}</div>`));
    if(!lines.length){
      logEl.innerHTML = '<span class="dbg-ok">✅ 0 chýb (Runtime, NaN, Stuck, Freeze OK)</span>';
    } else {
      logEl.innerHTML = lines.join('');
      logEl.scrollTop = logEl.scrollHeight;
    }
  }

  window.addEventListener('error', e => {
    recordError('JS_ERROR', `${e.message} (${e.filename ? e.filename.split('/').pop() : 'inline'}:${e.lineno})`);
  });
  window.addEventListener('unhandledrejection', e => {
    recordError('PROMISE_ERR', e.reason && e.reason.message ? e.reason.message : String(e.reason));
  });
  const origConsoleErr = console.error;
  console.error = function(...args){
    recordError('CONSOLE_ERR', args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
    origConsoleErr.apply(console, args);
  };

  $('dbgBotToggle').onclick = () => {
    dbg.active = !dbg.active;
    $('dbgBotToggle').textContent = dbg.active ? '⏸️ Pauza' : '▶️ Štart';
    $('dbgBotToggle').style.background = dbg.active ? '#16a34a' : '#d97706';
    if(!dbg.active && !joy) jv = [0, 0];
  };

  const updateSpeedBtn = () => {
    debugSimSpeed = speeds[speedIdx];
    $('dbgSpeedBtn').textContent = `⚡ ${debugSimSpeed}x`;
    $('dbgSpeedBtn').style.background = debugSimSpeed > 1 ? '#9333ea' : '#d97706';
  };
  updateSpeedBtn();
  $('dbgSpeedBtn').onclick = () => {
    speedIdx = (speedIdx + 1) % speeds.length;
    updateSpeedBtn();
  };

  $('dbgCopyBtn').onclick = () => {
    const elapsed = fmtTime((performance.now() - dbg.startTime) / 1000);
    const ws = G ? getWorldState() : { built: 0 };
    const report = [
      `=== HOTEL TYCOON DEBUG REPORT (${elapsed}) ===`,
      `Chyby (${dbg.errors.length}):`,
      ...(dbg.errors.length ? dbg.errors : ['Žiadne chyby!']),
      `Varovania (${dbg.warnings.length}):`,
      ...(dbg.warnings.length ? dbg.warnings : ['Žiadne varovania.']),
      `Stav hry: Peniaze=$${G ? Math.floor(G.S.money) : 0}, Rating=${G ? G.S.rate.toFixed(2) : 0}, Stavby=${ws.built}/${bl().length}, Izby=${nrooms()}`
    ].join('\n');
    if(navigator.clipboard) navigator.clipboard.writeText(report).catch(() => {});
    $('dbgCopyBtn').textContent = '✅ Skopírované!';
    setTimeout(() => { $('dbgCopyBtn').textContent = '📋 Kopírovať výpis'; }, 1600);
  };

  function isTaskSkipped(taskKey, nowMs){
    const until = dbg.skippedTasks[taskKey];
    if(!until) return false;
    if(nowMs >= until){
      delete dbg.skippedTasks[taskKey];
      return false;
    }
    return true;
  }

  function stepDebugBot(dt){
    if(!dbg.active) return;

    if(joy || keysDown.size){
      dbg.active = false;
      $('dbgBotToggle').textContent = '▶️ Štart';
      $('dbgBotToggle').style.background = '#d97706';
      return;
    }

    const nowMs = performance.now();
    let currentTaskKey = 'init';

    try {
      if(inMenu()){
        currentTaskKey = 'menu_start';
        $('dbgState').textContent = 'Spúšťam hru...';
        begin(0);
        dbg.startTime = performance.now();
        dbg.lastTaskKey = currentTaskKey;
        dbg.taskFailStreak = 0;
        return;
      }

      if(!G || !G.p || !G.p[0]) return;
      const p = G.p[0], S = G.S, ws = getWorldState();

      if(!isFinite(p.x) || !isFinite(p.y) || !isFinite(S.money) || !isFinite(S.rate)){
        recordError('STATE_NAN', `Neplatná hodnota: px=${p.x}, py=${p.y}, money=${S.money}, rate=${S.rate}`);
        p.x = 580; p.y = 1020; S.money = Math.max(0, S.money || 0); S.rate = 3.0;
      }

      if(p){ p.sprint = 2.6; sprintLocal.active = 2.6; sprintLocal.cd = 0; }

      dbg.lastUpgradeT += dt * (debugSimSpeed || 1);
      if(dbg.lastUpgradeT >= 0.6){
        dbg.lastUpgradeT = 0;
        const order = ['spd', 'cap', 'prof', 'mag', 'rec', 'mai', 'bel', 'wai', 'sec'];
        for(const k of order){
          if(UPS[k].reqRest && !hasT('rest')) continue;
          if((S.up[k] || 0) < UPS[k].max && S.money >= cost(k)){
            doBuy(k, 'bot_up_' + (++gseq));
            break;
          }
        }
        const rl = curRl();
        for(let r = 0; r < nrooms(); r++){
          if((rl[r] || 1) < 3 && S.money >= ucost(r) * 1.4){
            const uc = ucost(r);
            S.money -= uc;
            ws.rp[r] = 0;
            ws.rl[r] = (ws.rl[r] || 1) + 1;
            progQuest('upgrade', 1);
            markBgDirty();
            break;
          }
        }
      }

      const curCarried = (p.st || 0) + (p.towels || 0) + (p.food || 0) + (p.trash || 0);
      const totalCap = cap(0);
      let goal = null;
      let holdAtTarget = false;

      if(G.th && !isTaskSkipped('thief', nowMs)){
        currentTaskKey = 'thief';
        goal = { label: 'Chytám zlodeja', zone: '', entry: [580, 1095], target: [G.th.x, G.th.y] };
        const tdx = G.th.x - p.x, tdy = G.th.y - p.y, td = Math.hypot(tdx, tdy);
        if(td > 4){
          jv = [tdx / td, tdy / td];
          if(sprintLocal.cd <= 0) triggerSprint();
          dbg.stuckT = 0; dbg.lastPos = { x: p.x, y: p.y };
          dbg.lastTaskKey = currentTaskKey; dbg.taskFailStreak = 0;
          return;
        }
      }
      else if(G.suitcase && G.suitcase.active && !isTaskSkipped('suitcase', nowMs)){
        currentTaskKey = 'suitcase';
        goal = { label: 'Beriem bonus kufor', zone: '', entry: [G.suitcase.x, G.suitcase.y], target: [G.suitcase.x, G.suitcase.y] };
      }
      else if(p.bagRoom >= 0 && p.bagRoom < nrooms() && !isTaskSkipped('deliver_bag', nowMs)){
        currentTaskKey = 'deliver_bag';
        const [rx, ry] = ROOMX[p.bagRoom];
        goal = { label: `Nesiem kufor Izba ${p.bagRoom + 1}`, zone: 'r' + p.bagRoom, entry: ROOM_ENTRY(p.bagRoom), door: ROOM_DOOR(p.bagRoom), target: [rx + 15, ry + 20] };
      }
      else if(((p.trash || 0) >= 3 || ((p.trash || 0) > 0 && G.trash.length === 0)) && !isTaskSkipped('recycle', nowMs)){
        currentTaskKey = 'recycle';
        const rx = RECYCLER_BINS[0];
        const ry = RECYCLER_BINS[1];
        goal = {
          label: `Recyklujem odpad (${p.trash || 0})`,
          zone: 'recyc',
          entry: [785, 1055],
          door: [RECYC_ROOM.doorX, RECYC_ROOM.doorY],
          target: [rx, ry]
        };
        if(dist(p.x, p.y, rx, ry) < 60 && (p.trash || 0) > 0){
          holdAtTarget = true;
        }
      }
      else if(G.trash && G.trash.length > 0 && curCarried < totalCap && !isTaskSkipped('pickup_trash', nowMs)){
        currentTaskKey = 'pickup_trash';
        const tr = G.trash[0];
        const trNode = NAV_NODES[nearestNavNode(tr.x, tr.y)];
        goal = { label: 'Zbieram odpad', zone: '', entry: trNode, target: [tr.x, tr.y] };
      }
      else if(Array.isArray(G.luggage) && G.luggage.length > 0 && (S.up.bel || 0) === 0 && !isTaskSkipped('pickup_luggage', nowMs)){
        currentTaskKey = 'pickup_luggage';
        const lg = G.luggage[0];
        goal = { label: 'Beriem kufor hosťa', zone: '', entry: [485, 955], target: [lg.x, lg.y] };
      }
      else if(hasValidWaitingGuest() && hasFreeBuiltRoom() && !isTaskSkipped('checkin', nowMs)){
        currentTaskKey = 'checkin';
        goal = { label: 'Ubytovávam hosťa', zone: 'deskback', entry: [690, 845], target: [580, 845] };
      }
      else if(hasDirtyBuiltRoom() && !isTaskSkipped('clean_room', nowMs)){
        currentTaskKey = 'clean_room';
        const dIdx = G.rooms.findIndex((r, i) => i < nrooms() && r.st === 2);
        if((p.towels || 0) === 0 && (p.st || 0) === 0){
          if(G.laundry && G.laundry.clean > 0){
            goal = { label: 'Beriem čisté prádlo', zone: 'laun', entry: [246, 1050], door: [LAUN_ROOM.doorX, LAUN_ROOM.doorY], target: [168, 1075] };
          } else {
            goal = { label: 'Beriem zásoby zo Skladu', zone: 'sup', entry: [246, 715], door: [SUP_ROOM.doorX, SUP_ROOM.doorY], target: [165, 715] };
          }
        } else {
          const [rx, ry] = ROOMX[dIdx];
          goal = { label: `Upratujem Izbu ${dIdx + 1}`, zone: 'r' + dIdx, entry: ROOM_ENTRY(dIdx), door: ROOM_DOOR(dIdx), target: [rx + 20, ry + 26] };
        }
      }
      else if((G.wcStalls.some(s => s.dirty) || S.wp <= 5) && !isTaskSkipped('wc_service', nowMs)){
        currentTaskKey = 'wc_service';
        if((p.st || 0) === 0){
          goal = { label: 'Idem do Skladu pre 🧻', zone: 'sup', entry: [246, 715], door: [SUP_ROOM.doorX, SUP_ROOM.doorY], target: [165, 715] };
        } else {
          const dStall = G.wcStalls.find(s => s.dirty);
          if(dStall) goal = { label: 'Čistím WC kabínku', zone: 'wc', entry: [246, 865], door: [WC_ROOM.doorX, WC_ROOM.doorY], target: [dStall.x + 35, dStall.y] };
          else goal = { label: 'Dopĺňam papier na WC', zone: 'wc', entry: [246, 865], door: [WC_ROOM.doorX, WC_ROOM.doorY], target: [168, 845] };
        }
      }
      else if(hasT('shw') && (G.showers.some(s => s.st === 2) || (S.towels || 0) <= 4) && !isTaskSkipped('shower_service', nowMs)){
        currentTaskKey = 'shower_service';
        if((p.towels || 0) === 0 && (p.st || 0) === 0){
          if(G.laundry && G.laundry.clean > 0) goal = { label: 'Práčovňa -> uteráky', zone: 'laun', entry: [246, 1050], door: [LAUN_ROOM.doorX, LAUN_ROOM.doorY], target: [168, 1075] };
          else goal = { label: 'Sklad -> náhradné zásoby', zone: 'sup', entry: [246, 715], door: [SUP_ROOM.doorX, SUP_ROOM.doorY], target: [165, 715] };
        } else {
          const dSh = G.showers.find(s => s.st === 2) || G.showers[0];
          goal = { label: 'Obsluhujem sprchy', zone: 'sh' + dSh.id, entry: [355, 955], door: [SHW_ROOM.doorX, SHW_ROOM.doorY], target: [dSh.x, 795] };
        }
      }
      else if(hasT('rest') && (G.tables || []).some(t => (t.guestId && t.dish) || t.dirty) && !isTaskSkipped('rest_service', nowMs)){
        currentTaskKey = 'rest_service';
        const hTbl = G.tables.find(t => t.guestId && t.dish);
        const dTbl = G.tables.find(t => t.dirty);
        if(hTbl && (p.food || 0) === 0 && G.kitchen && G.kitchen.stock > 0){
          goal = { label: 'Beriem jedlo z kuchyne', zone: 'rest_k', entry: [785, 855], door: [REST_ROOM.doorX, REST_ROOM.doorY], target: [960, 765] };
        } else if(hTbl && (p.food || 0) > 0){
          const tIdx = G.tables.indexOf(hTbl);
          goal = { label: 'Nesiem jedlo na stôl', zone: 'rest_t' + tIdx, entry: [785, 855], door: [REST_ROOM.doorX, REST_ROOM.doorY], target: [hTbl.x, hTbl.y + 28] };
        } else if(dTbl){
          const tIdx = G.tables.indexOf(dTbl);
          goal = { label: 'Upratujem stôl', zone: 'rest_t' + tIdx, entry: [785, 855], door: [REST_ROOM.doorX, REST_ROOM.doorY], target: [dTbl.x, dTbl.y + 28] };
        }
      }
      else if(ws.built < bl().length && S.money >= (bl()[ws.built][1] - (ws.paid || 0)) && !isTaskSkipped('build', nowMs)){
        currentTaskKey = 'build';
        const [bx, by] = buildSpot();
        const bName = bl()[ws.built][0];
        goal = { label: `Staviam: ${bName}`, zone: '', entry: [bx, by], target: [bx, by] };
      }

      if(!goal){
        currentTaskKey = 'patrol_cash';
        let cashSpot = null;
        if(G.desk > 0) cashSpot = [655, 855];
        else if((G.tipsJar || 0) > 0) cashSpot = [TIPS_JAR[0], TIPS_JAR[1] + 14];
        else if(G.recycler && G.recycler.cash > 0) cashSpot = [RECYCLER_CASH[0], RECYCLER_CASH[1]];
        else {
          const rCash = G.rooms.findIndex((r, i) => i < nrooms() && r.cash > 0);
          if(rCash >= 0) cashSpot = PILE(rCash);
        }
        if(cashSpot){
          goal = { label: 'Zbieram peniaze', zone: '', entry: cashSpot, target: cashSpot };
        } else {
          goal = { label: 'Hliadkujem pri recepcii', zone: 'deskback', entry: [690, 845], target: [580, 845] };
        }
      }

      $('dbgState').textContent = goal.label;

      if(dbg.unstickT > 0){
        dbg.unstickT -= dt;
        jv = dbg.unstickDir;
        dbg.lastTaskKey = currentTaskKey;
        dbg.taskFailStreak = 0;
        return;
      }

      if(holdAtTarget){
        p.wps = [];
        p.navKey = '';
        jv = [0, 0];
        dbg.stuckT = 0;
        dbg.lastPos = { x: p.x, y: p.y };
        dbg.lastTaskKey = currentTaskKey;
        dbg.taskFailStreak = 0;
        return;
      }

      const navKey = goal.label + '_' + Math.round(goal.target[0]) + '_' + Math.round(goal.target[1]);
      setNavTarget(p, navKey, goal);

      if(p.wps && p.wps.length > 0){
        const wp = p.wps[0];
        const dx = wp.x - p.x, dy = wp.y - p.y, d = Math.hypot(dx, dy);
        if(d < 10){
          if(wp.clearZone) p.inZone = '';
          if(wp.setZone !== undefined) p.inZone = wp.setZone;
          p.wps.shift();
          jv = [0, 0];
        } else {
          jv = [dx / d, dy / d];
          if(d > 140 && sprintLocal.cd <= 0) triggerSprint();
        }
      } else {
        const dx = goal.target[0] - p.x, dy = goal.target[1] - p.y, d = Math.hypot(dx, dy);
        if(d > 8) jv = [dx / d, dy / d];
        else jv = [0, 0];
      }

      if(Math.hypot(jv[0], jv[1]) > 0.2){
        if(Math.hypot(p.x - dbg.lastPos.x, p.y - dbg.lastPos.y) < 3){
          dbg.stuckT += dt;
          if(dbg.stuckT > 2.5){
            dbg.stuckT = 0;
            dbg.unstickT = 0.65;
            const ang = Math.random() * Math.PI * 2;
            dbg.unstickDir = [Math.cos(ang), Math.sin(ang)];
            p.wps = []; p.navKey = '';
            recordWarn(`Bot sa mierne zasekol pri "${goal.label}" (${Math.round(p.x)},${Math.round(p.y)}) - uvoľňujem.`);
          }
        } else {
          dbg.stuckT = 0;
          dbg.lastPos = { x: p.x, y: p.y };
        }
      } else {
        dbg.stuckT = 0;
        dbg.lastPos = { x: p.x, y: p.y };
      }

      dbg.lastTaskKey = currentTaskKey;
      dbg.taskFailStreak = 0;
    } catch(err){
      jv = [0, 0];
      if(G && G.p && G.p[0]){
        G.p[0].wps = [];
        G.p[0].navKey = '';
      }
      if(dbg.lastTaskKey === currentTaskKey){
        dbg.taskFailStreak++;
      } else {
        dbg.lastTaskKey = currentTaskKey;
        dbg.taskFailStreak = 1;
      }

      if(dbg.taskFailStreak >= 3){
        dbg.skippedTasks[currentTaskKey] = performance.now() + 10000;
        dbg.taskFailStreak = 0;
        recordWarn(`Úloha "${currentTaskKey}" zlyhala 3x po sebe (${err && err.message ? err.message : String(err)}) – preskakujem na 10 s.`);
      } else {
        const stackFirst = err && err.stack ? String(err.stack).split('\n').slice(0, 2).join(' | ').trim() : '';
        recordError('BOT_CRASH', `${currentTaskKey}: ${err && err.message ? err.message : String(err)}${stackFirst ? ' [' + stackFirst + ']' : ''}`);
      }
    }
  }

  let lastBotNow = performance.now();
  function debugLoop(now){
    requestAnimationFrame(debugLoop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastBotNow) / 1000));
    lastBotNow = now;

    dbg.fpsAcc += dt;
    dbg.fpsFrames++;
    if(dbg.fpsAcc >= 0.5){
      dbg.fpsVal = Math.round(dbg.fpsFrames / dbg.fpsAcc);
      dbg.fpsAcc = 0;
      dbg.fpsFrames = 0;
    }

    const botSteps = debugSimSpeed || 1;
    for(let bs = 0; bs < botSteps; bs++) stepDebugBot(dt);

    if(now - dbg.lastUi >= 300){
      dbg.lastUi = now;
      const elapsedSec = (now - dbg.startTime) / 1000;
      $('dbgTime').textContent = fmtTime(elapsedSec);
      $('dbgFpsErr').textContent = `${dbg.fpsVal} FPS | ${dbg.errors.length} err`;
      if(!dbg.active){
        $('dbgState').textContent = `Ručne: jv=[${jv[0].toFixed(2)}, ${jv[1].toFixed(2)}]`;
      }
      if(G){
        const ws = getWorldState();
        $('dbgHotel').textContent = `Stavby: ${ws.built}/${bl().length} | Izby: ${nrooms()}`;
        const lClean = G.laundry ? G.laundry.clean : 0;
        $('dbgRes').textContent = `🧻${G.S.wp} | 🧺${lClean} | 🗑️${G.trash ? G.trash.length : 0}`;
      }
    }
  }
  requestAnimationFrame(debugLoop);
})();

/* ---------- ŠTART HRY & OFFLINE PWA ---------- */
rs();
refreshSaveButton();
$('menu').style.display = 'flex';
updateTopBarsVisibility();
draw();

window.addEventListener('load', () => {
  rs();
  draw();
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});

loop0();
