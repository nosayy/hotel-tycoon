const TURBO_MODE = typeof URLSearchParams !== 'undefined' && new URLSearchParams(window.location.search).get('turbo') === '1';
let lastFrame = nowt(), lastStateSnapshotSend = 0, lastGuestInputSend = 0, lastPlayerStateSend = 0, lastUiTick = 0, lastTurboDraw = 0, loopRunning = false;
let gamepadButtons = [];

function predictGuestPlayer(dt){
  if(role!=='guest' || !G || !G.p || !G.p[myId])return;
  const key='p'+myId;
  const predicted=VM[key]||(VM[key]={...G.p[myId]});
  const [jx,jy]=jv,m=Math.hypot(jx,jy);
  if(m>.05){
    const factor=Math.min(1,m),speed=spd(myId);
    predicted.x+=jx/m*speed*factor*dt;
    predicted.y+=jy/m*speed*factor*dt;
    predicted.ph=(predicted.ph||0)+dt*13;
    predicted.mv=1;
  }else predicted.mv=0;
}

function pollGamepad(){
  if(!navigator.getGamepads||joy||!G||inMenu()||isModalOpen())return;
  const pad=Array.from(navigator.getGamepads()||[]).find(item=>item&&item.connected);
  if(!pad){if(gamepadButtons.length)applyKeysToJv();gamepadButtons=[];return;}
  if(keysDown.size)return;
  const axis=value=>Math.abs(value)<.18?0:value;
  let dx=axis(pad.axes[0]||0),dy=axis(pad.axes[1]||0);
  if(pad.buttons[14]?.pressed)dx=-1;
  if(pad.buttons[15]?.pressed)dx=1;
  if(pad.buttons[12]?.pressed)dy=-1;
  if(pad.buttons[13]?.pressed)dy=1;
  const length=Math.hypot(dx,dy);jv=length>1?[dx/length,dy/length]:[dx,dy];
  const pressed=pad.buttons.map(button=>!!button.pressed);
  const justPressed=index=>pressed[index]&&!gamepadButtons[index];
  if(justPressed(0)&&typeof triggerSprint==='function')triggerSprint();
  if(justPressed(1)&&typeof teleportHome==='function')teleportHome();
  if(justPressed(2)&&$('mobileHudMenuBtn'))$('mobileHudMenuBtn').click();
  if(justPressed(3)&&$('upHudBtn'))$('upHudBtn').click();
  if(justPressed(9)&&$('mute'))$('mute').click();
  gamepadButtons=pressed;
}

function loop0(){
  lastFrame = nowt();
  if(!loopRunning){ loopRunning = true; requestAnimationFrame(loop); }
}

function loop(now){
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now; frameDt = dt;
  pollGamepad();

  if(sprintLocal.active > 0) sprintLocal.active = Math.max(0, sprintLocal.active - dt);
  if(sprintLocal.cd > 0){
    sprintLocal.cd = Math.max(0, sprintLocal.cd - dt);
    if($('sprintBtn')){
      $('sprintBtn').classList.add('cooling');
      $('sprintBtn').textContent = Math.ceil(sprintLocal.cd) + 's';
    }
  }else if($('sprintBtn')){
    $('sprintBtn').classList.remove('cooling');
    $('sprintBtn').textContent = '⚡';
  }

  chatBubbles.forEach(b => b.t += dt); chatBubbles = chatBubbles.filter(b => b.t < b.ttl);
  mapPins.forEach(p => p.t += dt); mapPins = mapPins.filter(p => p.t < p.ttl);

  if(window.__debugHudTick) window.__debugHudTick(now, dt);

  if(G && !inMenu()){
    if(role === 'solo'){
      const steps = TURBO_MODE ? Math.max(32, debugSimSpeed || 1) : (debugSimSpeed || 1);
      for(let s = 0; s < steps; s++){
        if(window.__debugStep) window.__debugStep(dt);
        if(!G.p[0].botMove) G.p[0].j = jv;
        sim(dt);
      }
    }else if(role === 'host'){
      G.p[0].j = jv;
      G.c1 = connected() ? 1 : 0;
      if(G.p[1] && role === 'host' && (!connected() || nowt()-lastGuestInputAt>350))G.p[1].j=[0,0];
      sim(dt);
      if(connected()){
        const buffered=conn && conn.dataChannel && conn.dataChannel.bufferedAmount;
        if((!Number.isFinite(buffered)||buffered<=COOP_BACKPRESSURE_BYTES) && now-lastPlayerStateSend>=COOP_PLAYER_STATE_INTERVAL){
          try{
            conn.send({pm:G.p.map(p=>({x:p.x,y:p.y,ph:p.ph||0,mv:p.mv||0}))});
            lastPlayerStateSend=now;
          }catch(_){}
        }
        if(shouldSendCoopState(now,lastStateSnapshotSend)){
          try{
            conn.send({s:packState(G)});
            lastStateSnapshotSend=now;
            G.ev=[];G.bubbles=[];G.pins=[];
          }catch(_){
            // Keep transient events until a snapshot is accepted by the channel.
          }
        }
      }
    }else if(role === 'guest'){
      predictGuestPlayer(dt);
      if(connected() && now - lastGuestInputSend >= COOP_PLAYER_STATE_INTERVAL){
        const buffered=conn && conn.dataChannel && conn.dataChannel.bufferedAmount;
        if(!Number.isFinite(buffered)||buffered<=COOP_BACKPRESSURE_BYTES){
          try{ conn.send({ j: jv }); lastGuestInputSend = now; }catch(_){}
        }
      }
      if(shouldRetryCoop(now)) gConnect();
    }
  }else{
    if(window.__debugStep) window.__debugStep(dt);
    if(shouldRetryCoop(now)) gConnect();
  }

  if(net) tickNetworkProbe(now);
  if(!TURBO_MODE || now - lastTurboDraw >= 100){
    lastTurboDraw = now;
    draw(dt);
  }

  if(now - lastUiTick >= 150){
    lastUiTick = now;
    upUI();
    if(net) netUI();
  }
}

