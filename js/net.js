let netMetaTick = 0;
let netRttMs = null, lastNetProbe = 0;
const MOCKNET_MODE = typeof URLSearchParams !== 'undefined' && new URLSearchParams(window.location.search).get('mocknet') === '1';
const COOP_STATE_INTERVAL = 250;
const COOP_STATE_INTERVAL_BUSY = 350;
const COOP_STATE_INTERVAL_CONGESTED = 500;
const COOP_PLAYER_STATE_INTERVAL = 50;
const COOP_MAX_BUFFERED_BYTES = 32 * 1024;
const COOP_BACKPRESSURE_BYTES = 12 * 1024;
const COOP_CONGESTION_BYTES = 6 * 1024;
const COOP_PROBE_INTERVAL = 2000;
const COOP_RETRY_INTERVAL = 4500;
const COOP_MAX_RETRIES = 12;
const ROOM_CODE_LENGTH = 8;
let coopRetryCount = 0;
let peerReconnectCount = 0, peerReconnectTimer = null;
let lastGuestInputAt = 0;
const lastCoopReceptionPromptAt = { checkin: null, luggage: null };

function requestReceptionPrompt(playerId, promptType){
  if(!['checkin', 'luggage'].includes(promptType) || (playerId !== 0 && playerId !== 1)) return false;
  if(playerId === myId){
    const openPrompt = promptType === 'checkin'
      ? (typeof openCheckinMinigame === 'function' ? openCheckinMinigame : null)
      : (typeof openLuggageMinigame === 'function' ? openLuggageMinigame : null);
    if(typeof openPrompt !== 'function') return false;
    openPrompt();
    return true;
  }
  if(role !== 'host' || playerId !== 1 || !connected() || !conn || !conn.open) return false;
  const now = nowt(), last = lastCoopReceptionPromptAt[promptType];
  if(last !== null && now - last < 12000) return false;
  lastCoopReceptionPromptAt[promptType] = now;
  try{ conn.send({ rp: promptType, pid: playerId }); return true; }catch(_){ return false; }
}

function receiveReceptionPrompt(playerId, promptType){
  if(role !== 'guest' || playerId !== myId || !['checkin', 'luggage'].includes(promptType)) return false;
  if(promptType === 'checkin' && typeof openCheckinMinigame === 'function') openCheckinMinigame();
  else if(promptType === 'luggage' && typeof openLuggageMinigame === 'function') openLuggageMinigame();
  else return false;
  return true;
}

function createMockConnection(room){
  const listeners = {};
  const seen = new Set();
  const localId = `${role}_${Math.random().toString(36).slice(2)}`;
  const endpoint = `/__mocknet/${encodeURIComponent(room)}`;
  let sequence = 0, lastMessageId = 0, pollTimer = 0;
  let closed = false;
  // Playwright's isolated browser contexts do not share BroadcastChannel.
  // Keep the mock transport on its HTTP relay so the two test clients can talk.
  const channel = null;
  const emit = (event, value) => (listeners[event] || []).forEach(callback => callback(value));
  const receive = message => {
    if(!message || message.from === localId || !message.id || seen.has(message.id)) return;
    seen.add(message.id);
    if(seen.size > 1000) seen.delete(seen.values().next().value);
    if(message.data && message.data.__mockHello === 1 && role === 'host'){
      connection.activate();
      return;
    }
    if(!connection.open) return;
    emit('data', message.data);
  };
  const connection = {
    open: role !== 'host',
    dataChannel: { bufferedAmount: 0 },
    activate(){
      if(this.open) return;
      this.open = true;
      emit('open');
    },
    on(event, callback){
      (listeners[event] || (listeners[event] = [])).push(callback);
      if(event === 'open' && this.open) callback();
    },
    send(data){
      // Test-only packet loss switch for exercising recovery after transient
      // network congestion; the mock transport is only enabled with ?mocknet=1.
      if(window.__mocknetDrop) return;
      const message = { id: `${localId}_${++sequence}`, from: localId, data };
      if(channel){
        channel.postMessage(message);
        return;
      }
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message)
      }).catch(error => emit('error', error));
    },
    close(){
      if(closed) return;
      closed = true;
      this.open = false;
      clearTimeout(pollTimer);
      if(channel) channel.close();
      emit('close');
    }
  };

  if(channel) channel.addEventListener('message', event => receive(event.data));
  const poll = () => {
    if(closed) return;
    fetch(`${endpoint}?client=${encodeURIComponent(localId)}&since=${lastMessageId}`, { cache: 'no-store' })
      .then(response => {
        if(!response.ok) throw new Error(`Mock network poll failed (${response.status})`);
        return response.json();
      })
      .then(result => {
        (result.messages || []).forEach(message => {
          lastMessageId = Math.max(lastMessageId, message.sequence || 0);
          receive(message);
        });
      })
      .catch(error => emit('error', error))
      .finally(() => {
        if(!closed) pollTimer = setTimeout(poll, 80);
      });
  };
  // BroadcastChannel already delivers instantly between same-origin test tabs.
  // Use HTTP polling only as a compatibility fallback, not alongside it.
  if(!channel) poll();
  if(role === 'guest') connection.send({ __mockHello: 1 });
  return connection;
}

