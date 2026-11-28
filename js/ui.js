function rs(){
  DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  W = Math.max(240, window.innerWidth);
  H = Math.max(320, window.innerHeight);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
}
window.addEventListener('resize', rs);
window.addEventListener('orientationchange', () => setTimeout(rs, 120));

$('zoomInBtn').onclick = () => { targetZoom = cl(targetZoom + 0.18, 0.72, 1.65); };
$('zoomOutBtn').onclick = () => { targetZoom = cl(targetZoom - 0.18, 0.72, 1.65); };
cv.addEventListener('wheel', e => {
  if(inMenu() || isModalOpen()) return;
  e.preventDefault();
  targetZoom = cl(targetZoom + (e.deltaY < 0 ? 0.1 : -0.1), 0.72, 1.65);
}, { passive: false });

$('mute').onclick = () => {
  mute = !mute; $('mute').textContent = mute ? '🔇' : '🔊';
  if(!mute && AC && AC.state !== 'running') AC.resume().catch(() => {});
};

function closeEmoteBar(){ document.body.classList.remove('emote-open'); }
(function(){
  const bar = $('emoteBar');
  EMOTES.forEach(txt => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = txt;
    btn.onclick = () => { sendEmote(txt); closeEmoteBar(); };
    bar.appendChild(btn);
  });
})();
$('emoteBtn').onclick = () => { if(!inMenu()){ jEnd(); document.body.classList.toggle('emote-open'); } };
$('pingBtn').onclick = sendPing;
$('sprintBtn').onclick = triggerSprint;
$('tpBtn').onclick = teleportToPartner;