/* ---------- DEBUG KONZOLA NA TLAČIDLO + AUTO-BOT (?debug=1 / ?bot=1) ---------- */
(function(){
  const params = new URLSearchParams(window.location.search);
  const BOT_AUTO = params.get('bot') === '1';
  const DEBUG_MODE = params.get('debug') === '1' || BOT_AUTO;
  if(!DEBUG_MODE) return;

  const fab = $('dbgFab');
  const panel = $('dbgPanel');
  const logEl = $('dbgLog');
  if(!panel || !logEl) return;
  if(fab) fab.style.display = 'inline-flex';
  if(params.get('dbgopen') === '1') panel.classList.add('open');

  const speedParam = parseInt(params.get('speed') || (BOT_AUTO ? '2' : '1'), 10);
  const speeds = [1, 2, 4, 8, 16, 32];
  let speedIdx = speeds.includes(speedParam) ? speeds.indexOf(speedParam) : 0;
  debugSimSpeed = speeds[speedIdx];

  const dbg = {
    active: BOT_AUTO,
    simSec: 0,
    secAcc: 0,
    startEarned: 0,
    lastEarned: 0,
    earnSamples: [],
    perMinNow: 0,
    avgPerMin: 0,
    stuckCount: 0,
    stuckByTask: {},
    stuckEvents: [],
    errors: [],
    warnings: [],
    infos: [],
    lastUpgradeT: 0,
    lastPos: { x: 0, y: 0 },
    stuckT: 0,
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

  function updateFabBadge(){
    if(!fab) return;
    const errN = dbg.errors.length;
    fab.classList.toggle('has-err', errN > 0);
    fab.textContent = (dbg.active ? '🤖 ' : '🐛 ') + errN + (errN ? ' ' + t('chýb') : '');
  }

  function recordError(kind, msg){
    const elapsed = fmtTime(dbg.simSec);
    const entry = `[${elapsed}] ${kind}: ${msg}`;
    if(dbg.errors[dbg.errors.length - 1] === entry) return;
    dbg.errors.push(entry);
    if(dbg.errors.length > 80) dbg.errors.shift();
    panel.classList.add('has-err');
    updateFabBadge();
    renderLog();
  }

  function recordWarn(msg){
    const elapsed = fmtTime(dbg.simSec);
    const entry = `[${elapsed}] WARN: ${msg}`;
    if(dbg.warnings[dbg.warnings.length - 1] === entry) return;
    dbg.warnings.push(entry);
    if(dbg.warnings.length > 40) dbg.warnings.shift();
    renderLog();
  }

  function recordInfo(msg){
    const elapsed = fmtTime(dbg.simSec);
    dbg.infos.push(`[${elapsed}] ${msg}`);
    if(dbg.infos.length > 12) dbg.infos.shift();
    renderLog();
  }

  function renderLog(){
    const lines = [];
    dbg.errors.forEach(e => lines.push(`<div class="dbg-err">${e.replace(/</g,'&lt;')}</div>`));
    dbg.warnings.slice(-6).forEach(w => lines.push(`<div class="dbg-warn">${w.replace(/</g,'&lt;')}</div>`));
    dbg.infos.slice(-4).forEach(i => lines.push(`<div class="dbg-ok">${i.replace(/</g,'&lt;')}</div>`));
    logEl.innerHTML = lines.length ? lines.join('') : `<span class="dbg-ok">${t('✅ 0 chýb · Pripravené')}</span>`;
    if(lines.length) logEl.scrollTop = logEl.scrollHeight;
  }

  window.addEventListener('error', e => {
    const errText = `${e.message} (${e.filename ? e.filename.split('/').pop() : 'inline'}:${e.lineno})`;
    recordError('JS_ERROR', errText);
    alert('⚠️ CHYBA V HRE:\n' + errText);
  });
  window.addEventListener('unhandledrejection', e => {
    const errText = e.reason && e.reason.message ? e.reason.message : String(e.reason);
    recordError('PROMISE_ERR', errText);
    alert('⚠️ CHYBA (PROMISE):\n' + errText);
  });
  const origConsoleErr = console.error;
  console.error = function(...args){
    recordError('CONSOLE_ERR', args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
    origConsoleErr.apply(console, args);
  };

  if(fab){
    fab.onclick = () => {
      if(typeof jEnd === 'function') jEnd();
      if(dbg.errors.length > 0){
        alert('CHYBY V HRE:\n\n' + dbg.errors.join('\n\n'));
      }
      panel.classList.toggle('open');
    };
  }
  if($('dbgCloseBtn')) $('dbgCloseBtn').onclick = () => panel.classList.remove('open');

  const syncBotBtn = () => {
    if(!$('dbgBotToggle')) return;
    $('dbgBotToggle').textContent = t(dbg.active ? '⏸️ Pauza' : '▶️ Bot');
    $('dbgBotToggle').style.background = dbg.active ? '#16a34a' : '#d97706';
    updateFabBadge();
  };
  syncBotBtn();

  if($('dbgBotToggle')){
    $('dbgBotToggle').onclick = () => {
      dbg.active = !dbg.active;
      syncBotBtn();
      if(!dbg.active && G && G.p && G.p[0]){
        G.p[0].botMove = false;
        G.p[0].wps = []; G.p[0].navKey = '';
        if(!joy) jv = [0, 0];
      }
    };
  }

  const updateSpeedBtn = () => {
    if(!$('dbgSpeedBtn')) return;
    debugSimSpeed = speeds[speedIdx];
    $('dbgSpeedBtn').textContent = t('⚡ {speed}x', { speed: debugSimSpeed });
    $('dbgSpeedBtn').style.background = debugSimSpeed > 1 ? '#9333ea' : '#d97706';
  };
  updateSpeedBtn();
  if($('dbgSpeedBtn')){
    $('dbgSpeedBtn').onclick = () => {
      speedIdx = (speedIdx + 1) % speeds.length;
      updateSpeedBtn();
    };
  }

  if($('dbgIntegrityBtn')) $('dbgIntegrityBtn').onclick = () => {
    if(!G){ recordWarn(t('Hra ešte nebeží.')); return; }
    const fixes = verifyStateIntegrity(G);
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { netProfit: 0 };
    recordInfo(t('🛡️ Integrita OK (saveVer={version}, opráv={fixes}, čistý zisk=${profit}, svet={world})', {
      version: G.S.saveVer, fixes, profit: tot.netProfit, world: curWorldId()
    }));
  };

  if($('dbgCopyBtn')){
    $('dbgCopyBtn').onclick = () => {
      const ws = G ? getWorldState() : { built: 0 };
      const totalEarn = G && G.S && G.S.stats ? Math.floor(G.S.stats.earned || 0) : 0;
      const report = [
        t('=== HOTEL TYCOON DEBUG ({version}, {time}) ===', { version: APP_VERSION, time: fmtTime(dbg.simSec) }),
        t('Ekonomika: ${current}/min | Priemer: ${average}/min | Celkom: ${earned}', {
          current: dbg.perMinNow, average: dbg.avgPerMin, earned: totalEarn
        }),
        t('Zaseknuté: {count}x | Chyby: {errors}', { count: dbg.stuckCount, errors: dbg.errors.length }),
        t('Stav: Svet={world}, Peniaze=${money}, Rating={rating}, Stavby={built}/{total}, Izby={rooms}', {
          world: curWorldId(), money: G && G.S ? Math.floor(G.S.money) : 0,
          rating: G && G.S ? G.S.rate.toFixed(2) : 0, built: ws.built, total: bl().length, rooms: G ? nrooms() : 0
        }),
        t('Chyby:'), ...(dbg.errors.length ? dbg.errors : [t('Žiadne chyby!')]),
        t('Varovania:'), ...(dbg.warnings.length ? dbg.warnings : [t('Žiadne varovania.')])
      ].join('\n');
      if(navigator.clipboard) navigator.clipboard.writeText(report).catch(() => {});
      $('dbgCopyBtn').textContent = t('✅ OK!');
      setTimeout(() => { if($('dbgCopyBtn')) $('dbgCopyBtn').textContent = t('📋 Výpis'); }, 1400);
    };
  }

  function isTaskSkipped(taskKey, nowMs){
    const until = dbg.skippedTasks[taskKey];
    if(!until) return false;
    if(nowMs >= until){ delete dbg.skippedTasks[taskKey]; return false; }
    return true;
  }

  function pickCashGoal(){
    if(!G) return null;
    if(G.desk > 0 || (G.tipsJar || 0) > 0) return { label: t('Peniaze: Recepcia'), zone: 'deskback', entry: [690, 845], target: [660, 850] };
    if(G.recycler && G.recycler.cash > 0) return { label: t('Peniaze: Recyklovňa'), zone: 'recyc', entry: [785, 1055], door: [RECYC_ROOM.doorX, RECYC_ROOM.doorY], target: [RECYCLER_CASH[0], RECYCLER_CASH[1]] };
    for(let i = 0; i < nrooms(); i++){
      if(G.rooms[i] && G.rooms[i].cash > 0) return { label: t('Peniaze: Izba {room}', { room: i + 1 }), zone: 'r' + i, entry: ROOM_ENTRY(i), door: ROOM_DOOR(i), target: PILE(i) };
    }
    if(hasT('shw')){ const s = G.showers.find(x => x.cash > 0); if(s) return { label: t('Peniaze: Sprchy'), zone: 'sh' + s.id, entry: [355, 955], door: [355, 827], target: [s.x, s.y + 42] }; }
    if(hasT('gym')){ const g = G.gym.find(x => x.cash > 0); if(g) return { label: t('Peniaze: Fitko'), zone: 'gm' + g.id, entry: [355, 955], door: [355, 978], target: [g.x, g.y + 42] }; }
    if(hasT('pool')){ const p = G.pool.find(x => x.cash > 0); if(p) return { label: t('Peniaze: Bazén'), zone: 'pool', entry: [325, 200], target: [p.x, p.y + 15] }; }
    if(hasT('sauna')){ const s = G.sauna.find(x => x.cash > 0); if(s) return { label: t('Peniaze: Sauna'), zone: 'sauna', entry: [835, 200], target: [s.x, s.y + 15] }; }
    if(hasT('cinema')){ const c = G.cinema.find(x => x.cash > 0); if(c) return { label: t('Peniaze: VIP Kino'), zone: 'cinema', entry: [1125, 320], door: [1145, 320], target: [c.x, c.y + 38] }; }
    if(hasT('casino')){ const c = G.casino.find(x => x.cash > 0); if(c) return { label: t('Peniaze: Kasíno'), zone: 'casino', entry: [1125, 545], door: [1145, 545], target: [c.x, c.y + 42] }; }
    if(hasT('skybar')){ const b = G.skybar.find(x => x.cash > 0); if(b) return { label: t('Peniaze: Sky Bar'), zone: 'skybar', entry: [1125, 775], door: [1145, 775], target: [b.x, b.y + 40] }; }
    if(hasT('heli')){ const h = G.heli.find(x => x.cash > 0); if(h) return { label: t('Peniaze: Heliport'), zone: 'heli', entry: [1125, 1015], door: [1145, 1015], target: [h.x, h.y + 42] }; }
    if(hasT('rest')){ const tIdx = (G.tables || []).findIndex(t => t.cash > 0); if(tIdx >= 0) return { label: t('Peniaze: Reštaurácia'), zone: 'rest_t' + tIdx, entry: [785, 855], door: [815, 855], target: [G.tables[tIdx].x + 18, G.tables[tIdx].y - 16] }; }

    if(hasT('aquapark')){ const a = G.aquapark.find(x => x.cash > 0); if(a) return { label: t('Peniaze: Aquapark'), zone: 'aquapark', entry: [1445, 165], door: [1490, 165], target: [a.x, a.y + 20] }; }
    if(hasT('garden')){ const a = G.garden.find(x => x.cash > 0); if(a) return { label: t('Peniaze: Záhrada'), zone: 'garden', entry: [1230, 200], target: [a.x, a.y + 25] }; }
    if(hasT('massage')){ const m = G.massage.find(x => x.cash > 0); if(m) return { label: t('Peniaze: Masáže'), zone: 'massage', entry: [1445, 360], door: [1490, 360], target: [m.x, m.y + 30] }; }
    if(hasT('kids')){ const k = G.kids.find(x => x.cash > 0); if(k) return { label: t('Peniaze: Detský klub'), zone: 'kids', entry: [1445, 575], door: [1490, 575], target: [k.x, k.y + 30] }; }
    if(hasT('bowling')){ const b = G.bowling.find(x => x.cash > 0); if(b) return { label: t('Peniaze: Bowling'), zone: 'bowling', entry: [1445, 790], door: [1490, 790], target: [b.x, b.y + 30] }; }
    if(hasT('congress')){ const c = G.congress.find(x => x.cash > 0); if(c) return { label: t('Peniaze: Kongres'), zone: 'congress', entry: [1445, 1015], door: [1490, 1015], target: [c.x, c.y + 35] }; }
    if(hasT('boutique')){ const b = G.boutique.find(x => x.cash > 0); if(b) return { label: t('Peniaze: Butik'), zone: 'boutique', entry: [1850, 140], door: [1895, 140], target: [b.x, b.y + 28] }; }
    if(hasT('nightclub')){ const n = G.nightclub.find(x => x.cash > 0); if(n) return { label: t('Peniaze: Nočný klub'), zone: 'nightclub', entry: [1850, 360], door: [1895, 360], target: [n.x, n.y + 32] }; }
    if(hasT('rooftop')){ const r = G.rooftop.find(x => x.cash > 0); if(r) return { label: t('Peniaze: Strešná rešt.'), zone: 'rooftop', entry: [1850, 575], door: [1895, 575], target: [r.x, r.y + 30] }; }
    if(hasT('vipwing')){ const v = G.vipwing.find(x => x.cash > 0); if(v) return { label: t('Peniaze: VIP krídlo'), zone: 'vipwing', entry: [1850, 910], door: [1895, 910], target: [v.x, v.y + 45] }; }
    if(hasT('parking')){ const p = G.parking.find(x => x.cash > 0); if(p) return { label: t('Peniaze: Parkovisko'), zone: 'parking', entry: [1660, 1205], target: [p.x, p.y + 25] }; }
    return null;
  }

  window.__debugStep = function(dt){
    if(G && !inMenu() && G.S){
      dbg.simSec += dt;
      dbg.secAcc += dt;
      if(dbg.secAcc >= 1.0){
        dbg.secAcc -= 1.0;
        const curEarn = G.S.stats ? (G.S.stats.earned || 0) : 0;
        if(dbg.lastEarned === 0 && curEarn > 0 && dbg.startEarned === 0){
          dbg.startEarned = curEarn; dbg.lastEarned = curEarn;
        }
        const secDelta = Math.max(0, curEarn - dbg.lastEarned);
        dbg.lastEarned = curEarn;
        dbg.earnSamples.push(secDelta);
        if(dbg.earnSamples.length > 60) dbg.earnSamples.shift();
        const sumWin = dbg.earnSamples.reduce((a, b) => a + b, 0);
        dbg.perMinNow = Math.round(sumWin * (60 / dbg.earnSamples.length));
        dbg.avgPerMin = dbg.simSec >= 2 ? Math.round((curEarn - dbg.startEarned) / (dbg.simSec / 60)) : 0;
      }
    }

    if(joy || keysDown.size){
      if(dbg.active){ dbg.active = false; syncBotBtn(); }
      if(G && G.p && G.p[0]) G.p[0].botMove = false;
      return;
    }

    if(!dbg.active){
      if(G && G.p && G.p[0]) G.p[0].botMove = false;
      return;
    }

    const nowMs = performance.now();
    let currentTaskKey = 'init';

    try{
      if(inMenu()){
        currentTaskKey = 'menu_start';
        if($('dbgState')) $('dbgState').textContent = t('Spúšťam hru...');
        begin(0);
        dbg.simSec = 0; dbg.secAcc = 0; dbg.earnSamples = [];
        dbg.startEarned = G.S.stats ? (G.S.stats.earned || 0) : 0;
        dbg.lastEarned = dbg.startEarned;
        dbg.stuckCount = 0;
        dbg.stuckByTask = {};
        dbg.stuckEvents = [];
        return;
      }

      if(!G || !G.p || !G.p[0]) return;
      const p = G.p[0], S = G.S, ws = getWorldState();

      /* Bot odpovedá na check-in minihru ako šikovný hráč (inak by recepcia bez AI personálu nikdy nefungovala). */
      if(document.body.classList.contains('modal-checkin') && typeof getCheckinChallenge === 'function'){
        const ck = getCheckinChallenge();
        if(ck){ doCheckinAnswer(ck.room, 'bot_ck_' + (++gseq)); }
        closeCheckinMinigame();
      }

      if(!isFinite(p.x) || !isFinite(p.y) || !isFinite(S.money) || !isFinite(S.rate)){
        recordError('STATE_NAN', `px=${p.x}, py=${p.y}, money=${S.money}, rate=${S.rate}`);
        verifyStateIntegrity(G);
      }

      dbg.lastUpgradeT += dt;
      if(dbg.lastUpgradeT >= 0.75){
        dbg.lastUpgradeT = 0;
        let bought = false;
        const reserve = ws.built < bl().length ? bcost(bl()[ws.built]) : 0;
        for(const k of ['spd', 'cap', 'prof', 'mag']){
          if((S.up[k] || 0) < Math.min(2, UPS[k].max) && S.money >= cost(k) + reserve){ doBuy(k, 'bot_up_' + (++gseq)); bought = true; break; }
        }
        if(!bought) for(const k of STAFF_KINDS){
          const d = STAFF[k];
          if(d.reqT && !hasT(d.reqT)) continue;
          const priority = ['rec', 'mai', 'bel'].includes(k) && !(S.staff[k] > 0);
          if(((S.staff && S.staff[k]) || 0) < 1 && S.money >= hireCost(k) + (priority ? 0 : reserve)){ doHire(k, 'bot_hire_' + (++gseq)); bought = true; break; }
        }
        if(!bought) for(const k of STAFF_KINDS){
          if(!((S.staff && S.staff[k]) > 0)) continue;
          for(const t of ['spd', 'wrk', 'cap']){
            if(((S.bu && S.bu[k] && S.bu[k][t]) || 0) < 1 && S.money >= botUpCost(k, t) + reserve){ doBotUp(k, t, 'bot_bu_' + (++gseq)); bought = true; break; }
          }
          if(bought) break;
        }
        const rl = curRl();
        for(let r = 0; r < nrooms(); r++){
          if((typeof canContinueUpgrade !== 'function' || canContinueUpgrade(p)) && (rl[r] || 1) < 3 && S.money >= ucost(r) * 1.4 + reserve){
            const investment = ucost(r);
            S.money -= investment; recordInvestment(investment); ws.rp[r] = 0; ws.rl[r] = (ws.rl[r] || 1) + 1;
            progQuest('upgrade', 1); markBgDirty();
            break;
          }
        }
      }

      const curCarried = (p.st || 0) + (p.towels || 0) + (p.food || 0) + (p.trash || 0);
      const totalCap = cap(0);
      let goal = null;
      let holdAtTarget = false;
      const noteStuck = reason => {
        dbg.stuckEvents.push({
          task: currentTaskKey, reason,
          player: [Math.round(p.x), Math.round(p.y)],
          target: goal && goal.target ? goal.target.map(Math.round) : null,
          navBlocked: !!p.navBlocked, zone: p.inZone || ''
        });
        if(dbg.stuckEvents.length > 40) dbg.stuckEvents.shift();
      };

      const evAct = G.dynEv && G.dynEv.active;
      if(evAct && ['blackout','water','fire','medical'].includes(evAct.type) && !staffCanHandleDynamicEvent(evAct.type, S.staff) && !isTaskSkipped('dyn_ev', nowMs)){
        currentTaskKey = 'dyn_ev';
        const spot = getEventTargetSpot(evAct);
        if(spot){
          const eventLabels = { blackout: 'Výpadok elektriny', water: 'Porucha vody', fire: 'Požiar', medical: 'Zdravotná pomoc' };
          goal = { label: t('Riešim udalosť: {event}', { event: t(eventLabels[evAct.type] || evAct.type) }), zone: '', entry: NAV_NODES[nearestNavNode(spot[0], spot[1])], target: [spot[0], spot[1]] };
          if(dist(p.x, p.y, spot[0], spot[1]) < 40) holdAtTarget = true;
        }
      }
      else if(G.th && !isTaskSkipped('thief', nowMs)){
        currentTaskKey = 'thief';
        if($('dbgState')) $('dbgState').textContent = t('Chytám zlodeja');
        const tdx = G.th.x - p.x, tdy = G.th.y - p.y, td = Math.hypot(tdx, tdy);
        if(!p.inZone && p.y >= 905 && G.th.y >= 905 && td > 4){
          p.botMove = false;
          jv = [tdx / td, tdy / td];
          if(sprintLocal.cd <= 0) triggerSprint();
          dbg.stuckT = 0; dbg.lastPos = { x: p.x, y: p.y };
          dbg.lastTaskKey = currentTaskKey; dbg.taskFailStreak = 0;
          return;
        }
        goal = { label: t('Chytám zlodeja'), zone: '', entry: NAV_NODES[nearestNavNode(G.th.x, G.th.y)], target: [G.th.x, G.th.y] };
      }
      else if(G.suitcase && G.suitcase.active && !isTaskSkipped('suitcase', nowMs)){
        currentTaskKey = 'suitcase';
        goal = { label: t('Beriem bonus kufor'), zone: '', entry: NAV_NODES[nearestNavNode(G.suitcase.x, G.suitcase.y)], target: [G.suitcase.x, G.suitcase.y] };
      }
      else if(ws.built < bl().length && S.money >= Math.max(0, bcost(bl()[ws.built]) - (ws.paid || 0)) && !isTaskSkipped('build', nowMs)){
        currentTaskKey = 'build';
        const bs = buildSpot();
        goal = { label: t('Staviam {name}', { name: t(bl()[ws.built][0]) }), zone: '', entry: NAV_NODES[nearestNavNode(bs[0], bs[1])], target: [bs[0], bs[1] + Math.min(75, bs[3] * 0.35)] };
        if(p.z === 'bld') holdAtTarget = true;
      }
      else if(p.bagRoom >= 0 && p.bagRoom < nrooms() && !isTaskSkipped('deliver_bag', nowMs)){
        currentTaskKey = 'deliver_bag';
        const [rx, ry] = getRoomPos(p.bagRoom);
        goal = { label: t('Nesiem kufor Izba {room}', { room: p.bagRoom + 1 }), zone: 'r' + p.bagRoom, entry: ROOM_ENTRY(p.bagRoom), door: ROOM_DOOR(p.bagRoom), target: [rx + 15, ry + 20] };
      }
      else if(((p.trash || 0) >= 3 || ((p.trash || 0) > 0 && G.trash.length === 0)) && !isTaskSkipped('recycle', nowMs)){
        currentTaskKey = 'recycle';
        goal = { label: t('Recyklujem ({amount})', { amount: p.trash || 0 }), zone: 'recyc', entry: [785, 1055], door: [RECYC_ROOM.doorX, RECYC_ROOM.doorY], target: [RECYCLER_BINS[0], RECYCLER_BINS[1]] };
        if(dist(p.x, p.y, RECYCLER_BINS[0], RECYCLER_BINS[1]) < 48) holdAtTarget = true;
      }
      else if(G.trash && G.trash.length > 0 && curCarried < totalCap && !isTaskSkipped('pickup_trash', nowMs)){
        currentTaskKey = 'pickup_trash';
        const tr = G.trash[0];
        goal = { label: t('Zbieram odpad'), zone: '', entry: NAV_NODES[nearestNavNode(tr.x, tr.y)], target: [tr.x, tr.y] };
      }
      else if(Array.isArray(G.luggage) && G.luggage.length > 0 && !((S.staff && S.staff.bel) > 0) && !isTaskSkipped('pickup_luggage', nowMs)){
        currentTaskKey = 'pickup_luggage';
        const lg = G.luggage[0];
        goal = { label: t('Beriem kufor hosťa'), zone: '', entry: [485, 955], target: [lg.x, lg.y] };
      }
      else if(hasValidWaitingGuest() && hasFreeBuiltRoom() && !isTaskSkipped('checkin', nowMs)){
        currentTaskKey = 'checkin';
        goal = { label: t('Ubytovávam hosťa'), zone: 'deskback', entry: [690, 845], target: [580, 845] };
        if(isNearDesk(p.x, p.y)) holdAtTarget = true;
      }
      else if(hasDirtyBuiltRoom() && !isTaskSkipped('clean_room', nowMs)){
        currentTaskKey = 'clean_room';
        const dIdx = G.rooms.findIndex((r, i) => i < nrooms() && r.st === 2);
        if((p.towels || 0) === 0 && (p.st || 0) === 0){
          if(G.laundry && G.laundry.clean > 0) goal = { label: t('Beriem čisté prádlo'), zone: 'laun', entry: [246, 1050], door: [LAUN_ROOM.doorX, LAUN_ROOM.doorY], target: [168, 1075] };
          else goal = { label: t('Beriem zásoby zo Skladu'), zone: 'sup', entry: [246, 715], door: [SUP_ROOM.doorX, SUP_ROOM.doorY], target: [165, 715] };
        }else{
          const [rx, ry] = getRoomPos(dIdx);
          goal = { label: t('Upratujem Izbu {room}', { room: dIdx + 1 }), zone: 'r' + dIdx, entry: ROOM_ENTRY(dIdx), door: ROOM_DOOR(dIdx), target: [rx + 20, ry + 26] };
        }
      }
      else if((G.wcStalls.some(s => s.dirty) || S.wp <= 5) && !isTaskSkipped('wc_service', nowMs)){
        currentTaskKey = 'wc_service';
        if((p.st || 0) === 0) goal = { label: t('Sklad pre 🧻'), zone: 'sup', entry: [246, 715], door: [SUP_ROOM.doorX, SUP_ROOM.doorY], target: [165, 715] };
        else{
          const dStall = G.wcStalls.find(s => s.dirty);
          if(dStall) goal = { label: t('Čistím WC kabínku'), zone: 'wc', entry: [246, 865], door: [WC_ROOM.doorX, WC_ROOM.doorY], target: [dStall.x + 35, dStall.y] };
          else goal = { label: t('Dopĺňam papier WC'), zone: 'wc', entry: [246, 865], door: [WC_ROOM.doorX, WC_ROOM.doorY], target: [168, 845] };
        }
      }
      else if(hasT('shw') && (G.showers.some(s => s.st === 2) || (S.towels || 0) <= 4) && !isTaskSkipped('shower_service', nowMs)){
        currentTaskKey = 'shower_service';
        if((p.towels || 0) === 0 && (p.st || 0) === 0){
          if(G.laundry && G.laundry.clean > 0) goal = { label: t('Práčovňa -> uteráky'), zone: 'laun', entry: [246, 1050], door: [LAUN_ROOM.doorX, LAUN_ROOM.doorY], target: [168, 1075] };
          else goal = { label: t('Sklad -> zásoby'), zone: 'sup', entry: [246, 715], door: [SUP_ROOM.doorX, SUP_ROOM.doorY], target: [165, 715] };
        }else{
          const dSh = G.showers.find(s => s.st === 2) || G.showers[0];
          goal = { label: t('Obsluhujem sprchy'), zone: 'sh' + dSh.id, entry: [355, 955], door: [SHW_ROOM.doorX, SHW_ROOM.doorY], target: [dSh.x, 795] };
        }
      }
      else if(hasT('rest') && (G.tables || []).some(t => (t.guestId && t.dish) || t.dirty) && !isTaskSkipped('rest_service', nowMs)){
        currentTaskKey = 'rest_service';
        const hTbl = G.tables.find(t => t.guestId && t.dish), dTbl = G.tables.find(t => t.dirty);
        if(hTbl && (p.food || 0) === 0 && G.kitchen && G.kitchen.stock > 0) goal = { label: t('Kuchyňa -> jedlo'), zone: 'rest_k', entry: [785, 855], door: [REST_ROOM.doorX, REST_ROOM.doorY], target: [960, 765] };
        else if(hTbl && (p.food || 0) > 0){ const tIdx = G.tables.indexOf(hTbl); goal = { label: t('Nesiem jedlo'), zone: 'rest_t' + tIdx, entry: [785, 855], door: [REST_ROOM.doorX, REST_ROOM.doorY], target: [hTbl.x, hTbl.y + 28] }; }
        else if(dTbl){ const tIdx = G.tables.indexOf(dTbl); goal = { label: t('Upratujem stôl'), zone: 'rest_t' + tIdx, entry: [785, 855], door: [REST_ROOM.doorX, REST_ROOM.doorY], target: [dTbl.x, dTbl.y + 28] }; }
      }
      else if(ws.built < bl().length && S.money >= (bcost(bl()[ws.built]) - (ws.paid || 0)) && !isTaskSkipped('build', nowMs)){
        currentTaskKey = 'build';
        const b = bl()[ws.built], [bx, by] = buildSpot();
        const tx = bx, ty = (b[2] === 'pool' || b[2] === 'sauna' || b[2] === 'garden') ? 195 : by;
        goal = { label: t('Staviam: {building}', { building: t(b[0]) }), zone: '', entry: NAV_NODES[nearestNavNode(tx, ty)], target: [tx, ty] };
      }

      if(!goal){
        if(!isTaskSkipped('collect_cash', nowMs)){
          const cg = pickCashGoal();
          if(cg){ currentTaskKey = 'collect_cash'; goal = cg; }
          else{ currentTaskKey = 'idle'; goal = { label: t('Čakám v lobby'), zone: '', entry: [580, 965], target: [580, 965] }; }
        }else{
          currentTaskKey = 'idle';
          goal = { label: t('Čakám v lobby'), zone: '', entry: [580, 965], target: [580, 965] };
        }
      }

      if($('dbgState')) $('dbgState').textContent = goal.label;
      p.botMove = true;
      jv = [0, 0]; p.j = [0, 0];

      if(holdAtTarget){
        p.wps = []; p.navKey = ''; p.mv = 0;
        dbg.stuckT = 0; dbg.lastPos = { x: p.x, y: p.y };
        dbg.lastTaskKey = currentTaskKey; dbg.taskFailStreak = 0;
        return;
      }

      const navKey = goal.label + '_' + Math.round(goal.target[0]) + '_' + Math.round(goal.target[1]);
      setNavTarget(p, navKey, goal);

      // A blocked route is not movement: skip this task instead of repeatedly
      // counting a stationary player as stuck and retrying the same impossible path.
      if(p.navBlocked){
        dbg.stuckCount++;
        dbg.stuckByTask[currentTaskKey] = (dbg.stuckByTask[currentTaskKey] || 0) + 1;
        noteStuck('blocked-route');
        dbg.stuckT = 0;
        dbg.skippedTasks[currentTaskKey] = nowMs + 10000;
        p.wps = []; p.navKey = ''; p.mv = 0;
        teleportHome();
        recordWarn(t('Trasa pre úlohu "{task}" je zablokovaná; úloha preskočená na 10s.', { task: goal.label }));
        dbg.lastPos = { x: p.x, y: p.y };
        dbg.lastTaskKey = currentTaskKey; dbg.taskFailStreak = 0;
        return;
      }

      if(p.wps && p.wps.length > 0 && sprintLocal.cd <= 0){
        const remD = Math.hypot(goal.target[0] - p.x, goal.target[1] - p.y);
        if(remD > 160) triggerSprint();
      }

      if(followWaypoints(p, spd(0), dt)){
        p.ph += dt * 13; p.mv = 1;
        if(Math.hypot(p.x - dbg.lastPos.x, p.y - dbg.lastPos.y) < 1.5){
          dbg.stuckT += dt;
          if(dbg.stuckT > 2.5){
            dbg.stuckT = 0; dbg.stuckCount++;
            dbg.stuckByTask[currentTaskKey] = (dbg.stuckByTask[currentTaskKey] || 0) + 1;
            noteStuck('stationary-watchdog');
            dbg.skippedTasks[currentTaskKey] = nowMs + 10000;
            teleportHome();
            recordWarn(t('Reset pozície pri "{task}"; úloha preskočená na 10s.', { task: goal.label }));
          }
        }else{
          dbg.stuckT = 0; dbg.lastPos = { x: p.x, y: p.y };
        }
      }else{
        p.mv = 0; dbg.stuckT = 0; dbg.lastPos = { x: p.x, y: p.y };
      }

      dbg.lastTaskKey = currentTaskKey; dbg.taskFailStreak = 0;
    }catch(err){
      if(G && G.p && G.p[0]){ G.p[0].botMove = false; G.p[0].wps = []; G.p[0].navKey = ''; }
      dbg.taskFailStreak = (dbg.lastTaskKey === currentTaskKey) ? (dbg.taskFailStreak + 1) : 1;
      dbg.lastTaskKey = currentTaskKey;
      if(dbg.taskFailStreak >= 3){
        dbg.skippedTasks[currentTaskKey] = performance.now() + 10000;
        dbg.taskFailStreak = 0;
        recordWarn(t('Úloha "{task}" preskočená na 10s.', { task: currentTaskKey }));
      }else{
        recordError('BOT_CRASH', `${currentTaskKey}: ${err && err.message ? err.message : String(err)}`);
      }
    }
  };

  window.__debugHudTick = function(now, dt){
    dbg.fpsAcc += dt; dbg.fpsFrames++;
    if(dbg.fpsAcc >= 0.5){ dbg.fpsVal = Math.round(dbg.fpsFrames / dbg.fpsAcc); dbg.fpsAcc = 0; dbg.fpsFrames = 0; }
    if(now - dbg.lastUi < 300) return;
    dbg.lastUi = now;
    syncBotBtn();
    updateSpeedBtn();
    if($('dbgTime')) $('dbgTime').textContent = fmtTime(dbg.simSec);
    if($('dbgFpsErr')) $('dbgFpsErr').textContent = t('{fps} FPS | {errors} err', { fps: dbg.fpsVal, errors: dbg.errors.length });
    if($('dbgEcon')) $('dbgEcon').textContent = t('${current}/min | Ø ${average}/m', {
      current: dbg.perMinNow, average: dbg.avgPerMin
    });
    const totalEarn = G && G.S && G.S.stats ? Math.floor(G.S.stats.earned || 0) : 0;
    if($('dbgTotalStuck')) $('dbgTotalStuck').textContent = t('${money} | {stuck} stuck', { money: totalEarn, stuck: dbg.stuckCount });
    if(!dbg.active && $('dbgState')) $('dbgState').textContent = t('Ručne: jv=[{x}, {y}]', { x: jv[0].toFixed(2), y: jv[1].toFixed(2) });
    if(G && G.S){
      const ws = getWorldState();
      if($('dbgHotel')) $('dbgHotel').textContent = t('Svet {world} | Stavby: {built}/{total} | Izby: {rooms}', {
        world: curWorldId(), built: ws.built, total: bl().length, rooms: nrooms()
      });
      const lClean = G.laundry ? G.laundry.clean : 0;
      if($('dbgRes')) $('dbgRes').textContent = `🧻${G.S.wp} | 🧺${lClean} | 🗑️${G.trash ? G.trash.length : 0}`;
    }
  };
  window.__debugGetSnapshot = () => ({ simSec: dbg.simSec, errors: dbg.errors.slice(), stuckDetections: dbg.stuckCount, stuckByTask: { ...dbg.stuckByTask }, stuckEvents: dbg.stuckEvents.slice(-20), homeRecoveries: dbg.stuckCount });
})();

/* ---------- ŠTART HRY & OFFLINE PWA ---------- */
rs();
refreshSaveButton();
refreshCoopSaveButton();
// Render the active save behind the menu so Continue has a genuine live preview.
// This clone is never persisted and is replaced by begin() or startNet().
if(!G){
  G = fresh();
  G._menuPreview = true;
  if(sv) loadSavedDataIntoG(JSON.parse(JSON.stringify(sv)));
  syncWorldLayoutGlobals(G.S.worldId || 0);
  clearVisualCache();
}
if(typeof mountDebugTools === 'function') mountDebugTools();
if($('menu')) $('menu').style.display = 'flex';
updateTopBarsVisibility();
draw();

window.addEventListener('load', () => {
  rs();
  draw();
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js?v=4.0.7').then(registration => {
      registration.update().catch(() => {});
    }).catch(() => {});
  }
  window.addEventListener('offline', () => {
    if($('alertToast')) $('alertToast').textContent = '⚠️ Offline mode. Co-op requires an internet connection.';
  });
  window.addEventListener('online', () => {
    if($('alertToast')) $('alertToast').textContent = '✅ Internet connection restored.';
  });
});

loop0();