function shouldSendCoopState(now, lastSent){
  const bufferedAmount = conn && conn.dataChannel && conn.dataChannel.bufferedAmount;
  if(Number.isFinite(bufferedAmount) && bufferedAmount > COOP_MAX_BUFFERED_BYTES) return false;
  const interval = Number.isFinite(bufferedAmount) && bufferedAmount > COOP_BACKPRESSURE_BYTES
    ? COOP_STATE_INTERVAL_CONGESTED
    : Number.isFinite(bufferedAmount) && bufferedAmount > COOP_CONGESTION_BYTES
      ? COOP_STATE_INTERVAL_BUSY
      : COOP_STATE_INTERVAL;
  return now - lastSent >= interval;
}

function shouldRetryCoop(now){
  return role === 'guest' && autoRetry && !connecting && !connected()
    && coopRetryCount < COOP_MAX_RETRIES
    && now - lastTry >= COOP_RETRY_INTERVAL;
}

function scheduleUnavailableRoomRetry(now){
  if(role !== 'guest' || !autoRetry) return false;
  if(coopRetryCount >= COOP_MAX_RETRIES){
    autoRetry = false;
    setMsg('Miestnosť sa nepodarilo nájsť. Skontroluj kód a skús sa pripojiť znova.');
    return false;
  }
  const delay = Math.min(8000, 1000 * (2 ** Math.max(0, coopRetryCount - 1)));
  lastTry = now - COOP_RETRY_INTERVAL + delay;
  setMsg('Miestnosť ' + code + ' sa ešte nepripravila, skúšam znova…');
  return true;
}

function validCoopString(value, maxLength = 64){
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength;
}

function validCoopNumber(value, min, max){
  return Number.isFinite(value) && value >= min && value <= max;
}

function makeRoomCode(){
  const range = 90000000;
  try{
    if(crypto && typeof crypto.getRandomValues === 'function'){
      const limit = Math.floor(0x100000000 / range) * range;
      const value = new Uint32Array(1);
      do{ crypto.getRandomValues(value); }while(value[0] >= limit);
      return String(10000000 + value[0] % range);
    }
  }catch(_){}
  return String(10000000 + Math.floor(Math.random() * range));
}

function schedulePeerReconnect(peerRef){
  if(peerReconnectTimer || peer !== peerRef || peerRef.destroyed) return;
  peerReconnectCount++;
  const delay = Math.min(10000, 700 * (2 ** Math.min(peerReconnectCount - 1, 4)));
  peerReconnectTimer = setTimeout(() => {
    peerReconnectTimer = null;
    if(peer !== peerRef || peerRef.destroyed || peerRef.open) return;
    if(role === 'host' && peerReconnectCount >= 7 && net && !connected()){
      code = makeRoomCode();
      setMsg(t('Signál sa neobnovil. Nový kód miestnosti: {code}', { code }));
      startHostPeer();
      return;
    }
    try{ peerRef.reconnect(); }catch(_){ schedulePeerReconnect(peerRef); }
  }, delay);
}

function sanitizeGuestCoopState(incoming){
  if(!incoming || typeof incoming !== 'object' || !incoming.S || typeof incoming.S !== 'object') return null;
  if(!Array.isArray(incoming.p) || incoming.p.length < 2) return null;
  return incoming;
}