function renderWorldModal(){
  if(!G) return;
  const box = $('worldList'); box.innerHTML = '';
  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const maxB = WORLD_BUILDS[w.id].length, bankAmt = Math.floor(ws.bank || 0);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · Stavby: ${ws.built}/${maxB}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    info.innerHTML = `<div class="item-name">${w.icon} ${w.name} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${w.desc}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = 'Aktívny'; btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? `Prejsť (+$${bankAmt})` : 'Prepnúť';
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = `Odomknúť $${w.unlockCost}`; btn.disabled = G.S.money < w.unlockCost;
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderWardrobeModal(){
  if(!G) return;
  const box = $('wardrobeList'); box.innerHTML = '';
  const curId = G.S.outfit[myId] || 'manager';
  OUTFITS.forEach(o => {
    const owned = G.S.ownedOutfits.includes(o.id), active = curId === o.id;
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    info.innerHTML = `<div class="item-name">${o.icon} ${o.name}</div><div class="item-desc">${o.desc}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'p');
    if(active){ btn.textContent = 'Oblečené'; btn.disabled = true; }
    else if(owned){
      btn.textContent = 'Obliecť';
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'stars'){
      btn.textContent = `⭐ ${o.cost.toFixed(1)}`; btn.disabled = G.S.rate < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else{
      btn.textContent = `Kúpiť $${o.cost}`; btn.disabled = G.S.money < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderReviewsModal(){
  if(!G) return;
  const r = G.S.rate;
  const perks = [];
  if(r >= 4.2) perks.push('🦸 Odomknutý oblek Superhrdina');
  if(r >= 4.5) perks.push('💎 +25 % VIP príjem & Sprepitné v pohári');
  if(r >= 4.7) perks.push('👑 Odomknutý Zlatý VIP oblek');
  if(r >= 4.8) perks.push('🏆 Zlatá socha v lobby!');
  $('reviewsSummary').textContent = `Aktuálne hodnotenie: ⭐ ${r.toFixed(2)} / 5.00` + (perks.length ? ' · ' + perks.join(' | ') : ' (Dosiahni ⭐ 4.2 pre prestížne obleky!)');
  const list = $('reviewsList'); list.innerHTML = '';
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${rv.name}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${rv.text}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const items = [
    { val: st.guests || 0, lbl: '🛎️ Ubytovaní hostia' },
    { val: '$' + Math.floor(st.earned || 0), lbl: '💵 Celkový zárobok' },
    { val: st.cleaned || 0, lbl: '🧹 Upratané miestnosti' },
    { val: st.recycled || 0, lbl: '♻️ Zrecyklovaný odpad' },
    { val: st.bags || 0, lbl: '🧳 Doručené kufre' },
    { val: st.thieves || 0, lbl: '🚨 Chytení zlodeji' }
  ];
  const grid = $('statsGrid'); grid.innerHTML = '';
  items.forEach(it => {
    const c = document.createElement('div'); c.className = 'stat-card';
    c.innerHTML = `<div class="stat-val">${it.val}</div><div class="stat-lbl">${it.lbl}</div>`;
    grid.appendChild(c);
  });
}

function renderChangelogModal(){
  const list = $('changelogList'); if(!list) return;
  list.innerHTML = '';
  (CHANGELOG || []).forEach(clItem => {
    const card = document.createElement('div'); card.className = 'review-card';
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>🚀 ${clItem.ver}</span><span style="color:#94a3b8;font-size:11.5px">${clItem.date}</span></div><div style="color:#e2e8f0">${clItem.notes}</div>`;
    list.appendChild(card);
  });
}

function setBkStatus(txt, ok = true){
  const el = $('bkStatus');
  el.textContent = txt;
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.style.display = txt ? 'block' : 'none';
}
$('bbk').onclick = () => {
  setBkStatus('');
  $('backupText').value = '';
  document.body.classList.add('modal-backup');
};
$('bkClose').onclick = () => document.body.classList.remove('modal-backup');
$('bkExportBtn').onclick = () => {
  try{
    if(G && role === 'solo') save();
    const data = (G && role === 'solo') ? { S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews } : readSaved(false);
    if(!data || !data.S){ setBkStatus('Zatiaľ nemáš žiadny uložený hotel!', false); return; }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    $('backupText').value = b64;
    if(navigator.clipboard) navigator.clipboard.writeText(b64).catch(() => {});
    setBkStatus('✅ Kód vygenerovaný a skopírovaný do schránky!');
  }catch(_){ setBkStatus('❌ Nepodarilo sa exportovať zálohu.', false); }
};
$('bkImportBtn').onclick = () => {
  const raw = $('backupText').value.trim();
  if(!raw){ setBkStatus('Vlož najprv kód zálohy do rámčeka!', false); return; }
  try{
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    if(!parsed || !parsed.S || !Array.isArray(parsed.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    localStorage.setItem('mph_ult_1160', JSON.stringify(parsed));
    refreshSaveButton();
    if(G && role === 'solo'){ loadSavedDataIntoG(parsed); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

$('worldBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); };
$('worldClose').onclick = () => document.body.classList.remove('modal-world');
$('wardrobeBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWardrobeSig = ''; renderWardrobeModal(); document.body.classList.add('modal-wardrobe'); };
$('wardrobeClose').onclick = () => document.body.classList.remove('modal-wardrobe');
$('reviewsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  for(const k in UPS){
    if(UPS[k].tab !== activeUpTab) continue;
    const b = document.createElement('button'); b.id = 'u' + k; b.style.padding = '10px 14px'; b.style.fontSize = '15px';
    b.onclick = () => buy(k); list.appendChild(b);
  }
}
(function(){
  const u = $('up');
  u.innerHTML = `<div class="modal-title" style="text-align:center;margin-bottom:2px">🏢 Kancelária vylepšení</div>
    <div class="up-tabs"><button type="button" id="tabPlayer" class="up-tab active">🏃 Hráč</button><button type="button" id="tabStaff" class="up-tab">👷 Zamestnanci</button></div>
    <div id="upList"></div><button type="button" id="upClose">Zavrieť</button>`;
  $('tabPlayer').onclick = () => { activeUpTab = 'player'; $('tabPlayer').classList.add('active'); $('tabStaff').classList.remove('active'); renderUpgradesList(); };
  $('tabStaff').onclick = () => { activeUpTab = 'staff'; $('tabStaff').classList.add('active'); $('tabPlayer').classList.remove('active'); renderUpgradesList(); };
  $('upClose').onclick = () => { upDismissed = true; manualUpOpen = false; document.body.classList.remove('up-open'); };
  $('upHudBtn').onclick = () => {
    if(!G || inMenu()) return;
    jEnd();
    manualUpOpen = !manualUpOpen;
    if(manualUpOpen){ upDismissed = false; renderUpgradesList(); }
    else upDismissed = true;
  };
  renderUpgradesList();
})();

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();
  const hasBoost = activeGame && G.boost && G.boost.rem > 0;
  document.body.classList.toggle('has-boost', !!hasBoost);
  if(hasBoost) $('boostHud').textContent = `🧳 ${G.boost.type === 'speed' ? '⚡ 2x Rýchlosť' : '💰 2x Zárobok'} · ${Math.ceil(G.boost.rem)}s`;

  const hasBus = activeGame && G.bus && G.bus.active;
  document.body.classList.toggle('has-bus', !!hasBus);
  if(hasBus) $('bonus-banner').textContent = `🚌 AUTOBUS TURISTOV (${G.bus.served}/${G.bus.total})`;

  const hasVip = activeGame && G.vip && G.vip.active;
  document.body.classList.toggle('has-vip', !!hasVip);
  if(hasVip) $('vipBanner').textContent = `👑 VIP INŠPEKCIA · ${Math.max(0, Math.ceil(G.vip.rem))}s`;

  const hasRush = activeGame && G.rush && G.rush.active;
  document.body.classList.toggle('has-rush', !!hasRush);
  if(hasRush) $('rushBanner').textContent = `🔥 RUSH HOUR · ${Math.max(0, Math.ceil(G.rush.rem))}s`;

  const hasFever = activeGame && G.fever && G.fever.rem > 0;
  document.body.classList.toggle('has-fever', !!hasFever);
  if(hasFever) $('feverBanner').textContent = `⚡ CO-OP FEVER (2x ZISK) · ${Math.max(0, Math.ceil(G.fever.rem))}s`;

  const hasParty = activeGame && G.party && G.party.active;
  document.body.classList.toggle('has-party', !!hasParty);
  if(hasParty) $('partyBanner').textContent = `🎉 VIP PÁRTY (+50% ZISK) · ${Math.max(0, Math.ceil(G.party.rem))}s`;

  const hasHyg = activeGame && G.hygiene && G.hygiene.active;
  document.body.classList.toggle('has-hygiene', !!hasHyg);
  if(hasHyg) $('hygieneBanner').textContent = `🧼 HYGIENICKÁ KONTROLA ZA ${Math.max(0, Math.ceil(G.hygiene.rem))}s!`;

  const me = G.p[myId];
  const hasAlert = activeGame && me && me.warn && me.warnT > 0;
  document.body.classList.toggle('has-alert', !!hasAlert);
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + me.warn;

  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}`;
    if(wSig !== lastWorldSig){ lastWorldSig = wSig; renderWorldModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-wardrobe')){
    const oSig = `${Math.floor(G.S.money)}|${G.S.rate.toFixed(1)}|${G.S.outfit[myId]}|${G.S.ownedOutfits.join(',')}`;
    if(oSig !== lastWardrobeSig){ lastWardrobeSig = oSig; renderWardrobeModal(); }
  }

  const inOff = activeGame && me && me.z === 'off';
  if(!inOff) upDismissed = false;
  const o = activeGame && (manualUpOpen || (inOff && !upDismissed && (me.pr || 0) >= 0.99));
  document.body.classList.toggle('up-open', !!o);
  if(!o) return;
  if(!$('upList').children.length) renderUpgradesList();
  for(const k in UPS){
    if(UPS[k].tab !== activeUpTab) continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    const lockedRest = UPS[k].reqRest && !hasT('rest');
    b.disabled = lockedRest || l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = lockedRest
      ? `${UPS[k].icon} ${UPS[k].name} (Postav Reštauráciu)`
      : `${UPS[k].icon} ${UPS[k].name} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
  }
}

const keysDown = new Set();
function applyKeysToJv(){
  if(joy) return;
  let kx = 0, ky = 0;
  if(keysDown.has('ArrowLeft') || keysDown.has('KeyA')) kx -= 1;
  if(keysDown.has('ArrowRight') || keysDown.has('KeyD')) kx += 1;
  if(keysDown.has('ArrowUp') || keysDown.has('KeyW')) ky -= 1;
  if(keysDown.has('ArrowDown') || keysDown.has('KeyS')) ky += 1;
  const km = Math.hypot(kx, ky);
  jv = km > 0 ? [kx / km, ky / km] : [0, 0];
}
window.addEventListener('keydown', e => {
  if(inMenu() || isModalOpen() || (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))) return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault(); keysDown.add(e.code); applyKeysToJv();
  }
});
window.addEventListener('keyup', e => { if(keysDown.delete(e.code)) applyKeysToJv(); });

function jEnd(){
  joy = null;
  if(!keysDown.size) jv = [0, 0];
  else applyKeysToJv();
  if(role === 'guest' && conn && conn.open) try{ conn.send({ j: jv }); }catch(_){}
}
cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;
  if(joy && !e.isPrimary) return;
  if(AC && AC.state !== 'running') AC.resume().catch(() => {});
  requestWakeLock();
  joy = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY };
  jv = [0, 0];
});
window.addEventListener('pointermove', e => {
  if(!joy || joy.id !== e.pointerId) return;
  joy.cx = e.clientX; joy.cy = e.clientY;
  let dx = joy.cx - joy.sx, dy = joy.cy - joy.sy, m = Math.hypot(dx, dy);
  if(m > 50){ joy.sx = joy.cx - dx / m * 50; joy.sy = joy.cy - dy / m * 50; dx = joy.cx - joy.sx; dy = joy.cy - joy.sy; m = 50; }
  jv = m < 6 ? [0, 0] : [dx / 50, dy / 50];
});
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, e => {
  if(joy && (e.pointerId === undefined || joy.id === e.pointerId)) jEnd();
}));
window.addEventListener('blur', () => { keysDown.clear(); jEnd(); });
document.addEventListener('mouseleave', () => { if(!joy) jEnd(); });
document.addEventListener('touchstart', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if(e.target === cv) e.preventDefault(); }, { passive: false });
['gesturestart', 'contextmenu'].forEach(n => document.addEventListener(n, e => e.preventDefault()));

$('bh').onclick = () => startNet(true);
$('bj').onclick = () => startNet(false);
$('rc').onclick = () => { if(role === 'guest'){ autoRetry = true; gConnect(); } };
$('bd').onclick = () => {
  save(); closeNet(); role = 'solo'; net = null; myId = 0; code = '';
  setMsg('Co-op bol ukončený'); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  updateTopBarsVisibility();
};

function begin(old){
  closeNet();
  role = 'solo'; net = null; myId = 0; code = ''; userPausedInMenu = false;
  setMsg(''); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  claimedActionIds.clear(); clearVisualCache(); chatBubbles = []; mapPins = [];
  G = fresh();
  if(old && sv){
    loadSavedDataIntoG(sv);
  }else{
    try{ localStorage.removeItem('mph_ult_1160'); }catch(_){}
    refreshSaveButton();
  }
  G.p[0] = mk(520, 1020);
  G.p[1] = mk(640, 1020);
  camX = G.p[0].x; camY = G.p[0].y; camZoom = 1.05; targetZoom = 1.05;
  $('menu').style.display = 'none';
  updateTopBarsVisibility(); requestWakeLock(); save(); loop0();
}
$('bc').onclick = () => begin(1);
$('bn').onclick = () => { refreshSaveButton(); if(sv) document.body.classList.add('modal-confirm'); else begin(0); };
$('confYes').onclick = () => { document.body.classList.remove('modal-confirm'); begin(0); };
$('confNo').onclick = () => document.body.classList.remove('modal-confirm');

setInterval(save, 5000);
window.addEventListener('pagehide', () => { save(); releaseWakeLock(); });
document.addEventListener('visibilitychange', () => {
  if(document.hidden){ save(); keysDown.clear(); jEnd(); closeEmoteBar(); releaseWakeLock(); }
  else {
    requestWakeLock();
    if(!mute && AC && AC.state !== 'running') AC.resume().catch(() => {});
  }
});