function tickNetworkProbe(now){
  // Keep the room alive while either player is still in the co-op menu.
  if(!conn || !conn.open || now - lastNetProbe < COOP_PROBE_INTERVAL) return;
  const bufferedAmount = conn && conn.dataChannel && conn.dataChannel.bufferedAmount;
  if(Number.isFinite(bufferedAmount) && bufferedAmount > COOP_MAX_BUFFERED_BYTES) return;
  lastNetProbe = now;
  try{ conn.send({ np: now }); }catch(_){}
}

function pushLocalBubble(pid, text){
  if(!text) return;
  chatBubbles = chatBubbles.filter(b => b.pid !== pid);
  chatBubbles.push({ pid, text: String(text).slice(0, 28), t: 0, ttl: 2.8 });
}
function pushLocalPin(pid, px, py){
  mapPins = mapPins.filter(p => p.pid !== pid);
  mapPins.push({ pid, x: px, y: py, t: 0, ttl: 5.5 });
}

function sendEmote(text){
  if(!G || inMenu()) return;
  const aid = 'em_' + sessionTag + '_' + myId + '_' + (++gseq);
  claimId(aid);
  pushLocalBubble(myId, text);
  if(sfx.emote) sfx.emote();
  vibe(20);
  if(role === 'guest'){
    if(conn && conn.open) try{ conn.send({ em: text, pid: myId, aid }); }catch(_){}
  }else if(role === 'host'){
    G.bubbles.push({ pid: myId, text, id: aid });
    if(conn && conn.open) try{ conn.send({ em: text, pid: myId, aid }); }catch(_){}
  }
}

function sendPing(){
  if(!G || inMenu() || !net) return;
  const me = (role === 'guest' && VM['p' + myId]) ? VM['p' + myId] : G.p[myId];
  if(!me) return;
  const aid = 'pn_' + sessionTag + '_' + myId + '_' + (++gseq);
  claimId(aid);
  pushLocalPin(myId, me.x, me.y);
  if(sfx.ping) sfx.ping();
  vibe([25, 25, 25]);
  if(role === 'guest'){
    if(conn && conn.open) try{ conn.send({ pin: [Math.round(me.x), Math.round(me.y)], pid: myId, aid }); }catch(_){}
  }else if(role === 'host'){
    G.pins.push({ pid: myId, x: Math.round(me.x), y: Math.round(me.y), id: aid });
    if(conn && conn.open) try{ conn.send({ pin: [Math.round(me.x), Math.round(me.y)], pid: myId, aid }); }catch(_){}
  }
}

function triggerSprint(){
  if(!G || inMenu() || sprintLocal.cd > 0) return;
  sprintLocal.active = 2.6;
  sprintLocal.cd = 8.0;
  if(G.p[myId]) G.p[myId].sprint = 2.6;
  const me = G.p[myId];
  if(me){ spawnSparks(me.x, me.y, 10, 'star'); fx(me.x, me.y - 30, '⚡ ŠPRINT!'); }
  if(sfx.pick) sfx.pick();
  vibe(30);
  if(role === 'guest' && conn && conn.open){
    try{ conn.send({ sp: 1 }); }catch(_){}
  }
}

function teleportHome(){
  if(!G || inMenu() || homeLocal.cd > 0) return;
  homeLocal.cd = 15.0;
  const [hx, hy] = [580, 965];
  if(role === 'guest'){
    if(conn && conn.open) try{ conn.send({ hm: 1 }); }catch(_){}
    if(VM['p' + myId]){ VM['p' + myId].x = hx; VM['p' + myId].y = hy; }
    camX = hx; camY = hy;
  }else if(G.p[myId]){
    G.p[myId].x = hx; G.p[myId].y = hy; G.p[myId].inZone = ''; G.p[myId].wps = []; G.p[myId].navKey = '';
    camX = hx; camY = hy;
  }
  spawnSparks(hx, hy, 12, 'star');
  fx(hx, hy - 34, '🏠 Návrat na recepciu!');
  if(sfx.emote) sfx.emote();
  vibe(25);
}

function teleportToPartner(){
  if(!G || inMenu() || !net || !connected()) return;
  const pid = myId, otherId = 1 - pid;
  const target = G.p[otherId];
  if(!target) return;
  const OB = obs(true);
  const [nx, ny] = findNearestFree(target.x, target.y, OB, 10);
  if(role === 'guest'){
    if(conn && conn.open) try{ conn.send({ tp: 1 }); }catch(_){}
    if(VM['p' + pid]){ VM['p' + pid].x = nx; VM['p' + pid].y = ny; }
    camX = nx; camY = ny;
  }else if(role === 'host'){
    G.p[pid].x = nx; G.p[pid].y = ny;
    camX = nx; camY = ny;
  }
  spawnSparks(nx, ny, 12, 'star');
  if(sfx.emote) sfx.emote();
  vibe(30);
}

function setMsg(t){ $('msg').textContent = t; $('msg').style.display = t ? 'block' : 'none'; }
const connected = () => !!(conn && conn.open && (MOCKNET_MODE || nowt() - lastRx < 6000));

function closeNet(){
  connecting = false; autoRetry = false; gotFirstState = false; netMetaTick = 0;
  coopRetryCount = 0;
  peerReconnectCount = 0;
  if(peerReconnectTimer){ clearTimeout(peerReconnectTimer); peerReconnectTimer = null; }
  netRttMs = null; lastNetProbe = 0;
  lastCoopReceptionPromptAt.checkin = null;
  lastCoopReceptionPromptAt.luggage = null;
  if(conn){ try{ conn.close(); }catch(_){} conn = null; }
  if(peer){ try{ peer.destroy(); }catch(_){} peer = null; }
  $('bd').style.display = 'none';
}

function packState(g){
  const sendMeta = (netMetaTick++ % 12 === 0);
  const out = {
    ...g,
    gs: g.gs.map(({ wps, navKey, ...rest }) => rest),
    npc: g.npc.map(({ wps, chkX, chkY, chkT, ...rest }) => rest),
    th: g.th ? (({ wps, navKey, ...rest }) => rest)(g.th) : null
  };
  if(!sendMeta){
    delete out.reviews;
    if(out.S){
      // Keep money, finance totals and prices in every authoritative snapshot.
      // These fields are small, and omitting them made guest HUDs temporarily
      // rebuild a zero ledger while the next metadata packet was in flight.
      const { returning, ...sRest } = out.S;
      out.S = sRest;
    }
  }
  return out;
}

function hookConn(c){
  if(conn && conn !== c) try{ conn.close(); }catch(_){}
  conn = c; lastRx = nowt(); netMetaTick = 0;
  const onOpen = () => {
    lastRx = nowt(); connecting = false; coopRetryCount = 0; netMetaTick = 0; clearVisualCache();
    netRttMs = null; lastNetProbe = 0;
    if(!userPausedInMenu){ $('menu').style.display = 'none'; updateTopBarsVisibility(); }
    if(role === 'host'){
      setMsg('Hráč 2 pripojený! Kód: ' + code);
      $('bs').textContent = '▶ Pokračovať v hre';
    }
    requestWakeLock();
  };
  c.on('open', onOpen); if(c.open) onOpen();
  c.on('data', d => {
    lastRx = nowt();
    if(!d || typeof d !== 'object') return;
    if(Number.isFinite(d.np) && d.np >= 0){
      if(conn && conn.open) try{ conn.send({ na: d.np }); }catch(_){}
    }
    if(Number.isFinite(d.na)){
      const sample = nowt() - d.na;
      if(sample >= 0 && sample < 60000) netRttMs = sample;
    }
    if(role === 'guest' && G && Array.isArray(G.p) && Array.isArray(d.pm) && d.pm.length >= 2){
      d.pm.slice(0,2).forEach((position,index)=>{
        if(!position || !G.p[index] || !Number.isFinite(position.x) || !Number.isFinite(position.y)
          || Math.abs(position.x)>3000 || Math.abs(position.y)>3000) return;
        G.p[index].x=position.x;
        G.p[index].y=position.y;
        if(Number.isFinite(position.ph))G.p[index].ph=position.ph;
        if(Number.isFinite(position.mv))G.p[index].mv=cl(position.mv,0,1);
        const visualKey='p'+index;
        const visual=VM[visualKey]||(VM[visualKey]={...G.p[index]});
        if(index===myId){
          // Keep local prediction responsive while gently reconciling against
          // the host-authoritative position to prevent long-term drift.
          visual.x+=cl((position.x-visual.x)*0.18,-5,5);
          visual.y+=cl((position.y-visual.y)*0.18,-5,5);
        }else{
          visual.x=position.x;
          visual.y=position.y;
          if(Number.isFinite(position.ph))visual.ph=position.ph;
          if(Number.isFinite(position.mv))visual.mv=cl(position.mv,0,1);
        }
      });
    }
    if(d.rp) receiveReceptionPrompt(d.pid, d.rp);
    if(d.em && typeof d.em === 'string'){
      if(claimId(d.aid)){
        const sPid = role === 'host' ? 1 : (typeof d.pid === 'number' ? d.pid : 0);
        pushLocalBubble(sPid, d.em); if(sfx.emote) sfx.emote(); vibe(25);
        if(role === 'host' && G) G.bubbles.push({ pid: sPid, text: d.em, id: d.aid });
      }
    }
    if(d.pin && Array.isArray(d.pin) && d.pin.length === 2){
      if(claimId(d.aid)){
        const pPid = role === 'host' ? 1 : (typeof d.pid === 'number' ? d.pid : 0);
        pushLocalPin(pPid, +d.pin[0] || 580, +d.pin[1] || 960);
        if(sfx.ping) sfx.ping(); vibe([25, 25, 25]);
        if(role === 'host' && G) G.pins.push({ pid: pPid, x: +d.pin[0] || 580, y: +d.pin[1] || 960, id: d.aid });
      }
    }
    if(role === 'host'){
      if(d.j && Array.isArray(d.j) && G && G.p[1]){
        G.p[1].j = [cl(+d.j[0] || 0, -1, 1), cl(+d.j[1] || 0, -1, 1)];
        lastGuestInputAt=nowt();
      }
      if(d.sp && G && G.p[1]){ G.p[1].sprint = 2.6; spawnSparks(G.p[1].x, G.p[1].y, 10, 'star'); }
      if(d.hm && G && G.p[1]){ G.p[1].x = 580; G.p[1].y = 965; G.p[1].inZone = ''; G.p[1].wps = []; G.p[1].navKey = ''; spawnSparks(580, 965, 12, 'star'); }
      if(d.tp && G && G.p[1] && G.p[0]){
        const [nx, ny] = findNearestFree(G.p[0].x, G.p[0].y, obs(), 10);
        G.p[1].x = nx; G.p[1].y = ny; spawnSparks(nx, ny, 12, 'star');
      }
      if(validCoopNumber(d.worldId, 0, WORLDS.length - 1) && G) doSelectWorld(Math.floor(d.worldId), d.aid);
       if(validCoopString(d.outfit, 32) && G) doEquipOrBuyOutfit(d.outfit, 1, d.aid);
      if(validCoopNumber(d.hqHire, 0, WORLDS.length - 1)) doHQHireManager(Math.floor(d.hqHire), d.aid);
      if(Array.isArray(d.hqLink) && d.hqLink.length === 3 && validCoopNumber(d.hqLink[0], 0, WORLDS.length - 1)
        && validCoopNumber(d.hqLink[1], 0, WORLDS.length - 1) && validCoopString(d.hqLink[2], 32)){
        doHQSetSynergy(Math.floor(d.hqLink[0]), Math.floor(d.hqLink[1]), d.hqLink[2], d.aid);
      }
      if(Array.isArray(d.hqNominate) && d.hqNominate.length === 2 && validCoopNumber(d.hqNominate[0], 0, WORLDS.length - 1)
        && validCoopString(d.hqNominate[1], 32)){
        doHQNominate(Math.floor(d.hqNominate[0]), d.hqNominate[1], d.aid);
      }
      if(validCoopString(d.hqAcquire, 32)) doHQAcquireRival(d.hqAcquire, d.aid);
      if(Array.isArray(d.hqTransfer) && d.hqTransfer.length === 3 && validCoopNumber(d.hqTransfer[0], 0, WORLDS.length - 1)
        && validCoopNumber(d.hqTransfer[1], 0, WORLDS.length - 1) && validCoopNumber(d.hqTransfer[2], 1, 1000)
        && Math.floor(d.hqTransfer[0]) === G.S.hq.coopBranches[1]){
        doHQTransferResource(Math.floor(d.hqTransfer[0]), Math.floor(d.hqTransfer[1]), d.hqTransfer[2], d.aid);
      }
      if(Array.isArray(d.hqAssign) && d.hqAssign.length === 2 && validCoopNumber(d.hqAssign[0], 0, 1)
        && validCoopNumber(d.hqAssign[1], 0, WORLDS.length - 1) && Math.floor(d.hqAssign[0]) === 1){
        doHQAssignBranch(1, Math.floor(d.hqAssign[1]), d.aid);
      }
      if(validCoopString(d.b, 32)) doBuy(d.b, d.aid);
      if(validCoopString(d.h, 32)) doHire(d.h, d.aid);
      // Prestige resets a shared hotel. Only the host may trigger that reset.
      if(validCoopString(d.ps, 32)) doSkill(d.ps, d.aid);
      if(Array.isArray(d.bu) && d.bu.length === 2 && validCoopString(d.bu[0], 32) && validCoopString(d.bu[1], 32)) doBotUp(d.bu[0], d.bu[1], d.aid);
      if(d.ci === 1) doClearInv(1, d.aid);
      if(Array.isArray(d.spc) && d.spc.length === 2 && validCoopString(d.spc[0], 32) && validCoopString(d.spc[1], 32) && typeof doSetPrice === 'function') doSetPrice(d.spc[0], d.spc[1], d.aid);
      if(Array.isArray(d.sz) && d.sz.length === 2 && validCoopString(d.sz[0], 32) && validCoopString(d.sz[1], 32) && typeof doSetStaffZone === 'function') doSetStaffZone(d.sz[0], d.sz[1], d.aid);
      if(validCoopNumber(d.ck, 0, nrooms() - 1)){
        lastCoopReceptionPromptAt.checkin = null;
        doCheckinAnswer(Math.floor(d.ck), d.aid);
      }
      if(validCoopNumber(d.lg, 0, nrooms() - 1)){
        lastCoopReceptionPromptAt.luggage = null;
        // The sole remote connection is player 2; never trust a client-supplied
        // player id when deciding whose inventory receives the sorted bag.
        doLuggageAnswer(Math.floor(d.lg), d.aid, 1);
      }
      if(d.ab && typeof doToggleAutoBreak === 'function') doToggleAutoBreak(d.aid);
      if(validCoopString(d.shf, 32) && typeof doSetShift === 'function') doSetShift(d.shf, d.aid);
      if(validCoopString(d.ac, 32) && typeof doClaimAchievement === 'function') doClaimAchievement(d.ac, d.aid);
      if(validCoopString(d.thm, 32) && typeof doEquipTheme === 'function') doEquipTheme(d.thm, d.aid);
       if(validCoopString(d.cr, 32) && typeof doSetCoopRole === 'function') doSetCoopRole(1, d.cr, d.aid);
      if(d.dc === 1 && validCoopString(d.aid, 160)) doClaimDailyChallenge(d.aid);
      if(validCoopNumber(d.claimChapter, 0, WORLDS.length - 1) && validCoopString(d.aid, 160))
        doClaimChapter(Math.floor(d.claimChapter), d.aid);
    }else if(sanitizeGuestCoopState(d.s)){
      const prevWorld = G && G.S ? G.S.worldId : 0;
      const prevBuilt = G ? curBuilt() : 0;
      const prevMoney = G && G.S ? G.S.money : 0;
      const prevPrices = G && G.S ? G.S.prices : null;
      const prevReviews = G && Array.isArray(G.reviews) ? G.reviews : [];
      const prevEco = G && G.S && G.S.eco ? G.S.eco : makeDefaultEco();
      const prevRet = G && G.S && Array.isArray(G.S.returning) ? G.S.returning : [];
      const packetHasMoney = Object.prototype.hasOwnProperty.call(d.s.S, 'money')
        && Number.isFinite(d.s.S.money) && d.s.S.money >= 0;
      G = d.s;
      if(typeof verifyStateIntegrity === 'function') verifyStateIntegrity(G);
      if(!packetHasMoney && Number.isFinite(prevMoney)) G.S.money = prevMoney;
      if(!G.S.prices && prevPrices) G.S.prices = prevPrices;
      if(!Array.isArray(G.reviews)) G.reviews = prevReviews;
      if(!G.S.eco) G.S.eco = prevEco;
      if(!Array.isArray(G.S.returning)) G.S.returning = prevRet;
      if(!gotFirstState){
        gotFirstState = true;
        camX = G.p[myId].x; camY = G.p[myId].y;
      }
      if(G.S.worldId !== prevWorld){
        syncWorldLayoutGlobals(G.S.worldId);
        clearVisualCache();
      }else if(curBuilt() !== prevBuilt){
        clearVisualCache();
      }
      if(Array.isArray(G.bubbles)) G.bubbles.forEach(b => {
        if(b && b.text && claimId(b.id)){
          if(b.pid !== myId){ pushLocalBubble(b.pid, b.text); if(sfx.emote) sfx.emote(); }
        }
      });
      if(Array.isArray(G.pins)) G.pins.forEach(p => {
        if(p && claimId(p.id)){
          if(p.pid !== myId){ pushLocalPin(p.pid, p.x, p.y); if(sfx.ping) sfx.ping(); }
        }
      });
      if(typeof refreshHQPanelIfChanged === 'function') refreshHQPanelIfChanged();
      (G.ev || []).forEach(ev => {
        const name = typeof ev === 'string' ? ev : ev.n;
        const ex = typeof ev === 'object' ? ev.x : undefined;
        const ey = typeof ev === 'object' ? ev.y : undefined;
        if(sfx[name]) sfx[name]();
        if(name === 'build') burst(ex, ey);
        else if(name === 'cash' && ex !== undefined) spawnSparks(ex, ey, 8, 'cash');
        else if(name === 'clean' && ex !== undefined) spawnSparks(ex, ey, 10, 'star');
        else if(name === 'recycle' && ex !== undefined) spawnSparks(ex, ey, 8, 'recycle');
        else if((name === 'quest' || name === 'boost') && ex !== undefined) spawnSparks(ex, ey, 16, 'star');
      });
      if(role === 'guest' && $('bs').style.display === 'none'){
        $('bs').style.display = '';
        $('bs').textContent = '▶ Pokračovať v hre';
        $('bs').onclick = () => { userPausedInMenu = false; $('menu').style.display = 'none'; updateTopBarsVisibility(); };
      }
    }
  });
  c.on('close', () => {
    if(conn === c){
      conn = null; connecting = false;
      if(role === 'host' && G) G.p[1].j = [0, 0];
    }
  });
  c.on('error', () => { if(conn === c) connecting = false; });
}

function mkPeer(id){
  if(peerReconnectTimer){ clearTimeout(peerReconnectTimer); peerReconnectTimer = null; }
  if(peer) try{ peer.destroy(); }catch(_){}
  const opts = {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' },
        { urls: 'turn:eu-0.turn.peerjs.com:3478', username: 'peerjs', credential: 'peerjsp' }
      ]
    }
  };
  peer = id ? new Peer(id, opts) : new Peer(opts);
  const peerRef = peer;
  peerRef.on('open', () => { peerReconnectCount = 0; });
  peerRef.on('disconnected', () => {
    if(peer !== peerRef || !net) return;
    setMsg(t('Prerušené spojenie so signalizačným serverom, obnovujem…'));
    schedulePeerReconnect(peerRef);
  });
  peerRef.on('error', e => {
    if(peer !== peerRef) return;
    connecting = false;
    if(sfx.error) sfx.error();
    if(e.type === 'peer-unavailable'){
      if(!scheduleUnavailableRoomRetry(nowt())){
        setMsg('Miestnosť ' + code + ' sa nenašla (skontroluj kód)');
      }
    }else if(e.type === 'unavailable-id'){
      if(role === 'host' && net){
        code = makeRoomCode();
        setMsg(t('Kód bol obsadený. Nový kód miestnosti: {code}', { code }));
        setTimeout(() => { if(role === 'host' && net && peer === peerRef) startHostPeer(); }, 150);
      }else setMsg(t('Kód je obsadený, skús znova'));
    }else{
      setMsg('Chyba spojenia: ' + e.type);
    }
  });
  return peerRef;
}

function startHostPeer(){
  const hostPeer = mkPeer('mphotel' + code);
  if(hostPeer) hostPeer.on('connection', hookConn);
}

function gConnect(){
  if(role !== 'guest' || !code || connecting) return;
  lastTry = nowt(); connecting = true;
  if(coopRetryCount < COOP_MAX_RETRIES) coopRetryCount++;
  if(conn){
    try{ conn.close(); }catch(_){}
    conn = null;
  }
  if(MOCKNET_MODE){
    hookConn(createMockConnection(code));
    return;
  }
  mkPeer();
  if(inMenu()) setMsg('Pripájam sa…');
  peer.on('open', () => {
    if(peer && !peer.destroyed && role === 'guest'){
      hookConn(peer.connect('mphotel' + code, { reliable: true }));
    }
  });
}

function startNet(isHost, options = {}){
  code = isHost ? makeRoomCode() : $('code').value.trim();
  if(code.length !== ROOM_CODE_LENGTH || !/^\d{8}$/.test(code)){ if(sfx.error) sfx.error(); setMsg(t('Zadaj 8-miestny kód')); return; }
  if(!MOCKNET_MODE && typeof Peer === 'undefined'){ if(sfx.error) sfx.error(); setMsg('PeerJS sa nenačítal (potrebný internet)'); return; }
  if(isHost && !options.continueSaved){
    const existing=getCoopSaveSlotSummaries()[activeCoopSaveSlot];
    if(existing && existing.occupied){
      setMsg(t('Tento Co-op slot už obsahuje uloženú hru. Pokračuj v nej, vyber prázdny slot alebo ho vymaž.'));
      return;
    }
  }
  closeNet();
  role = isHost ? 'host' : 'guest'; myId = isHost ? 0 : 1; net = 1;
  lastRx = 0; lastTry = 0; coopRetryCount = 0; lastStateSnapshotSend = 0; lastGuestInputSend = 0; lastPlayerStateSend = 0; userPausedInMenu = isHost; gotFirstState = false;
  lastCoopReceptionPromptAt.checkin = null;
  lastCoopReceptionPromptAt.luggage = null;
  clearClaimedIds(); clearVisualCache(); chatBubbles = []; mapPins = []; gseq = 0;
  G = fresh();
  lastGuestInputAt=nowt();
  if(isHost) loadCoopSaveIntoG(!!options.continueSaved);
  if(G.S.tutorial){
    G.S.tutorial.step = 4;
    G.S.tutorial.skipped = true;
  }
  G.S.hq.coopBranches[0] = G.S.worldId;
  if(!G.S.unlockedWorlds[G.S.hq.coopBranches[1]]) G.S.hq.coopBranches[1] = G.S.worldId;
  G.p[0] = mk(520, 1020); G.p[1] = mk(640, 1020);
  camX = G.p[myId].x; camY = G.p[myId].y; camZoom = 1.05; targetZoom = 1.05; requestWakeLock();
  $('bd').style.display = '';
  if(isHost){
    if(MOCKNET_MODE) hookConn(createMockConnection(code));
    else startHostPeer();
    setMsg('Kód miestnosti: ' + code + ' – čakám na hráča 2…');
    $('cp').style.display = ''; $('cp').onclick = () => { if(navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {}); setMsg('Skopírované: ' + code); };
    $('bs').style.display = ''; $('bs').textContent = '🚀 Spustiť hru';
    $('bs').onclick = () => { userPausedInMenu = false; $('menu').style.display = 'none'; updateTopBarsVisibility(); };
  }else{
    autoRetry = true;
    coopRetryCount = 0;
    $('cp').style.display = 'none'; $('bs').style.display = 'none';
    gConnect();
  }
  updateTopBarsVisibility(); loop0();
}

function netUI(){
  let statusText = '', b = false;
  const ping = Number.isFinite(netRttMs) ? Math.round(netRttMs) : null;
  const signal = ping === null ? '⚪' : ping < 120 ? '🟢' : ping < 250 ? '🟡' : '🔴';
  const pingText = ping === null ? t('Ping…') : t('Ping: {ping} ms', { ping });
  if(role === 'host') statusText = connected() ? `${signal} Co-op · ${pingText} · ${t('Kód')} ${code}` : (G && G.c1 === 0 && lastRx ? '🔴 Hráč 2 odpojený · ' + code : '🟡 Čakám na H2 · ' + code);
  else if(role === 'guest'){ statusText = connected() ? `${signal} Co-op · ${pingText}` : (connecting ? '🟡 Pripájam…' : '🔴 Odpojený'); b = !connected(); }
  if(statusText !== lastNetSt){ lastNetSt = statusText; $('st').textContent = statusText; }
  $('rc').style.display = b ? 'inline-block' : 'none';
  $('tpBtn').style.display = connected() ? 'inline-block' : 'none';
  { const crb = $('coopRoleBtn'); if(crb) crb.style.display = connected() ? 'inline-block' : 'none'; }
}
