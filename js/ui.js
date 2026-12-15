/* ===== OVLÁDANIE KLÁVESNICE A JOYSTICKU (hned na začiatku, aby boli vždy inicializované) ===== */
var keysDown = new Set();
function applyKeysToJv(){
  if(joy || !keysDown) return;
  let kx = 0, ky = 0;
  if(keysDown.has('ArrowLeft') || keysDown.has('KeyA')) kx -= 1;
  if(keysDown.has('ArrowRight') || keysDown.has('KeyD')) kx += 1;
  if(keysDown.has('ArrowUp') || keysDown.has('KeyW')) ky -= 1;
  if(keysDown.has('ArrowDown') || keysDown.has('KeyS')) ky += 1;
  const km = Math.hypot(kx, ky);
  jv = km > 0 ? [kx / km, ky / km] : [0, 0];
}

function jEnd(){
  joy = null;
  if(!keysDown || !keysDown.size) jv = [0, 0];
  else applyKeysToJv();
  if(role === 'guest' && conn && conn.open) try{ conn.send({ j: jv }); }catch(_){}
}

const HUD_VISIBILITY_KEY = 'hotel_tycoon_hud_visibility_v1';
let hudVisibility = { tasks: true, events: true };
try{
  const storedHudVisibility = JSON.parse(localStorage.getItem(HUD_VISIBILITY_KEY) || 'null');
  if(storedHudVisibility && typeof storedHudVisibility === 'object'){
    hudVisibility.tasks = storedHudVisibility.tasks !== false;
    hudVisibility.events = storedHudVisibility.events !== false;
  }
}catch(_){}
function updateHudVisibilityButtons(){
  if(!document.body) return;
  document.body.classList.toggle('hud-tasks-hidden', !hudVisibility.tasks);
  document.body.classList.toggle('hud-events-hidden', !hudVisibility.events);
  const labels = {
    tasks: hudVisibility.tasks ? 'Skryť úlohy' : 'Zobraziť úlohy',
    events: hudVisibility.events ? 'Skryť udalosti' : 'Zobraziť udalosti'
  };
  document.querySelectorAll('[data-hud-visibility]').forEach(button => {
    const group = button.dataset.hudVisibility;
    if(!Object.prototype.hasOwnProperty.call(labels, group)) return;
    const localized = t(labels[group]);
    button.setAttribute('aria-pressed', String(hudVisibility[group]));
    button.setAttribute('aria-label', localized);
    button.title = localized;
    const label = button.querySelector('[data-hud-toggle-label]');
    if(label) label.textContent = localized;
  });
}
function toggleHudVisibility(group){
  if(!Object.prototype.hasOwnProperty.call(hudVisibility, group)) return;
  hudVisibility[group] = !hudVisibility[group];
  try{ localStorage.setItem(HUD_VISIBILITY_KEY, JSON.stringify(hudVisibility)); }catch(_){}
  updateHudVisibilityButtons();
}
document.querySelectorAll('[data-hud-visibility]').forEach(button => {
  button.addEventListener('click', () => toggleHudVisibility(button.dataset.hudVisibility));
});
updateHudVisibilityButtons();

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

/* ===== NASTAVENIA ZVUKU (režim + posuvníky hlasitosti) ===== */
function syncAudioUi(){
  if(typeof audioCfg === 'undefined') return;
  const ic = audioCfg.mode === 'mute' ? '🔇' : audioCfg.mode === 'sfx' ? '🔔' : '🔊';
  if($('mute')) $('mute').textContent = ic;
  const sPct = Math.round((audioCfg.sfxVol || 0) * 100);
  const mPct = Math.round((audioCfg.musVol || 0) * 100);
  if($('sfxVolRange')) $('sfxVolRange').value = sPct;
  if($('sfxVolVal')) $('sfxVolVal').textContent = sPct + ' %';
  if($('musVolRange')) $('musVolRange').value = mPct;
  if($('musVolVal')) $('musVolVal').textContent = mPct + ' %';
  document.querySelectorAll('#audioModeRow button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.amode === audioCfg.mode);
  });
}
$('mute').onclick = () => {
  if(typeof initAudio === 'function') initAudio();
  jEnd();
  syncAudioUi();
  document.body.classList.add('modal-audio');
};
if($('audioClose')) $('audioClose').onclick = () => document.body.classList.remove('modal-audio');
document.querySelectorAll('#audioModeRow button').forEach(btn => {
  btn.onclick = () => { if(typeof setAudioMode === 'function') setAudioMode(btn.dataset.amode); };
});
if($('sfxVolRange')) $('sfxVolRange').oninput = e => { if(typeof setSfxVol === 'function') setSfxVol(e.target.value); };
if($('musVolRange')) $('musVolRange').oninput = e => { if(typeof setMusVol === 'function') setMusVol(e.target.value); };
syncAudioUi();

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
{ const cib = $('clearInvBtn'); if(cib) cib.onclick = clearInv; }
$('sprintBtn').onclick = triggerSprint;
$('homeBtn').onclick = teleportHome;
$('tpBtn').onclick = teleportToPartner;
{ const crb = $('coopRoleBtn'); if(crb) crb.onclick = cycleCoopRole; }

/* ===== MANAŽMENT PERSONÁLU ===== */
function renderStaffModal(){
  if(!G) return;
  const ctrl = $('staffControls'), list = $('staffList');
  if(!ctrl || !list) return;
  ctrl.innerHTML = '';
  list.innerHTML = '';

  const cfg = G.S.staffCfg || makeDefaultStaffCfg();
  const shift = cfg.shift || 'normal';
  const autoB = cfg.autoBreak !== false;

  const topCard = document.createElement('div'); topCard.className = 'fin-card';
  const mgrBon = typeof getMgrTeamBonus === 'function' ? Math.round(getMgrTeamBonus() * 100) : 0;
  topCard.innerHTML = `<div class="item-name">${t('⚙️ Pracovný režim & prestávky')}</div>` +
    `<div class="item-desc">${t('Smena ovplyvňuje tempo, únavu a mzdy.')}${mgrBon > 0 ? ` ${t('👔 Vedúci dáva tímu +{bonus}% výkon & -25% únavu.', { bonus: mgrBon })}` : ''}</div>`;

  const shRow = document.createElement('div'); shRow.className = 'seg-row';
  Object.keys(SHIFT_MODES).forEach(sid => {
    const sd = SHIFT_MODES[sid];
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'seg-btn' + (shift === sid ? ' active' : '');
    b.textContent = sd.label;
    b.onclick = () => setShift(sid);
    shRow.appendChild(b);
  });
  topCard.appendChild(shRow);

  const abBtn = document.createElement('button'); abBtn.type = 'button';
  abBtn.className = 'item-act ' + (autoB ? 'g' : 's');
  abBtn.style.marginTop = '4px';
  abBtn.textContent = t(autoB ? '☕ Automatické prestávky: ZAPNUTÉ' : '☕ Automatické prestávky: VYPNUTÉ');
  abBtn.onclick = toggleAutoBreak;
  topCard.appendChild(abBtn);
  ctrl.appendChild(topCard);

  const stf = G.S.staff || {};
  let totalStaff = 0;
  STAFF_KINDS.forEach(k => {
    const cnt = stf[k] || 0;
    for(let i = 0; i < cnt; i++){
      totalStaff++;
      const def = STAFF[k];
      const meta = getStaffMeta(k, i);
      const effPct = Math.round(getStaffEffMult(k, i) * 100);
      const needXp = meta.lvl * 25;
      const en = Math.round(meta.energy);
      const enCol = en > 50 ? '#22c55e' : en > 20 ? '#f59e0b' : '#ef4444';
      const npc = (G.npc || []).find(n => n.k === k && (n.i || 0) === i);

      const card = document.createElement('div'); card.className = 'fin-card';
      card.innerHTML = `<div class="fin-row"><b>${def.icon} ${t(def.name)}${cnt > 1 ? ' #' + (i + 1) : ''}</b><span style="color:#fde047">★ ${t('Úroveň')} ${meta.lvl}${meta.lvl >= 10 ? ' MAX' : ` (${Math.floor(meta.xp)}/${needXp} XP)`}</span></div>` +
        `<div class="fin-row"><span>${t('Efektivita')}: <b>${effPct}%</b> · ${t('Úlohy')}: <b>${meta.tasks || 0}</b></span><span>${t('Mzda')}: <b>$${def.wage}/25s</b></span></div>` +
        `<div class="fin-row"><span>${t('Aktuálna úloha')}: <b>${npc && npc.actIcon ? npc.actIcon + ' ' : ''}${t(getStaffTaskLabelKey(npc))}</b></span></div>` +
        `<div class="fin-row"><span>${t(meta.rest ? '💤 Oddychuje' : '⚡ Energia')}: <b>${en}%</b></span></div>` +
        `<div class="mini-bar"><div class="mini-bar-fill" style="width:${en}%;background:${enCol}"></div></div>`;

      if(k === 'mai'){
        const curZ = getMaidZone(i);
        const zRow = document.createElement('div'); zRow.className = 'seg-row';
        STAFF_ZONES.forEach(z => {
          const zb = document.createElement('button'); zb.type = 'button';
          zb.className = 'seg-btn' + (curZ === z.id ? ' active' : '');
          zb.textContent = t(z.label);
          zb.onclick = () => setStaffZone('mai_' + i, z.id);
          zRow.appendChild(zb);
        });
        card.appendChild(zRow);
      }
      list.appendChild(card);
    }
  });

  if(totalStaff === 0){
    const empty = document.createElement('div'); empty.className = 'item-desc';
    empty.style.cssText = 'text-align:center;padding:12px';
    empty.textContent = t('Zatiaľ nemáš žiadnych zamestnancov. Najmi ich v 🏢 Kancelárii vylepšení (záložka ➕ Nábor AI).');
    list.appendChild(empty);
  }
}

/* ===== FINANCIE & CENY ===== */
let activeFinTab = 'over';
function renderFinanceModal(){
  if(!G) return;
  const body = $('financeBody'); if(!body) return;
  body.innerHTML = '';

  if(activeFinTab === 'price'){
    const prices = ensurePriceState();
    Object.keys(PRICE_CONFIG).forEach(key => {
      const cfg = PRICE_CONFIG[key];
      const curVal = prices[key];
      const curOpt = cfg.opts[curVal];
      const card = document.createElement('div'); card.className = 'fin-card';
      card.innerHTML = `<div class="fin-row"><b>${t(cfg.label)}</b><span style="color:#fde047">${t('{pay}% cena · {demand}% dopyt · {sat} spokojnosť', {
        pay: Math.round(getPricePayMult(key) * 100),
        demand: Math.round(getPriceDemandMult(key) * 100),
        sat: (curOpt.sat || 0) > 0 ? '+' + curOpt.sat : (curOpt.sat || 0)
      })}</span></div>`;
      const row = document.createElement('div'); row.className = 'seg-row';
      Object.keys(cfg.opts).forEach(optKey => {
        const opt = cfg.opts[optKey];
        const btn = document.createElement('button'); btn.type = 'button';
        btn.className = 'seg-btn' + (curVal === optKey ? ' active' : '');
        btn.textContent = t(opt.name);
        btn.onclick = () => setPrice(key, optKey);
        row.appendChild(btn);
      });
      card.appendChild(row);
      const market = getMarketFactors(key), detail = document.createElement('p');
      detail.textContent = t('Trh: sezóna {season} · počasie {weather} · dopyt {demand}', {
        season: market.season.toFixed(2), weather: market.weather.toFixed(2), demand: market.demand.toFixed(2)
      });
      card.appendChild(detail);
      body.appendChild(card);
    });
    return;
  }

  const eco = ensureEcoState();
  const tot = getEcoTotals();
  const grid = document.createElement('div'); grid.className = 'stat-grid';
  const cards = [
    { val: '$' + tot.operatingProfit, lbl: t('Prevádzkový výsledok bez odmien'), col: '#7dd3fc' },
    { val: '$' + tot.investments, lbl: t('Investície a nábor'), col: '#7dd3fc' },
    { val: '$' + tot.totalIn, lbl: t('📈 Celkové príjmy'), col: '#4ade80' },
    { val: '$' + tot.totalOut, lbl: t('📉 Celkové výdavky'), col: '#f87171' },
    { val: '$' + tot.paidOut, lbl: t('Uhradené náklady'), col: '#fbbf24' },
    { val: '$' + tot.outstandingBills, lbl: t('Nezaplatené účty'), col: tot.outstandingBills > 0 ? '#fb923c' : '#4ade80' },
    { val: (tot.netProfit >= 0 ? '+$' : '-$') + Math.abs(tot.netProfit), lbl: t('💎 Čistý zisk'), col: tot.netProfit >= 0 ? '#fde047' : '#f87171' },
    { val: tot.occPct + ' %', lbl: t('🛏️ Obsadenosť izieb'), col: '#7dd3fc' }
  ];
  cards.forEach(c => {
    const d = document.createElement('div'); d.className = 'stat-card';
    d.innerHTML = `<div class="stat-val" style="color:${c.col}">${c.val}</div><div class="stat-lbl">${c.lbl}</div>`;
    grid.appendChild(d);
  });
  body.appendChild(grid);

  const inCard = document.createElement('div'); inCard.className = 'fin-card';
  inCard.innerHTML = `<div class="item-name" style="color:#4ade80">${t('📈 Príjmy podľa služieb')}</div>`;
  const incLabels = [
    ['rooms', '🛏️ Ubytovanie'], ['rest', '🍽️ Reštaurácia'], ['wellness', '🧖 Wellness & Bazén'],
    ['gym', '💪 Fitness'], ['cinema', '🎬 Kino'], ['casino', '🎰 Kasíno'],
    ['skybar', '🍹 Sky Bar'], ['heli', '🚁 Heliport'], ['east', '🏰 Východné krídlo'],
    ['tips', '🫙 Prepitné & Kufre'], ['recycle', '♻️ Recyklácia'], ['events', '🎉 Špeciálne udalosti']
  ];
  const topIncome = incLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.income[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topIncome && topIncome.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('🏆 Najvyšší príjem: {category} · ${amount}', { category: t(topIncome.lbl), amount: topIncome.value });
    inCard.appendChild(top);
  }
  incLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.income[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalIn > 0 ? Math.min(100, Math.max(0, v / tot.totalIn * 100)) : 0}%;background:#22c55e"></div>`;
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    r.appendChild(share);
    inCard.appendChild(r);
  });
  body.appendChild(inCard);

  const outCard = document.createElement('div'); outCard.className = 'fin-card';
  outCard.innerHTML = `<div class="item-name" style="color:#f87171">${t('📉 Prevádzkové výdavky')}</div>`;
  const expLabels = [
    ['wages', '👥 Mzdy zamestnancov'], ['power', '⚡ Elektrina'], ['water', '🚰 Voda'],
    ['food', '🍲 Jedlo & kuchyňa'], ['linen', '🧺 Uteráky & bielizeň'],
    ['cleaning', '🧹 Čistiace prostriedky'], ['repairs', '🔧 Opravy porúch'], ['maint', '🛠️ Údržba hotela'],
    ['thief', t('🚨 Krádeže zlodejov')]
  ];
  const topExpense = expLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.expense[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topExpense && topExpense.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('📌 Najvyšší výdavok: {category} · ${amount}', { category: t(topExpense.lbl), amount: topExpense.value });
    outCard.appendChild(top);
  }
  expLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.expense[k] || 0);
    if(k === 'thief' && v <= 0) return;
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalOut > 0 ? Math.min(100, Math.max(0, v / tot.totalOut * 100)) : 0}%;background:#ef4444"></div>`;
    r.appendChild(share);
    outCard.appendChild(r);
  });
  body.appendChild(outCard);
}

$('finTabOver').onclick = () => {
  activeFinTab = 'over';
  $('finTabOver').classList.add('active'); $('finTabPrice').classList.remove('active');
  renderFinanceModal();
};
$('finTabPrice').onclick = () => {
  activeFinTab = 'price';
  $('finTabPrice').classList.add('active'); $('finTabOver').classList.remove('active');
  renderFinanceModal();
};

/* ===== ÚSPECHY & FARBY HOTELA ===== */
let activeAchTab = 'list';
function renderAchModal(){
  if(!G) return;
  const body = $('achBody'); if(!body) return;
  body.innerHTML = '';

  if(activeAchTab === 'theme'){
    const curTheme = (G.S && G.S.theme) || 'default';
    HOTEL_THEMES.forEach(th => {
      const owned = !th.reqAch || (G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[th.reqAch]);
      const active = curTheme === th.id;
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${th.icon} ${t(th.name)}</div><div class="item-desc">${t(th.desc)}</div>`;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'gold');
      if(active){ btn.textContent = t('Aktívna'); btn.disabled = true; }
      else if(owned){ btn.textContent = t('Nastaviť'); btn.onclick = () => equipTheme(th.id); }
      else{ btn.textContent = t('🔒 Zamknuté'); btn.disabled = true; }
      row.appendChild(info); row.appendChild(btn); body.appendChild(row);
    });
    return;
  }

  const ach = (G.S && G.S.achievements) || makeDefaultAchievements();
  ACHIEVEMENTS.forEach(ac => {
    const unlocked = !!(ach.unlocked && ach.unlocked[ac.id]);
    const claimed = !!(ach.claimed && ach.claimed[ac.id]);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    info.innerHTML = `<div class="item-name">${ac.icon} ${t(ac.name)} ${claimed ? '✅' : unlocked ? '⭐' : '🔒'}</div>` +
      `<div class="item-desc">${t(ac.desc)}<br><b style="color:#86efac">${t('Odmena')}: +$${ac.cash} &amp; +${ac.pts} ${t('Prestige b.')}</b></div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (claimed ? 's' : unlocked ? 'gold' : 's');
    if(claimed){ btn.textContent = t('Prevzaté'); btn.disabled = true; }
    else if(unlocked){ btn.textContent = t('🎁 Prevziať'); btn.onclick = () => claimAchievement(ac.id); }
    else{ btn.textContent = t('Nedokončené'); btn.disabled = true; }
    row.appendChild(info); row.appendChild(btn); body.appendChild(row);
  });
}

$('achTabList').onclick = () => {
  activeAchTab = 'list';
  $('achTabList').classList.add('active'); $('achTabTheme').classList.remove('active');
  renderAchModal();
};
$('achTabTheme').onclick = () => {
  activeAchTab = 'theme';
  $('achTabTheme').classList.add('active'); $('achTabList').classList.remove('active');
  renderAchModal();
};

let prConfirmUntil = 0;
function renderWorldModal(){
  if(!G) return;
  const box = $('worldList'); box.innerHTML = '';
  const pr0 = G.S.pr, ready = prestigeReady(), maxB = bl().length, wId = curWorldId();
  const nextId = Math.min(wId + 1, WORLDS.length - 1), nextName = WORLDS[nextId].name;
  const gain = prestigeGain();
  const runEarned = Math.max(0, ((G.S.stats && G.S.stats.earned) || 0) - (pr0.runStart || 0));
  const nextPtGoal = 8000;
  const progPct = cl(Math.round((runEarned % nextPtGoal) / nextPtGoal * 100), 0, 100);

  const pbox = document.createElement('div'); pbox.className = 'item-row'; pbox.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;border:2px solid #a855f7';
  const pinfo = document.createElement('div'); pinfo.className = 'item-info';
  pinfo.innerHTML = `<div class="item-name">${t('🌟 Prestige · body: {points} (celkovo {total}, ×{count})', { points: pr0.pts, total: pr0.total, count: pr0.count })}</div>` +
    `<div class="item-desc">${ready
      ? t('Hotel je dokončený! Prestige ti dá <b>+{gain} bodov</b>. Resetuje peniaze, stavby, izby a AI tejto mapy a posunie ťa na: {next}. Zostane oblečenie, štatistiky a strom schopností.', { gain, next: wId === nextId ? t('rovnakú mapu (poslednú)') : t(nextName) })
      : t('Dostupný po postavení všetkého na tejto mape ({built}/{total}). Progres k ďalšiemu Prestige bodu: {progress}%', { built: curBuilt(), total: maxB, progress: progPct })}</div>` +
    (!ready ? `<div class="mini-bar" style="margin-top:6px"><div class="mini-bar-fill" style="width:${progPct}%;background:#a855f7"></div></div>` : '');

  const pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'item-act gold';
  const confirming = Date.now() < prConfirmUntil;
  pbtn.textContent = role === 'guest'
    ? t('Iba hostiteľ môže spustiť Prestige.')
    : ready ? (confirming ? t('❗ Naozaj? Ťukni znova') : t('🌟 Prestige (+{gain})', { gain })) : t('🔒 Prestige (nedokončené)');
  pbtn.disabled = !ready || role === 'guest';
  pbtn.onclick = () => {
    if(role === 'guest') return;
    if(Date.now() < prConfirmUntil){ prConfirmUntil = 0; prestige(); }
    else { prConfirmUntil = Date.now() + 4000; renderWorldModal(); setTimeout(() => { if(Date.now() >= prConfirmUntil && document.body.classList.contains('modal-world')) renderWorldModal(); }, 4100); }
  };
  const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'item-act s';
  tbtn.textContent = t('🌳 Strom schopností ({points} b.)', { points: pr0.pts });
  tbtn.onclick = () => { document.body.classList.remove('modal-world'); renderPrestigeModal(); document.body.classList.add('modal-prestige'); };
  pbox.appendChild(pinfo); pbox.appendChild(pbtn); pbox.appendChild(tbtn); box.appendChild(pbox);

  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const mB = (WORLD_BUILDS[w.id] || []).length, bankAmt = Math.floor(ws.bank || 0);
    const resDef = w.resource || { name: 'Zásoby', icon: '📦' };
    const resAmt = Math.floor(ws.resource || 0);

    /* Aktuálna kapitola sveta */
    const curCh = (w.chapters && w.chapters[ws.chapterIndex || 0]) || null;
    const chProg = (active && typeof getChapterObjectiveProgress === 'function') ? getChapterObjectiveProgress(w.id) : null;

    const row = document.createElement('div'); row.className = 'item-row'; row.style.flexDirection = 'column'; row.style.alignItems = 'stretch';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · ${t('Stavby')}: ${ws.built}/${mB} · ${resDef.icon} ${resAmt}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    let chHtml = '';
    if(unlocked && curCh){
      chHtml = `<div style="font-size:11.5px;color:#fde047;margin-top:4px">📜 ${t('Kapitola')}: <b>${t(curCh.name)}</b> (${t(curCh.desc)})</div>`;
    }

    info.innerHTML = `<div class="item-name">${w.icon} ${t(w.name)} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${t(w.desc)}</div>${chHtml}`;

    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;justify-content:flex-end';

    if(active && chProg && chProg.done){
      const chBtn = document.createElement('button'); chBtn.type = 'button';
      chBtn.className = 'item-act gold';
      chBtn.textContent = t('🎁 Prevziať kapitolu');
      chBtn.onclick = () => { claimChapter(w.id); renderWorldModal(); };
      btnRow.appendChild(chBtn);
    }

    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = t('Aktívny'); btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? t('Prejsť ({amount})', { amount: '$' + bankAmt }) : t('Prepnúť');
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = t('🔒 Prestige'); btn.disabled = true;
    }
    btnRow.appendChild(btn);
    row.appendChild(info); row.appendChild(btnRow); box.appendChild(row);
  });
}

function renderPrestigeModal(){
  if(!G) return;
  const box = $('prestigeList'); if(!box) return;
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'item-name'; head.style.cssText = 'font-size:16px;margin-bottom:6px';
  head.textContent = t('🌟 Body na minutie: {points}', { points: G.S.pr.pts });
  box.appendChild(head);
  Object.keys(PRESTIGE_BRANCHES).forEach(bid => {
    const br = PRESTIGE_BRANCHES[bid];
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === bid && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    const branchTitle = document.createElement('div'); branchTitle.className = 'item-name'; branchTitle.style.cssText = 'margin:10px 0 4px;font-size:14px;opacity:.9';
    branchTitle.textContent = `${br.icon} ${t(br.name)} · ${t('úrovne')}: ${sum}`;
    box.appendChild(branchTitle);
    PRESTIGE_SKILLS.filter(o => o.branch === bid).forEach(sd => {
      const lvl = sk(sd.id), av = skillAvailable(sd);
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${sd.icon} ${t(sd.name)}${sd.capstone ? ' ⭐' : ''} [${lvl}/${sd.max}]</div><div class="item-desc">${t(sd.desc)}${(!av.ok && av.why && av.why !== 'MAX' && av.why !== 'Málo bodov') ? '<br>🔒 ' + t(av.why) : ''}</div>`;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'item-act g';
      btn.textContent = lvl >= sd.max ? 'MAX' : `${sd.cost[lvl]} b.`;
      btn.disabled = !av.ok;
      btn.onclick = () => skill(sd.id);
      row.appendChild(info); row.appendChild(btn); box.appendChild(row);
    });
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
    info.innerHTML = `<div class="item-name">${o.icon} ${t(o.name)}</div><div class="item-desc">${t(o.desc)}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'p');
    if(active){ btn.textContent = t('Oblečené'); btn.disabled = true; }
    else if(owned){
      btn.textContent = t('Obliecť');
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'stars'){
      btn.textContent = `⭐ ${o.cost.toFixed(1)}`; btn.disabled = G.S.rate < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'ach'){
      const achDone = G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[o.cost];
      btn.textContent = achDone ? t('Prevziať') : t('🔒 Úspech'); btn.disabled = !achDone;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else{
      btn.textContent = t('Kúpiť {amount}', { amount: '$' + o.cost }); btn.disabled = G.S.money < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderReviewsModal(){
  if(!G) return;
  const r = G.S.rate;
  const trend = typeof getRatingTrend === 'function' ? getRatingTrend() : { label: 'stabilné', change: 0 };
  const trendIcon = trend.label === 'rastúce' ? '📈' : trend.label === 'klesajúce' ? '📉' : '➡️';
  const perks = [];
  if(r >= 4.2) perks.push('🦸 Odomknutý oblek Superhrdina');
  if(r >= 4.5) perks.push('💎 +25 % VIP príjem & Sprepitné v pohári');
  if(r >= 4.7) perks.push('👑 Odomknutý Zlatý VIP oblek');
  if(r >= 4.8) perks.push('🏆 Zlatá socha v lobby!');
  const retList = Array.isArray(G.S.returning) ? G.S.returning : [];
  let satLine = '';
  if(Array.isArray(G.gs) && G.gs.length && typeof getGuestSatAvg === 'function'){
    const avgSat = Math.round(G.gs.reduce((a, g) => a + getGuestSatAvg(g), 0) / G.gs.length);
    satLine = t(' · 😊 Spokojnosť hostí: {average}%', { average: avgSat });
  }
  $('reviewsSummary').textContent = t('Aktuálne hodnotenie: ⭐ {rating} / 5.00{sat} · 🔄 Stáli hostia: {returning}{perks}', {
    rating: r.toFixed(2), sat: satLine, returning: retList.length,
    perks: perks.length ? ' · ' + perks.map(perk => t(perk)).join(' | ') : t(' (Dosiahni ⭐ 4.2 pre prestížne obleky!)')
  });

  const list = $('reviewsList'); list.innerHTML = '';
  const trendCard = document.createElement('div'); trendCard.className = 'review-card';
  trendCard.style.borderColor = trend.label === 'klesajúce' ? '#fb7185' : trend.label === 'rastúce' ? '#4ade80' : '#38bdf8';
  trendCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${trendIcon} ${t('Trend hodnotenia')}</div><div style="color:#e2e8f0">${t(trend.label)} · ${Math.abs(trend.change)} ${t('bodov spokojnosti')}</div>`;
  list.appendChild(trendCard);
  if(retList.length > 0){
    const retCard = document.createElement('div'); retCard.className = 'review-card';
    retCard.style.borderColor = '#38bdf8';
    const preview = retList.slice(0, 4).map(rt => {
      const def = (typeof GUEST_TYPES !== 'undefined' && GUEST_TYPES[rt.type]) ? GUEST_TYPES[rt.type] : { icon: '👤' };
      return `${def.icon} ${rt.name} (${rt.visits || 1}×)`;
    }).join(', ');
    retCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${t('🔄 Vracajúci sa stáli hostia ({count})', { count: retList.length })}</div><div style="color:#cbd5e1">${preview}${retList.length > 4 ? '…' : ''}</div>`;
    list.appendChild(retCard);
  }
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    const reviewNameVars = Object.fromEntries(Object.entries(rv.nameVars || {}).map(([key, value]) => [key, t(value)]));
    const reviewName = rv.nameKey ? t(rv.nameKey, reviewNameVars) : rv.name;
    const reviewVars = Object.fromEntries(Object.entries(rv.textVars || {}).map(([key, value]) => [key, t(value)]));
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${reviewName}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${t(rv.textKey || rv.text, reviewVars)}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const retCount = Array.isArray(G.S.returning) ? G.S.returning.length : 0;
  const items = [
    { val: st.guests || 0, lbl: t('🛎️ Ubytovaní hostia') },
    { val: '$' + Math.floor(st.earned || 0), lbl: t('💵 Celkový zárobok') },
    { val: st.cleaned || 0, lbl: t('🧹 Upratané miestnosti') },
    { val: st.recycled || 0, lbl: t('♻️ Zrecyklovaný odpad') },
    { val: st.bags || 0, lbl: t('🧳 Doručené kufre') },
    { val: st.thieves || 0, lbl: t('🚨 Chytení zlodeji') },
    { val: st.coopTasks || 0, lbl: t('🤝 Dokončené Co-op úlohy') },
    { val: retCount, lbl: t('🔄 Stáli hostia') }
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
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>🚀 ${clItem.ver}</span><span style="color:#94a3b8;font-size:11.5px">${clItem.date}</span></div><div style="color:#e2e8f0">${t(clItem.notes)}</div>`;
    list.appendChild(card);
  });
}

function setBkStatus(txt, ok = true){
  const el = $('bkStatus');
  el.textContent = t(txt);
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.style.display = txt ? 'block' : 'none';
}

function renderAutoBackupList(){
  const list = $('autoBackupList');
  if(!list) return;
  list.innerHTML = '';
  if(role === 'guest'){
    list.textContent = t('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.');
    return;
  }
  const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
  const backups = readAutoBackups(key);
  if(!backups.length){
    list.textContent = t('Automatické zálohy sa zobrazia po prvom uložení.');
    return;
  }
  backups.forEach(backup => {
    const row = document.createElement('div');
    row.className = 'auto-backup-row';
    const date = new Date(backup.savedAt).toLocaleString();
    const label = document.createElement('span');
    label.textContent = t('Záloha z {date}', { date });
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'btn-amber';
    restore.textContent = t('Obnoviť');
    restore.onclick = () => {
      if(!window.confirm(t('Obnoviť tento uložený postup zo zálohy?'))) return;
      const currentIndex = readAutoBackups(key).findIndex(item => item.savedAt === backup.savedAt);
      if(currentIndex >= 0 && restoreAutoBackup(currentIndex)){
        setBkStatus('✅ Záloha obnovená.');
        renderAutoBackupList();
      }else{
        setBkStatus('❌ Záloha sa nedá obnoviť.', false);
      }
    };
    row.append(label, restore);
    list.appendChild(row);
  });
}

$('bbk').onclick = () => {
  setBkStatus('');
  $('backupText').value = '';
  renderAutoBackupList();
  document.body.classList.add('modal-backup');
};
$('bkClose').onclick = () => document.body.classList.remove('modal-backup');

let checkinDeadline = 0;
let checkinTimerHandle = null;

function closeCheckinMinigame(){
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = null;
  checkinDeadline = 0;
  document.body.classList.remove('modal-checkin');
}

function openCheckinMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-checkin')) return;
  const challenge = getCheckinChallenge();
  if(!challenge) return;
  jEnd();
  $('checkinGuest').textContent = t('{guest}, {type}', {
    guest: challenge.guestName,
    type: t(GUEST_TYPES[challenge.guestType]?.name || 'Turista')
  });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room].st === 0) choices.push(room);
  }
  if(!choices.length) return;
  choices.sort((a, b) => a - b);
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  const displayedChoices = choices.includes(challenge.room)
    ? [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4)
    : choices.slice(0, 4);
  $('checkinChoices').innerHTML = '';
  displayedChoices.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerCheckin(room); closeCheckinMinigame(); return; }
      const success = doCheckinAnswer(room, 'ck_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeCheckinMinigame();
      if(success){
        fx(580, 830, t('🛎️ Výborný Check-in!'));
      }else{
        G.S.stats.checkinStreak = 0;
        fx(580, 830, t('🎯 Check-in dopadol menej presne'));
        save();
      }
    };
    $('checkinChoices').appendChild(button);
  });
  checkinDeadline = nowt() + 12000;
  $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: 12 });
  document.body.classList.add('modal-checkin');
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((checkinDeadline - nowt()) / 1000));
    $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.checkinStreak = 0;
      closeCheckinMinigame();
      save();
    }
  }, 250);
}
$('checkinClose').onclick = closeCheckinMinigame;

let luggageDeadline = 0;
let luggageTimerHandle = null;

function closeLuggageMinigame(){
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = null;
  luggageDeadline = 0;
  document.body.classList.remove('modal-luggage');
}

function openLuggageMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-luggage')) return;
  const challenge = getLuggageChallenge();
  if(!challenge) return;
  jEnd();
  $('luggageGuest').textContent = t('Kufor od hosťa: {guest}', { guest: challenge.guestName });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room] && G.rooms[room].st !== 0) choices.push(room);
  }
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  choices.sort((a, b) => a - b);
  const displayed = [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4);
  $('luggageChoices').innerHTML = '';
  displayed.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerLuggage(room); closeLuggageMinigame(); return; }
      const success = doLuggageAnswer(room, 'lg_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeLuggageMinigame();
      if(success){
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Batožina triedená!'));
      }else{
        G.S.stats.luggageStreak = 0;
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Nesprávna izba'));
        save();
      }
    };
    $('luggageChoices').appendChild(button);
  });
  luggageDeadline = nowt() + 10000;
  $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: 10 });
  document.body.classList.add('modal-luggage');
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((luggageDeadline - nowt()) / 1000));
    $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.luggageStreak = 0;
      closeLuggageMinigame();
      save();
    }
  }, 250);
}
$('luggageClose').onclick = closeLuggageMinigame;

$('bkExportBtn').onclick = () => {
  try{
    if(G && (role === 'solo' || role === 'host')) save();
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.12.0';
    const data = (G && (role === 'solo' || role === 'host'))
      ? { saveVersion: sVer, appVersion: aVer, S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }
      : readSaved(role === 'host', role === 'host' ? getActiveCoopSaveSlot() : getActiveSaveSlot());
    if(!data || !data.S){ setBkStatus('Zatiaľ nemáš žiadny uložený hotel!', false); return; }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    $('backupText').value = b64;
    if(navigator.clipboard) navigator.clipboard.writeText(b64).catch(() => {});
    setBkStatus('✅ Kód vygenerovaný a skopírovaný do schránky!');
  }catch(_){ setBkStatus('❌ Nepodarilo sa exportovať zálohu.', false); }
};

$('bkImportBtn').onclick = () => {
  if(role === 'guest'){ setBkStatus('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.', false); return; }
  const raw = $('backupText').value.trim();
  if(!raw){ setBkStatus('Vlož najprv kód zálohy do rámčeka!', false); return; }
  try{
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    const migrated = migrateSave(parsed);
    if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    const isCoop=role==='host';
    persistSaveData(isCoop?coopSaveSlotKey():saveSlotKey(), migrated, jsonStr);
    if(isCoop)refreshCoopSaveButton();else refreshSaveButton();
    if(G && (role === 'solo' || role === 'host')){ loadSavedDataIntoG(migrated); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

document.querySelectorAll('[data-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.saveSlot);
    if(!selectSaveSlot(slot))return;
    refreshSaveButton();
  };
});
document.querySelectorAll('[data-coop-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.coopSaveSlot);
    if(selectCoopSaveSlot(slot))refreshCoopSaveButton();
  };
});
if($('deleteSaveBtn'))$('deleteSaveBtn').onclick=()=>{
  if(!sv || !window.confirm(t('Vymazať uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:getActiveSaveSlot()+1})))return;
  if(deleteSaveSlot(getActiveSaveSlot(),false))setMsg(t('Sólo uloženie bolo vymazané.'));
};
if($('deleteCoopSaveBtn'))$('deleteCoopSaveBtn').onclick=()=>{
  const slot=getActiveCoopSaveSlot(),row=getCoopSaveSlotSummaries()[slot];
  if(!row.occupied || !window.confirm(t('Vymazať Co-op uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:slot+1})))return;
  if(deleteSaveSlot(slot,true))setMsg(t('Co-op uloženie bolo vymazané.'));
};
if($('continueCoopBtn'))$('continueCoopBtn').onclick=()=>startNet(true,{continueSaved:true});
if($('heatmapBtn'))$('heatmapBtn').onclick=()=>{
  heatmapEnabled=!heatmapEnabled;
  if(G&&G.S&&G.S.settings)G.S.settings.heatmap=heatmapEnabled;
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  save();
  if(typeof draw==='function')draw(0);
};
if($('postcardBtn'))$('postcardBtn').onclick=downloadPostcard;
if($('contrastBtn'))$('contrastBtn').onclick=()=>{
  const active=document.body.classList.toggle('high-contrast');
  if(G&&G.S&&G.S.settings)G.S.settings.highContrast=active;
  $('contrastBtn').setAttribute('aria-pressed',String(active));
  try{localStorage.setItem('hotel_tycoon_high_contrast',active?'1':'0');}catch(_){}
  save();
};
try{
  if(localStorage.getItem('hotel_tycoon_high_contrast')==='1'){
    document.body.classList.add('high-contrast');
    if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed','true');
  }
}catch(_){}

$('staffBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastStaffSig = ''; renderStaffModal(); document.body.classList.add('modal-staff'); };
$('staffClose').onclick = () => document.body.classList.remove('modal-staff');
$('finBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastFinSig = ''; renderFinanceModal(); document.body.classList.add('modal-finance'); };
$('finClose').onclick = () => document.body.classList.remove('modal-finance');
$('achBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderAchModal(); document.body.classList.add('modal-ach'); };
$('achClose').onclick = () => document.body.classList.remove('modal-ach');
$('worldBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); };
$('worldClose').onclick = () => document.body.classList.remove('modal-world');
{ const pcb = $('prestigeClose'); if(pcb) pcb.onclick = () => { document.body.classList.remove('modal-prestige'); lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); }; }
$('wardrobeBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWardrobeSig = ''; renderWardrobeModal(); document.body.classList.add('modal-wardrobe'); };
$('wardrobeClose').onclick = () => document.body.classList.remove('modal-wardrobe');
$('reviewsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
if($('hudRes')) $('hudRes').onclick = () => { if(!G || inMenu()) return; const wb = $('worldBtn'); if(wb) wb.click(); };
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  const sec = txt => { const d = document.createElement('div'); d.textContent = txt; d.className = 'upgrade-section'; list.appendChild(d); };
  const mkBtn = (id, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'upgrade-btn'; b.onclick = fn; list.appendChild(b); return b; };
  if(activeUpTab === 'hire'){
    sec(t('Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}', {
      built: curBuilt(), slots: staffExpansionSlots()
    }));
    sec(t('Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.', { money: Math.floor(G.S.money) }));
    for(const k in STAFF) mkBtn('h' + k, () => hire(k));
  }else if(activeUpTab === 'bots'){
    const stf = (G && G.S && G.S.staff) || {};
    let any = false;
    for(const k in STAFF){
      if(!(stf[k] > 0)) continue;
      any = true;
      sec(`${STAFF[k].icon} ${STAFF[k].name}${STAFF[k].max > 1 ? ' (×' + stf[k] + ')' : ''}`);
      for(const t in BOT_UP) mkBtn('b' + k + '_' + t, () => botUp(k, t));
    }
    lastBotSig = botSig();
    if(!any) sec('Zatiaľ nemáš nikoho. Najprv najmi zamestnanca v záložke ➕ Nábor AI.');
  }else{
    for(const k in UPS){
      if(UPS[k].tab !== 'player') continue;
      mkBtn('u' + k, () => buy(k));
    }
  }
}

let lastBotSig = '', lastPrSig = '', lastStaffSig = '', lastFinSig = '', lastDailyChallengeSig = '', lastChapterSig = '';
function botSig(){ const stf = (G && G.S && G.S.staff) || {}; return STAFF_KINDS.map(k => stf[k] > 0 ? 1 : 0).join(''); }

(function(){
  const u = $('up');
  u.innerHTML = `<div class="modal-title" style="text-align:center;margin-bottom:2px">🏢 Kancelária vylepšení</div>
    <div class="up-tabs"><button type="button" id="tabPlayer" class="up-tab active">🏃 Hráč</button><button type="button" id="tabHire" class="up-tab">➕ Nábor AI</button><button type="button" id="tabBots" class="up-tab">⬆️ Vylepšenia AI</button></div>
    <div id="upList"></div><button type="button" id="upClose">Zavrieť</button>`;
  const tabMap = { tabPlayer: 'player', tabHire: 'hire', tabBots: 'bots' };
  Object.keys(tabMap).forEach(id => {
    $(id).onclick = () => {
      activeUpTab = tabMap[id];
      Object.keys(tabMap).forEach(o => $(o).classList.toggle('active', o === id));
      renderUpgradesList();
    };
  });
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

function addStickyModalClose(container,targetId){
  if(!container || container.querySelector('.modal-sticky-close'))return;
  const button=document.createElement('button');
  button.type='button';
  button.className='modal-sticky-close';
  button.textContent='✕';
  button.setAttribute('aria-label',t('Zavrieť'));
  button.title=t('Zavrieť');
  button.onclick=()=>{const target=$(targetId);if(target)target.click();};
  container.prepend(button);
}

[
  ['#audioModal .modal-box','audioClose'],
  ['#confirmModal .modal-box','confNo'],
  ['#staffModal .modal-box','staffClose'],
  ['#financeModal .modal-box','finClose'],
  ['#achModal .modal-box','achClose'],
  ['#worldModal .modal-box','worldClose'],
  ['#prestigeModal .modal-box','prestigeClose'],
  ['#wardrobeModal .modal-box','wardrobeClose'],
  ['#reviewsModal .modal-box','reviewsClose'],
  ['#statsModal .modal-box','statsClose'],
  ['#checkinModal .modal-box','checkinClose'],
  ['#luggageModal .modal-box','luggageClose'],
  ['#changelogModal .modal-box','changelogClose'],
  ['#backupModal .modal-box','bkClose'],
  ['#up','upClose']
].forEach(([selector,target])=>addStickyModalClose(document.querySelector(selector),target));

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};
$('hqBtn').onclick = openHQPanel;

function closeMobileHudMenu(){
  document.body.classList.remove('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'false');
}

function openMobileHudMenu(){
  jEnd();
  document.body.classList.add('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'true');
}

if($('mobileHudMenuBtn')) $('mobileHudMenuBtn').onclick = () => {
  if(document.body.classList.contains('mobile-hud-open')) closeMobileHudMenu();
  else openMobileHudMenu();
};
if($('mobileHudMenuClose')) $('mobileHudMenuClose').onclick = closeMobileHudMenu;
document.querySelectorAll('[data-mobile-action]').forEach(button => {
  button.onclick = () => {
    const targetId = button.dataset.mobileAction;
    closeMobileHudMenu();
    const target = $(targetId);
    if(target) target.click();
  };
});

function closeDailyCalendar(){
  document.body.classList.remove('modal-daily-calendar');
  if($('dailyCalendarModal'))$('dailyCalendarModal').setAttribute('aria-hidden','true');
}

function renderDailyCalendar(selectedDay = ''){
  const data=typeof getDailyCalendarMonth==='function'?getDailyCalendarMonth():null;
  const grid=$('dailyCalendarGrid'),detail=$('dailyCalendarDetail');
  if(!data || !grid || !detail)return;
  const locale={sk:'sk-SK',en:'en-GB',cz:'cs-CZ',ru:'ru-RU'}[currentLang]||'sk-SK';
  const monthName=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'})
    .format(new Date(Date.UTC(data.year,data.month-1,1)));
  $('dailyCalendarMonth').textContent=monthName;
  const days=data.days.filter(Boolean);
  const claimed=days.filter(day=>day.status==='claimed').length;
  const complete=days.filter(day=>day.status==='complete').length;
  const missed=days.filter(day=>day.status==='missed').length;
  const unknown=days.filter(day=>day.status==='unknown').length;
  $('dailyCalendarSummary').textContent=t('Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}',{claimed,complete,missed,unknown});
  grid.innerHTML='';
  ['Po','Ut','St','Št','Pi','So','Ne'].forEach(key=>{
    const weekday=document.createElement('span');
    weekday.className='daily-calendar-weekday';
    weekday.textContent=t(key);
    grid.appendChild(weekday);
  });
  const statusKeys={claimed:'Odmena vyzdvihnutá',complete:'Hotové, odmena čaká',missed:'Nesplnené',today:'Dnes',future:'Ešte nezačalo',unknown:'Bez záznamu'};
  const icon={claimed:'✓',complete:'!',missed:'×',today:'•',future:'·',unknown:'?'};
  data.days.forEach(day=>{
    if(!day){
      const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.appendChild(blank);return;
    }
    const button=document.createElement('button');
    button.type='button';
    button.className=`daily-calendar-day ${day.status}`;
    button.textContent=`${day.number}\n${icon[day.status]}`;
    button.title=`${day.day} · ${t(statusKeys[day.status])}`;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(day.day===(selectedDay||data.current)));
    button.onclick=()=>renderDailyCalendar(day.day);
    grid.appendChild(button);
  });
  const selected=days.find(day=>day.day===(selectedDay||data.current))||days.find(day=>day.day===data.current);
  if(!selected)return;
  const challenge=selected.challenge;
  const currentStatus=t(statusKeys[selected.status]);
  detail.textContent=`${selected.day} · ${t(challenge.label)} — ${t('Postup: {current}/{target}',{current:challenge.progress||0,target:challenge.target})} · ${currentStatus}.`;
  const claim=$('dailyCalendarClaim');
  const canClaim=selected.day===data.current && selected.status==='complete' && !challenge.claimed;
  claim.style.display=canClaim?'block':'none';
  claim.textContent=t('🎁 VYZDVIHNI ${amount} + surovinu',{amount:Math.round(getScaledTaskReward(challenge.reward,18)*(1+0.15*sk('eco_events')))});
  claim.onclick=()=>{
    if(claimDailyChallenge())renderDailyCalendar(data.current);
    else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
  };
}

if($('dailyCalendarBtn'))$('dailyCalendarBtn').onclick=()=>{
  closeMobileHudMenu();
  jEnd();
  renderDailyCalendar();
  document.body.classList.add('modal-daily-calendar');
  $('dailyCalendarModal').setAttribute('aria-hidden','false');
};
if($('dailyCalendarClose'))$('dailyCalendarClose').onclick=closeDailyCalendar;
if($('dailyCalendarModal'))$('dailyCalendarModal').onclick=event=>{
  if(event.target===$('dailyCalendarModal'))closeDailyCalendar();
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('modal-daily-calendar'))closeDailyCalendar();
});

let lastTutorialSignature = '';
function renderTutorialPanel(active){
  if(typeof updateTutorial !== 'function') return;
  const state = updateTutorial();
  const visible = active && role !== 'guest' && curWorldId() === 0 && state && !state.skipped && state.step < TUTORIAL_STEPS.length;
  let panel = $('tutorialPanel');
  if(!visible){ if(panel) panel.hidden = true; return; }
  if(!panel){
    panel = document.createElement('aside'); panel.id = 'tutorialPanel'; panel.setAttribute('aria-label', t('Tutoriál'));
    document.body.appendChild(panel);
  }
  panel.hidden = false;
  const signature = `${state.step}|${currentLang}`;
  if(signature === lastTutorialSignature) return;
  lastTutorialSignature = signature;
  panel.innerHTML = '';
  const title = document.createElement('b');
  title.textContent = t('Tutoriál {step}/4', { step: state.step + 1 });
  const hint = document.createElement('p'); hint.textContent = t(TUTORIAL_STEPS[state.step].text);
  const action = document.createElement('button'); action.type = 'button'; action.id = 'tutorialAction';
  action.textContent = t(TUTORIAL_STEPS[state.step].action); action.onclick = tutorialAction;
  const skip = document.createElement('button'); skip.type = 'button'; skip.id = 'tutorialSkip';
  skip.textContent = t('Preskočiť tutoriál'); skip.onclick = () => { skipTutorial(); renderTutorialPanel(false); };
  panel.append(title, hint, action, skip);
}

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();
  renderTutorialPanel(activeGame);

  if(activeGame && typeof checkAchievements === 'function') checkAchievements();

  /* Kapitoly sveta HUD */
  const mStr = activeGame ? ('💵 $' + Math.floor(G.S.money).toLocaleString()) : '💵 $0';
  if(mStr !== lastHudMoney){
    lastHudMoney = mStr;
    const hudM = $('hudMoney');
    if(hudM) hudM.textContent = mStr;
  }
  /* Hodnotenie hotela a ikona aktuálneho sveta v HUD (predtým sa nikdy neaktualizovali a ostali na ⭐ 3.0 / 🏙️) */
  const rateStr = '⭐ ' + (activeGame && Number.isFinite(G.S.rate) ? G.S.rate.toFixed(1) : '3.0');
  if(rateStr !== lastHudRate){
    lastHudRate = rateStr;
    const hudR = $('hudRate');
    if(hudR) hudR.textContent = rateStr;
  }
  const worldDef = activeGame && typeof getWorld === 'function' ? getWorld() : null;
  const worldStr = worldDef ? worldDef.icon : '🏙️';
  if(worldStr !== lastHudWorld){
    lastHudWorld = worldStr;
    const hudW = $('hudWorld');
    if(hudW){ hudW.textContent = worldStr; hudW.title = worldDef ? t(worldDef.name) : ''; }
  }
  /* Špeciálna mena aktuálneho sveta (Kontakty, Slnečné body, Energia…) vedľa peňazí */
  const resDef = worldDef && worldDef.resource ? worldDef.resource : null;
  const resAmt = activeGame && resDef ? Math.floor(Number(getWorldState().resource) || 0) : 0;
  const resStr = (resDef ? resDef.icon : '🤝') + ' ' + resAmt.toLocaleString();
  if(resStr !== lastHudRes){
    lastHudRes = resStr;
    const hudRes = $('hudRes');
    if(hudRes){ hudRes.textContent = resStr; hudRes.title = resDef ? t(resDef.name) : ''; }
  }
  const curCh = activeGame && typeof getCurrentChapter === 'function' ? getCurrentChapter() : null;
  const chProg = activeGame && typeof getChapterObjectiveProgress === 'function' ? getChapterObjectiveProgress() : null;
  const chapterClaimed=!!(curCh && getWorldState().chapterClaimed && getWorldState().chapterClaimed[curCh.id]);
  const showChapter=!!(curCh && chProg && chProg.pct>0 && !chapterClaimed);
  let chBanner = $('chapterBanner');
  if(!chBanner && $('bannersStack')){
    chBanner = document.createElement('div');
    chBanner.id = 'chapterBanner';
    chBanner.setAttribute('role','status');
    chBanner.setAttribute('aria-live','polite');
    $('bannersStack').prepend(chBanner);
  }
  document.body.classList.toggle('has-chapter', showChapter);
  if(chBanner){
    if(showChapter){
      const chSig = `${curCh.id}|${chProg.pct}|${chProg.done}|${currentLang}`;
      if(chSig !== lastChapterSig){
        lastChapterSig = chSig;
        chBanner.innerHTML = '';
        const chLabel = document.createElement('span');
        chLabel.className='chapter-title';
        chLabel.textContent = t(chProg.done ? '🏆 Kapitola splnená: {name}' : '📜 Kapitola: {name} · {pct}%', {
          name: t(curCh.name), pct: chProg.pct
        });
        chBanner.appendChild(chLabel);
        const description=document.createElement('small');
        description.className='chapter-description';
        description.textContent=t(curCh.desc);
        chBanner.appendChild(description);
        const progress=document.createElement('div');
        progress.className='chapter-progress';
        progress.setAttribute('role','progressbar');
        progress.setAttribute('aria-valuemin','0');
        progress.setAttribute('aria-valuemax','100');
        progress.setAttribute('aria-valuenow',String(chProg.pct));
        const fill=document.createElement('span');
        fill.style.width=`${chProg.pct}%`;
        progress.appendChild(fill);
        chBanner.appendChild(progress);
        if(chProg.done){
          const clBtn = document.createElement('button');
          clBtn.type = 'button';
          clBtn.className = 'daily-challenge-claim';
          clBtn.textContent = t('🎁 VYZDVIHNI ODMENU');
          clBtn.onclick = () => {
            if(claimChapter()){lastChapterSig='';upUI();}
            else setMsg(t('Kapitolu sa nepodarilo prevziať. Skontroluj pripojenie a skús znova.'));
          };
          chBanner.appendChild(clBtn);
        }
      }
    }else if(lastChapterSig || chBanner.childNodes.length){
      lastChapterSig = '';
      chBanner.innerHTML = '';
    }
  }

  const challenge = activeGame && typeof getDailyChallenge === 'function' ? getDailyChallenge() : null;
  const dailyBanner = $('dailyChallengeBanner');
  const showDailyChallenge=!!(challenge && !challenge.claimed);
  document.body.classList.toggle('has-daily-challenge', showDailyChallenge);
  if(dailyBanner){
    if(showDailyChallenge){
      const signature = `${challenge.day}|${challenge.id}|${challenge.progress}|${challenge.claimed}|${role}|${currentLang}|${getScaledTaskReward(challenge.reward, 18)}|${sk('eco_events')}`;
      if(signature !== lastDailyChallengeSig){
        lastDailyChallengeSig = signature;
        dailyBanner.innerHTML = '';
        const label = document.createElement('span');
        label.textContent = t(challenge.claimed ? '✅ Denná výzva splnená' : '🌟 Denná výzva: {challenge} ({current}/{target})', {
          challenge: t(challenge.label), current: challenge.progress, target: challenge.target
        });
        dailyBanner.appendChild(label);
        if(challenge.modifier){
          const resource = WORLD_DEFS[challenge.rewardWorld || 0].resource;
          const info = document.createElement('small');
          info.textContent = t('{modifier} · Odmena: {amount} {resource}', {
            modifier: t(challenge.modifier.label), amount: challenge.resourceReward, resource: t(resource.name)
          });
          dailyBanner.appendChild(info);
        }
        if(challenge.progress >= challenge.target && !challenge.claimed){
          const claim = document.createElement('button');
          claim.type = 'button';
          claim.className = 'daily-challenge-claim';
          claim.textContent = t('🎁 VYZDVIHNI ${amount} + surovinu', {
            amount: Math.round(getScaledTaskReward(challenge.reward, 18) * (1 + 0.15 * sk('eco_events')))
          });
          claim.onclick = () => {
            if(claimDailyChallenge()){lastDailyChallengeSig='';upUI();}
            else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
          };
          dailyBanner.appendChild(claim);
        }
      }
    }else if(lastDailyChallengeSig || dailyBanner.childNodes.length){
      lastDailyChallengeSig = '';
      dailyBanner.innerHTML = '';
    }
  }

  const hasCoopTask = activeGame && net && connected() && G.S && G.S.coopTask;
  document.body.classList.toggle('has-coop-task', !!hasCoopTask);
  if(hasCoopTask){
    const ct = G.S.coopTask;
    const banner = $('coopTaskBanner');
    if(banner) banner.textContent = t('🤝 {task}: {current}/{target} (+${reward})', {
     task: t(ct.label), current: ct.cur, target: ct.target,
     reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(ct.reward, 15) : ct.reward
    });
  }

  const roleBtn = $('coopRoleBtn');
  if(roleBtn){
    const curR = (G.S && G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
    const defR = COOP_ROLES[curR] || COOP_ROLES.all;
    roleBtn.textContent = t(defR.label.split(' ')[0] + ' Rola');
    roleBtn.title = `${t(defR.label)} — ${t(defR.desc)}`;
  }

  const hasBoost = activeGame && G.boost && G.boost.rem > 0;
  document.body.classList.toggle('has-boost', !!hasBoost);
  if(hasBoost) $('boostHud').textContent = t('🧳 {boost} · {seconds}s', {
    boost: t(G.boost.type === 'speed' ? '⚡ 2x Rýchlosť' : '💰 2x Zárobok'), seconds: Math.ceil(G.boost.rem)
  });

  const hasBus = activeGame && G.bus && G.bus.active;
  document.body.classList.toggle('has-bus', !!hasBus);
  if(hasBus) $('bonus-banner').textContent = t('🚌 AUTOBUS TURISTOV ({served}/{total})', { served: G.bus.served, total: G.bus.total });

  const hasVip = activeGame && G.vip && G.vip.active;
  document.body.classList.toggle('has-vip', !!hasVip);
  if(hasVip) $('vipBanner').textContent = t('👑 VIP INŠPEKCIA · {seconds}s', { seconds: Math.max(0, Math.ceil(G.vip.rem)) });

  const hasRush = activeGame && G.rush && G.rush.active;
  document.body.classList.toggle('has-rush', !!hasRush);
  if(hasRush){
    const goals = G.rush.goals;
    if(goals){
      const stat = G.S.stats || makeDefaultStats();
      const guest = Math.min(goals.guests.target, Math.max(0, (stat.guests || 0) - goals.guests.base));
      const clean = Math.min(goals.cleaned.target, Math.max(0, (stat.cleaned || 0) - goals.cleaned.base));
      const bags = Math.min(goals.bags.target, Math.max(0, (stat.bags || 0) - goals.bags.base));
      $('rushBanner').textContent = t('🔥 RUSH · {seconds}s · {guests}/4 hostia · {clean}/3 uprat · {bags}/2 kufre', {
        seconds: Math.max(0, Math.ceil(G.rush.rem)),
        guests: guest,
        clean,
        bags
      });
    }else{
      $('rushBanner').textContent = t('🔥 RUSH HOUR · {seconds}s', { seconds: Math.max(0, Math.ceil(G.rush.rem)) });
    }
  }

  const hasFever = activeGame && G.fever && G.fever.rem > 0;
  document.body.classList.toggle('has-fever', !!hasFever);
  if(hasFever) $('feverBanner').textContent = t('⚡ CO-OP FEVER (2x ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.fever.rem)) });

  const hasParty = activeGame && G.party && G.party.active;
  document.body.classList.toggle('has-party', !!hasParty);
  if(hasParty) $('partyBanner').textContent = t('🎉 VIP PÁRTY (+50% ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.party.rem)) });

  const hasHyg = activeGame && G.hygiene && G.hygiene.active;
  document.body.classList.toggle('has-hygiene', !!hasHyg);
  if(hasHyg){
    const streak = G.hygiene.streak || 0;
    $('hygieneBanner').textContent = t('🧼 HYGIENICKÁ KONTROLA ZA {seconds}s!{streak}', {
      seconds: Math.max(0, Math.ceil(G.hygiene.rem)),
      streak: streak > 0 ? t(' · Séria: {count}×', { count: streak }) : ''
    });
  }

  const evTxt = (activeGame && typeof getEventBannerText === 'function') ? getEventBannerText() : '';
  document.body.classList.toggle('has-event', !!evTxt);
  if(evTxt && $('eventBanner')) $('eventBanner').textContent = evTxt;

  const me = G.p[myId];
  const invN = me ? (me.st || 0) + (me.towels || 0) + (me.food || 0) + (me.trash || 0) : 0;
  const invBtn = $('clearInvBtn');
  if(invBtn){
    invBtn.style.display = (activeGame && invN > 0) ? 'flex' : 'none';
    const lbl = '🗑️' + invN; if(invBtn.textContent !== lbl) invBtn.textContent = lbl;
  }
  const hasAlert = activeGame && me && me.warn && me.warnT > 0;
  document.body.classList.toggle('has-alert', !!hasAlert);
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + t(me.warn);

  if(activeGame && document.body.classList.contains('modal-staff')){
    const m0 = G.npc && G.npc[0] ? Math.round(getStaffMeta(G.npc[0].k, G.npc[0].i || 0).energy / 5) : 0;
    const activitySig = (G.npc || []).map(n => `${n.k}${n.i || 0}:${n.navKey || ''}:${n.actIcon || ''}`).join('|');
    const sSig = `${botSig()}|${G.npc.length}|${m0}|${JSON.stringify(G.S.staffCfg)}|${activitySig}`;
    if(sSig !== lastStaffSig){ lastStaffSig = sSig; renderStaffModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-finance') && activeFinTab === 'over'){
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { totalIn: 0, totalOut: 0, occPct: 0 };
    const fSig = `${tot.totalIn}|${tot.totalOut}|${tot.occPct}|${JSON.stringify(G.S.eco.income)}|${JSON.stringify(G.S.eco.expense)}`;
    if(fSig !== lastFinSig){ lastFinSig = fSig; renderFinanceModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money / 50)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}|${G.S.pr.pts}|${G.S.pr.count}|${getWorldState().chapterIndex}`;
    if(wSig !== lastWorldSig){ lastWorldSig = wSig; renderWorldModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-prestige')){
    const pSig = G.S.pr.pts + '|' + JSON.stringify(G.S.pr.skills);
    if(pSig !== lastPrSig){ lastPrSig = pSig; renderPrestigeModal(); }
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
  const REQ_TXT = { rest: 'Reštauráciu', cinema: 'Kino', skybar: 'Sky Lounge Bar', heli: 'Heliport', aquapark: 'Aquapark' };
  if(activeUpTab === 'bots' && lastBotSig !== botSig()) renderUpgradesList();
  if(activeUpTab === 'hire') for(const k in STAFF){
    const b = $('h' + k); if(!b) continue;
    const d = STAFF[k], have = (G.S.staff && G.S.staff[k]) || 0;
    const locked = d.reqT && !hasT(d.reqT);
    const mx = staffMax(k);
    b.disabled = locked || have >= mx || G.S.money < hireCost(k);
    b.textContent = locked
      ? `${d.icon} ${t(d.name)} (${t('Postav')} ${t(REQ_TXT[d.reqT] || d.reqT)})`
      : `${d.icon} ${t('Najať')}: ${t(d.name)} [${have}/${mx}] ` + (have >= mx ? 'MAX' : '$' + hireCost(k));
  }
  if(activeUpTab === 'bots') for(const k in STAFF){
    if(!((G.S.staff && G.S.staff[k]) > 0)) continue;
    for(const upKey in BOT_UP){
      const b = $('b' + k + '_' + upKey); if(!b) continue;
      const l = (G.S.bu && G.S.bu[k] && G.S.bu[k][upKey]) || 0, def = BOT_UP[upKey];
      const nm = upKey === 'cap' ? STAFF[k].capName : def.name, ic = upKey === 'cap' ? STAFF[k].capIcon : def.icon;
      b.disabled = l >= def.max || G.S.money < botUpCost(k, upKey);
      b.textContent = `${ic} ${t(nm)} [${l}/${def.max}] ` + (l >= def.max ? 'MAX' : '$' + botUpCost(k, upKey));
    }
  }
  if(activeUpTab === 'player') for(const k in UPS){
    if(UPS[k].tab !== 'player') continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    b.disabled = l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = `${UPS[k].icon} ${t(UPS[k].name)} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
  }
}

window.addEventListener('keydown', e => {
  if(e.defaultPrevented)return;
  if(e.code==='Escape'){
    if(document.body.classList.contains('photo-mode'))document.body.classList.remove('photo-mode');
    else if(document.body.classList.contains('mobile-hud-open'))closeMobileHudMenu();
    else if(document.body.classList.contains('up-open'))$('upClose').click();
    return;
  }
  if(inMenu() || isModalOpen() || (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))) return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault(); if(keysDown) keysDown.add(e.code); applyKeysToJv();
    return;
  }
  if(e.repeat)return;
  const action=Object.keys(shortcutBindings).find(key=>shortcutBindings[key]===e.code);
  if(action){e.preventDefault();$(action).click();}
});
window.addEventListener('keyup', e => { if(keysDown && keysDown.delete(e.code)) applyKeysToJv(); });

document.addEventListener('keydown',e=>{
  if(document.querySelectorAll('dialog[open]').length)return;
  const modal=Array.from(document.querySelectorAll('.modal-bg,#hqPanel,#up')).find(el=>getComputedStyle(el).display!=='none'&&el.getClientRects().length);
  if(!modal)return;
  if(e.key==='Escape'){
    const close=modal.querySelector('button[id$="Close"],button[id$="close"]')||modal.querySelector('#confNo');
    if(close)close.click();
    return;
  }
  if(e.key==='Tab'){
    const focusable=Array.from(modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')).filter(el=>el.getClientRects().length);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
});

function ensureButtonAccessible(button){
  if(button.hasAttribute('aria-label'))return;
  const label=button.getAttribute('title')||button.getAttribute('data-i18n')||button.textContent.trim();
  if(label){button.setAttribute('aria-label',label.replace(/\s+/g,' ').slice(0,120));button.dataset.generatedAriaLabel='true';}
}
document.querySelectorAll('button').forEach(ensureButtonAccessible);
document.addEventListener('click',event=>{
  if(event.target.closest&&event.target.closest('button')&&typeof sfx.click==='function')sfx.click();
});
if(typeof MutationObserver!=='undefined'){
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType!==1)return;
    if(node.matches&&node.matches('button'))ensureButtonAccessible(node);
    if(node.querySelectorAll)node.querySelectorAll('button').forEach(ensureButtonAccessible);
  }))).observe(document.body,{childList:true,subtree:true});
}

const DEFAULT_SHORTCUTS={heatmapBtn:'KeyH',postcardBtn:'KeyP',contrastBtn:'KeyC',mobileHudMenuBtn:'KeyM'};
let shortcutBindings={...DEFAULT_SHORTCUTS};
try{
  const stored=JSON.parse(localStorage.getItem('hotel_tycoon_shortcuts')||'{}');
  const used=new Set();
  for(const action of Object.keys(DEFAULT_SHORTCUTS)){
    const code=stored[action]||DEFAULT_SHORTCUTS[action];
    if(/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(code)&&!used.has(code)){
      shortcutBindings[action]=code;used.add(code);
    }
  }
}catch(_){}

function openShortcutSettings(){
  closeMobileHudMenu();
  let dialog=$('shortcutDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='shortcutDialog';
    document.body.appendChild(dialog);
  }
  dialog.innerHTML='';
  const heading=document.createElement('h2');heading.textContent=t('Klávesové skratky');dialog.appendChild(heading);
  const names={heatmapBtn:'Heatmapa',postcardBtn:'Stiahnuť pohľadnicu',contrastBtn:'Vysoký kontrast',mobileHudMenuBtn:'Menu'};
  Object.entries(shortcutBindings).forEach(([action,code])=>{
    const label=document.createElement('label');label.textContent=t(names[action])+' ';
    const input=document.createElement('input');input.value=code;input.readOnly=true;
    input.setAttribute('aria-label',t(names[action]));input.dataset.shortcutAction=action;
    input.onkeydown=e=>{
      if(e.key==='Tab'||e.key==='Escape')return;
      e.preventDefault();e.stopPropagation();
      if(!/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(e.code))return;
      if(Object.entries(shortcutBindings).some(([other,value])=>other!==action&&value===e.code))return;
      shortcutBindings[action]=e.code;input.value=e.code;
      try{localStorage.setItem('hotel_tycoon_shortcuts',JSON.stringify(shortcutBindings));}catch(_){}
    };
    label.appendChild(input);dialog.appendChild(label);
  });
  const help=document.createElement('p');help.textContent=t('Vyber pole a stlač kláves. Pohyb a Escape sú rezervované.');dialog.appendChild(help);
  const close=document.createElement('button');close.textContent=t('Zavrieť');close.onclick=()=>dialog.close();dialog.appendChild(close);
  dialog.addEventListener('close', () => requestAnimationFrame(() => cv.focus()), { once: true });
  dialog.showModal();
}
if($('shortcutsBtn'))$('shortcutsBtn').onclick=openShortcutSettings;

cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;
  if(!REDUCED_MOTION&&juiceBursts.length<12){
    const rect=cv.getBoundingClientRect();
    const px=camX+(e.clientX-rect.left-W/2)/camZoom,py=camY+(e.clientY-rect.top-H/2)/camZoom;
    const building=done().find(b=>Math.abs(px-b[3])<=b[5]/2&&Math.abs(py-b[4])<=b[6]/2);
    juiceBursts.push({x:building?building[3]:px,y:building?building[4]:py,w:building?building[5]:0,h:building?building[6]:0,t:0,life:.35,scale:.35});
    spawnSparks(px,py,building?7:4,'star');
  }
  if(joy && !e.isPrimary) return;

  if(typeof initAudio === 'function') initAudio();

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
window.addEventListener('blur', () => { if(keysDown) keysDown.clear(); jEnd(); });
document.addEventListener('mouseleave', () => { if(!joy) jEnd(); });
document.addEventListener('touchstart', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if(e.target === cv) e.preventDefault(); }, { passive: false });
['gesturestart', 'contextmenu'].forEach(n => document.addEventListener(n, e => e.preventDefault()));

$('bh').onclick = () => startNet(true,{continueSaved:false});
$('bj').onclick = () => startNet(false);
$('rc').onclick = () => { if(role === 'guest'){ autoRetry = true; coopRetryCount = 0; gConnect(); } };
$('bd').onclick = () => {
  save(); closeNet(); role = 'solo'; net = null; myId = 0; code = '';
  setMsg('Co-op bol ukončený'); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  updateTopBarsVisibility();
};

function begin(old){
  closeNet();
  if(typeof tutorialCameraFocus !== 'undefined') tutorialCameraFocus = null;
  role = 'solo'; net = null; myId = 0; code = ''; userPausedInMenu = false;
  setMsg(''); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  if(typeof clearClaimedIds === 'function') clearClaimedIds(); else claimedActionIds.clear();
  clearVisualCache(); chatBubbles = []; mapPins = [];
  G = fresh();
  normalizePR7State(G.S);
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  if($('heatmapBtn'))$('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  if(old && sv){
    loadSavedDataIntoG(sv);
  }else{
    try{
      localStorage.removeItem(saveSlotKey());
      localStorage.removeItem(saveSlotKey()+'_auto');
      if(getActiveSaveSlot()===0){
        localStorage.removeItem('mph_ult_1160');
        localStorage.setItem(LEGACY_SOLO_MIGRATED_KEY,'1');
      }
    }catch(_){}
    try{G.S.settings.highContrast=localStorage.getItem('hotel_tycoon_high_contrast')==='1';}catch(_){}
    refreshSaveButton();
  }
  const curW = curWorldId();
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  $('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  syncWorldLayoutGlobals(curW);
  if(typeof clearNavCache === 'function') clearNavCache();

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
  if(document.hidden){ save(); if(keysDown) keysDown.clear(); jEnd(); closeEmoteBar(); releaseWakeLock(); }
  else {
    requestWakeLock();
    if(!mute && typeof initAudio === 'function') initAudio();
  }
}); + tot.totalOut, lbl: t('📉 Celkové výdavky'), col: '#f87171' },
    { val: '
    { val: tot.occPct + ' %', lbl: t('🛏️ Obsadenosť izieb'), col: '#7dd3fc' }
  ];
  cards.forEach(c => {
    const d = document.createElement('div'); d.className = 'stat-card';
    d.innerHTML = `<div class="stat-val" style="color:${c.col}">${c.val}</div><div class="stat-lbl">${c.lbl}</div>`;
    grid.appendChild(d);
  });
  body.appendChild(grid);

  const inCard = document.createElement('div'); inCard.className = 'fin-card';
  inCard.innerHTML = `<div class="item-name" style="color:#4ade80">${t('📈 Príjmy podľa služieb')}</div>`;
  const incLabels = [
    ['rooms', '🛏️ Ubytovanie'], ['rest', '🍽️ Reštaurácia'], ['wellness', '🧖 Wellness & Bazén'],
    ['gym', '💪 Fitness'], ['cinema', '🎬 Kino'], ['casino', '🎰 Kasíno'],
    ['skybar', '🍹 Sky Bar'], ['heli', '🚁 Heliport'], ['east', '🏰 Východné krídlo'],
    ['tips', '🫙 Prepitné & Kufre'], ['recycle', '♻️ Recyklácia'], ['events', '🎉 Špeciálne udalosti']
  ];
  const topIncome = incLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.income[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topIncome && topIncome.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('🏆 Najvyšší príjem: {category} · ${amount}', { category: t(topIncome.lbl), amount: topIncome.value });
    inCard.appendChild(top);
  }
  incLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.income[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalIn > 0 ? Math.min(100, Math.max(0, v / tot.totalIn * 100)) : 0}%;background:#22c55e"></div>`;
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    r.appendChild(share);
    inCard.appendChild(r);
  });
  body.appendChild(inCard);

  const outCard = document.createElement('div'); outCard.className = 'fin-card';
  outCard.innerHTML = `<div class="item-name" style="color:#f87171">${t('📉 Prevádzkové výdavky')}</div>`;
  const expLabels = [
    ['wages', '👥 Mzdy zamestnancov'], ['power', '⚡ Elektrina'], ['water', '🚰 Voda'],
    ['food', '🍲 Jedlo & kuchyňa'], ['linen', '🧺 Uteráky & bielizeň'],
    ['cleaning', '🧹 Čistiace prostriedky'], ['repairs', '🔧 Opravy porúch'], ['maint', '🛠️ Údržba hotela'],
    ['thief', t('🚨 Krádeže zlodejov')]
  ];
  const topExpense = expLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.expense[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topExpense && topExpense.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('📌 Najvyšší výdavok: {category} · ${amount}', { category: t(topExpense.lbl), amount: topExpense.value });
    outCard.appendChild(top);
  }
  expLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.expense[k] || 0);
    if(k === 'thief' && v <= 0) return;
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalOut > 0 ? Math.min(100, Math.max(0, v / tot.totalOut * 100)) : 0}%;background:#ef4444"></div>`;
    r.appendChild(share);
    outCard.appendChild(r);
  });
  body.appendChild(outCard);
}

$('finTabOver').onclick = () => {
  activeFinTab = 'over';
  $('finTabOver').classList.add('active'); $('finTabPrice').classList.remove('active');
  renderFinanceModal();
};
$('finTabPrice').onclick = () => {
  activeFinTab = 'price';
  $('finTabPrice').classList.add('active'); $('finTabOver').classList.remove('active');
  renderFinanceModal();
};

/* ===== ÚSPECHY & FARBY HOTELA ===== */
let activeAchTab = 'list';
function renderAchModal(){
  if(!G) return;
  const body = $('achBody'); if(!body) return;
  body.innerHTML = '';

  if(activeAchTab === 'theme'){
    const curTheme = (G.S && G.S.theme) || 'default';
    HOTEL_THEMES.forEach(th => {
      const owned = !th.reqAch || (G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[th.reqAch]);
      const active = curTheme === th.id;
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${th.icon} ${t(th.name)}</div><div class="item-desc">${t(th.desc)}</div>`;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'gold');
      if(active){ btn.textContent = t('Aktívna'); btn.disabled = true; }
      else if(owned){ btn.textContent = t('Nastaviť'); btn.onclick = () => equipTheme(th.id); }
      else{ btn.textContent = t('🔒 Zamknuté'); btn.disabled = true; }
      row.appendChild(info); row.appendChild(btn); body.appendChild(row);
    });
    return;
  }

  const ach = (G.S && G.S.achievements) || makeDefaultAchievements();
  ACHIEVEMENTS.forEach(ac => {
    const unlocked = !!(ach.unlocked && ach.unlocked[ac.id]);
    const claimed = !!(ach.claimed && ach.claimed[ac.id]);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    info.innerHTML = `<div class="item-name">${ac.icon} ${t(ac.name)} ${claimed ? '✅' : unlocked ? '⭐' : '🔒'}</div>` +
      `<div class="item-desc">${t(ac.desc)}<br><b style="color:#86efac">${t('Odmena')}: +$${ac.cash} &amp; +${ac.pts} ${t('Prestige b.')}</b></div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (claimed ? 's' : unlocked ? 'gold' : 's');
    if(claimed){ btn.textContent = t('Prevzaté'); btn.disabled = true; }
    else if(unlocked){ btn.textContent = t('🎁 Prevziať'); btn.onclick = () => claimAchievement(ac.id); }
    else{ btn.textContent = t('Nedokončené'); btn.disabled = true; }
    row.appendChild(info); row.appendChild(btn); body.appendChild(row);
  });
}

$('achTabList').onclick = () => {
  activeAchTab = 'list';
  $('achTabList').classList.add('active'); $('achTabTheme').classList.remove('active');
  renderAchModal();
};
$('achTabTheme').onclick = () => {
  activeAchTab = 'theme';
  $('achTabTheme').classList.add('active'); $('achTabList').classList.remove('active');
  renderAchModal();
};

let prConfirmUntil = 0;
function renderWorldModal(){
  if(!G) return;
  const box = $('worldList'); box.innerHTML = '';
  const pr0 = G.S.pr, ready = prestigeReady(), maxB = bl().length, wId = curWorldId();
  const nextId = Math.min(wId + 1, WORLDS.length - 1), nextName = WORLDS[nextId].name;
  const gain = prestigeGain();
  const runEarned = Math.max(0, ((G.S.stats && G.S.stats.earned) || 0) - (pr0.runStart || 0));
  const nextPtGoal = 8000;
  const progPct = cl(Math.round((runEarned % nextPtGoal) / nextPtGoal * 100), 0, 100);

  const pbox = document.createElement('div'); pbox.className = 'item-row'; pbox.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;border:2px solid #a855f7';
  const pinfo = document.createElement('div'); pinfo.className = 'item-info';
  pinfo.innerHTML = `<div class="item-name">${t('🌟 Prestige · body: {points} (celkovo {total}, ×{count})', { points: pr0.pts, total: pr0.total, count: pr0.count })}</div>` +
    `<div class="item-desc">${ready
      ? t('Hotel je dokončený! Prestige ti dá <b>+{gain} bodov</b>. Resetuje peniaze, stavby, izby a AI tejto mapy a posunie ťa na: {next}. Zostane oblečenie, štatistiky a strom schopností.', { gain, next: wId === nextId ? t('rovnakú mapu (poslednú)') : t(nextName) })
      : t('Dostupný po postavení všetkého na tejto mape ({built}/{total}). Progres k ďalšiemu Prestige bodu: {progress}%', { built: curBuilt(), total: maxB, progress: progPct })}</div>` +
    (!ready ? `<div class="mini-bar" style="margin-top:6px"><div class="mini-bar-fill" style="width:${progPct}%;background:#a855f7"></div></div>` : '');

  const pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'item-act gold';
  const confirming = Date.now() < prConfirmUntil;
  pbtn.textContent = role === 'guest'
    ? t('Iba hostiteľ môže spustiť Prestige.')
    : ready ? (confirming ? t('❗ Naozaj? Ťukni znova') : t('🌟 Prestige (+{gain})', { gain })) : t('🔒 Prestige (nedokončené)');
  pbtn.disabled = !ready || role === 'guest';
  pbtn.onclick = () => {
    if(role === 'guest') return;
    if(Date.now() < prConfirmUntil){ prConfirmUntil = 0; prestige(); }
    else { prConfirmUntil = Date.now() + 4000; renderWorldModal(); setTimeout(() => { if(Date.now() >= prConfirmUntil && document.body.classList.contains('modal-world')) renderWorldModal(); }, 4100); }
  };
  const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'item-act s';
  tbtn.textContent = t('🌳 Strom schopností ({points} b.)', { points: pr0.pts });
  tbtn.onclick = () => { document.body.classList.remove('modal-world'); renderPrestigeModal(); document.body.classList.add('modal-prestige'); };
  pbox.appendChild(pinfo); pbox.appendChild(pbtn); pbox.appendChild(tbtn); box.appendChild(pbox);

  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const mB = (WORLD_BUILDS[w.id] || []).length, bankAmt = Math.floor(ws.bank || 0);
    const resDef = w.resource || { name: 'Zásoby', icon: '📦' };
    const resAmt = Math.floor(ws.resource || 0);

    /* Aktuálna kapitola sveta */
    const curCh = (w.chapters && w.chapters[ws.chapterIndex || 0]) || null;
    const chProg = (active && typeof getChapterObjectiveProgress === 'function') ? getChapterObjectiveProgress(w.id) : null;

    const row = document.createElement('div'); row.className = 'item-row'; row.style.flexDirection = 'column'; row.style.alignItems = 'stretch';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · ${t('Stavby')}: ${ws.built}/${mB} · ${resDef.icon} ${resAmt}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    let chHtml = '';
    if(unlocked && curCh){
      chHtml = `<div style="font-size:11.5px;color:#fde047;margin-top:4px">📜 ${t('Kapitola')}: <b>${t(curCh.name)}</b> (${t(curCh.desc)})</div>`;
    }

    info.innerHTML = `<div class="item-name">${w.icon} ${t(w.name)} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${t(w.desc)}</div>${chHtml}`;

    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;justify-content:flex-end';

    if(active && chProg && chProg.done){
      const chBtn = document.createElement('button'); chBtn.type = 'button';
      chBtn.className = 'item-act gold';
      chBtn.textContent = t('🎁 Prevziať kapitolu');
      chBtn.onclick = () => { claimChapter(w.id); renderWorldModal(); };
      btnRow.appendChild(chBtn);
    }

    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = t('Aktívny'); btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? t('Prejsť ({amount})', { amount: '$' + bankAmt }) : t('Prepnúť');
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = t('🔒 Prestige'); btn.disabled = true;
    }
    btnRow.appendChild(btn);
    row.appendChild(info); row.appendChild(btnRow); box.appendChild(row);
  });
}

function renderPrestigeModal(){
  if(!G) return;
  const box = $('prestigeList'); if(!box) return;
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'item-name'; head.style.cssText = 'font-size:16px;margin-bottom:6px';
  head.textContent = t('🌟 Body na minutie: {points}', { points: G.S.pr.pts });
  box.appendChild(head);
  Object.keys(PRESTIGE_BRANCHES).forEach(bid => {
    const br = PRESTIGE_BRANCHES[bid];
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === bid && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    const branchTitle = document.createElement('div'); branchTitle.className = 'item-name'; branchTitle.style.cssText = 'margin:10px 0 4px;font-size:14px;opacity:.9';
    branchTitle.textContent = `${br.icon} ${t(br.name)} · ${t('úrovne')}: ${sum}`;
    box.appendChild(branchTitle);
    PRESTIGE_SKILLS.filter(o => o.branch === bid).forEach(sd => {
      const lvl = sk(sd.id), av = skillAvailable(sd);
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${sd.icon} ${t(sd.name)}${sd.capstone ? ' ⭐' : ''} [${lvl}/${sd.max}]</div><div class="item-desc">${t(sd.desc)}${(!av.ok && av.why && av.why !== 'MAX' && av.why !== 'Málo bodov') ? '<br>🔒 ' + t(av.why) : ''}</div>`;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'item-act g';
      btn.textContent = lvl >= sd.max ? 'MAX' : `${sd.cost[lvl]} b.`;
      btn.disabled = !av.ok;
      btn.onclick = () => skill(sd.id);
      row.appendChild(info); row.appendChild(btn); box.appendChild(row);
    });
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
    info.innerHTML = `<div class="item-name">${o.icon} ${t(o.name)}</div><div class="item-desc">${t(o.desc)}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'p');
    if(active){ btn.textContent = t('Oblečené'); btn.disabled = true; }
    else if(owned){
      btn.textContent = t('Obliecť');
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'stars'){
      btn.textContent = `⭐ ${o.cost.toFixed(1)}`; btn.disabled = G.S.rate < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'ach'){
      const achDone = G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[o.cost];
      btn.textContent = achDone ? t('Prevziať') : t('🔒 Úspech'); btn.disabled = !achDone;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else{
      btn.textContent = t('Kúpiť {amount}', { amount: '$' + o.cost }); btn.disabled = G.S.money < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderReviewsModal(){
  if(!G) return;
  const r = G.S.rate;
  const trend = typeof getRatingTrend === 'function' ? getRatingTrend() : { label: 'stabilné', change: 0 };
  const trendIcon = trend.label === 'rastúce' ? '📈' : trend.label === 'klesajúce' ? '📉' : '➡️';
  const perks = [];
  if(r >= 4.2) perks.push('🦸 Odomknutý oblek Superhrdina');
  if(r >= 4.5) perks.push('💎 +25 % VIP príjem & Sprepitné v pohári');
  if(r >= 4.7) perks.push('👑 Odomknutý Zlatý VIP oblek');
  if(r >= 4.8) perks.push('🏆 Zlatá socha v lobby!');
  const retList = Array.isArray(G.S.returning) ? G.S.returning : [];
  let satLine = '';
  if(Array.isArray(G.gs) && G.gs.length && typeof getGuestSatAvg === 'function'){
    const avgSat = Math.round(G.gs.reduce((a, g) => a + getGuestSatAvg(g), 0) / G.gs.length);
    satLine = t(' · 😊 Spokojnosť hostí: {average}%', { average: avgSat });
  }
  $('reviewsSummary').textContent = t('Aktuálne hodnotenie: ⭐ {rating} / 5.00{sat} · 🔄 Stáli hostia: {returning}{perks}', {
    rating: r.toFixed(2), sat: satLine, returning: retList.length,
    perks: perks.length ? ' · ' + perks.map(perk => t(perk)).join(' | ') : t(' (Dosiahni ⭐ 4.2 pre prestížne obleky!)')
  });

  const list = $('reviewsList'); list.innerHTML = '';
  const trendCard = document.createElement('div'); trendCard.className = 'review-card';
  trendCard.style.borderColor = trend.label === 'klesajúce' ? '#fb7185' : trend.label === 'rastúce' ? '#4ade80' : '#38bdf8';
  trendCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${trendIcon} ${t('Trend hodnotenia')}</div><div style="color:#e2e8f0">${t(trend.label)} · ${Math.abs(trend.change)} ${t('bodov spokojnosti')}</div>`;
  list.appendChild(trendCard);
  if(retList.length > 0){
    const retCard = document.createElement('div'); retCard.className = 'review-card';
    retCard.style.borderColor = '#38bdf8';
    const preview = retList.slice(0, 4).map(rt => {
      const def = (typeof GUEST_TYPES !== 'undefined' && GUEST_TYPES[rt.type]) ? GUEST_TYPES[rt.type] : { icon: '👤' };
      return `${def.icon} ${rt.name} (${rt.visits || 1}×)`;
    }).join(', ');
    retCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${t('🔄 Vracajúci sa stáli hostia ({count})', { count: retList.length })}</div><div style="color:#cbd5e1">${preview}${retList.length > 4 ? '…' : ''}</div>`;
    list.appendChild(retCard);
  }
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    const reviewNameVars = Object.fromEntries(Object.entries(rv.nameVars || {}).map(([key, value]) => [key, t(value)]));
    const reviewName = rv.nameKey ? t(rv.nameKey, reviewNameVars) : rv.name;
    const reviewVars = Object.fromEntries(Object.entries(rv.textVars || {}).map(([key, value]) => [key, t(value)]));
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${reviewName}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${t(rv.textKey || rv.text, reviewVars)}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const retCount = Array.isArray(G.S.returning) ? G.S.returning.length : 0;
  const items = [
    { val: st.guests || 0, lbl: t('🛎️ Ubytovaní hostia') },
    { val: '$' + Math.floor(st.earned || 0), lbl: t('💵 Celkový zárobok') },
    { val: st.cleaned || 0, lbl: t('🧹 Upratané miestnosti') },
    { val: st.recycled || 0, lbl: t('♻️ Zrecyklovaný odpad') },
    { val: st.bags || 0, lbl: t('🧳 Doručené kufre') },
    { val: st.thieves || 0, lbl: t('🚨 Chytení zlodeji') },
    { val: st.coopTasks || 0, lbl: t('🤝 Dokončené Co-op úlohy') },
    { val: retCount, lbl: t('🔄 Stáli hostia') }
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
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>🚀 ${clItem.ver}</span><span style="color:#94a3b8;font-size:11.5px">${clItem.date}</span></div><div style="color:#e2e8f0">${t(clItem.notes)}</div>`;
    list.appendChild(card);
  });
}

function setBkStatus(txt, ok = true){
  const el = $('bkStatus');
  el.textContent = t(txt);
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.style.display = txt ? 'block' : 'none';
}

function renderAutoBackupList(){
  const list = $('autoBackupList');
  if(!list) return;
  list.innerHTML = '';
  if(role === 'guest'){
    list.textContent = t('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.');
    return;
  }
  const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
  const backups = readAutoBackups(key);
  if(!backups.length){
    list.textContent = t('Automatické zálohy sa zobrazia po prvom uložení.');
    return;
  }
  backups.forEach(backup => {
    const row = document.createElement('div');
    row.className = 'auto-backup-row';
    const date = new Date(backup.savedAt).toLocaleString();
    const label = document.createElement('span');
    label.textContent = t('Záloha z {date}', { date });
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'btn-amber';
    restore.textContent = t('Obnoviť');
    restore.onclick = () => {
      if(!window.confirm(t('Obnoviť tento uložený postup zo zálohy?'))) return;
      const currentIndex = readAutoBackups(key).findIndex(item => item.savedAt === backup.savedAt);
      if(currentIndex >= 0 && restoreAutoBackup(currentIndex)){
        setBkStatus('✅ Záloha obnovená.');
        renderAutoBackupList();
      }else{
        setBkStatus('❌ Záloha sa nedá obnoviť.', false);
      }
    };
    row.append(label, restore);
    list.appendChild(row);
  });
}

$('bbk').onclick = () => {
  setBkStatus('');
  $('backupText').value = '';
  renderAutoBackupList();
  document.body.classList.add('modal-backup');
};
$('bkClose').onclick = () => document.body.classList.remove('modal-backup');

let checkinDeadline = 0;
let checkinTimerHandle = null;

function closeCheckinMinigame(){
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = null;
  checkinDeadline = 0;
  document.body.classList.remove('modal-checkin');
}

function openCheckinMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-checkin')) return;
  const challenge = getCheckinChallenge();
  if(!challenge) return;
  jEnd();
  $('checkinGuest').textContent = t('{guest}, {type}', {
    guest: challenge.guestName,
    type: t(GUEST_TYPES[challenge.guestType]?.name || 'Turista')
  });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room].st === 0) choices.push(room);
  }
  if(!choices.length) return;
  choices.sort((a, b) => a - b);
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  const displayedChoices = choices.includes(challenge.room)
    ? [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4)
    : choices.slice(0, 4);
  $('checkinChoices').innerHTML = '';
  displayedChoices.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerCheckin(room); closeCheckinMinigame(); return; }
      const success = doCheckinAnswer(room, 'ck_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeCheckinMinigame();
      if(success){
        fx(580, 830, t('🛎️ Výborný Check-in!'));
      }else{
        G.S.stats.checkinStreak = 0;
        fx(580, 830, t('🎯 Check-in dopadol menej presne'));
        save();
      }
    };
    $('checkinChoices').appendChild(button);
  });
  checkinDeadline = nowt() + 12000;
  $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: 12 });
  document.body.classList.add('modal-checkin');
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((checkinDeadline - nowt()) / 1000));
    $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.checkinStreak = 0;
      closeCheckinMinigame();
      save();
    }
  }, 250);
}
$('checkinClose').onclick = closeCheckinMinigame;

let luggageDeadline = 0;
let luggageTimerHandle = null;

function closeLuggageMinigame(){
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = null;
  luggageDeadline = 0;
  document.body.classList.remove('modal-luggage');
}

function openLuggageMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-luggage')) return;
  const challenge = getLuggageChallenge();
  if(!challenge) return;
  jEnd();
  $('luggageGuest').textContent = t('Kufor od hosťa: {guest}', { guest: challenge.guestName });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room] && G.rooms[room].st !== 0) choices.push(room);
  }
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  choices.sort((a, b) => a - b);
  const displayed = [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4);
  $('luggageChoices').innerHTML = '';
  displayed.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerLuggage(room); closeLuggageMinigame(); return; }
      const success = doLuggageAnswer(room, 'lg_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeLuggageMinigame();
      if(success){
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Batožina triedená!'));
      }else{
        G.S.stats.luggageStreak = 0;
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Nesprávna izba'));
        save();
      }
    };
    $('luggageChoices').appendChild(button);
  });
  luggageDeadline = nowt() + 10000;
  $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: 10 });
  document.body.classList.add('modal-luggage');
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((luggageDeadline - nowt()) / 1000));
    $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.luggageStreak = 0;
      closeLuggageMinigame();
      save();
    }
  }, 250);
}
$('luggageClose').onclick = closeLuggageMinigame;

$('bkExportBtn').onclick = () => {
  try{
    if(G && (role === 'solo' || role === 'host')) save();
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.12.0';
    const data = (G && (role === 'solo' || role === 'host'))
      ? { saveVersion: sVer, appVersion: aVer, S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }
      : readSaved(role === 'host', role === 'host' ? getActiveCoopSaveSlot() : getActiveSaveSlot());
    if(!data || !data.S){ setBkStatus('Zatiaľ nemáš žiadny uložený hotel!', false); return; }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    $('backupText').value = b64;
    if(navigator.clipboard) navigator.clipboard.writeText(b64).catch(() => {});
    setBkStatus('✅ Kód vygenerovaný a skopírovaný do schránky!');
  }catch(_){ setBkStatus('❌ Nepodarilo sa exportovať zálohu.', false); }
};

$('bkImportBtn').onclick = () => {
  if(role === 'guest'){ setBkStatus('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.', false); return; }
  const raw = $('backupText').value.trim();
  if(!raw){ setBkStatus('Vlož najprv kód zálohy do rámčeka!', false); return; }
  try{
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    const migrated = migrateSave(parsed);
    if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    const isCoop=role==='host';
    persistSaveData(isCoop?coopSaveSlotKey():saveSlotKey(), migrated, jsonStr);
    if(isCoop)refreshCoopSaveButton();else refreshSaveButton();
    if(G && (role === 'solo' || role === 'host')){ loadSavedDataIntoG(migrated); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

document.querySelectorAll('[data-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.saveSlot);
    if(!selectSaveSlot(slot))return;
    refreshSaveButton();
  };
});
document.querySelectorAll('[data-coop-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.coopSaveSlot);
    if(selectCoopSaveSlot(slot))refreshCoopSaveButton();
  };
});
if($('deleteSaveBtn'))$('deleteSaveBtn').onclick=()=>{
  if(!sv || !window.confirm(t('Vymazať uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:getActiveSaveSlot()+1})))return;
  if(deleteSaveSlot(getActiveSaveSlot(),false))setMsg(t('Sólo uloženie bolo vymazané.'));
};
if($('deleteCoopSaveBtn'))$('deleteCoopSaveBtn').onclick=()=>{
  const slot=getActiveCoopSaveSlot(),row=getCoopSaveSlotSummaries()[slot];
  if(!row.occupied || !window.confirm(t('Vymazať Co-op uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:slot+1})))return;
  if(deleteSaveSlot(slot,true))setMsg(t('Co-op uloženie bolo vymazané.'));
};
if($('continueCoopBtn'))$('continueCoopBtn').onclick=()=>startNet(true,{continueSaved:true});
if($('heatmapBtn'))$('heatmapBtn').onclick=()=>{
  heatmapEnabled=!heatmapEnabled;
  if(G&&G.S&&G.S.settings)G.S.settings.heatmap=heatmapEnabled;
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  save();
  if(typeof draw==='function')draw(0);
};
if($('postcardBtn'))$('postcardBtn').onclick=downloadPostcard;
if($('contrastBtn'))$('contrastBtn').onclick=()=>{
  const active=document.body.classList.toggle('high-contrast');
  if(G&&G.S&&G.S.settings)G.S.settings.highContrast=active;
  $('contrastBtn').setAttribute('aria-pressed',String(active));
  try{localStorage.setItem('hotel_tycoon_high_contrast',active?'1':'0');}catch(_){}
  save();
};
try{
  if(localStorage.getItem('hotel_tycoon_high_contrast')==='1'){
    document.body.classList.add('high-contrast');
    if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed','true');
  }
}catch(_){}

$('staffBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastStaffSig = ''; renderStaffModal(); document.body.classList.add('modal-staff'); };
$('staffClose').onclick = () => document.body.classList.remove('modal-staff');
$('finBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastFinSig = ''; renderFinanceModal(); document.body.classList.add('modal-finance'); };
$('finClose').onclick = () => document.body.classList.remove('modal-finance');
$('achBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderAchModal(); document.body.classList.add('modal-ach'); };
$('achClose').onclick = () => document.body.classList.remove('modal-ach');
$('worldBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); };
$('worldClose').onclick = () => document.body.classList.remove('modal-world');
{ const pcb = $('prestigeClose'); if(pcb) pcb.onclick = () => { document.body.classList.remove('modal-prestige'); lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); }; }
$('wardrobeBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWardrobeSig = ''; renderWardrobeModal(); document.body.classList.add('modal-wardrobe'); };
$('wardrobeClose').onclick = () => document.body.classList.remove('modal-wardrobe');
$('reviewsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
if($('hudRes')) $('hudRes').onclick = () => { if(!G || inMenu()) return; const wb = $('worldBtn'); if(wb) wb.click(); };
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  const sec = txt => { const d = document.createElement('div'); d.textContent = txt; d.className = 'upgrade-section'; list.appendChild(d); };
  const mkBtn = (id, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'upgrade-btn'; b.onclick = fn; list.appendChild(b); return b; };
  if(activeUpTab === 'hire'){
    sec(t('Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}', {
      built: curBuilt(), slots: staffExpansionSlots()
    }));
    sec(t('Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.', { money: Math.floor(G.S.money) }));
    for(const k in STAFF) mkBtn('h' + k, () => hire(k));
  }else if(activeUpTab === 'bots'){
    const stf = (G && G.S && G.S.staff) || {};
    let any = false;
    for(const k in STAFF){
      if(!(stf[k] > 0)) continue;
      any = true;
      sec(`${STAFF[k].icon} ${STAFF[k].name}${STAFF[k].max > 1 ? ' (×' + stf[k] + ')' : ''}`);
      for(const t in BOT_UP) mkBtn('b' + k + '_' + t, () => botUp(k, t));
    }
    lastBotSig = botSig();
    if(!any) sec('Zatiaľ nemáš nikoho. Najprv najmi zamestnanca v záložke ➕ Nábor AI.');
  }else{
    for(const k in UPS){
      if(UPS[k].tab !== 'player') continue;
      mkBtn('u' + k, () => buy(k));
    }
  }
}

let lastBotSig = '', lastPrSig = '', lastStaffSig = '', lastFinSig = '', lastDailyChallengeSig = '', lastChapterSig = '';
function botSig(){ const stf = (G && G.S && G.S.staff) || {}; return STAFF_KINDS.map(k => stf[k] > 0 ? 1 : 0).join(''); }

(function(){
  const u = $('up');
  u.innerHTML = `<div class="modal-title" style="text-align:center;margin-bottom:2px">🏢 Kancelária vylepšení</div>
    <div class="up-tabs"><button type="button" id="tabPlayer" class="up-tab active">🏃 Hráč</button><button type="button" id="tabHire" class="up-tab">➕ Nábor AI</button><button type="button" id="tabBots" class="up-tab">⬆️ Vylepšenia AI</button></div>
    <div id="upList"></div><button type="button" id="upClose">Zavrieť</button>`;
  const tabMap = { tabPlayer: 'player', tabHire: 'hire', tabBots: 'bots' };
  Object.keys(tabMap).forEach(id => {
    $(id).onclick = () => {
      activeUpTab = tabMap[id];
      Object.keys(tabMap).forEach(o => $(o).classList.toggle('active', o === id));
      renderUpgradesList();
    };
  });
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

function addStickyModalClose(container,targetId){
  if(!container || container.querySelector('.modal-sticky-close'))return;
  const button=document.createElement('button');
  button.type='button';
  button.className='modal-sticky-close';
  button.textContent='✕';
  button.setAttribute('aria-label',t('Zavrieť'));
  button.title=t('Zavrieť');
  button.onclick=()=>{const target=$(targetId);if(target)target.click();};
  container.prepend(button);
}

[
  ['#audioModal .modal-box','audioClose'],
  ['#confirmModal .modal-box','confNo'],
  ['#staffModal .modal-box','staffClose'],
  ['#financeModal .modal-box','finClose'],
  ['#achModal .modal-box','achClose'],
  ['#worldModal .modal-box','worldClose'],
  ['#prestigeModal .modal-box','prestigeClose'],
  ['#wardrobeModal .modal-box','wardrobeClose'],
  ['#reviewsModal .modal-box','reviewsClose'],
  ['#statsModal .modal-box','statsClose'],
  ['#checkinModal .modal-box','checkinClose'],
  ['#luggageModal .modal-box','luggageClose'],
  ['#changelogModal .modal-box','changelogClose'],
  ['#backupModal .modal-box','bkClose'],
  ['#up','upClose']
].forEach(([selector,target])=>addStickyModalClose(document.querySelector(selector),target));

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};
$('hqBtn').onclick = openHQPanel;

function closeMobileHudMenu(){
  document.body.classList.remove('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'false');
}

function openMobileHudMenu(){
  jEnd();
  document.body.classList.add('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'true');
}

if($('mobileHudMenuBtn')) $('mobileHudMenuBtn').onclick = () => {
  if(document.body.classList.contains('mobile-hud-open')) closeMobileHudMenu();
  else openMobileHudMenu();
};
if($('mobileHudMenuClose')) $('mobileHudMenuClose').onclick = closeMobileHudMenu;
document.querySelectorAll('[data-mobile-action]').forEach(button => {
  button.onclick = () => {
    const targetId = button.dataset.mobileAction;
    closeMobileHudMenu();
    const target = $(targetId);
    if(target) target.click();
  };
});

function closeDailyCalendar(){
  document.body.classList.remove('modal-daily-calendar');
  if($('dailyCalendarModal'))$('dailyCalendarModal').setAttribute('aria-hidden','true');
}

function renderDailyCalendar(selectedDay = ''){
  const data=typeof getDailyCalendarMonth==='function'?getDailyCalendarMonth():null;
  const grid=$('dailyCalendarGrid'),detail=$('dailyCalendarDetail');
  if(!data || !grid || !detail)return;
  const locale={sk:'sk-SK',en:'en-GB',cz:'cs-CZ',ru:'ru-RU'}[currentLang]||'sk-SK';
  const monthName=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'})
    .format(new Date(Date.UTC(data.year,data.month-1,1)));
  $('dailyCalendarMonth').textContent=monthName;
  const days=data.days.filter(Boolean);
  const claimed=days.filter(day=>day.status==='claimed').length;
  const complete=days.filter(day=>day.status==='complete').length;
  const missed=days.filter(day=>day.status==='missed').length;
  const unknown=days.filter(day=>day.status==='unknown').length;
  $('dailyCalendarSummary').textContent=t('Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}',{claimed,complete,missed,unknown});
  grid.innerHTML='';
  ['Po','Ut','St','Št','Pi','So','Ne'].forEach(key=>{
    const weekday=document.createElement('span');
    weekday.className='daily-calendar-weekday';
    weekday.textContent=t(key);
    grid.appendChild(weekday);
  });
  const statusKeys={claimed:'Odmena vyzdvihnutá',complete:'Hotové, odmena čaká',missed:'Nesplnené',today:'Dnes',future:'Ešte nezačalo',unknown:'Bez záznamu'};
  const icon={claimed:'✓',complete:'!',missed:'×',today:'•',future:'·',unknown:'?'};
  data.days.forEach(day=>{
    if(!day){
      const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.appendChild(blank);return;
    }
    const button=document.createElement('button');
    button.type='button';
    button.className=`daily-calendar-day ${day.status}`;
    button.textContent=`${day.number}\n${icon[day.status]}`;
    button.title=`${day.day} · ${t(statusKeys[day.status])}`;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(day.day===(selectedDay||data.current)));
    button.onclick=()=>renderDailyCalendar(day.day);
    grid.appendChild(button);
  });
  const selected=days.find(day=>day.day===(selectedDay||data.current))||days.find(day=>day.day===data.current);
  if(!selected)return;
  const challenge=selected.challenge;
  const currentStatus=t(statusKeys[selected.status]);
  detail.textContent=`${selected.day} · ${t(challenge.label)} — ${t('Postup: {current}/{target}',{current:challenge.progress||0,target:challenge.target})} · ${currentStatus}.`;
  const claim=$('dailyCalendarClaim');
  const canClaim=selected.day===data.current && selected.status==='complete' && !challenge.claimed;
  claim.style.display=canClaim?'block':'none';
  claim.textContent=t('🎁 VYZDVIHNI ${amount} + surovinu',{amount:Math.round(getScaledTaskReward(challenge.reward,18)*(1+0.15*sk('eco_events')))});
  claim.onclick=()=>{
    if(claimDailyChallenge())renderDailyCalendar(data.current);
    else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
  };
}

if($('dailyCalendarBtn'))$('dailyCalendarBtn').onclick=()=>{
  closeMobileHudMenu();
  jEnd();
  renderDailyCalendar();
  document.body.classList.add('modal-daily-calendar');
  $('dailyCalendarModal').setAttribute('aria-hidden','false');
};
if($('dailyCalendarClose'))$('dailyCalendarClose').onclick=closeDailyCalendar;
if($('dailyCalendarModal'))$('dailyCalendarModal').onclick=event=>{
  if(event.target===$('dailyCalendarModal'))closeDailyCalendar();
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('modal-daily-calendar'))closeDailyCalendar();
});

let lastTutorialSignature = '';
function renderTutorialPanel(active){
  if(typeof updateTutorial !== 'function') return;
  const state = updateTutorial();
  const visible = active && role !== 'guest' && curWorldId() === 0 && state && !state.skipped && state.step < TUTORIAL_STEPS.length;
  let panel = $('tutorialPanel');
  if(!visible){ if(panel) panel.hidden = true; return; }
  if(!panel){
    panel = document.createElement('aside'); panel.id = 'tutorialPanel'; panel.setAttribute('aria-label', t('Tutoriál'));
    document.body.appendChild(panel);
  }
  panel.hidden = false;
  const signature = `${state.step}|${currentLang}`;
  if(signature === lastTutorialSignature) return;
  lastTutorialSignature = signature;
  panel.innerHTML = '';
  const title = document.createElement('b');
  title.textContent = t('Tutoriál {step}/4', { step: state.step + 1 });
  const hint = document.createElement('p'); hint.textContent = t(TUTORIAL_STEPS[state.step].text);
  const action = document.createElement('button'); action.type = 'button'; action.id = 'tutorialAction';
  action.textContent = t(TUTORIAL_STEPS[state.step].action); action.onclick = tutorialAction;
  const skip = document.createElement('button'); skip.type = 'button'; skip.id = 'tutorialSkip';
  skip.textContent = t('Preskočiť tutoriál'); skip.onclick = () => { skipTutorial(); renderTutorialPanel(false); };
  panel.append(title, hint, action, skip);
}

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();
  renderTutorialPanel(activeGame);

  if(activeGame && typeof checkAchievements === 'function') checkAchievements();

  /* Kapitoly sveta HUD */
  const mStr = activeGame ? ('💵 $' + Math.floor(G.S.money).toLocaleString()) : '💵 $0';
  if(mStr !== lastHudMoney){
    lastHudMoney = mStr;
    const hudM = $('hudMoney');
    if(hudM) hudM.textContent = mStr;
  }
  /* Hodnotenie hotela a ikona aktuálneho sveta v HUD (predtým sa nikdy neaktualizovali a ostali na ⭐ 3.0 / 🏙️) */
  const rateStr = '⭐ ' + (activeGame && Number.isFinite(G.S.rate) ? G.S.rate.toFixed(1) : '3.0');
  if(rateStr !== lastHudRate){
    lastHudRate = rateStr;
    const hudR = $('hudRate');
    if(hudR) hudR.textContent = rateStr;
  }
  const worldDef = activeGame && typeof getWorld === 'function' ? getWorld() : null;
  const worldStr = worldDef ? worldDef.icon : '🏙️';
  if(worldStr !== lastHudWorld){
    lastHudWorld = worldStr;
    const hudW = $('hudWorld');
    if(hudW){ hudW.textContent = worldStr; hudW.title = worldDef ? t(worldDef.name) : ''; }
  }
  /* Špeciálna mena aktuálneho sveta (Kontakty, Slnečné body, Energia…) vedľa peňazí */
  const resDef = worldDef && worldDef.resource ? worldDef.resource : null;
  const resAmt = activeGame && resDef ? Math.floor(Number(getWorldState().resource) || 0) : 0;
  const resStr = (resDef ? resDef.icon : '🤝') + ' ' + resAmt.toLocaleString();
  if(resStr !== lastHudRes){
    lastHudRes = resStr;
    const hudRes = $('hudRes');
    if(hudRes){ hudRes.textContent = resStr; hudRes.title = resDef ? t(resDef.name) : ''; }
  }
  const curCh = activeGame && typeof getCurrentChapter === 'function' ? getCurrentChapter() : null;
  const chProg = activeGame && typeof getChapterObjectiveProgress === 'function' ? getChapterObjectiveProgress() : null;
  const chapterClaimed=!!(curCh && getWorldState().chapterClaimed && getWorldState().chapterClaimed[curCh.id]);
  const showChapter=!!(curCh && chProg && chProg.pct>0 && !chapterClaimed);
  let chBanner = $('chapterBanner');
  if(!chBanner && $('bannersStack')){
    chBanner = document.createElement('div');
    chBanner.id = 'chapterBanner';
    chBanner.setAttribute('role','status');
    chBanner.setAttribute('aria-live','polite');
    $('bannersStack').prepend(chBanner);
  }
  document.body.classList.toggle('has-chapter', showChapter);
  if(chBanner){
    if(showChapter){
      const chSig = `${curCh.id}|${chProg.pct}|${chProg.done}|${currentLang}`;
      if(chSig !== lastChapterSig){
        lastChapterSig = chSig;
        chBanner.innerHTML = '';
        const chLabel = document.createElement('span');
        chLabel.className='chapter-title';
        chLabel.textContent = t(chProg.done ? '🏆 Kapitola splnená: {name}' : '📜 Kapitola: {name} · {pct}%', {
          name: t(curCh.name), pct: chProg.pct
        });
        chBanner.appendChild(chLabel);
        const description=document.createElement('small');
        description.className='chapter-description';
        description.textContent=t(curCh.desc);
        chBanner.appendChild(description);
        const progress=document.createElement('div');
        progress.className='chapter-progress';
        progress.setAttribute('role','progressbar');
        progress.setAttribute('aria-valuemin','0');
        progress.setAttribute('aria-valuemax','100');
        progress.setAttribute('aria-valuenow',String(chProg.pct));
        const fill=document.createElement('span');
        fill.style.width=`${chProg.pct}%`;
        progress.appendChild(fill);
        chBanner.appendChild(progress);
        if(chProg.done){
          const clBtn = document.createElement('button');
          clBtn.type = 'button';
          clBtn.className = 'daily-challenge-claim';
          clBtn.textContent = t('🎁 VYZDVIHNI ODMENU');
          clBtn.onclick = () => {
            if(claimChapter()){lastChapterSig='';upUI();}
            else setMsg(t('Kapitolu sa nepodarilo prevziať. Skontroluj pripojenie a skús znova.'));
          };
          chBanner.appendChild(clBtn);
        }
      }
    }else if(lastChapterSig || chBanner.childNodes.length){
      lastChapterSig = '';
      chBanner.innerHTML = '';
    }
  }

  const challenge = activeGame && typeof getDailyChallenge === 'function' ? getDailyChallenge() : null;
  const dailyBanner = $('dailyChallengeBanner');
  const showDailyChallenge=!!(challenge && !challenge.claimed);
  document.body.classList.toggle('has-daily-challenge', showDailyChallenge);
  if(dailyBanner){
    if(showDailyChallenge){
      const signature = `${challenge.day}|${challenge.id}|${challenge.progress}|${challenge.claimed}|${role}|${currentLang}|${getScaledTaskReward(challenge.reward, 18)}|${sk('eco_events')}`;
      if(signature !== lastDailyChallengeSig){
        lastDailyChallengeSig = signature;
        dailyBanner.innerHTML = '';
        const label = document.createElement('span');
        label.textContent = t(challenge.claimed ? '✅ Denná výzva splnená' : '🌟 Denná výzva: {challenge} ({current}/{target})', {
          challenge: t(challenge.label), current: challenge.progress, target: challenge.target
        });
        dailyBanner.appendChild(label);
        if(challenge.modifier){
          const resource = WORLD_DEFS[challenge.rewardWorld || 0].resource;
          const info = document.createElement('small');
          info.textContent = t('{modifier} · Odmena: {amount} {resource}', {
            modifier: t(challenge.modifier.label), amount: challenge.resourceReward, resource: t(resource.name)
          });
          dailyBanner.appendChild(info);
        }
        if(challenge.progress >= challenge.target && !challenge.claimed){
          const claim = document.createElement('button');
          claim.type = 'button';
          claim.className = 'daily-challenge-claim';
          claim.textContent = t('🎁 VYZDVIHNI ${amount} + surovinu', {
            amount: Math.round(getScaledTaskReward(challenge.reward, 18) * (1 + 0.15 * sk('eco_events')))
          });
          claim.onclick = () => {
            if(claimDailyChallenge()){lastDailyChallengeSig='';upUI();}
            else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
          };
          dailyBanner.appendChild(claim);
        }
      }
    }else if(lastDailyChallengeSig || dailyBanner.childNodes.length){
      lastDailyChallengeSig = '';
      dailyBanner.innerHTML = '';
    }
  }

  const hasCoopTask = activeGame && net && connected() && G.S && G.S.coopTask;
  document.body.classList.toggle('has-coop-task', !!hasCoopTask);
  if(hasCoopTask){
    const ct = G.S.coopTask;
    const banner = $('coopTaskBanner');
    if(banner) banner.textContent = t('🤝 {task}: {current}/{target} (+${reward})', {
     task: t(ct.label), current: ct.cur, target: ct.target,
     reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(ct.reward, 15) : ct.reward
    });
  }

  const roleBtn = $('coopRoleBtn');
  if(roleBtn){
    const curR = (G.S && G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
    const defR = COOP_ROLES[curR] || COOP_ROLES.all;
    roleBtn.textContent = t(defR.label.split(' ')[0] + ' Rola');
    roleBtn.title = `${t(defR.label)} — ${t(defR.desc)}`;
  }

  const hasBoost = activeGame && G.boost && G.boost.rem > 0;
  document.body.classList.toggle('has-boost', !!hasBoost);
  if(hasBoost) $('boostHud').textContent = t('🧳 {boost} · {seconds}s', {
    boost: t(G.boost.type === 'speed' ? '⚡ 2x Rýchlosť' : '💰 2x Zárobok'), seconds: Math.ceil(G.boost.rem)
  });

  const hasBus = activeGame && G.bus && G.bus.active;
  document.body.classList.toggle('has-bus', !!hasBus);
  if(hasBus) $('bonus-banner').textContent = t('🚌 AUTOBUS TURISTOV ({served}/{total})', { served: G.bus.served, total: G.bus.total });

  const hasVip = activeGame && G.vip && G.vip.active;
  document.body.classList.toggle('has-vip', !!hasVip);
  if(hasVip) $('vipBanner').textContent = t('👑 VIP INŠPEKCIA · {seconds}s', { seconds: Math.max(0, Math.ceil(G.vip.rem)) });

  const hasRush = activeGame && G.rush && G.rush.active;
  document.body.classList.toggle('has-rush', !!hasRush);
  if(hasRush){
    const goals = G.rush.goals;
    if(goals){
      const stat = G.S.stats || makeDefaultStats();
      const guest = Math.min(goals.guests.target, Math.max(0, (stat.guests || 0) - goals.guests.base));
      const clean = Math.min(goals.cleaned.target, Math.max(0, (stat.cleaned || 0) - goals.cleaned.base));
      const bags = Math.min(goals.bags.target, Math.max(0, (stat.bags || 0) - goals.bags.base));
      $('rushBanner').textContent = t('🔥 RUSH · {seconds}s · {guests}/4 hostia · {clean}/3 uprat · {bags}/2 kufre', {
        seconds: Math.max(0, Math.ceil(G.rush.rem)),
        guests: guest,
        clean,
        bags
      });
    }else{
      $('rushBanner').textContent = t('🔥 RUSH HOUR · {seconds}s', { seconds: Math.max(0, Math.ceil(G.rush.rem)) });
    }
  }

  const hasFever = activeGame && G.fever && G.fever.rem > 0;
  document.body.classList.toggle('has-fever', !!hasFever);
  if(hasFever) $('feverBanner').textContent = t('⚡ CO-OP FEVER (2x ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.fever.rem)) });

  const hasParty = activeGame && G.party && G.party.active;
  document.body.classList.toggle('has-party', !!hasParty);
  if(hasParty) $('partyBanner').textContent = t('🎉 VIP PÁRTY (+50% ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.party.rem)) });

  const hasHyg = activeGame && G.hygiene && G.hygiene.active;
  document.body.classList.toggle('has-hygiene', !!hasHyg);
  if(hasHyg){
    const streak = G.hygiene.streak || 0;
    $('hygieneBanner').textContent = t('🧼 HYGIENICKÁ KONTROLA ZA {seconds}s!{streak}', {
      seconds: Math.max(0, Math.ceil(G.hygiene.rem)),
      streak: streak > 0 ? t(' · Séria: {count}×', { count: streak }) : ''
    });
  }

  const evTxt = (activeGame && typeof getEventBannerText === 'function') ? getEventBannerText() : '';
  document.body.classList.toggle('has-event', !!evTxt);
  if(evTxt && $('eventBanner')) $('eventBanner').textContent = evTxt;

  const me = G.p[myId];
  const invN = me ? (me.st || 0) + (me.towels || 0) + (me.food || 0) + (me.trash || 0) : 0;
  const invBtn = $('clearInvBtn');
  if(invBtn){
    invBtn.style.display = (activeGame && invN > 0) ? 'flex' : 'none';
    const lbl = '🗑️' + invN; if(invBtn.textContent !== lbl) invBtn.textContent = lbl;
  }
  const hasAlert = activeGame && me && me.warn && me.warnT > 0;
  document.body.classList.toggle('has-alert', !!hasAlert);
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + t(me.warn);

  if(activeGame && document.body.classList.contains('modal-staff')){
    const m0 = G.npc && G.npc[0] ? Math.round(getStaffMeta(G.npc[0].k, G.npc[0].i || 0).energy / 5) : 0;
    const activitySig = (G.npc || []).map(n => `${n.k}${n.i || 0}:${n.navKey || ''}:${n.actIcon || ''}`).join('|');
    const sSig = `${botSig()}|${G.npc.length}|${m0}|${JSON.stringify(G.S.staffCfg)}|${activitySig}`;
    if(sSig !== lastStaffSig){ lastStaffSig = sSig; renderStaffModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-finance') && activeFinTab === 'over'){
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { totalIn: 0, totalOut: 0, occPct: 0 };
    const fSig = `${tot.totalIn}|${tot.totalOut}|${tot.occPct}|${JSON.stringify(G.S.eco.income)}|${JSON.stringify(G.S.eco.expense)}`;
    if(fSig !== lastFinSig){ lastFinSig = fSig; renderFinanceModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money / 50)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}|${G.S.pr.pts}|${G.S.pr.count}|${getWorldState().chapterIndex}`;
    if(wSig !== lastWorldSig){ lastWorldSig = wSig; renderWorldModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-prestige')){
    const pSig = G.S.pr.pts + '|' + JSON.stringify(G.S.pr.skills);
    if(pSig !== lastPrSig){ lastPrSig = pSig; renderPrestigeModal(); }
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
  const REQ_TXT = { rest: 'Reštauráciu', cinema: 'Kino', skybar: 'Sky Lounge Bar', heli: 'Heliport', aquapark: 'Aquapark' };
  if(activeUpTab === 'bots' && lastBotSig !== botSig()) renderUpgradesList();
  if(activeUpTab === 'hire') for(const k in STAFF){
    const b = $('h' + k); if(!b) continue;
    const d = STAFF[k], have = (G.S.staff && G.S.staff[k]) || 0;
    const locked = d.reqT && !hasT(d.reqT);
    const mx = staffMax(k);
    b.disabled = locked || have >= mx || G.S.money < hireCost(k);
    b.textContent = locked
      ? `${d.icon} ${t(d.name)} (${t('Postav')} ${t(REQ_TXT[d.reqT] || d.reqT)})`
      : `${d.icon} ${t('Najať')}: ${t(d.name)} [${have}/${mx}] ` + (have >= mx ? 'MAX' : '$' + hireCost(k));
  }
  if(activeUpTab === 'bots') for(const k in STAFF){
    if(!((G.S.staff && G.S.staff[k]) > 0)) continue;
    for(const upKey in BOT_UP){
      const b = $('b' + k + '_' + upKey); if(!b) continue;
      const l = (G.S.bu && G.S.bu[k] && G.S.bu[k][upKey]) || 0, def = BOT_UP[upKey];
      const nm = upKey === 'cap' ? STAFF[k].capName : def.name, ic = upKey === 'cap' ? STAFF[k].capIcon : def.icon;
      b.disabled = l >= def.max || G.S.money < botUpCost(k, upKey);
      b.textContent = `${ic} ${t(nm)} [${l}/${def.max}] ` + (l >= def.max ? 'MAX' : '$' + botUpCost(k, upKey));
    }
  }
  if(activeUpTab === 'player') for(const k in UPS){
    if(UPS[k].tab !== 'player') continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    b.disabled = l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = `${UPS[k].icon} ${t(UPS[k].name)} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
  }
}

window.addEventListener('keydown', e => {
  if(e.defaultPrevented)return;
  if(e.code==='Escape'){
    if(document.body.classList.contains('photo-mode'))document.body.classList.remove('photo-mode');
    else if(document.body.classList.contains('mobile-hud-open'))closeMobileHudMenu();
    else if(document.body.classList.contains('up-open'))$('upClose').click();
    return;
  }
  if(inMenu() || isModalOpen() || (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))) return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault(); if(keysDown) keysDown.add(e.code); applyKeysToJv();
    return;
  }
  if(e.repeat)return;
  const action=Object.keys(shortcutBindings).find(key=>shortcutBindings[key]===e.code);
  if(action){e.preventDefault();$(action).click();}
});
window.addEventListener('keyup', e => { if(keysDown && keysDown.delete(e.code)) applyKeysToJv(); });

document.addEventListener('keydown',e=>{
  if(document.querySelectorAll('dialog[open]').length)return;
  const modal=Array.from(document.querySelectorAll('.modal-bg,#hqPanel,#up')).find(el=>getComputedStyle(el).display!=='none'&&el.getClientRects().length);
  if(!modal)return;
  if(e.key==='Escape'){
    const close=modal.querySelector('button[id$="Close"],button[id$="close"]')||modal.querySelector('#confNo');
    if(close)close.click();
    return;
  }
  if(e.key==='Tab'){
    const focusable=Array.from(modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')).filter(el=>el.getClientRects().length);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
});

function ensureButtonAccessible(button){
  if(button.hasAttribute('aria-label'))return;
  const label=button.getAttribute('title')||button.getAttribute('data-i18n')||button.textContent.trim();
  if(label){button.setAttribute('aria-label',label.replace(/\s+/g,' ').slice(0,120));button.dataset.generatedAriaLabel='true';}
}
document.querySelectorAll('button').forEach(ensureButtonAccessible);
document.addEventListener('click',event=>{
  if(event.target.closest&&event.target.closest('button')&&typeof sfx.click==='function')sfx.click();
});
if(typeof MutationObserver!=='undefined'){
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType!==1)return;
    if(node.matches&&node.matches('button'))ensureButtonAccessible(node);
    if(node.querySelectorAll)node.querySelectorAll('button').forEach(ensureButtonAccessible);
  }))).observe(document.body,{childList:true,subtree:true});
}

const DEFAULT_SHORTCUTS={heatmapBtn:'KeyH',postcardBtn:'KeyP',contrastBtn:'KeyC',mobileHudMenuBtn:'KeyM'};
let shortcutBindings={...DEFAULT_SHORTCUTS};
try{
  const stored=JSON.parse(localStorage.getItem('hotel_tycoon_shortcuts')||'{}');
  const used=new Set();
  for(const action of Object.keys(DEFAULT_SHORTCUTS)){
    const code=stored[action]||DEFAULT_SHORTCUTS[action];
    if(/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(code)&&!used.has(code)){
      shortcutBindings[action]=code;used.add(code);
    }
  }
}catch(_){}

function openShortcutSettings(){
  closeMobileHudMenu();
  let dialog=$('shortcutDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='shortcutDialog';
    document.body.appendChild(dialog);
  }
  dialog.innerHTML='';
  const heading=document.createElement('h2');heading.textContent=t('Klávesové skratky');dialog.appendChild(heading);
  const names={heatmapBtn:'Heatmapa',postcardBtn:'Stiahnuť pohľadnicu',contrastBtn:'Vysoký kontrast',mobileHudMenuBtn:'Menu'};
  Object.entries(shortcutBindings).forEach(([action,code])=>{
    const label=document.createElement('label');label.textContent=t(names[action])+' ';
    const input=document.createElement('input');input.value=code;input.readOnly=true;
    input.setAttribute('aria-label',t(names[action]));input.dataset.shortcutAction=action;
    input.onkeydown=e=>{
      if(e.key==='Tab'||e.key==='Escape')return;
      e.preventDefault();e.stopPropagation();
      if(!/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(e.code))return;
      if(Object.entries(shortcutBindings).some(([other,value])=>other!==action&&value===e.code))return;
      shortcutBindings[action]=e.code;input.value=e.code;
      try{localStorage.setItem('hotel_tycoon_shortcuts',JSON.stringify(shortcutBindings));}catch(_){}
    };
    label.appendChild(input);dialog.appendChild(label);
  });
  const help=document.createElement('p');help.textContent=t('Vyber pole a stlač kláves. Pohyb a Escape sú rezervované.');dialog.appendChild(help);
  const close=document.createElement('button');close.textContent=t('Zavrieť');close.onclick=()=>dialog.close();dialog.appendChild(close);
  dialog.addEventListener('close', () => requestAnimationFrame(() => cv.focus()), { once: true });
  dialog.showModal();
}
if($('shortcutsBtn'))$('shortcutsBtn').onclick=openShortcutSettings;

cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;
  if(!REDUCED_MOTION&&juiceBursts.length<12){
    const rect=cv.getBoundingClientRect();
    const px=camX+(e.clientX-rect.left-W/2)/camZoom,py=camY+(e.clientY-rect.top-H/2)/camZoom;
    const building=done().find(b=>Math.abs(px-b[3])<=b[5]/2&&Math.abs(py-b[4])<=b[6]/2);
    juiceBursts.push({x:building?building[3]:px,y:building?building[4]:py,w:building?building[5]:0,h:building?building[6]:0,t:0,life:.35,scale:.35});
    spawnSparks(px,py,building?7:4,'star');
  }
  if(joy && !e.isPrimary) return;

  if(typeof initAudio === 'function') initAudio();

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
window.addEventListener('blur', () => { if(keysDown) keysDown.clear(); jEnd(); });
document.addEventListener('mouseleave', () => { if(!joy) jEnd(); });
document.addEventListener('touchstart', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if(e.target === cv) e.preventDefault(); }, { passive: false });
['gesturestart', 'contextmenu'].forEach(n => document.addEventListener(n, e => e.preventDefault()));

$('bh').onclick = () => startNet(true,{continueSaved:false});
$('bj').onclick = () => startNet(false);
$('rc').onclick = () => { if(role === 'guest'){ autoRetry = true; coopRetryCount = 0; gConnect(); } };
$('bd').onclick = () => {
  save(); closeNet(); role = 'solo'; net = null; myId = 0; code = '';
  setMsg('Co-op bol ukončený'); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  updateTopBarsVisibility();
};

function begin(old){
  closeNet();
  if(typeof tutorialCameraFocus !== 'undefined') tutorialCameraFocus = null;
  role = 'solo'; net = null; myId = 0; code = ''; userPausedInMenu = false;
  setMsg(''); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  if(typeof clearClaimedIds === 'function') clearClaimedIds(); else claimedActionIds.clear();
  clearVisualCache(); chatBubbles = []; mapPins = [];
  G = fresh();
  normalizePR7State(G.S);
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  if($('heatmapBtn'))$('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  if(old && sv){
    loadSavedDataIntoG(sv);
  }else{
    try{
      localStorage.removeItem(saveSlotKey());
      localStorage.removeItem(saveSlotKey()+'_auto');
      if(getActiveSaveSlot()===0){
        localStorage.removeItem('mph_ult_1160');
        localStorage.setItem(LEGACY_SOLO_MIGRATED_KEY,'1');
      }
    }catch(_){}
    try{G.S.settings.highContrast=localStorage.getItem('hotel_tycoon_high_contrast')==='1';}catch(_){}
    refreshSaveButton();
  }
  const curW = curWorldId();
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  $('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  syncWorldLayoutGlobals(curW);
  if(typeof clearNavCache === 'function') clearNavCache();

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
  if(document.hidden){ save(); if(keysDown) keysDown.clear(); jEnd(); closeEmoteBar(); releaseWakeLock(); }
  else {
    requestWakeLock();
    if(!mute && typeof initAudio === 'function') initAudio();
  }
}); + tot.paidOut, lbl: t('Uhradené náklady'), col: '#fbbf24' },
    { val: '
    { val: tot.occPct + ' %', lbl: t('🛏️ Obsadenosť izieb'), col: '#7dd3fc' }
  ];
  cards.forEach(c => {
    const d = document.createElement('div'); d.className = 'stat-card';
    d.innerHTML = `<div class="stat-val" style="color:${c.col}">${c.val}</div><div class="stat-lbl">${c.lbl}</div>`;
    grid.appendChild(d);
  });
  body.appendChild(grid);

  const inCard = document.createElement('div'); inCard.className = 'fin-card';
  inCard.innerHTML = `<div class="item-name" style="color:#4ade80">${t('📈 Príjmy podľa služieb')}</div>`;
  const incLabels = [
    ['rooms', '🛏️ Ubytovanie'], ['rest', '🍽️ Reštaurácia'], ['wellness', '🧖 Wellness & Bazén'],
    ['gym', '💪 Fitness'], ['cinema', '🎬 Kino'], ['casino', '🎰 Kasíno'],
    ['skybar', '🍹 Sky Bar'], ['heli', '🚁 Heliport'], ['east', '🏰 Východné krídlo'],
    ['tips', '🫙 Prepitné & Kufre'], ['recycle', '♻️ Recyklácia'], ['events', '🎉 Špeciálne udalosti']
  ];
  const topIncome = incLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.income[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topIncome && topIncome.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('🏆 Najvyšší príjem: {category} · ${amount}', { category: t(topIncome.lbl), amount: topIncome.value });
    inCard.appendChild(top);
  }
  incLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.income[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalIn > 0 ? Math.min(100, Math.max(0, v / tot.totalIn * 100)) : 0}%;background:#22c55e"></div>`;
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    r.appendChild(share);
    inCard.appendChild(r);
  });
  body.appendChild(inCard);

  const outCard = document.createElement('div'); outCard.className = 'fin-card';
  outCard.innerHTML = `<div class="item-name" style="color:#f87171">${t('📉 Prevádzkové výdavky')}</div>`;
  const expLabels = [
    ['wages', '👥 Mzdy zamestnancov'], ['power', '⚡ Elektrina'], ['water', '🚰 Voda'],
    ['food', '🍲 Jedlo & kuchyňa'], ['linen', '🧺 Uteráky & bielizeň'],
    ['cleaning', '🧹 Čistiace prostriedky'], ['repairs', '🔧 Opravy porúch'], ['maint', '🛠️ Údržba hotela'],
    ['thief', t('🚨 Krádeže zlodejov')]
  ];
  const topExpense = expLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.expense[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topExpense && topExpense.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('📌 Najvyšší výdavok: {category} · ${amount}', { category: t(topExpense.lbl), amount: topExpense.value });
    outCard.appendChild(top);
  }
  expLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.expense[k] || 0);
    if(k === 'thief' && v <= 0) return;
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalOut > 0 ? Math.min(100, Math.max(0, v / tot.totalOut * 100)) : 0}%;background:#ef4444"></div>`;
    r.appendChild(share);
    outCard.appendChild(r);
  });
  body.appendChild(outCard);
}

$('finTabOver').onclick = () => {
  activeFinTab = 'over';
  $('finTabOver').classList.add('active'); $('finTabPrice').classList.remove('active');
  renderFinanceModal();
};
$('finTabPrice').onclick = () => {
  activeFinTab = 'price';
  $('finTabPrice').classList.add('active'); $('finTabOver').classList.remove('active');
  renderFinanceModal();
};

/* ===== ÚSPECHY & FARBY HOTELA ===== */
let activeAchTab = 'list';
function renderAchModal(){
  if(!G) return;
  const body = $('achBody'); if(!body) return;
  body.innerHTML = '';

  if(activeAchTab === 'theme'){
    const curTheme = (G.S && G.S.theme) || 'default';
    HOTEL_THEMES.forEach(th => {
      const owned = !th.reqAch || (G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[th.reqAch]);
      const active = curTheme === th.id;
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${th.icon} ${t(th.name)}</div><div class="item-desc">${t(th.desc)}</div>`;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'gold');
      if(active){ btn.textContent = t('Aktívna'); btn.disabled = true; }
      else if(owned){ btn.textContent = t('Nastaviť'); btn.onclick = () => equipTheme(th.id); }
      else{ btn.textContent = t('🔒 Zamknuté'); btn.disabled = true; }
      row.appendChild(info); row.appendChild(btn); body.appendChild(row);
    });
    return;
  }

  const ach = (G.S && G.S.achievements) || makeDefaultAchievements();
  ACHIEVEMENTS.forEach(ac => {
    const unlocked = !!(ach.unlocked && ach.unlocked[ac.id]);
    const claimed = !!(ach.claimed && ach.claimed[ac.id]);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    info.innerHTML = `<div class="item-name">${ac.icon} ${t(ac.name)} ${claimed ? '✅' : unlocked ? '⭐' : '🔒'}</div>` +
      `<div class="item-desc">${t(ac.desc)}<br><b style="color:#86efac">${t('Odmena')}: +$${ac.cash} &amp; +${ac.pts} ${t('Prestige b.')}</b></div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (claimed ? 's' : unlocked ? 'gold' : 's');
    if(claimed){ btn.textContent = t('Prevzaté'); btn.disabled = true; }
    else if(unlocked){ btn.textContent = t('🎁 Prevziať'); btn.onclick = () => claimAchievement(ac.id); }
    else{ btn.textContent = t('Nedokončené'); btn.disabled = true; }
    row.appendChild(info); row.appendChild(btn); body.appendChild(row);
  });
}

$('achTabList').onclick = () => {
  activeAchTab = 'list';
  $('achTabList').classList.add('active'); $('achTabTheme').classList.remove('active');
  renderAchModal();
};
$('achTabTheme').onclick = () => {
  activeAchTab = 'theme';
  $('achTabTheme').classList.add('active'); $('achTabList').classList.remove('active');
  renderAchModal();
};

let prConfirmUntil = 0;
function renderWorldModal(){
  if(!G) return;
  const box = $('worldList'); box.innerHTML = '';
  const pr0 = G.S.pr, ready = prestigeReady(), maxB = bl().length, wId = curWorldId();
  const nextId = Math.min(wId + 1, WORLDS.length - 1), nextName = WORLDS[nextId].name;
  const gain = prestigeGain();
  const runEarned = Math.max(0, ((G.S.stats && G.S.stats.earned) || 0) - (pr0.runStart || 0));
  const nextPtGoal = 8000;
  const progPct = cl(Math.round((runEarned % nextPtGoal) / nextPtGoal * 100), 0, 100);

  const pbox = document.createElement('div'); pbox.className = 'item-row'; pbox.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;border:2px solid #a855f7';
  const pinfo = document.createElement('div'); pinfo.className = 'item-info';
  pinfo.innerHTML = `<div class="item-name">${t('🌟 Prestige · body: {points} (celkovo {total}, ×{count})', { points: pr0.pts, total: pr0.total, count: pr0.count })}</div>` +
    `<div class="item-desc">${ready
      ? t('Hotel je dokončený! Prestige ti dá <b>+{gain} bodov</b>. Resetuje peniaze, stavby, izby a AI tejto mapy a posunie ťa na: {next}. Zostane oblečenie, štatistiky a strom schopností.', { gain, next: wId === nextId ? t('rovnakú mapu (poslednú)') : t(nextName) })
      : t('Dostupný po postavení všetkého na tejto mape ({built}/{total}). Progres k ďalšiemu Prestige bodu: {progress}%', { built: curBuilt(), total: maxB, progress: progPct })}</div>` +
    (!ready ? `<div class="mini-bar" style="margin-top:6px"><div class="mini-bar-fill" style="width:${progPct}%;background:#a855f7"></div></div>` : '');

  const pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'item-act gold';
  const confirming = Date.now() < prConfirmUntil;
  pbtn.textContent = role === 'guest'
    ? t('Iba hostiteľ môže spustiť Prestige.')
    : ready ? (confirming ? t('❗ Naozaj? Ťukni znova') : t('🌟 Prestige (+{gain})', { gain })) : t('🔒 Prestige (nedokončené)');
  pbtn.disabled = !ready || role === 'guest';
  pbtn.onclick = () => {
    if(role === 'guest') return;
    if(Date.now() < prConfirmUntil){ prConfirmUntil = 0; prestige(); }
    else { prConfirmUntil = Date.now() + 4000; renderWorldModal(); setTimeout(() => { if(Date.now() >= prConfirmUntil && document.body.classList.contains('modal-world')) renderWorldModal(); }, 4100); }
  };
  const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'item-act s';
  tbtn.textContent = t('🌳 Strom schopností ({points} b.)', { points: pr0.pts });
  tbtn.onclick = () => { document.body.classList.remove('modal-world'); renderPrestigeModal(); document.body.classList.add('modal-prestige'); };
  pbox.appendChild(pinfo); pbox.appendChild(pbtn); pbox.appendChild(tbtn); box.appendChild(pbox);

  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const mB = (WORLD_BUILDS[w.id] || []).length, bankAmt = Math.floor(ws.bank || 0);
    const resDef = w.resource || { name: 'Zásoby', icon: '📦' };
    const resAmt = Math.floor(ws.resource || 0);

    /* Aktuálna kapitola sveta */
    const curCh = (w.chapters && w.chapters[ws.chapterIndex || 0]) || null;
    const chProg = (active && typeof getChapterObjectiveProgress === 'function') ? getChapterObjectiveProgress(w.id) : null;

    const row = document.createElement('div'); row.className = 'item-row'; row.style.flexDirection = 'column'; row.style.alignItems = 'stretch';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · ${t('Stavby')}: ${ws.built}/${mB} · ${resDef.icon} ${resAmt}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    let chHtml = '';
    if(unlocked && curCh){
      chHtml = `<div style="font-size:11.5px;color:#fde047;margin-top:4px">📜 ${t('Kapitola')}: <b>${t(curCh.name)}</b> (${t(curCh.desc)})</div>`;
    }

    info.innerHTML = `<div class="item-name">${w.icon} ${t(w.name)} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${t(w.desc)}</div>${chHtml}`;

    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;justify-content:flex-end';

    if(active && chProg && chProg.done){
      const chBtn = document.createElement('button'); chBtn.type = 'button';
      chBtn.className = 'item-act gold';
      chBtn.textContent = t('🎁 Prevziať kapitolu');
      chBtn.onclick = () => { claimChapter(w.id); renderWorldModal(); };
      btnRow.appendChild(chBtn);
    }

    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = t('Aktívny'); btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? t('Prejsť ({amount})', { amount: '$' + bankAmt }) : t('Prepnúť');
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = t('🔒 Prestige'); btn.disabled = true;
    }
    btnRow.appendChild(btn);
    row.appendChild(info); row.appendChild(btnRow); box.appendChild(row);
  });
}

function renderPrestigeModal(){
  if(!G) return;
  const box = $('prestigeList'); if(!box) return;
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'item-name'; head.style.cssText = 'font-size:16px;margin-bottom:6px';
  head.textContent = t('🌟 Body na minutie: {points}', { points: G.S.pr.pts });
  box.appendChild(head);
  Object.keys(PRESTIGE_BRANCHES).forEach(bid => {
    const br = PRESTIGE_BRANCHES[bid];
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === bid && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    const branchTitle = document.createElement('div'); branchTitle.className = 'item-name'; branchTitle.style.cssText = 'margin:10px 0 4px;font-size:14px;opacity:.9';
    branchTitle.textContent = `${br.icon} ${t(br.name)} · ${t('úrovne')}: ${sum}`;
    box.appendChild(branchTitle);
    PRESTIGE_SKILLS.filter(o => o.branch === bid).forEach(sd => {
      const lvl = sk(sd.id), av = skillAvailable(sd);
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${sd.icon} ${t(sd.name)}${sd.capstone ? ' ⭐' : ''} [${lvl}/${sd.max}]</div><div class="item-desc">${t(sd.desc)}${(!av.ok && av.why && av.why !== 'MAX' && av.why !== 'Málo bodov') ? '<br>🔒 ' + t(av.why) : ''}</div>`;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'item-act g';
      btn.textContent = lvl >= sd.max ? 'MAX' : `${sd.cost[lvl]} b.`;
      btn.disabled = !av.ok;
      btn.onclick = () => skill(sd.id);
      row.appendChild(info); row.appendChild(btn); box.appendChild(row);
    });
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
    info.innerHTML = `<div class="item-name">${o.icon} ${t(o.name)}</div><div class="item-desc">${t(o.desc)}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'p');
    if(active){ btn.textContent = t('Oblečené'); btn.disabled = true; }
    else if(owned){
      btn.textContent = t('Obliecť');
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'stars'){
      btn.textContent = `⭐ ${o.cost.toFixed(1)}`; btn.disabled = G.S.rate < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'ach'){
      const achDone = G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[o.cost];
      btn.textContent = achDone ? t('Prevziať') : t('🔒 Úspech'); btn.disabled = !achDone;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else{
      btn.textContent = t('Kúpiť {amount}', { amount: '$' + o.cost }); btn.disabled = G.S.money < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderReviewsModal(){
  if(!G) return;
  const r = G.S.rate;
  const trend = typeof getRatingTrend === 'function' ? getRatingTrend() : { label: 'stabilné', change: 0 };
  const trendIcon = trend.label === 'rastúce' ? '📈' : trend.label === 'klesajúce' ? '📉' : '➡️';
  const perks = [];
  if(r >= 4.2) perks.push('🦸 Odomknutý oblek Superhrdina');
  if(r >= 4.5) perks.push('💎 +25 % VIP príjem & Sprepitné v pohári');
  if(r >= 4.7) perks.push('👑 Odomknutý Zlatý VIP oblek');
  if(r >= 4.8) perks.push('🏆 Zlatá socha v lobby!');
  const retList = Array.isArray(G.S.returning) ? G.S.returning : [];
  let satLine = '';
  if(Array.isArray(G.gs) && G.gs.length && typeof getGuestSatAvg === 'function'){
    const avgSat = Math.round(G.gs.reduce((a, g) => a + getGuestSatAvg(g), 0) / G.gs.length);
    satLine = t(' · 😊 Spokojnosť hostí: {average}%', { average: avgSat });
  }
  $('reviewsSummary').textContent = t('Aktuálne hodnotenie: ⭐ {rating} / 5.00{sat} · 🔄 Stáli hostia: {returning}{perks}', {
    rating: r.toFixed(2), sat: satLine, returning: retList.length,
    perks: perks.length ? ' · ' + perks.map(perk => t(perk)).join(' | ') : t(' (Dosiahni ⭐ 4.2 pre prestížne obleky!)')
  });

  const list = $('reviewsList'); list.innerHTML = '';
  const trendCard = document.createElement('div'); trendCard.className = 'review-card';
  trendCard.style.borderColor = trend.label === 'klesajúce' ? '#fb7185' : trend.label === 'rastúce' ? '#4ade80' : '#38bdf8';
  trendCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${trendIcon} ${t('Trend hodnotenia')}</div><div style="color:#e2e8f0">${t(trend.label)} · ${Math.abs(trend.change)} ${t('bodov spokojnosti')}</div>`;
  list.appendChild(trendCard);
  if(retList.length > 0){
    const retCard = document.createElement('div'); retCard.className = 'review-card';
    retCard.style.borderColor = '#38bdf8';
    const preview = retList.slice(0, 4).map(rt => {
      const def = (typeof GUEST_TYPES !== 'undefined' && GUEST_TYPES[rt.type]) ? GUEST_TYPES[rt.type] : { icon: '👤' };
      return `${def.icon} ${rt.name} (${rt.visits || 1}×)`;
    }).join(', ');
    retCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${t('🔄 Vracajúci sa stáli hostia ({count})', { count: retList.length })}</div><div style="color:#cbd5e1">${preview}${retList.length > 4 ? '…' : ''}</div>`;
    list.appendChild(retCard);
  }
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    const reviewNameVars = Object.fromEntries(Object.entries(rv.nameVars || {}).map(([key, value]) => [key, t(value)]));
    const reviewName = rv.nameKey ? t(rv.nameKey, reviewNameVars) : rv.name;
    const reviewVars = Object.fromEntries(Object.entries(rv.textVars || {}).map(([key, value]) => [key, t(value)]));
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${reviewName}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${t(rv.textKey || rv.text, reviewVars)}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const retCount = Array.isArray(G.S.returning) ? G.S.returning.length : 0;
  const items = [
    { val: st.guests || 0, lbl: t('🛎️ Ubytovaní hostia') },
    { val: '$' + Math.floor(st.earned || 0), lbl: t('💵 Celkový zárobok') },
    { val: st.cleaned || 0, lbl: t('🧹 Upratané miestnosti') },
    { val: st.recycled || 0, lbl: t('♻️ Zrecyklovaný odpad') },
    { val: st.bags || 0, lbl: t('🧳 Doručené kufre') },
    { val: st.thieves || 0, lbl: t('🚨 Chytení zlodeji') },
    { val: st.coopTasks || 0, lbl: t('🤝 Dokončené Co-op úlohy') },
    { val: retCount, lbl: t('🔄 Stáli hostia') }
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
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>🚀 ${clItem.ver}</span><span style="color:#94a3b8;font-size:11.5px">${clItem.date}</span></div><div style="color:#e2e8f0">${t(clItem.notes)}</div>`;
    list.appendChild(card);
  });
}

function setBkStatus(txt, ok = true){
  const el = $('bkStatus');
  el.textContent = t(txt);
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.style.display = txt ? 'block' : 'none';
}

function renderAutoBackupList(){
  const list = $('autoBackupList');
  if(!list) return;
  list.innerHTML = '';
  if(role === 'guest'){
    list.textContent = t('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.');
    return;
  }
  const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
  const backups = readAutoBackups(key);
  if(!backups.length){
    list.textContent = t('Automatické zálohy sa zobrazia po prvom uložení.');
    return;
  }
  backups.forEach(backup => {
    const row = document.createElement('div');
    row.className = 'auto-backup-row';
    const date = new Date(backup.savedAt).toLocaleString();
    const label = document.createElement('span');
    label.textContent = t('Záloha z {date}', { date });
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'btn-amber';
    restore.textContent = t('Obnoviť');
    restore.onclick = () => {
      if(!window.confirm(t('Obnoviť tento uložený postup zo zálohy?'))) return;
      const currentIndex = readAutoBackups(key).findIndex(item => item.savedAt === backup.savedAt);
      if(currentIndex >= 0 && restoreAutoBackup(currentIndex)){
        setBkStatus('✅ Záloha obnovená.');
        renderAutoBackupList();
      }else{
        setBkStatus('❌ Záloha sa nedá obnoviť.', false);
      }
    };
    row.append(label, restore);
    list.appendChild(row);
  });
}

$('bbk').onclick = () => {
  setBkStatus('');
  $('backupText').value = '';
  renderAutoBackupList();
  document.body.classList.add('modal-backup');
};
$('bkClose').onclick = () => document.body.classList.remove('modal-backup');

let checkinDeadline = 0;
let checkinTimerHandle = null;

function closeCheckinMinigame(){
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = null;
  checkinDeadline = 0;
  document.body.classList.remove('modal-checkin');
}

function openCheckinMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-checkin')) return;
  const challenge = getCheckinChallenge();
  if(!challenge) return;
  jEnd();
  $('checkinGuest').textContent = t('{guest}, {type}', {
    guest: challenge.guestName,
    type: t(GUEST_TYPES[challenge.guestType]?.name || 'Turista')
  });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room].st === 0) choices.push(room);
  }
  if(!choices.length) return;
  choices.sort((a, b) => a - b);
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  const displayedChoices = choices.includes(challenge.room)
    ? [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4)
    : choices.slice(0, 4);
  $('checkinChoices').innerHTML = '';
  displayedChoices.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerCheckin(room); closeCheckinMinigame(); return; }
      const success = doCheckinAnswer(room, 'ck_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeCheckinMinigame();
      if(success){
        fx(580, 830, t('🛎️ Výborný Check-in!'));
      }else{
        G.S.stats.checkinStreak = 0;
        fx(580, 830, t('🎯 Check-in dopadol menej presne'));
        save();
      }
    };
    $('checkinChoices').appendChild(button);
  });
  checkinDeadline = nowt() + 12000;
  $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: 12 });
  document.body.classList.add('modal-checkin');
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((checkinDeadline - nowt()) / 1000));
    $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.checkinStreak = 0;
      closeCheckinMinigame();
      save();
    }
  }, 250);
}
$('checkinClose').onclick = closeCheckinMinigame;

let luggageDeadline = 0;
let luggageTimerHandle = null;

function closeLuggageMinigame(){
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = null;
  luggageDeadline = 0;
  document.body.classList.remove('modal-luggage');
}

function openLuggageMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-luggage')) return;
  const challenge = getLuggageChallenge();
  if(!challenge) return;
  jEnd();
  $('luggageGuest').textContent = t('Kufor od hosťa: {guest}', { guest: challenge.guestName });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room] && G.rooms[room].st !== 0) choices.push(room);
  }
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  choices.sort((a, b) => a - b);
  const displayed = [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4);
  $('luggageChoices').innerHTML = '';
  displayed.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerLuggage(room); closeLuggageMinigame(); return; }
      const success = doLuggageAnswer(room, 'lg_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeLuggageMinigame();
      if(success){
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Batožina triedená!'));
      }else{
        G.S.stats.luggageStreak = 0;
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Nesprávna izba'));
        save();
      }
    };
    $('luggageChoices').appendChild(button);
  });
  luggageDeadline = nowt() + 10000;
  $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: 10 });
  document.body.classList.add('modal-luggage');
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((luggageDeadline - nowt()) / 1000));
    $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.luggageStreak = 0;
      closeLuggageMinigame();
      save();
    }
  }, 250);
}
$('luggageClose').onclick = closeLuggageMinigame;

$('bkExportBtn').onclick = () => {
  try{
    if(G && (role === 'solo' || role === 'host')) save();
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.12.0';
    const data = (G && (role === 'solo' || role === 'host'))
      ? { saveVersion: sVer, appVersion: aVer, S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }
      : readSaved(role === 'host', role === 'host' ? getActiveCoopSaveSlot() : getActiveSaveSlot());
    if(!data || !data.S){ setBkStatus('Zatiaľ nemáš žiadny uložený hotel!', false); return; }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    $('backupText').value = b64;
    if(navigator.clipboard) navigator.clipboard.writeText(b64).catch(() => {});
    setBkStatus('✅ Kód vygenerovaný a skopírovaný do schránky!');
  }catch(_){ setBkStatus('❌ Nepodarilo sa exportovať zálohu.', false); }
};

$('bkImportBtn').onclick = () => {
  if(role === 'guest'){ setBkStatus('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.', false); return; }
  const raw = $('backupText').value.trim();
  if(!raw){ setBkStatus('Vlož najprv kód zálohy do rámčeka!', false); return; }
  try{
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    const migrated = migrateSave(parsed);
    if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    const isCoop=role==='host';
    persistSaveData(isCoop?coopSaveSlotKey():saveSlotKey(), migrated, jsonStr);
    if(isCoop)refreshCoopSaveButton();else refreshSaveButton();
    if(G && (role === 'solo' || role === 'host')){ loadSavedDataIntoG(migrated); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

document.querySelectorAll('[data-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.saveSlot);
    if(!selectSaveSlot(slot))return;
    refreshSaveButton();
  };
});
document.querySelectorAll('[data-coop-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.coopSaveSlot);
    if(selectCoopSaveSlot(slot))refreshCoopSaveButton();
  };
});
if($('deleteSaveBtn'))$('deleteSaveBtn').onclick=()=>{
  if(!sv || !window.confirm(t('Vymazať uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:getActiveSaveSlot()+1})))return;
  if(deleteSaveSlot(getActiveSaveSlot(),false))setMsg(t('Sólo uloženie bolo vymazané.'));
};
if($('deleteCoopSaveBtn'))$('deleteCoopSaveBtn').onclick=()=>{
  const slot=getActiveCoopSaveSlot(),row=getCoopSaveSlotSummaries()[slot];
  if(!row.occupied || !window.confirm(t('Vymazať Co-op uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:slot+1})))return;
  if(deleteSaveSlot(slot,true))setMsg(t('Co-op uloženie bolo vymazané.'));
};
if($('continueCoopBtn'))$('continueCoopBtn').onclick=()=>startNet(true,{continueSaved:true});
if($('heatmapBtn'))$('heatmapBtn').onclick=()=>{
  heatmapEnabled=!heatmapEnabled;
  if(G&&G.S&&G.S.settings)G.S.settings.heatmap=heatmapEnabled;
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  save();
  if(typeof draw==='function')draw(0);
};
if($('postcardBtn'))$('postcardBtn').onclick=downloadPostcard;
if($('contrastBtn'))$('contrastBtn').onclick=()=>{
  const active=document.body.classList.toggle('high-contrast');
  if(G&&G.S&&G.S.settings)G.S.settings.highContrast=active;
  $('contrastBtn').setAttribute('aria-pressed',String(active));
  try{localStorage.setItem('hotel_tycoon_high_contrast',active?'1':'0');}catch(_){}
  save();
};
try{
  if(localStorage.getItem('hotel_tycoon_high_contrast')==='1'){
    document.body.classList.add('high-contrast');
    if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed','true');
  }
}catch(_){}

$('staffBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastStaffSig = ''; renderStaffModal(); document.body.classList.add('modal-staff'); };
$('staffClose').onclick = () => document.body.classList.remove('modal-staff');
$('finBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastFinSig = ''; renderFinanceModal(); document.body.classList.add('modal-finance'); };
$('finClose').onclick = () => document.body.classList.remove('modal-finance');
$('achBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderAchModal(); document.body.classList.add('modal-ach'); };
$('achClose').onclick = () => document.body.classList.remove('modal-ach');
$('worldBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); };
$('worldClose').onclick = () => document.body.classList.remove('modal-world');
{ const pcb = $('prestigeClose'); if(pcb) pcb.onclick = () => { document.body.classList.remove('modal-prestige'); lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); }; }
$('wardrobeBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWardrobeSig = ''; renderWardrobeModal(); document.body.classList.add('modal-wardrobe'); };
$('wardrobeClose').onclick = () => document.body.classList.remove('modal-wardrobe');
$('reviewsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
if($('hudRes')) $('hudRes').onclick = () => { if(!G || inMenu()) return; const wb = $('worldBtn'); if(wb) wb.click(); };
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  const sec = txt => { const d = document.createElement('div'); d.textContent = txt; d.className = 'upgrade-section'; list.appendChild(d); };
  const mkBtn = (id, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'upgrade-btn'; b.onclick = fn; list.appendChild(b); return b; };
  if(activeUpTab === 'hire'){
    sec(t('Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}', {
      built: curBuilt(), slots: staffExpansionSlots()
    }));
    sec(t('Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.', { money: Math.floor(G.S.money) }));
    for(const k in STAFF) mkBtn('h' + k, () => hire(k));
  }else if(activeUpTab === 'bots'){
    const stf = (G && G.S && G.S.staff) || {};
    let any = false;
    for(const k in STAFF){
      if(!(stf[k] > 0)) continue;
      any = true;
      sec(`${STAFF[k].icon} ${STAFF[k].name}${STAFF[k].max > 1 ? ' (×' + stf[k] + ')' : ''}`);
      for(const t in BOT_UP) mkBtn('b' + k + '_' + t, () => botUp(k, t));
    }
    lastBotSig = botSig();
    if(!any) sec('Zatiaľ nemáš nikoho. Najprv najmi zamestnanca v záložke ➕ Nábor AI.');
  }else{
    for(const k in UPS){
      if(UPS[k].tab !== 'player') continue;
      mkBtn('u' + k, () => buy(k));
    }
  }
}

let lastBotSig = '', lastPrSig = '', lastStaffSig = '', lastFinSig = '', lastDailyChallengeSig = '', lastChapterSig = '';
function botSig(){ const stf = (G && G.S && G.S.staff) || {}; return STAFF_KINDS.map(k => stf[k] > 0 ? 1 : 0).join(''); }

(function(){
  const u = $('up');
  u.innerHTML = `<div class="modal-title" style="text-align:center;margin-bottom:2px">🏢 Kancelária vylepšení</div>
    <div class="up-tabs"><button type="button" id="tabPlayer" class="up-tab active">🏃 Hráč</button><button type="button" id="tabHire" class="up-tab">➕ Nábor AI</button><button type="button" id="tabBots" class="up-tab">⬆️ Vylepšenia AI</button></div>
    <div id="upList"></div><button type="button" id="upClose">Zavrieť</button>`;
  const tabMap = { tabPlayer: 'player', tabHire: 'hire', tabBots: 'bots' };
  Object.keys(tabMap).forEach(id => {
    $(id).onclick = () => {
      activeUpTab = tabMap[id];
      Object.keys(tabMap).forEach(o => $(o).classList.toggle('active', o === id));
      renderUpgradesList();
    };
  });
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

function addStickyModalClose(container,targetId){
  if(!container || container.querySelector('.modal-sticky-close'))return;
  const button=document.createElement('button');
  button.type='button';
  button.className='modal-sticky-close';
  button.textContent='✕';
  button.setAttribute('aria-label',t('Zavrieť'));
  button.title=t('Zavrieť');
  button.onclick=()=>{const target=$(targetId);if(target)target.click();};
  container.prepend(button);
}

[
  ['#audioModal .modal-box','audioClose'],
  ['#confirmModal .modal-box','confNo'],
  ['#staffModal .modal-box','staffClose'],
  ['#financeModal .modal-box','finClose'],
  ['#achModal .modal-box','achClose'],
  ['#worldModal .modal-box','worldClose'],
  ['#prestigeModal .modal-box','prestigeClose'],
  ['#wardrobeModal .modal-box','wardrobeClose'],
  ['#reviewsModal .modal-box','reviewsClose'],
  ['#statsModal .modal-box','statsClose'],
  ['#checkinModal .modal-box','checkinClose'],
  ['#luggageModal .modal-box','luggageClose'],
  ['#changelogModal .modal-box','changelogClose'],
  ['#backupModal .modal-box','bkClose'],
  ['#up','upClose']
].forEach(([selector,target])=>addStickyModalClose(document.querySelector(selector),target));

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};
$('hqBtn').onclick = openHQPanel;

function closeMobileHudMenu(){
  document.body.classList.remove('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'false');
}

function openMobileHudMenu(){
  jEnd();
  document.body.classList.add('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'true');
}

if($('mobileHudMenuBtn')) $('mobileHudMenuBtn').onclick = () => {
  if(document.body.classList.contains('mobile-hud-open')) closeMobileHudMenu();
  else openMobileHudMenu();
};
if($('mobileHudMenuClose')) $('mobileHudMenuClose').onclick = closeMobileHudMenu;
document.querySelectorAll('[data-mobile-action]').forEach(button => {
  button.onclick = () => {
    const targetId = button.dataset.mobileAction;
    closeMobileHudMenu();
    const target = $(targetId);
    if(target) target.click();
  };
});

function closeDailyCalendar(){
  document.body.classList.remove('modal-daily-calendar');
  if($('dailyCalendarModal'))$('dailyCalendarModal').setAttribute('aria-hidden','true');
}

function renderDailyCalendar(selectedDay = ''){
  const data=typeof getDailyCalendarMonth==='function'?getDailyCalendarMonth():null;
  const grid=$('dailyCalendarGrid'),detail=$('dailyCalendarDetail');
  if(!data || !grid || !detail)return;
  const locale={sk:'sk-SK',en:'en-GB',cz:'cs-CZ',ru:'ru-RU'}[currentLang]||'sk-SK';
  const monthName=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'})
    .format(new Date(Date.UTC(data.year,data.month-1,1)));
  $('dailyCalendarMonth').textContent=monthName;
  const days=data.days.filter(Boolean);
  const claimed=days.filter(day=>day.status==='claimed').length;
  const complete=days.filter(day=>day.status==='complete').length;
  const missed=days.filter(day=>day.status==='missed').length;
  const unknown=days.filter(day=>day.status==='unknown').length;
  $('dailyCalendarSummary').textContent=t('Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}',{claimed,complete,missed,unknown});
  grid.innerHTML='';
  ['Po','Ut','St','Št','Pi','So','Ne'].forEach(key=>{
    const weekday=document.createElement('span');
    weekday.className='daily-calendar-weekday';
    weekday.textContent=t(key);
    grid.appendChild(weekday);
  });
  const statusKeys={claimed:'Odmena vyzdvihnutá',complete:'Hotové, odmena čaká',missed:'Nesplnené',today:'Dnes',future:'Ešte nezačalo',unknown:'Bez záznamu'};
  const icon={claimed:'✓',complete:'!',missed:'×',today:'•',future:'·',unknown:'?'};
  data.days.forEach(day=>{
    if(!day){
      const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.appendChild(blank);return;
    }
    const button=document.createElement('button');
    button.type='button';
    button.className=`daily-calendar-day ${day.status}`;
    button.textContent=`${day.number}\n${icon[day.status]}`;
    button.title=`${day.day} · ${t(statusKeys[day.status])}`;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(day.day===(selectedDay||data.current)));
    button.onclick=()=>renderDailyCalendar(day.day);
    grid.appendChild(button);
  });
  const selected=days.find(day=>day.day===(selectedDay||data.current))||days.find(day=>day.day===data.current);
  if(!selected)return;
  const challenge=selected.challenge;
  const currentStatus=t(statusKeys[selected.status]);
  detail.textContent=`${selected.day} · ${t(challenge.label)} — ${t('Postup: {current}/{target}',{current:challenge.progress||0,target:challenge.target})} · ${currentStatus}.`;
  const claim=$('dailyCalendarClaim');
  const canClaim=selected.day===data.current && selected.status==='complete' && !challenge.claimed;
  claim.style.display=canClaim?'block':'none';
  claim.textContent=t('🎁 VYZDVIHNI ${amount} + surovinu',{amount:Math.round(getScaledTaskReward(challenge.reward,18)*(1+0.15*sk('eco_events')))});
  claim.onclick=()=>{
    if(claimDailyChallenge())renderDailyCalendar(data.current);
    else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
  };
}

if($('dailyCalendarBtn'))$('dailyCalendarBtn').onclick=()=>{
  closeMobileHudMenu();
  jEnd();
  renderDailyCalendar();
  document.body.classList.add('modal-daily-calendar');
  $('dailyCalendarModal').setAttribute('aria-hidden','false');
};
if($('dailyCalendarClose'))$('dailyCalendarClose').onclick=closeDailyCalendar;
if($('dailyCalendarModal'))$('dailyCalendarModal').onclick=event=>{
  if(event.target===$('dailyCalendarModal'))closeDailyCalendar();
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('modal-daily-calendar'))closeDailyCalendar();
});

let lastTutorialSignature = '';
function renderTutorialPanel(active){
  if(typeof updateTutorial !== 'function') return;
  const state = updateTutorial();
  const visible = active && role !== 'guest' && curWorldId() === 0 && state && !state.skipped && state.step < TUTORIAL_STEPS.length;
  let panel = $('tutorialPanel');
  if(!visible){ if(panel) panel.hidden = true; return; }
  if(!panel){
    panel = document.createElement('aside'); panel.id = 'tutorialPanel'; panel.setAttribute('aria-label', t('Tutoriál'));
    document.body.appendChild(panel);
  }
  panel.hidden = false;
  const signature = `${state.step}|${currentLang}`;
  if(signature === lastTutorialSignature) return;
  lastTutorialSignature = signature;
  panel.innerHTML = '';
  const title = document.createElement('b');
  title.textContent = t('Tutoriál {step}/4', { step: state.step + 1 });
  const hint = document.createElement('p'); hint.textContent = t(TUTORIAL_STEPS[state.step].text);
  const action = document.createElement('button'); action.type = 'button'; action.id = 'tutorialAction';
  action.textContent = t(TUTORIAL_STEPS[state.step].action); action.onclick = tutorialAction;
  const skip = document.createElement('button'); skip.type = 'button'; skip.id = 'tutorialSkip';
  skip.textContent = t('Preskočiť tutoriál'); skip.onclick = () => { skipTutorial(); renderTutorialPanel(false); };
  panel.append(title, hint, action, skip);
}

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();
  renderTutorialPanel(activeGame);

  if(activeGame && typeof checkAchievements === 'function') checkAchievements();

  /* Kapitoly sveta HUD */
  const mStr = activeGame ? ('💵 $' + Math.floor(G.S.money).toLocaleString()) : '💵 $0';
  if(mStr !== lastHudMoney){
    lastHudMoney = mStr;
    const hudM = $('hudMoney');
    if(hudM) hudM.textContent = mStr;
  }
  /* Hodnotenie hotela a ikona aktuálneho sveta v HUD (predtým sa nikdy neaktualizovali a ostali na ⭐ 3.0 / 🏙️) */
  const rateStr = '⭐ ' + (activeGame && Number.isFinite(G.S.rate) ? G.S.rate.toFixed(1) : '3.0');
  if(rateStr !== lastHudRate){
    lastHudRate = rateStr;
    const hudR = $('hudRate');
    if(hudR) hudR.textContent = rateStr;
  }
  const worldDef = activeGame && typeof getWorld === 'function' ? getWorld() : null;
  const worldStr = worldDef ? worldDef.icon : '🏙️';
  if(worldStr !== lastHudWorld){
    lastHudWorld = worldStr;
    const hudW = $('hudWorld');
    if(hudW){ hudW.textContent = worldStr; hudW.title = worldDef ? t(worldDef.name) : ''; }
  }
  /* Špeciálna mena aktuálneho sveta (Kontakty, Slnečné body, Energia…) vedľa peňazí */
  const resDef = worldDef && worldDef.resource ? worldDef.resource : null;
  const resAmt = activeGame && resDef ? Math.floor(Number(getWorldState().resource) || 0) : 0;
  const resStr = (resDef ? resDef.icon : '🤝') + ' ' + resAmt.toLocaleString();
  if(resStr !== lastHudRes){
    lastHudRes = resStr;
    const hudRes = $('hudRes');
    if(hudRes){ hudRes.textContent = resStr; hudRes.title = resDef ? t(resDef.name) : ''; }
  }
  const curCh = activeGame && typeof getCurrentChapter === 'function' ? getCurrentChapter() : null;
  const chProg = activeGame && typeof getChapterObjectiveProgress === 'function' ? getChapterObjectiveProgress() : null;
  const chapterClaimed=!!(curCh && getWorldState().chapterClaimed && getWorldState().chapterClaimed[curCh.id]);
  const showChapter=!!(curCh && chProg && chProg.pct>0 && !chapterClaimed);
  let chBanner = $('chapterBanner');
  if(!chBanner && $('bannersStack')){
    chBanner = document.createElement('div');
    chBanner.id = 'chapterBanner';
    chBanner.setAttribute('role','status');
    chBanner.setAttribute('aria-live','polite');
    $('bannersStack').prepend(chBanner);
  }
  document.body.classList.toggle('has-chapter', showChapter);
  if(chBanner){
    if(showChapter){
      const chSig = `${curCh.id}|${chProg.pct}|${chProg.done}|${currentLang}`;
      if(chSig !== lastChapterSig){
        lastChapterSig = chSig;
        chBanner.innerHTML = '';
        const chLabel = document.createElement('span');
        chLabel.className='chapter-title';
        chLabel.textContent = t(chProg.done ? '🏆 Kapitola splnená: {name}' : '📜 Kapitola: {name} · {pct}%', {
          name: t(curCh.name), pct: chProg.pct
        });
        chBanner.appendChild(chLabel);
        const description=document.createElement('small');
        description.className='chapter-description';
        description.textContent=t(curCh.desc);
        chBanner.appendChild(description);
        const progress=document.createElement('div');
        progress.className='chapter-progress';
        progress.setAttribute('role','progressbar');
        progress.setAttribute('aria-valuemin','0');
        progress.setAttribute('aria-valuemax','100');
        progress.setAttribute('aria-valuenow',String(chProg.pct));
        const fill=document.createElement('span');
        fill.style.width=`${chProg.pct}%`;
        progress.appendChild(fill);
        chBanner.appendChild(progress);
        if(chProg.done){
          const clBtn = document.createElement('button');
          clBtn.type = 'button';
          clBtn.className = 'daily-challenge-claim';
          clBtn.textContent = t('🎁 VYZDVIHNI ODMENU');
          clBtn.onclick = () => {
            if(claimChapter()){lastChapterSig='';upUI();}
            else setMsg(t('Kapitolu sa nepodarilo prevziať. Skontroluj pripojenie a skús znova.'));
          };
          chBanner.appendChild(clBtn);
        }
      }
    }else if(lastChapterSig || chBanner.childNodes.length){
      lastChapterSig = '';
      chBanner.innerHTML = '';
    }
  }

  const challenge = activeGame && typeof getDailyChallenge === 'function' ? getDailyChallenge() : null;
  const dailyBanner = $('dailyChallengeBanner');
  const showDailyChallenge=!!(challenge && !challenge.claimed);
  document.body.classList.toggle('has-daily-challenge', showDailyChallenge);
  if(dailyBanner){
    if(showDailyChallenge){
      const signature = `${challenge.day}|${challenge.id}|${challenge.progress}|${challenge.claimed}|${role}|${currentLang}|${getScaledTaskReward(challenge.reward, 18)}|${sk('eco_events')}`;
      if(signature !== lastDailyChallengeSig){
        lastDailyChallengeSig = signature;
        dailyBanner.innerHTML = '';
        const label = document.createElement('span');
        label.textContent = t(challenge.claimed ? '✅ Denná výzva splnená' : '🌟 Denná výzva: {challenge} ({current}/{target})', {
          challenge: t(challenge.label), current: challenge.progress, target: challenge.target
        });
        dailyBanner.appendChild(label);
        if(challenge.modifier){
          const resource = WORLD_DEFS[challenge.rewardWorld || 0].resource;
          const info = document.createElement('small');
          info.textContent = t('{modifier} · Odmena: {amount} {resource}', {
            modifier: t(challenge.modifier.label), amount: challenge.resourceReward, resource: t(resource.name)
          });
          dailyBanner.appendChild(info);
        }
        if(challenge.progress >= challenge.target && !challenge.claimed){
          const claim = document.createElement('button');
          claim.type = 'button';
          claim.className = 'daily-challenge-claim';
          claim.textContent = t('🎁 VYZDVIHNI ${amount} + surovinu', {
            amount: Math.round(getScaledTaskReward(challenge.reward, 18) * (1 + 0.15 * sk('eco_events')))
          });
          claim.onclick = () => {
            if(claimDailyChallenge()){lastDailyChallengeSig='';upUI();}
            else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
          };
          dailyBanner.appendChild(claim);
        }
      }
    }else if(lastDailyChallengeSig || dailyBanner.childNodes.length){
      lastDailyChallengeSig = '';
      dailyBanner.innerHTML = '';
    }
  }

  const hasCoopTask = activeGame && net && connected() && G.S && G.S.coopTask;
  document.body.classList.toggle('has-coop-task', !!hasCoopTask);
  if(hasCoopTask){
    const ct = G.S.coopTask;
    const banner = $('coopTaskBanner');
    if(banner) banner.textContent = t('🤝 {task}: {current}/{target} (+${reward})', {
     task: t(ct.label), current: ct.cur, target: ct.target,
     reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(ct.reward, 15) : ct.reward
    });
  }

  const roleBtn = $('coopRoleBtn');
  if(roleBtn){
    const curR = (G.S && G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
    const defR = COOP_ROLES[curR] || COOP_ROLES.all;
    roleBtn.textContent = t(defR.label.split(' ')[0] + ' Rola');
    roleBtn.title = `${t(defR.label)} — ${t(defR.desc)}`;
  }

  const hasBoost = activeGame && G.boost && G.boost.rem > 0;
  document.body.classList.toggle('has-boost', !!hasBoost);
  if(hasBoost) $('boostHud').textContent = t('🧳 {boost} · {seconds}s', {
    boost: t(G.boost.type === 'speed' ? '⚡ 2x Rýchlosť' : '💰 2x Zárobok'), seconds: Math.ceil(G.boost.rem)
  });

  const hasBus = activeGame && G.bus && G.bus.active;
  document.body.classList.toggle('has-bus', !!hasBus);
  if(hasBus) $('bonus-banner').textContent = t('🚌 AUTOBUS TURISTOV ({served}/{total})', { served: G.bus.served, total: G.bus.total });

  const hasVip = activeGame && G.vip && G.vip.active;
  document.body.classList.toggle('has-vip', !!hasVip);
  if(hasVip) $('vipBanner').textContent = t('👑 VIP INŠPEKCIA · {seconds}s', { seconds: Math.max(0, Math.ceil(G.vip.rem)) });

  const hasRush = activeGame && G.rush && G.rush.active;
  document.body.classList.toggle('has-rush', !!hasRush);
  if(hasRush){
    const goals = G.rush.goals;
    if(goals){
      const stat = G.S.stats || makeDefaultStats();
      const guest = Math.min(goals.guests.target, Math.max(0, (stat.guests || 0) - goals.guests.base));
      const clean = Math.min(goals.cleaned.target, Math.max(0, (stat.cleaned || 0) - goals.cleaned.base));
      const bags = Math.min(goals.bags.target, Math.max(0, (stat.bags || 0) - goals.bags.base));
      $('rushBanner').textContent = t('🔥 RUSH · {seconds}s · {guests}/4 hostia · {clean}/3 uprat · {bags}/2 kufre', {
        seconds: Math.max(0, Math.ceil(G.rush.rem)),
        guests: guest,
        clean,
        bags
      });
    }else{
      $('rushBanner').textContent = t('🔥 RUSH HOUR · {seconds}s', { seconds: Math.max(0, Math.ceil(G.rush.rem)) });
    }
  }

  const hasFever = activeGame && G.fever && G.fever.rem > 0;
  document.body.classList.toggle('has-fever', !!hasFever);
  if(hasFever) $('feverBanner').textContent = t('⚡ CO-OP FEVER (2x ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.fever.rem)) });

  const hasParty = activeGame && G.party && G.party.active;
  document.body.classList.toggle('has-party', !!hasParty);
  if(hasParty) $('partyBanner').textContent = t('🎉 VIP PÁRTY (+50% ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.party.rem)) });

  const hasHyg = activeGame && G.hygiene && G.hygiene.active;
  document.body.classList.toggle('has-hygiene', !!hasHyg);
  if(hasHyg){
    const streak = G.hygiene.streak || 0;
    $('hygieneBanner').textContent = t('🧼 HYGIENICKÁ KONTROLA ZA {seconds}s!{streak}', {
      seconds: Math.max(0, Math.ceil(G.hygiene.rem)),
      streak: streak > 0 ? t(' · Séria: {count}×', { count: streak }) : ''
    });
  }

  const evTxt = (activeGame && typeof getEventBannerText === 'function') ? getEventBannerText() : '';
  document.body.classList.toggle('has-event', !!evTxt);
  if(evTxt && $('eventBanner')) $('eventBanner').textContent = evTxt;

  const me = G.p[myId];
  const invN = me ? (me.st || 0) + (me.towels || 0) + (me.food || 0) + (me.trash || 0) : 0;
  const invBtn = $('clearInvBtn');
  if(invBtn){
    invBtn.style.display = (activeGame && invN > 0) ? 'flex' : 'none';
    const lbl = '🗑️' + invN; if(invBtn.textContent !== lbl) invBtn.textContent = lbl;
  }
  const hasAlert = activeGame && me && me.warn && me.warnT > 0;
  document.body.classList.toggle('has-alert', !!hasAlert);
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + t(me.warn);

  if(activeGame && document.body.classList.contains('modal-staff')){
    const m0 = G.npc && G.npc[0] ? Math.round(getStaffMeta(G.npc[0].k, G.npc[0].i || 0).energy / 5) : 0;
    const activitySig = (G.npc || []).map(n => `${n.k}${n.i || 0}:${n.navKey || ''}:${n.actIcon || ''}`).join('|');
    const sSig = `${botSig()}|${G.npc.length}|${m0}|${JSON.stringify(G.S.staffCfg)}|${activitySig}`;
    if(sSig !== lastStaffSig){ lastStaffSig = sSig; renderStaffModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-finance') && activeFinTab === 'over'){
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { totalIn: 0, totalOut: 0, occPct: 0 };
    const fSig = `${tot.totalIn}|${tot.totalOut}|${tot.occPct}|${JSON.stringify(G.S.eco.income)}|${JSON.stringify(G.S.eco.expense)}`;
    if(fSig !== lastFinSig){ lastFinSig = fSig; renderFinanceModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money / 50)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}|${G.S.pr.pts}|${G.S.pr.count}|${getWorldState().chapterIndex}`;
    if(wSig !== lastWorldSig){ lastWorldSig = wSig; renderWorldModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-prestige')){
    const pSig = G.S.pr.pts + '|' + JSON.stringify(G.S.pr.skills);
    if(pSig !== lastPrSig){ lastPrSig = pSig; renderPrestigeModal(); }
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
  const REQ_TXT = { rest: 'Reštauráciu', cinema: 'Kino', skybar: 'Sky Lounge Bar', heli: 'Heliport', aquapark: 'Aquapark' };
  if(activeUpTab === 'bots' && lastBotSig !== botSig()) renderUpgradesList();
  if(activeUpTab === 'hire') for(const k in STAFF){
    const b = $('h' + k); if(!b) continue;
    const d = STAFF[k], have = (G.S.staff && G.S.staff[k]) || 0;
    const locked = d.reqT && !hasT(d.reqT);
    const mx = staffMax(k);
    b.disabled = locked || have >= mx || G.S.money < hireCost(k);
    b.textContent = locked
      ? `${d.icon} ${t(d.name)} (${t('Postav')} ${t(REQ_TXT[d.reqT] || d.reqT)})`
      : `${d.icon} ${t('Najať')}: ${t(d.name)} [${have}/${mx}] ` + (have >= mx ? 'MAX' : '$' + hireCost(k));
  }
  if(activeUpTab === 'bots') for(const k in STAFF){
    if(!((G.S.staff && G.S.staff[k]) > 0)) continue;
    for(const upKey in BOT_UP){
      const b = $('b' + k + '_' + upKey); if(!b) continue;
      const l = (G.S.bu && G.S.bu[k] && G.S.bu[k][upKey]) || 0, def = BOT_UP[upKey];
      const nm = upKey === 'cap' ? STAFF[k].capName : def.name, ic = upKey === 'cap' ? STAFF[k].capIcon : def.icon;
      b.disabled = l >= def.max || G.S.money < botUpCost(k, upKey);
      b.textContent = `${ic} ${t(nm)} [${l}/${def.max}] ` + (l >= def.max ? 'MAX' : '$' + botUpCost(k, upKey));
    }
  }
  if(activeUpTab === 'player') for(const k in UPS){
    if(UPS[k].tab !== 'player') continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    b.disabled = l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = `${UPS[k].icon} ${t(UPS[k].name)} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
  }
}

window.addEventListener('keydown', e => {
  if(e.defaultPrevented)return;
  if(e.code==='Escape'){
    if(document.body.classList.contains('photo-mode'))document.body.classList.remove('photo-mode');
    else if(document.body.classList.contains('mobile-hud-open'))closeMobileHudMenu();
    else if(document.body.classList.contains('up-open'))$('upClose').click();
    return;
  }
  if(inMenu() || isModalOpen() || (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))) return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault(); if(keysDown) keysDown.add(e.code); applyKeysToJv();
    return;
  }
  if(e.repeat)return;
  const action=Object.keys(shortcutBindings).find(key=>shortcutBindings[key]===e.code);
  if(action){e.preventDefault();$(action).click();}
});
window.addEventListener('keyup', e => { if(keysDown && keysDown.delete(e.code)) applyKeysToJv(); });

document.addEventListener('keydown',e=>{
  if(document.querySelectorAll('dialog[open]').length)return;
  const modal=Array.from(document.querySelectorAll('.modal-bg,#hqPanel,#up')).find(el=>getComputedStyle(el).display!=='none'&&el.getClientRects().length);
  if(!modal)return;
  if(e.key==='Escape'){
    const close=modal.querySelector('button[id$="Close"],button[id$="close"]')||modal.querySelector('#confNo');
    if(close)close.click();
    return;
  }
  if(e.key==='Tab'){
    const focusable=Array.from(modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')).filter(el=>el.getClientRects().length);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
});

function ensureButtonAccessible(button){
  if(button.hasAttribute('aria-label'))return;
  const label=button.getAttribute('title')||button.getAttribute('data-i18n')||button.textContent.trim();
  if(label){button.setAttribute('aria-label',label.replace(/\s+/g,' ').slice(0,120));button.dataset.generatedAriaLabel='true';}
}
document.querySelectorAll('button').forEach(ensureButtonAccessible);
document.addEventListener('click',event=>{
  if(event.target.closest&&event.target.closest('button')&&typeof sfx.click==='function')sfx.click();
});
if(typeof MutationObserver!=='undefined'){
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType!==1)return;
    if(node.matches&&node.matches('button'))ensureButtonAccessible(node);
    if(node.querySelectorAll)node.querySelectorAll('button').forEach(ensureButtonAccessible);
  }))).observe(document.body,{childList:true,subtree:true});
}

const DEFAULT_SHORTCUTS={heatmapBtn:'KeyH',postcardBtn:'KeyP',contrastBtn:'KeyC',mobileHudMenuBtn:'KeyM'};
let shortcutBindings={...DEFAULT_SHORTCUTS};
try{
  const stored=JSON.parse(localStorage.getItem('hotel_tycoon_shortcuts')||'{}');
  const used=new Set();
  for(const action of Object.keys(DEFAULT_SHORTCUTS)){
    const code=stored[action]||DEFAULT_SHORTCUTS[action];
    if(/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(code)&&!used.has(code)){
      shortcutBindings[action]=code;used.add(code);
    }
  }
}catch(_){}

function openShortcutSettings(){
  closeMobileHudMenu();
  let dialog=$('shortcutDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='shortcutDialog';
    document.body.appendChild(dialog);
  }
  dialog.innerHTML='';
  const heading=document.createElement('h2');heading.textContent=t('Klávesové skratky');dialog.appendChild(heading);
  const names={heatmapBtn:'Heatmapa',postcardBtn:'Stiahnuť pohľadnicu',contrastBtn:'Vysoký kontrast',mobileHudMenuBtn:'Menu'};
  Object.entries(shortcutBindings).forEach(([action,code])=>{
    const label=document.createElement('label');label.textContent=t(names[action])+' ';
    const input=document.createElement('input');input.value=code;input.readOnly=true;
    input.setAttribute('aria-label',t(names[action]));input.dataset.shortcutAction=action;
    input.onkeydown=e=>{
      if(e.key==='Tab'||e.key==='Escape')return;
      e.preventDefault();e.stopPropagation();
      if(!/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(e.code))return;
      if(Object.entries(shortcutBindings).some(([other,value])=>other!==action&&value===e.code))return;
      shortcutBindings[action]=e.code;input.value=e.code;
      try{localStorage.setItem('hotel_tycoon_shortcuts',JSON.stringify(shortcutBindings));}catch(_){}
    };
    label.appendChild(input);dialog.appendChild(label);
  });
  const help=document.createElement('p');help.textContent=t('Vyber pole a stlač kláves. Pohyb a Escape sú rezervované.');dialog.appendChild(help);
  const close=document.createElement('button');close.textContent=t('Zavrieť');close.onclick=()=>dialog.close();dialog.appendChild(close);
  dialog.addEventListener('close', () => requestAnimationFrame(() => cv.focus()), { once: true });
  dialog.showModal();
}
if($('shortcutsBtn'))$('shortcutsBtn').onclick=openShortcutSettings;

cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;
  if(!REDUCED_MOTION&&juiceBursts.length<12){
    const rect=cv.getBoundingClientRect();
    const px=camX+(e.clientX-rect.left-W/2)/camZoom,py=camY+(e.clientY-rect.top-H/2)/camZoom;
    const building=done().find(b=>Math.abs(px-b[3])<=b[5]/2&&Math.abs(py-b[4])<=b[6]/2);
    juiceBursts.push({x:building?building[3]:px,y:building?building[4]:py,w:building?building[5]:0,h:building?building[6]:0,t:0,life:.35,scale:.35});
    spawnSparks(px,py,building?7:4,'star');
  }
  if(joy && !e.isPrimary) return;

  if(typeof initAudio === 'function') initAudio();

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
window.addEventListener('blur', () => { if(keysDown) keysDown.clear(); jEnd(); });
document.addEventListener('mouseleave', () => { if(!joy) jEnd(); });
document.addEventListener('touchstart', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if(e.target === cv) e.preventDefault(); }, { passive: false });
['gesturestart', 'contextmenu'].forEach(n => document.addEventListener(n, e => e.preventDefault()));

$('bh').onclick = () => startNet(true,{continueSaved:false});
$('bj').onclick = () => startNet(false);
$('rc').onclick = () => { if(role === 'guest'){ autoRetry = true; coopRetryCount = 0; gConnect(); } };
$('bd').onclick = () => {
  save(); closeNet(); role = 'solo'; net = null; myId = 0; code = '';
  setMsg('Co-op bol ukončený'); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  updateTopBarsVisibility();
};

function begin(old){
  closeNet();
  if(typeof tutorialCameraFocus !== 'undefined') tutorialCameraFocus = null;
  role = 'solo'; net = null; myId = 0; code = ''; userPausedInMenu = false;
  setMsg(''); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  if(typeof clearClaimedIds === 'function') clearClaimedIds(); else claimedActionIds.clear();
  clearVisualCache(); chatBubbles = []; mapPins = [];
  G = fresh();
  normalizePR7State(G.S);
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  if($('heatmapBtn'))$('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  if(old && sv){
    loadSavedDataIntoG(sv);
  }else{
    try{
      localStorage.removeItem(saveSlotKey());
      localStorage.removeItem(saveSlotKey()+'_auto');
      if(getActiveSaveSlot()===0){
        localStorage.removeItem('mph_ult_1160');
        localStorage.setItem(LEGACY_SOLO_MIGRATED_KEY,'1');
      }
    }catch(_){}
    try{G.S.settings.highContrast=localStorage.getItem('hotel_tycoon_high_contrast')==='1';}catch(_){}
    refreshSaveButton();
  }
  const curW = curWorldId();
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  $('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  syncWorldLayoutGlobals(curW);
  if(typeof clearNavCache === 'function') clearNavCache();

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
  if(document.hidden){ save(); if(keysDown) keysDown.clear(); jEnd(); closeEmoteBar(); releaseWakeLock(); }
  else {
    requestWakeLock();
    if(!mute && typeof initAudio === 'function') initAudio();
  }
}); + tot.outstandingBills, lbl: t('Nezaplatené účty'), col: tot.outstandingBills > 0 ? '#fb923c' : '#4ade80' },
    { val: (tot.netProfit >= 0 ? '+
    { val: tot.occPct + ' %', lbl: t('🛏️ Obsadenosť izieb'), col: '#7dd3fc' }
  ];
  cards.forEach(c => {
    const d = document.createElement('div'); d.className = 'stat-card';
    d.innerHTML = `<div class="stat-val" style="color:${c.col}">${c.val}</div><div class="stat-lbl">${c.lbl}</div>`;
    grid.appendChild(d);
  });
  body.appendChild(grid);

  const inCard = document.createElement('div'); inCard.className = 'fin-card';
  inCard.innerHTML = `<div class="item-name" style="color:#4ade80">${t('📈 Príjmy podľa služieb')}</div>`;
  const incLabels = [
    ['rooms', '🛏️ Ubytovanie'], ['rest', '🍽️ Reštaurácia'], ['wellness', '🧖 Wellness & Bazén'],
    ['gym', '💪 Fitness'], ['cinema', '🎬 Kino'], ['casino', '🎰 Kasíno'],
    ['skybar', '🍹 Sky Bar'], ['heli', '🚁 Heliport'], ['east', '🏰 Východné krídlo'],
    ['tips', '🫙 Prepitné & Kufre'], ['recycle', '♻️ Recyklácia'], ['events', '🎉 Špeciálne udalosti']
  ];
  const topIncome = incLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.income[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topIncome && topIncome.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('🏆 Najvyšší príjem: {category} · ${amount}', { category: t(topIncome.lbl), amount: topIncome.value });
    inCard.appendChild(top);
  }
  incLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.income[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalIn > 0 ? Math.min(100, Math.max(0, v / tot.totalIn * 100)) : 0}%;background:#22c55e"></div>`;
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    r.appendChild(share);
    inCard.appendChild(r);
  });
  body.appendChild(inCard);

  const outCard = document.createElement('div'); outCard.className = 'fin-card';
  outCard.innerHTML = `<div class="item-name" style="color:#f87171">${t('📉 Prevádzkové výdavky')}</div>`;
  const expLabels = [
    ['wages', '👥 Mzdy zamestnancov'], ['power', '⚡ Elektrina'], ['water', '🚰 Voda'],
    ['food', '🍲 Jedlo & kuchyňa'], ['linen', '🧺 Uteráky & bielizeň'],
    ['cleaning', '🧹 Čistiace prostriedky'], ['repairs', '🔧 Opravy porúch'], ['maint', '🛠️ Údržba hotela'],
    ['thief', t('🚨 Krádeže zlodejov')]
  ];
  const topExpense = expLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.expense[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topExpense && topExpense.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('📌 Najvyšší výdavok: {category} · ${amount}', { category: t(topExpense.lbl), amount: topExpense.value });
    outCard.appendChild(top);
  }
  expLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.expense[k] || 0);
    if(k === 'thief' && v <= 0) return;
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalOut > 0 ? Math.min(100, Math.max(0, v / tot.totalOut * 100)) : 0}%;background:#ef4444"></div>`;
    r.appendChild(share);
    outCard.appendChild(r);
  });
  body.appendChild(outCard);
}

$('finTabOver').onclick = () => {
  activeFinTab = 'over';
  $('finTabOver').classList.add('active'); $('finTabPrice').classList.remove('active');
  renderFinanceModal();
};
$('finTabPrice').onclick = () => {
  activeFinTab = 'price';
  $('finTabPrice').classList.add('active'); $('finTabOver').classList.remove('active');
  renderFinanceModal();
};

/* ===== ÚSPECHY & FARBY HOTELA ===== */
let activeAchTab = 'list';
function renderAchModal(){
  if(!G) return;
  const body = $('achBody'); if(!body) return;
  body.innerHTML = '';

  if(activeAchTab === 'theme'){
    const curTheme = (G.S && G.S.theme) || 'default';
    HOTEL_THEMES.forEach(th => {
      const owned = !th.reqAch || (G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[th.reqAch]);
      const active = curTheme === th.id;
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${th.icon} ${t(th.name)}</div><div class="item-desc">${t(th.desc)}</div>`;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'gold');
      if(active){ btn.textContent = t('Aktívna'); btn.disabled = true; }
      else if(owned){ btn.textContent = t('Nastaviť'); btn.onclick = () => equipTheme(th.id); }
      else{ btn.textContent = t('🔒 Zamknuté'); btn.disabled = true; }
      row.appendChild(info); row.appendChild(btn); body.appendChild(row);
    });
    return;
  }

  const ach = (G.S && G.S.achievements) || makeDefaultAchievements();
  ACHIEVEMENTS.forEach(ac => {
    const unlocked = !!(ach.unlocked && ach.unlocked[ac.id]);
    const claimed = !!(ach.claimed && ach.claimed[ac.id]);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    info.innerHTML = `<div class="item-name">${ac.icon} ${t(ac.name)} ${claimed ? '✅' : unlocked ? '⭐' : '🔒'}</div>` +
      `<div class="item-desc">${t(ac.desc)}<br><b style="color:#86efac">${t('Odmena')}: +$${ac.cash} &amp; +${ac.pts} ${t('Prestige b.')}</b></div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (claimed ? 's' : unlocked ? 'gold' : 's');
    if(claimed){ btn.textContent = t('Prevzaté'); btn.disabled = true; }
    else if(unlocked){ btn.textContent = t('🎁 Prevziať'); btn.onclick = () => claimAchievement(ac.id); }
    else{ btn.textContent = t('Nedokončené'); btn.disabled = true; }
    row.appendChild(info); row.appendChild(btn); body.appendChild(row);
  });
}

$('achTabList').onclick = () => {
  activeAchTab = 'list';
  $('achTabList').classList.add('active'); $('achTabTheme').classList.remove('active');
  renderAchModal();
};
$('achTabTheme').onclick = () => {
  activeAchTab = 'theme';
  $('achTabTheme').classList.add('active'); $('achTabList').classList.remove('active');
  renderAchModal();
};

let prConfirmUntil = 0;
function renderWorldModal(){
  if(!G) return;
  const box = $('worldList'); box.innerHTML = '';
  const pr0 = G.S.pr, ready = prestigeReady(), maxB = bl().length, wId = curWorldId();
  const nextId = Math.min(wId + 1, WORLDS.length - 1), nextName = WORLDS[nextId].name;
  const gain = prestigeGain();
  const runEarned = Math.max(0, ((G.S.stats && G.S.stats.earned) || 0) - (pr0.runStart || 0));
  const nextPtGoal = 8000;
  const progPct = cl(Math.round((runEarned % nextPtGoal) / nextPtGoal * 100), 0, 100);

  const pbox = document.createElement('div'); pbox.className = 'item-row'; pbox.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;border:2px solid #a855f7';
  const pinfo = document.createElement('div'); pinfo.className = 'item-info';
  pinfo.innerHTML = `<div class="item-name">${t('🌟 Prestige · body: {points} (celkovo {total}, ×{count})', { points: pr0.pts, total: pr0.total, count: pr0.count })}</div>` +
    `<div class="item-desc">${ready
      ? t('Hotel je dokončený! Prestige ti dá <b>+{gain} bodov</b>. Resetuje peniaze, stavby, izby a AI tejto mapy a posunie ťa na: {next}. Zostane oblečenie, štatistiky a strom schopností.', { gain, next: wId === nextId ? t('rovnakú mapu (poslednú)') : t(nextName) })
      : t('Dostupný po postavení všetkého na tejto mape ({built}/{total}). Progres k ďalšiemu Prestige bodu: {progress}%', { built: curBuilt(), total: maxB, progress: progPct })}</div>` +
    (!ready ? `<div class="mini-bar" style="margin-top:6px"><div class="mini-bar-fill" style="width:${progPct}%;background:#a855f7"></div></div>` : '');

  const pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'item-act gold';
  const confirming = Date.now() < prConfirmUntil;
  pbtn.textContent = role === 'guest'
    ? t('Iba hostiteľ môže spustiť Prestige.')
    : ready ? (confirming ? t('❗ Naozaj? Ťukni znova') : t('🌟 Prestige (+{gain})', { gain })) : t('🔒 Prestige (nedokončené)');
  pbtn.disabled = !ready || role === 'guest';
  pbtn.onclick = () => {
    if(role === 'guest') return;
    if(Date.now() < prConfirmUntil){ prConfirmUntil = 0; prestige(); }
    else { prConfirmUntil = Date.now() + 4000; renderWorldModal(); setTimeout(() => { if(Date.now() >= prConfirmUntil && document.body.classList.contains('modal-world')) renderWorldModal(); }, 4100); }
  };
  const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'item-act s';
  tbtn.textContent = t('🌳 Strom schopností ({points} b.)', { points: pr0.pts });
  tbtn.onclick = () => { document.body.classList.remove('modal-world'); renderPrestigeModal(); document.body.classList.add('modal-prestige'); };
  pbox.appendChild(pinfo); pbox.appendChild(pbtn); pbox.appendChild(tbtn); box.appendChild(pbox);

  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const mB = (WORLD_BUILDS[w.id] || []).length, bankAmt = Math.floor(ws.bank || 0);
    const resDef = w.resource || { name: 'Zásoby', icon: '📦' };
    const resAmt = Math.floor(ws.resource || 0);

    /* Aktuálna kapitola sveta */
    const curCh = (w.chapters && w.chapters[ws.chapterIndex || 0]) || null;
    const chProg = (active && typeof getChapterObjectiveProgress === 'function') ? getChapterObjectiveProgress(w.id) : null;

    const row = document.createElement('div'); row.className = 'item-row'; row.style.flexDirection = 'column'; row.style.alignItems = 'stretch';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · ${t('Stavby')}: ${ws.built}/${mB} · ${resDef.icon} ${resAmt}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    let chHtml = '';
    if(unlocked && curCh){
      chHtml = `<div style="font-size:11.5px;color:#fde047;margin-top:4px">📜 ${t('Kapitola')}: <b>${t(curCh.name)}</b> (${t(curCh.desc)})</div>`;
    }

    info.innerHTML = `<div class="item-name">${w.icon} ${t(w.name)} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${t(w.desc)}</div>${chHtml}`;

    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;justify-content:flex-end';

    if(active && chProg && chProg.done){
      const chBtn = document.createElement('button'); chBtn.type = 'button';
      chBtn.className = 'item-act gold';
      chBtn.textContent = t('🎁 Prevziať kapitolu');
      chBtn.onclick = () => { claimChapter(w.id); renderWorldModal(); };
      btnRow.appendChild(chBtn);
    }

    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = t('Aktívny'); btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? t('Prejsť ({amount})', { amount: '$' + bankAmt }) : t('Prepnúť');
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = t('🔒 Prestige'); btn.disabled = true;
    }
    btnRow.appendChild(btn);
    row.appendChild(info); row.appendChild(btnRow); box.appendChild(row);
  });
}

function renderPrestigeModal(){
  if(!G) return;
  const box = $('prestigeList'); if(!box) return;
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'item-name'; head.style.cssText = 'font-size:16px;margin-bottom:6px';
  head.textContent = t('🌟 Body na minutie: {points}', { points: G.S.pr.pts });
  box.appendChild(head);
  Object.keys(PRESTIGE_BRANCHES).forEach(bid => {
    const br = PRESTIGE_BRANCHES[bid];
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === bid && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    const branchTitle = document.createElement('div'); branchTitle.className = 'item-name'; branchTitle.style.cssText = 'margin:10px 0 4px;font-size:14px;opacity:.9';
    branchTitle.textContent = `${br.icon} ${t(br.name)} · ${t('úrovne')}: ${sum}`;
    box.appendChild(branchTitle);
    PRESTIGE_SKILLS.filter(o => o.branch === bid).forEach(sd => {
      const lvl = sk(sd.id), av = skillAvailable(sd);
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${sd.icon} ${t(sd.name)}${sd.capstone ? ' ⭐' : ''} [${lvl}/${sd.max}]</div><div class="item-desc">${t(sd.desc)}${(!av.ok && av.why && av.why !== 'MAX' && av.why !== 'Málo bodov') ? '<br>🔒 ' + t(av.why) : ''}</div>`;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'item-act g';
      btn.textContent = lvl >= sd.max ? 'MAX' : `${sd.cost[lvl]} b.`;
      btn.disabled = !av.ok;
      btn.onclick = () => skill(sd.id);
      row.appendChild(info); row.appendChild(btn); box.appendChild(row);
    });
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
    info.innerHTML = `<div class="item-name">${o.icon} ${t(o.name)}</div><div class="item-desc">${t(o.desc)}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'p');
    if(active){ btn.textContent = t('Oblečené'); btn.disabled = true; }
    else if(owned){
      btn.textContent = t('Obliecť');
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'stars'){
      btn.textContent = `⭐ ${o.cost.toFixed(1)}`; btn.disabled = G.S.rate < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'ach'){
      const achDone = G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[o.cost];
      btn.textContent = achDone ? t('Prevziať') : t('🔒 Úspech'); btn.disabled = !achDone;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else{
      btn.textContent = t('Kúpiť {amount}', { amount: '$' + o.cost }); btn.disabled = G.S.money < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderReviewsModal(){
  if(!G) return;
  const r = G.S.rate;
  const trend = typeof getRatingTrend === 'function' ? getRatingTrend() : { label: 'stabilné', change: 0 };
  const trendIcon = trend.label === 'rastúce' ? '📈' : trend.label === 'klesajúce' ? '📉' : '➡️';
  const perks = [];
  if(r >= 4.2) perks.push('🦸 Odomknutý oblek Superhrdina');
  if(r >= 4.5) perks.push('💎 +25 % VIP príjem & Sprepitné v pohári');
  if(r >= 4.7) perks.push('👑 Odomknutý Zlatý VIP oblek');
  if(r >= 4.8) perks.push('🏆 Zlatá socha v lobby!');
  const retList = Array.isArray(G.S.returning) ? G.S.returning : [];
  let satLine = '';
  if(Array.isArray(G.gs) && G.gs.length && typeof getGuestSatAvg === 'function'){
    const avgSat = Math.round(G.gs.reduce((a, g) => a + getGuestSatAvg(g), 0) / G.gs.length);
    satLine = t(' · 😊 Spokojnosť hostí: {average}%', { average: avgSat });
  }
  $('reviewsSummary').textContent = t('Aktuálne hodnotenie: ⭐ {rating} / 5.00{sat} · 🔄 Stáli hostia: {returning}{perks}', {
    rating: r.toFixed(2), sat: satLine, returning: retList.length,
    perks: perks.length ? ' · ' + perks.map(perk => t(perk)).join(' | ') : t(' (Dosiahni ⭐ 4.2 pre prestížne obleky!)')
  });

  const list = $('reviewsList'); list.innerHTML = '';
  const trendCard = document.createElement('div'); trendCard.className = 'review-card';
  trendCard.style.borderColor = trend.label === 'klesajúce' ? '#fb7185' : trend.label === 'rastúce' ? '#4ade80' : '#38bdf8';
  trendCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${trendIcon} ${t('Trend hodnotenia')}</div><div style="color:#e2e8f0">${t(trend.label)} · ${Math.abs(trend.change)} ${t('bodov spokojnosti')}</div>`;
  list.appendChild(trendCard);
  if(retList.length > 0){
    const retCard = document.createElement('div'); retCard.className = 'review-card';
    retCard.style.borderColor = '#38bdf8';
    const preview = retList.slice(0, 4).map(rt => {
      const def = (typeof GUEST_TYPES !== 'undefined' && GUEST_TYPES[rt.type]) ? GUEST_TYPES[rt.type] : { icon: '👤' };
      return `${def.icon} ${rt.name} (${rt.visits || 1}×)`;
    }).join(', ');
    retCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${t('🔄 Vracajúci sa stáli hostia ({count})', { count: retList.length })}</div><div style="color:#cbd5e1">${preview}${retList.length > 4 ? '…' : ''}</div>`;
    list.appendChild(retCard);
  }
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    const reviewNameVars = Object.fromEntries(Object.entries(rv.nameVars || {}).map(([key, value]) => [key, t(value)]));
    const reviewName = rv.nameKey ? t(rv.nameKey, reviewNameVars) : rv.name;
    const reviewVars = Object.fromEntries(Object.entries(rv.textVars || {}).map(([key, value]) => [key, t(value)]));
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${reviewName}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${t(rv.textKey || rv.text, reviewVars)}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const retCount = Array.isArray(G.S.returning) ? G.S.returning.length : 0;
  const items = [
    { val: st.guests || 0, lbl: t('🛎️ Ubytovaní hostia') },
    { val: '$' + Math.floor(st.earned || 0), lbl: t('💵 Celkový zárobok') },
    { val: st.cleaned || 0, lbl: t('🧹 Upratané miestnosti') },
    { val: st.recycled || 0, lbl: t('♻️ Zrecyklovaný odpad') },
    { val: st.bags || 0, lbl: t('🧳 Doručené kufre') },
    { val: st.thieves || 0, lbl: t('🚨 Chytení zlodeji') },
    { val: st.coopTasks || 0, lbl: t('🤝 Dokončené Co-op úlohy') },
    { val: retCount, lbl: t('🔄 Stáli hostia') }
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
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>🚀 ${clItem.ver}</span><span style="color:#94a3b8;font-size:11.5px">${clItem.date}</span></div><div style="color:#e2e8f0">${t(clItem.notes)}</div>`;
    list.appendChild(card);
  });
}

function setBkStatus(txt, ok = true){
  const el = $('bkStatus');
  el.textContent = t(txt);
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.style.display = txt ? 'block' : 'none';
}

function renderAutoBackupList(){
  const list = $('autoBackupList');
  if(!list) return;
  list.innerHTML = '';
  if(role === 'guest'){
    list.textContent = t('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.');
    return;
  }
  const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
  const backups = readAutoBackups(key);
  if(!backups.length){
    list.textContent = t('Automatické zálohy sa zobrazia po prvom uložení.');
    return;
  }
  backups.forEach(backup => {
    const row = document.createElement('div');
    row.className = 'auto-backup-row';
    const date = new Date(backup.savedAt).toLocaleString();
    const label = document.createElement('span');
    label.textContent = t('Záloha z {date}', { date });
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'btn-amber';
    restore.textContent = t('Obnoviť');
    restore.onclick = () => {
      if(!window.confirm(t('Obnoviť tento uložený postup zo zálohy?'))) return;
      const currentIndex = readAutoBackups(key).findIndex(item => item.savedAt === backup.savedAt);
      if(currentIndex >= 0 && restoreAutoBackup(currentIndex)){
        setBkStatus('✅ Záloha obnovená.');
        renderAutoBackupList();
      }else{
        setBkStatus('❌ Záloha sa nedá obnoviť.', false);
      }
    };
    row.append(label, restore);
    list.appendChild(row);
  });
}

$('bbk').onclick = () => {
  setBkStatus('');
  $('backupText').value = '';
  renderAutoBackupList();
  document.body.classList.add('modal-backup');
};
$('bkClose').onclick = () => document.body.classList.remove('modal-backup');

let checkinDeadline = 0;
let checkinTimerHandle = null;

function closeCheckinMinigame(){
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = null;
  checkinDeadline = 0;
  document.body.classList.remove('modal-checkin');
}

function openCheckinMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-checkin')) return;
  const challenge = getCheckinChallenge();
  if(!challenge) return;
  jEnd();
  $('checkinGuest').textContent = t('{guest}, {type}', {
    guest: challenge.guestName,
    type: t(GUEST_TYPES[challenge.guestType]?.name || 'Turista')
  });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room].st === 0) choices.push(room);
  }
  if(!choices.length) return;
  choices.sort((a, b) => a - b);
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  const displayedChoices = choices.includes(challenge.room)
    ? [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4)
    : choices.slice(0, 4);
  $('checkinChoices').innerHTML = '';
  displayedChoices.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerCheckin(room); closeCheckinMinigame(); return; }
      const success = doCheckinAnswer(room, 'ck_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeCheckinMinigame();
      if(success){
        fx(580, 830, t('🛎️ Výborný Check-in!'));
      }else{
        G.S.stats.checkinStreak = 0;
        fx(580, 830, t('🎯 Check-in dopadol menej presne'));
        save();
      }
    };
    $('checkinChoices').appendChild(button);
  });
  checkinDeadline = nowt() + 12000;
  $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: 12 });
  document.body.classList.add('modal-checkin');
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((checkinDeadline - nowt()) / 1000));
    $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.checkinStreak = 0;
      closeCheckinMinigame();
      save();
    }
  }, 250);
}
$('checkinClose').onclick = closeCheckinMinigame;

let luggageDeadline = 0;
let luggageTimerHandle = null;

function closeLuggageMinigame(){
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = null;
  luggageDeadline = 0;
  document.body.classList.remove('modal-luggage');
}

function openLuggageMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-luggage')) return;
  const challenge = getLuggageChallenge();
  if(!challenge) return;
  jEnd();
  $('luggageGuest').textContent = t('Kufor od hosťa: {guest}', { guest: challenge.guestName });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room] && G.rooms[room].st !== 0) choices.push(room);
  }
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  choices.sort((a, b) => a - b);
  const displayed = [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4);
  $('luggageChoices').innerHTML = '';
  displayed.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerLuggage(room); closeLuggageMinigame(); return; }
      const success = doLuggageAnswer(room, 'lg_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeLuggageMinigame();
      if(success){
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Batožina triedená!'));
      }else{
        G.S.stats.luggageStreak = 0;
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Nesprávna izba'));
        save();
      }
    };
    $('luggageChoices').appendChild(button);
  });
  luggageDeadline = nowt() + 10000;
  $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: 10 });
  document.body.classList.add('modal-luggage');
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((luggageDeadline - nowt()) / 1000));
    $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.luggageStreak = 0;
      closeLuggageMinigame();
      save();
    }
  }, 250);
}
$('luggageClose').onclick = closeLuggageMinigame;

$('bkExportBtn').onclick = () => {
  try{
    if(G && (role === 'solo' || role === 'host')) save();
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.12.0';
    const data = (G && (role === 'solo' || role === 'host'))
      ? { saveVersion: sVer, appVersion: aVer, S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }
      : readSaved(role === 'host', role === 'host' ? getActiveCoopSaveSlot() : getActiveSaveSlot());
    if(!data || !data.S){ setBkStatus('Zatiaľ nemáš žiadny uložený hotel!', false); return; }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    $('backupText').value = b64;
    if(navigator.clipboard) navigator.clipboard.writeText(b64).catch(() => {});
    setBkStatus('✅ Kód vygenerovaný a skopírovaný do schránky!');
  }catch(_){ setBkStatus('❌ Nepodarilo sa exportovať zálohu.', false); }
};

$('bkImportBtn').onclick = () => {
  if(role === 'guest'){ setBkStatus('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.', false); return; }
  const raw = $('backupText').value.trim();
  if(!raw){ setBkStatus('Vlož najprv kód zálohy do rámčeka!', false); return; }
  try{
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    const migrated = migrateSave(parsed);
    if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    const isCoop=role==='host';
    persistSaveData(isCoop?coopSaveSlotKey():saveSlotKey(), migrated, jsonStr);
    if(isCoop)refreshCoopSaveButton();else refreshSaveButton();
    if(G && (role === 'solo' || role === 'host')){ loadSavedDataIntoG(migrated); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

document.querySelectorAll('[data-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.saveSlot);
    if(!selectSaveSlot(slot))return;
    refreshSaveButton();
  };
});
document.querySelectorAll('[data-coop-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.coopSaveSlot);
    if(selectCoopSaveSlot(slot))refreshCoopSaveButton();
  };
});
if($('deleteSaveBtn'))$('deleteSaveBtn').onclick=()=>{
  if(!sv || !window.confirm(t('Vymazať uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:getActiveSaveSlot()+1})))return;
  if(deleteSaveSlot(getActiveSaveSlot(),false))setMsg(t('Sólo uloženie bolo vymazané.'));
};
if($('deleteCoopSaveBtn'))$('deleteCoopSaveBtn').onclick=()=>{
  const slot=getActiveCoopSaveSlot(),row=getCoopSaveSlotSummaries()[slot];
  if(!row.occupied || !window.confirm(t('Vymazať Co-op uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:slot+1})))return;
  if(deleteSaveSlot(slot,true))setMsg(t('Co-op uloženie bolo vymazané.'));
};
if($('continueCoopBtn'))$('continueCoopBtn').onclick=()=>startNet(true,{continueSaved:true});
if($('heatmapBtn'))$('heatmapBtn').onclick=()=>{
  heatmapEnabled=!heatmapEnabled;
  if(G&&G.S&&G.S.settings)G.S.settings.heatmap=heatmapEnabled;
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  save();
  if(typeof draw==='function')draw(0);
};
if($('postcardBtn'))$('postcardBtn').onclick=downloadPostcard;
if($('contrastBtn'))$('contrastBtn').onclick=()=>{
  const active=document.body.classList.toggle('high-contrast');
  if(G&&G.S&&G.S.settings)G.S.settings.highContrast=active;
  $('contrastBtn').setAttribute('aria-pressed',String(active));
  try{localStorage.setItem('hotel_tycoon_high_contrast',active?'1':'0');}catch(_){}
  save();
};
try{
  if(localStorage.getItem('hotel_tycoon_high_contrast')==='1'){
    document.body.classList.add('high-contrast');
    if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed','true');
  }
}catch(_){}

$('staffBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastStaffSig = ''; renderStaffModal(); document.body.classList.add('modal-staff'); };
$('staffClose').onclick = () => document.body.classList.remove('modal-staff');
$('finBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastFinSig = ''; renderFinanceModal(); document.body.classList.add('modal-finance'); };
$('finClose').onclick = () => document.body.classList.remove('modal-finance');
$('achBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderAchModal(); document.body.classList.add('modal-ach'); };
$('achClose').onclick = () => document.body.classList.remove('modal-ach');
$('worldBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); };
$('worldClose').onclick = () => document.body.classList.remove('modal-world');
{ const pcb = $('prestigeClose'); if(pcb) pcb.onclick = () => { document.body.classList.remove('modal-prestige'); lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); }; }
$('wardrobeBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWardrobeSig = ''; renderWardrobeModal(); document.body.classList.add('modal-wardrobe'); };
$('wardrobeClose').onclick = () => document.body.classList.remove('modal-wardrobe');
$('reviewsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
if($('hudRes')) $('hudRes').onclick = () => { if(!G || inMenu()) return; const wb = $('worldBtn'); if(wb) wb.click(); };
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  const sec = txt => { const d = document.createElement('div'); d.textContent = txt; d.className = 'upgrade-section'; list.appendChild(d); };
  const mkBtn = (id, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'upgrade-btn'; b.onclick = fn; list.appendChild(b); return b; };
  if(activeUpTab === 'hire'){
    sec(t('Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}', {
      built: curBuilt(), slots: staffExpansionSlots()
    }));
    sec(t('Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.', { money: Math.floor(G.S.money) }));
    for(const k in STAFF) mkBtn('h' + k, () => hire(k));
  }else if(activeUpTab === 'bots'){
    const stf = (G && G.S && G.S.staff) || {};
    let any = false;
    for(const k in STAFF){
      if(!(stf[k] > 0)) continue;
      any = true;
      sec(`${STAFF[k].icon} ${STAFF[k].name}${STAFF[k].max > 1 ? ' (×' + stf[k] + ')' : ''}`);
      for(const t in BOT_UP) mkBtn('b' + k + '_' + t, () => botUp(k, t));
    }
    lastBotSig = botSig();
    if(!any) sec('Zatiaľ nemáš nikoho. Najprv najmi zamestnanca v záložke ➕ Nábor AI.');
  }else{
    for(const k in UPS){
      if(UPS[k].tab !== 'player') continue;
      mkBtn('u' + k, () => buy(k));
    }
  }
}

let lastBotSig = '', lastPrSig = '', lastStaffSig = '', lastFinSig = '', lastDailyChallengeSig = '', lastChapterSig = '';
function botSig(){ const stf = (G && G.S && G.S.staff) || {}; return STAFF_KINDS.map(k => stf[k] > 0 ? 1 : 0).join(''); }

(function(){
  const u = $('up');
  u.innerHTML = `<div class="modal-title" style="text-align:center;margin-bottom:2px">🏢 Kancelária vylepšení</div>
    <div class="up-tabs"><button type="button" id="tabPlayer" class="up-tab active">🏃 Hráč</button><button type="button" id="tabHire" class="up-tab">➕ Nábor AI</button><button type="button" id="tabBots" class="up-tab">⬆️ Vylepšenia AI</button></div>
    <div id="upList"></div><button type="button" id="upClose">Zavrieť</button>`;
  const tabMap = { tabPlayer: 'player', tabHire: 'hire', tabBots: 'bots' };
  Object.keys(tabMap).forEach(id => {
    $(id).onclick = () => {
      activeUpTab = tabMap[id];
      Object.keys(tabMap).forEach(o => $(o).classList.toggle('active', o === id));
      renderUpgradesList();
    };
  });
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

function addStickyModalClose(container,targetId){
  if(!container || container.querySelector('.modal-sticky-close'))return;
  const button=document.createElement('button');
  button.type='button';
  button.className='modal-sticky-close';
  button.textContent='✕';
  button.setAttribute('aria-label',t('Zavrieť'));
  button.title=t('Zavrieť');
  button.onclick=()=>{const target=$(targetId);if(target)target.click();};
  container.prepend(button);
}

[
  ['#audioModal .modal-box','audioClose'],
  ['#confirmModal .modal-box','confNo'],
  ['#staffModal .modal-box','staffClose'],
  ['#financeModal .modal-box','finClose'],
  ['#achModal .modal-box','achClose'],
  ['#worldModal .modal-box','worldClose'],
  ['#prestigeModal .modal-box','prestigeClose'],
  ['#wardrobeModal .modal-box','wardrobeClose'],
  ['#reviewsModal .modal-box','reviewsClose'],
  ['#statsModal .modal-box','statsClose'],
  ['#checkinModal .modal-box','checkinClose'],
  ['#luggageModal .modal-box','luggageClose'],
  ['#changelogModal .modal-box','changelogClose'],
  ['#backupModal .modal-box','bkClose'],
  ['#up','upClose']
].forEach(([selector,target])=>addStickyModalClose(document.querySelector(selector),target));

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};
$('hqBtn').onclick = openHQPanel;

function closeMobileHudMenu(){
  document.body.classList.remove('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'false');
}

function openMobileHudMenu(){
  jEnd();
  document.body.classList.add('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'true');
}

if($('mobileHudMenuBtn')) $('mobileHudMenuBtn').onclick = () => {
  if(document.body.classList.contains('mobile-hud-open')) closeMobileHudMenu();
  else openMobileHudMenu();
};
if($('mobileHudMenuClose')) $('mobileHudMenuClose').onclick = closeMobileHudMenu;
document.querySelectorAll('[data-mobile-action]').forEach(button => {
  button.onclick = () => {
    const targetId = button.dataset.mobileAction;
    closeMobileHudMenu();
    const target = $(targetId);
    if(target) target.click();
  };
});

function closeDailyCalendar(){
  document.body.classList.remove('modal-daily-calendar');
  if($('dailyCalendarModal'))$('dailyCalendarModal').setAttribute('aria-hidden','true');
}

function renderDailyCalendar(selectedDay = ''){
  const data=typeof getDailyCalendarMonth==='function'?getDailyCalendarMonth():null;
  const grid=$('dailyCalendarGrid'),detail=$('dailyCalendarDetail');
  if(!data || !grid || !detail)return;
  const locale={sk:'sk-SK',en:'en-GB',cz:'cs-CZ',ru:'ru-RU'}[currentLang]||'sk-SK';
  const monthName=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'})
    .format(new Date(Date.UTC(data.year,data.month-1,1)));
  $('dailyCalendarMonth').textContent=monthName;
  const days=data.days.filter(Boolean);
  const claimed=days.filter(day=>day.status==='claimed').length;
  const complete=days.filter(day=>day.status==='complete').length;
  const missed=days.filter(day=>day.status==='missed').length;
  const unknown=days.filter(day=>day.status==='unknown').length;
  $('dailyCalendarSummary').textContent=t('Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}',{claimed,complete,missed,unknown});
  grid.innerHTML='';
  ['Po','Ut','St','Št','Pi','So','Ne'].forEach(key=>{
    const weekday=document.createElement('span');
    weekday.className='daily-calendar-weekday';
    weekday.textContent=t(key);
    grid.appendChild(weekday);
  });
  const statusKeys={claimed:'Odmena vyzdvihnutá',complete:'Hotové, odmena čaká',missed:'Nesplnené',today:'Dnes',future:'Ešte nezačalo',unknown:'Bez záznamu'};
  const icon={claimed:'✓',complete:'!',missed:'×',today:'•',future:'·',unknown:'?'};
  data.days.forEach(day=>{
    if(!day){
      const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.appendChild(blank);return;
    }
    const button=document.createElement('button');
    button.type='button';
    button.className=`daily-calendar-day ${day.status}`;
    button.textContent=`${day.number}\n${icon[day.status]}`;
    button.title=`${day.day} · ${t(statusKeys[day.status])}`;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(day.day===(selectedDay||data.current)));
    button.onclick=()=>renderDailyCalendar(day.day);
    grid.appendChild(button);
  });
  const selected=days.find(day=>day.day===(selectedDay||data.current))||days.find(day=>day.day===data.current);
  if(!selected)return;
  const challenge=selected.challenge;
  const currentStatus=t(statusKeys[selected.status]);
  detail.textContent=`${selected.day} · ${t(challenge.label)} — ${t('Postup: {current}/{target}',{current:challenge.progress||0,target:challenge.target})} · ${currentStatus}.`;
  const claim=$('dailyCalendarClaim');
  const canClaim=selected.day===data.current && selected.status==='complete' && !challenge.claimed;
  claim.style.display=canClaim?'block':'none';
  claim.textContent=t('🎁 VYZDVIHNI ${amount} + surovinu',{amount:Math.round(getScaledTaskReward(challenge.reward,18)*(1+0.15*sk('eco_events')))});
  claim.onclick=()=>{
    if(claimDailyChallenge())renderDailyCalendar(data.current);
    else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
  };
}

if($('dailyCalendarBtn'))$('dailyCalendarBtn').onclick=()=>{
  closeMobileHudMenu();
  jEnd();
  renderDailyCalendar();
  document.body.classList.add('modal-daily-calendar');
  $('dailyCalendarModal').setAttribute('aria-hidden','false');
};
if($('dailyCalendarClose'))$('dailyCalendarClose').onclick=closeDailyCalendar;
if($('dailyCalendarModal'))$('dailyCalendarModal').onclick=event=>{
  if(event.target===$('dailyCalendarModal'))closeDailyCalendar();
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('modal-daily-calendar'))closeDailyCalendar();
});

let lastTutorialSignature = '';
function renderTutorialPanel(active){
  if(typeof updateTutorial !== 'function') return;
  const state = updateTutorial();
  const visible = active && role !== 'guest' && curWorldId() === 0 && state && !state.skipped && state.step < TUTORIAL_STEPS.length;
  let panel = $('tutorialPanel');
  if(!visible){ if(panel) panel.hidden = true; return; }
  if(!panel){
    panel = document.createElement('aside'); panel.id = 'tutorialPanel'; panel.setAttribute('aria-label', t('Tutoriál'));
    document.body.appendChild(panel);
  }
  panel.hidden = false;
  const signature = `${state.step}|${currentLang}`;
  if(signature === lastTutorialSignature) return;
  lastTutorialSignature = signature;
  panel.innerHTML = '';
  const title = document.createElement('b');
  title.textContent = t('Tutoriál {step}/4', { step: state.step + 1 });
  const hint = document.createElement('p'); hint.textContent = t(TUTORIAL_STEPS[state.step].text);
  const action = document.createElement('button'); action.type = 'button'; action.id = 'tutorialAction';
  action.textContent = t(TUTORIAL_STEPS[state.step].action); action.onclick = tutorialAction;
  const skip = document.createElement('button'); skip.type = 'button'; skip.id = 'tutorialSkip';
  skip.textContent = t('Preskočiť tutoriál'); skip.onclick = () => { skipTutorial(); renderTutorialPanel(false); };
  panel.append(title, hint, action, skip);
}

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();
  renderTutorialPanel(activeGame);

  if(activeGame && typeof checkAchievements === 'function') checkAchievements();

  /* Kapitoly sveta HUD */
  const mStr = activeGame ? ('💵 $' + Math.floor(G.S.money).toLocaleString()) : '💵 $0';
  if(mStr !== lastHudMoney){
    lastHudMoney = mStr;
    const hudM = $('hudMoney');
    if(hudM) hudM.textContent = mStr;
  }
  /* Hodnotenie hotela a ikona aktuálneho sveta v HUD (predtým sa nikdy neaktualizovali a ostali na ⭐ 3.0 / 🏙️) */
  const rateStr = '⭐ ' + (activeGame && Number.isFinite(G.S.rate) ? G.S.rate.toFixed(1) : '3.0');
  if(rateStr !== lastHudRate){
    lastHudRate = rateStr;
    const hudR = $('hudRate');
    if(hudR) hudR.textContent = rateStr;
  }
  const worldDef = activeGame && typeof getWorld === 'function' ? getWorld() : null;
  const worldStr = worldDef ? worldDef.icon : '🏙️';
  if(worldStr !== lastHudWorld){
    lastHudWorld = worldStr;
    const hudW = $('hudWorld');
    if(hudW){ hudW.textContent = worldStr; hudW.title = worldDef ? t(worldDef.name) : ''; }
  }
  /* Špeciálna mena aktuálneho sveta (Kontakty, Slnečné body, Energia…) vedľa peňazí */
  const resDef = worldDef && worldDef.resource ? worldDef.resource : null;
  const resAmt = activeGame && resDef ? Math.floor(Number(getWorldState().resource) || 0) : 0;
  const resStr = (resDef ? resDef.icon : '🤝') + ' ' + resAmt.toLocaleString();
  if(resStr !== lastHudRes){
    lastHudRes = resStr;
    const hudRes = $('hudRes');
    if(hudRes){ hudRes.textContent = resStr; hudRes.title = resDef ? t(resDef.name) : ''; }
  }
  const curCh = activeGame && typeof getCurrentChapter === 'function' ? getCurrentChapter() : null;
  const chProg = activeGame && typeof getChapterObjectiveProgress === 'function' ? getChapterObjectiveProgress() : null;
  const chapterClaimed=!!(curCh && getWorldState().chapterClaimed && getWorldState().chapterClaimed[curCh.id]);
  const showChapter=!!(curCh && chProg && chProg.pct>0 && !chapterClaimed);
  let chBanner = $('chapterBanner');
  if(!chBanner && $('bannersStack')){
    chBanner = document.createElement('div');
    chBanner.id = 'chapterBanner';
    chBanner.setAttribute('role','status');
    chBanner.setAttribute('aria-live','polite');
    $('bannersStack').prepend(chBanner);
  }
  document.body.classList.toggle('has-chapter', showChapter);
  if(chBanner){
    if(showChapter){
      const chSig = `${curCh.id}|${chProg.pct}|${chProg.done}|${currentLang}`;
      if(chSig !== lastChapterSig){
        lastChapterSig = chSig;
        chBanner.innerHTML = '';
        const chLabel = document.createElement('span');
        chLabel.className='chapter-title';
        chLabel.textContent = t(chProg.done ? '🏆 Kapitola splnená: {name}' : '📜 Kapitola: {name} · {pct}%', {
          name: t(curCh.name), pct: chProg.pct
        });
        chBanner.appendChild(chLabel);
        const description=document.createElement('small');
        description.className='chapter-description';
        description.textContent=t(curCh.desc);
        chBanner.appendChild(description);
        const progress=document.createElement('div');
        progress.className='chapter-progress';
        progress.setAttribute('role','progressbar');
        progress.setAttribute('aria-valuemin','0');
        progress.setAttribute('aria-valuemax','100');
        progress.setAttribute('aria-valuenow',String(chProg.pct));
        const fill=document.createElement('span');
        fill.style.width=`${chProg.pct}%`;
        progress.appendChild(fill);
        chBanner.appendChild(progress);
        if(chProg.done){
          const clBtn = document.createElement('button');
          clBtn.type = 'button';
          clBtn.className = 'daily-challenge-claim';
          clBtn.textContent = t('🎁 VYZDVIHNI ODMENU');
          clBtn.onclick = () => {
            if(claimChapter()){lastChapterSig='';upUI();}
            else setMsg(t('Kapitolu sa nepodarilo prevziať. Skontroluj pripojenie a skús znova.'));
          };
          chBanner.appendChild(clBtn);
        }
      }
    }else if(lastChapterSig || chBanner.childNodes.length){
      lastChapterSig = '';
      chBanner.innerHTML = '';
    }
  }

  const challenge = activeGame && typeof getDailyChallenge === 'function' ? getDailyChallenge() : null;
  const dailyBanner = $('dailyChallengeBanner');
  const showDailyChallenge=!!(challenge && !challenge.claimed);
  document.body.classList.toggle('has-daily-challenge', showDailyChallenge);
  if(dailyBanner){
    if(showDailyChallenge){
      const signature = `${challenge.day}|${challenge.id}|${challenge.progress}|${challenge.claimed}|${role}|${currentLang}|${getScaledTaskReward(challenge.reward, 18)}|${sk('eco_events')}`;
      if(signature !== lastDailyChallengeSig){
        lastDailyChallengeSig = signature;
        dailyBanner.innerHTML = '';
        const label = document.createElement('span');
        label.textContent = t(challenge.claimed ? '✅ Denná výzva splnená' : '🌟 Denná výzva: {challenge} ({current}/{target})', {
          challenge: t(challenge.label), current: challenge.progress, target: challenge.target
        });
        dailyBanner.appendChild(label);
        if(challenge.modifier){
          const resource = WORLD_DEFS[challenge.rewardWorld || 0].resource;
          const info = document.createElement('small');
          info.textContent = t('{modifier} · Odmena: {amount} {resource}', {
            modifier: t(challenge.modifier.label), amount: challenge.resourceReward, resource: t(resource.name)
          });
          dailyBanner.appendChild(info);
        }
        if(challenge.progress >= challenge.target && !challenge.claimed){
          const claim = document.createElement('button');
          claim.type = 'button';
          claim.className = 'daily-challenge-claim';
          claim.textContent = t('🎁 VYZDVIHNI ${amount} + surovinu', {
            amount: Math.round(getScaledTaskReward(challenge.reward, 18) * (1 + 0.15 * sk('eco_events')))
          });
          claim.onclick = () => {
            if(claimDailyChallenge()){lastDailyChallengeSig='';upUI();}
            else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
          };
          dailyBanner.appendChild(claim);
        }
      }
    }else if(lastDailyChallengeSig || dailyBanner.childNodes.length){
      lastDailyChallengeSig = '';
      dailyBanner.innerHTML = '';
    }
  }

  const hasCoopTask = activeGame && net && connected() && G.S && G.S.coopTask;
  document.body.classList.toggle('has-coop-task', !!hasCoopTask);
  if(hasCoopTask){
    const ct = G.S.coopTask;
    const banner = $('coopTaskBanner');
    if(banner) banner.textContent = t('🤝 {task}: {current}/{target} (+${reward})', {
     task: t(ct.label), current: ct.cur, target: ct.target,
     reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(ct.reward, 15) : ct.reward
    });
  }

  const roleBtn = $('coopRoleBtn');
  if(roleBtn){
    const curR = (G.S && G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
    const defR = COOP_ROLES[curR] || COOP_ROLES.all;
    roleBtn.textContent = t(defR.label.split(' ')[0] + ' Rola');
    roleBtn.title = `${t(defR.label)} — ${t(defR.desc)}`;
  }

  const hasBoost = activeGame && G.boost && G.boost.rem > 0;
  document.body.classList.toggle('has-boost', !!hasBoost);
  if(hasBoost) $('boostHud').textContent = t('🧳 {boost} · {seconds}s', {
    boost: t(G.boost.type === 'speed' ? '⚡ 2x Rýchlosť' : '💰 2x Zárobok'), seconds: Math.ceil(G.boost.rem)
  });

  const hasBus = activeGame && G.bus && G.bus.active;
  document.body.classList.toggle('has-bus', !!hasBus);
  if(hasBus) $('bonus-banner').textContent = t('🚌 AUTOBUS TURISTOV ({served}/{total})', { served: G.bus.served, total: G.bus.total });

  const hasVip = activeGame && G.vip && G.vip.active;
  document.body.classList.toggle('has-vip', !!hasVip);
  if(hasVip) $('vipBanner').textContent = t('👑 VIP INŠPEKCIA · {seconds}s', { seconds: Math.max(0, Math.ceil(G.vip.rem)) });

  const hasRush = activeGame && G.rush && G.rush.active;
  document.body.classList.toggle('has-rush', !!hasRush);
  if(hasRush){
    const goals = G.rush.goals;
    if(goals){
      const stat = G.S.stats || makeDefaultStats();
      const guest = Math.min(goals.guests.target, Math.max(0, (stat.guests || 0) - goals.guests.base));
      const clean = Math.min(goals.cleaned.target, Math.max(0, (stat.cleaned || 0) - goals.cleaned.base));
      const bags = Math.min(goals.bags.target, Math.max(0, (stat.bags || 0) - goals.bags.base));
      $('rushBanner').textContent = t('🔥 RUSH · {seconds}s · {guests}/4 hostia · {clean}/3 uprat · {bags}/2 kufre', {
        seconds: Math.max(0, Math.ceil(G.rush.rem)),
        guests: guest,
        clean,
        bags
      });
    }else{
      $('rushBanner').textContent = t('🔥 RUSH HOUR · {seconds}s', { seconds: Math.max(0, Math.ceil(G.rush.rem)) });
    }
  }

  const hasFever = activeGame && G.fever && G.fever.rem > 0;
  document.body.classList.toggle('has-fever', !!hasFever);
  if(hasFever) $('feverBanner').textContent = t('⚡ CO-OP FEVER (2x ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.fever.rem)) });

  const hasParty = activeGame && G.party && G.party.active;
  document.body.classList.toggle('has-party', !!hasParty);
  if(hasParty) $('partyBanner').textContent = t('🎉 VIP PÁRTY (+50% ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.party.rem)) });

  const hasHyg = activeGame && G.hygiene && G.hygiene.active;
  document.body.classList.toggle('has-hygiene', !!hasHyg);
  if(hasHyg){
    const streak = G.hygiene.streak || 0;
    $('hygieneBanner').textContent = t('🧼 HYGIENICKÁ KONTROLA ZA {seconds}s!{streak}', {
      seconds: Math.max(0, Math.ceil(G.hygiene.rem)),
      streak: streak > 0 ? t(' · Séria: {count}×', { count: streak }) : ''
    });
  }

  const evTxt = (activeGame && typeof getEventBannerText === 'function') ? getEventBannerText() : '';
  document.body.classList.toggle('has-event', !!evTxt);
  if(evTxt && $('eventBanner')) $('eventBanner').textContent = evTxt;

  const me = G.p[myId];
  const invN = me ? (me.st || 0) + (me.towels || 0) + (me.food || 0) + (me.trash || 0) : 0;
  const invBtn = $('clearInvBtn');
  if(invBtn){
    invBtn.style.display = (activeGame && invN > 0) ? 'flex' : 'none';
    const lbl = '🗑️' + invN; if(invBtn.textContent !== lbl) invBtn.textContent = lbl;
  }
  const hasAlert = activeGame && me && me.warn && me.warnT > 0;
  document.body.classList.toggle('has-alert', !!hasAlert);
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + t(me.warn);

  if(activeGame && document.body.classList.contains('modal-staff')){
    const m0 = G.npc && G.npc[0] ? Math.round(getStaffMeta(G.npc[0].k, G.npc[0].i || 0).energy / 5) : 0;
    const activitySig = (G.npc || []).map(n => `${n.k}${n.i || 0}:${n.navKey || ''}:${n.actIcon || ''}`).join('|');
    const sSig = `${botSig()}|${G.npc.length}|${m0}|${JSON.stringify(G.S.staffCfg)}|${activitySig}`;
    if(sSig !== lastStaffSig){ lastStaffSig = sSig; renderStaffModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-finance') && activeFinTab === 'over'){
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { totalIn: 0, totalOut: 0, occPct: 0 };
    const fSig = `${tot.totalIn}|${tot.totalOut}|${tot.occPct}|${JSON.stringify(G.S.eco.income)}|${JSON.stringify(G.S.eco.expense)}`;
    if(fSig !== lastFinSig){ lastFinSig = fSig; renderFinanceModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money / 50)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}|${G.S.pr.pts}|${G.S.pr.count}|${getWorldState().chapterIndex}`;
    if(wSig !== lastWorldSig){ lastWorldSig = wSig; renderWorldModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-prestige')){
    const pSig = G.S.pr.pts + '|' + JSON.stringify(G.S.pr.skills);
    if(pSig !== lastPrSig){ lastPrSig = pSig; renderPrestigeModal(); }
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
  const REQ_TXT = { rest: 'Reštauráciu', cinema: 'Kino', skybar: 'Sky Lounge Bar', heli: 'Heliport', aquapark: 'Aquapark' };
  if(activeUpTab === 'bots' && lastBotSig !== botSig()) renderUpgradesList();
  if(activeUpTab === 'hire') for(const k in STAFF){
    const b = $('h' + k); if(!b) continue;
    const d = STAFF[k], have = (G.S.staff && G.S.staff[k]) || 0;
    const locked = d.reqT && !hasT(d.reqT);
    const mx = staffMax(k);
    b.disabled = locked || have >= mx || G.S.money < hireCost(k);
    b.textContent = locked
      ? `${d.icon} ${t(d.name)} (${t('Postav')} ${t(REQ_TXT[d.reqT] || d.reqT)})`
      : `${d.icon} ${t('Najať')}: ${t(d.name)} [${have}/${mx}] ` + (have >= mx ? 'MAX' : '$' + hireCost(k));
  }
  if(activeUpTab === 'bots') for(const k in STAFF){
    if(!((G.S.staff && G.S.staff[k]) > 0)) continue;
    for(const upKey in BOT_UP){
      const b = $('b' + k + '_' + upKey); if(!b) continue;
      const l = (G.S.bu && G.S.bu[k] && G.S.bu[k][upKey]) || 0, def = BOT_UP[upKey];
      const nm = upKey === 'cap' ? STAFF[k].capName : def.name, ic = upKey === 'cap' ? STAFF[k].capIcon : def.icon;
      b.disabled = l >= def.max || G.S.money < botUpCost(k, upKey);
      b.textContent = `${ic} ${t(nm)} [${l}/${def.max}] ` + (l >= def.max ? 'MAX' : '$' + botUpCost(k, upKey));
    }
  }
  if(activeUpTab === 'player') for(const k in UPS){
    if(UPS[k].tab !== 'player') continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    b.disabled = l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = `${UPS[k].icon} ${t(UPS[k].name)} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
  }
}

window.addEventListener('keydown', e => {
  if(e.defaultPrevented)return;
  if(e.code==='Escape'){
    if(document.body.classList.contains('photo-mode'))document.body.classList.remove('photo-mode');
    else if(document.body.classList.contains('mobile-hud-open'))closeMobileHudMenu();
    else if(document.body.classList.contains('up-open'))$('upClose').click();
    return;
  }
  if(inMenu() || isModalOpen() || (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))) return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault(); if(keysDown) keysDown.add(e.code); applyKeysToJv();
    return;
  }
  if(e.repeat)return;
  const action=Object.keys(shortcutBindings).find(key=>shortcutBindings[key]===e.code);
  if(action){e.preventDefault();$(action).click();}
});
window.addEventListener('keyup', e => { if(keysDown && keysDown.delete(e.code)) applyKeysToJv(); });

document.addEventListener('keydown',e=>{
  if(document.querySelectorAll('dialog[open]').length)return;
  const modal=Array.from(document.querySelectorAll('.modal-bg,#hqPanel,#up')).find(el=>getComputedStyle(el).display!=='none'&&el.getClientRects().length);
  if(!modal)return;
  if(e.key==='Escape'){
    const close=modal.querySelector('button[id$="Close"],button[id$="close"]')||modal.querySelector('#confNo');
    if(close)close.click();
    return;
  }
  if(e.key==='Tab'){
    const focusable=Array.from(modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')).filter(el=>el.getClientRects().length);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
});

function ensureButtonAccessible(button){
  if(button.hasAttribute('aria-label'))return;
  const label=button.getAttribute('title')||button.getAttribute('data-i18n')||button.textContent.trim();
  if(label){button.setAttribute('aria-label',label.replace(/\s+/g,' ').slice(0,120));button.dataset.generatedAriaLabel='true';}
}
document.querySelectorAll('button').forEach(ensureButtonAccessible);
document.addEventListener('click',event=>{
  if(event.target.closest&&event.target.closest('button')&&typeof sfx.click==='function')sfx.click();
});
if(typeof MutationObserver!=='undefined'){
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType!==1)return;
    if(node.matches&&node.matches('button'))ensureButtonAccessible(node);
    if(node.querySelectorAll)node.querySelectorAll('button').forEach(ensureButtonAccessible);
  }))).observe(document.body,{childList:true,subtree:true});
}

const DEFAULT_SHORTCUTS={heatmapBtn:'KeyH',postcardBtn:'KeyP',contrastBtn:'KeyC',mobileHudMenuBtn:'KeyM'};
let shortcutBindings={...DEFAULT_SHORTCUTS};
try{
  const stored=JSON.parse(localStorage.getItem('hotel_tycoon_shortcuts')||'{}');
  const used=new Set();
  for(const action of Object.keys(DEFAULT_SHORTCUTS)){
    const code=stored[action]||DEFAULT_SHORTCUTS[action];
    if(/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(code)&&!used.has(code)){
      shortcutBindings[action]=code;used.add(code);
    }
  }
}catch(_){}

function openShortcutSettings(){
  closeMobileHudMenu();
  let dialog=$('shortcutDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='shortcutDialog';
    document.body.appendChild(dialog);
  }
  dialog.innerHTML='';
  const heading=document.createElement('h2');heading.textContent=t('Klávesové skratky');dialog.appendChild(heading);
  const names={heatmapBtn:'Heatmapa',postcardBtn:'Stiahnuť pohľadnicu',contrastBtn:'Vysoký kontrast',mobileHudMenuBtn:'Menu'};
  Object.entries(shortcutBindings).forEach(([action,code])=>{
    const label=document.createElement('label');label.textContent=t(names[action])+' ';
    const input=document.createElement('input');input.value=code;input.readOnly=true;
    input.setAttribute('aria-label',t(names[action]));input.dataset.shortcutAction=action;
    input.onkeydown=e=>{
      if(e.key==='Tab'||e.key==='Escape')return;
      e.preventDefault();e.stopPropagation();
      if(!/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(e.code))return;
      if(Object.entries(shortcutBindings).some(([other,value])=>other!==action&&value===e.code))return;
      shortcutBindings[action]=e.code;input.value=e.code;
      try{localStorage.setItem('hotel_tycoon_shortcuts',JSON.stringify(shortcutBindings));}catch(_){}
    };
    label.appendChild(input);dialog.appendChild(label);
  });
  const help=document.createElement('p');help.textContent=t('Vyber pole a stlač kláves. Pohyb a Escape sú rezervované.');dialog.appendChild(help);
  const close=document.createElement('button');close.textContent=t('Zavrieť');close.onclick=()=>dialog.close();dialog.appendChild(close);
  dialog.addEventListener('close', () => requestAnimationFrame(() => cv.focus()), { once: true });
  dialog.showModal();
}
if($('shortcutsBtn'))$('shortcutsBtn').onclick=openShortcutSettings;

cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;
  if(!REDUCED_MOTION&&juiceBursts.length<12){
    const rect=cv.getBoundingClientRect();
    const px=camX+(e.clientX-rect.left-W/2)/camZoom,py=camY+(e.clientY-rect.top-H/2)/camZoom;
    const building=done().find(b=>Math.abs(px-b[3])<=b[5]/2&&Math.abs(py-b[4])<=b[6]/2);
    juiceBursts.push({x:building?building[3]:px,y:building?building[4]:py,w:building?building[5]:0,h:building?building[6]:0,t:0,life:.35,scale:.35});
    spawnSparks(px,py,building?7:4,'star');
  }
  if(joy && !e.isPrimary) return;

  if(typeof initAudio === 'function') initAudio();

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
window.addEventListener('blur', () => { if(keysDown) keysDown.clear(); jEnd(); });
document.addEventListener('mouseleave', () => { if(!joy) jEnd(); });
document.addEventListener('touchstart', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if(e.target === cv) e.preventDefault(); }, { passive: false });
['gesturestart', 'contextmenu'].forEach(n => document.addEventListener(n, e => e.preventDefault()));

$('bh').onclick = () => startNet(true,{continueSaved:false});
$('bj').onclick = () => startNet(false);
$('rc').onclick = () => { if(role === 'guest'){ autoRetry = true; coopRetryCount = 0; gConnect(); } };
$('bd').onclick = () => {
  save(); closeNet(); role = 'solo'; net = null; myId = 0; code = '';
  setMsg('Co-op bol ukončený'); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  updateTopBarsVisibility();
};

function begin(old){
  closeNet();
  if(typeof tutorialCameraFocus !== 'undefined') tutorialCameraFocus = null;
  role = 'solo'; net = null; myId = 0; code = ''; userPausedInMenu = false;
  setMsg(''); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  if(typeof clearClaimedIds === 'function') clearClaimedIds(); else claimedActionIds.clear();
  clearVisualCache(); chatBubbles = []; mapPins = [];
  G = fresh();
  normalizePR7State(G.S);
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  if($('heatmapBtn'))$('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  if(old && sv){
    loadSavedDataIntoG(sv);
  }else{
    try{
      localStorage.removeItem(saveSlotKey());
      localStorage.removeItem(saveSlotKey()+'_auto');
      if(getActiveSaveSlot()===0){
        localStorage.removeItem('mph_ult_1160');
        localStorage.setItem(LEGACY_SOLO_MIGRATED_KEY,'1');
      }
    }catch(_){}
    try{G.S.settings.highContrast=localStorage.getItem('hotel_tycoon_high_contrast')==='1';}catch(_){}
    refreshSaveButton();
  }
  const curW = curWorldId();
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  $('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  syncWorldLayoutGlobals(curW);
  if(typeof clearNavCache === 'function') clearNavCache();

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
  if(document.hidden){ save(); if(keysDown) keysDown.clear(); jEnd(); closeEmoteBar(); releaseWakeLock(); }
  else {
    requestWakeLock();
    if(!mute && typeof initAudio === 'function') initAudio();
  }
}); : '-
    { val: tot.occPct + ' %', lbl: t('🛏️ Obsadenosť izieb'), col: '#7dd3fc' }
  ];
  cards.forEach(c => {
    const d = document.createElement('div'); d.className = 'stat-card';
    d.innerHTML = `<div class="stat-val" style="color:${c.col}">${c.val}</div><div class="stat-lbl">${c.lbl}</div>`;
    grid.appendChild(d);
  });
  body.appendChild(grid);

  const inCard = document.createElement('div'); inCard.className = 'fin-card';
  inCard.innerHTML = `<div class="item-name" style="color:#4ade80">${t('📈 Príjmy podľa služieb')}</div>`;
  const incLabels = [
    ['rooms', '🛏️ Ubytovanie'], ['rest', '🍽️ Reštaurácia'], ['wellness', '🧖 Wellness & Bazén'],
    ['gym', '💪 Fitness'], ['cinema', '🎬 Kino'], ['casino', '🎰 Kasíno'],
    ['skybar', '🍹 Sky Bar'], ['heli', '🚁 Heliport'], ['east', '🏰 Východné krídlo'],
    ['tips', '🫙 Prepitné & Kufre'], ['recycle', '♻️ Recyklácia'], ['events', '🎉 Špeciálne udalosti']
  ];
  const topIncome = incLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.income[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topIncome && topIncome.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('🏆 Najvyšší príjem: {category} · ${amount}', { category: t(topIncome.lbl), amount: topIncome.value });
    inCard.appendChild(top);
  }
  incLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.income[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalIn > 0 ? Math.min(100, Math.max(0, v / tot.totalIn * 100)) : 0}%;background:#22c55e"></div>`;
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    r.appendChild(share);
    inCard.appendChild(r);
  });
  body.appendChild(inCard);

  const outCard = document.createElement('div'); outCard.className = 'fin-card';
  outCard.innerHTML = `<div class="item-name" style="color:#f87171">${t('📉 Prevádzkové výdavky')}</div>`;
  const expLabels = [
    ['wages', '👥 Mzdy zamestnancov'], ['power', '⚡ Elektrina'], ['water', '🚰 Voda'],
    ['food', '🍲 Jedlo & kuchyňa'], ['linen', '🧺 Uteráky & bielizeň'],
    ['cleaning', '🧹 Čistiace prostriedky'], ['repairs', '🔧 Opravy porúch'], ['maint', '🛠️ Údržba hotela'],
    ['thief', t('🚨 Krádeže zlodejov')]
  ];
  const topExpense = expLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.expense[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topExpense && topExpense.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('📌 Najvyšší výdavok: {category} · ${amount}', { category: t(topExpense.lbl), amount: topExpense.value });
    outCard.appendChild(top);
  }
  expLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.expense[k] || 0);
    if(k === 'thief' && v <= 0) return;
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalOut > 0 ? Math.min(100, Math.max(0, v / tot.totalOut * 100)) : 0}%;background:#ef4444"></div>`;
    r.appendChild(share);
    outCard.appendChild(r);
  });
  body.appendChild(outCard);
}

$('finTabOver').onclick = () => {
  activeFinTab = 'over';
  $('finTabOver').classList.add('active'); $('finTabPrice').classList.remove('active');
  renderFinanceModal();
};
$('finTabPrice').onclick = () => {
  activeFinTab = 'price';
  $('finTabPrice').classList.add('active'); $('finTabOver').classList.remove('active');
  renderFinanceModal();
};

/* ===== ÚSPECHY & FARBY HOTELA ===== */
let activeAchTab = 'list';
function renderAchModal(){
  if(!G) return;
  const body = $('achBody'); if(!body) return;
  body.innerHTML = '';

  if(activeAchTab === 'theme'){
    const curTheme = (G.S && G.S.theme) || 'default';
    HOTEL_THEMES.forEach(th => {
      const owned = !th.reqAch || (G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[th.reqAch]);
      const active = curTheme === th.id;
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${th.icon} ${t(th.name)}</div><div class="item-desc">${t(th.desc)}</div>`;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'gold');
      if(active){ btn.textContent = t('Aktívna'); btn.disabled = true; }
      else if(owned){ btn.textContent = t('Nastaviť'); btn.onclick = () => equipTheme(th.id); }
      else{ btn.textContent = t('🔒 Zamknuté'); btn.disabled = true; }
      row.appendChild(info); row.appendChild(btn); body.appendChild(row);
    });
    return;
  }

  const ach = (G.S && G.S.achievements) || makeDefaultAchievements();
  ACHIEVEMENTS.forEach(ac => {
    const unlocked = !!(ach.unlocked && ach.unlocked[ac.id]);
    const claimed = !!(ach.claimed && ach.claimed[ac.id]);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    info.innerHTML = `<div class="item-name">${ac.icon} ${t(ac.name)} ${claimed ? '✅' : unlocked ? '⭐' : '🔒'}</div>` +
      `<div class="item-desc">${t(ac.desc)}<br><b style="color:#86efac">${t('Odmena')}: +$${ac.cash} &amp; +${ac.pts} ${t('Prestige b.')}</b></div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (claimed ? 's' : unlocked ? 'gold' : 's');
    if(claimed){ btn.textContent = t('Prevzaté'); btn.disabled = true; }
    else if(unlocked){ btn.textContent = t('🎁 Prevziať'); btn.onclick = () => claimAchievement(ac.id); }
    else{ btn.textContent = t('Nedokončené'); btn.disabled = true; }
    row.appendChild(info); row.appendChild(btn); body.appendChild(row);
  });
}

$('achTabList').onclick = () => {
  activeAchTab = 'list';
  $('achTabList').classList.add('active'); $('achTabTheme').classList.remove('active');
  renderAchModal();
};
$('achTabTheme').onclick = () => {
  activeAchTab = 'theme';
  $('achTabTheme').classList.add('active'); $('achTabList').classList.remove('active');
  renderAchModal();
};

let prConfirmUntil = 0;
function renderWorldModal(){
  if(!G) return;
  const box = $('worldList'); box.innerHTML = '';
  const pr0 = G.S.pr, ready = prestigeReady(), maxB = bl().length, wId = curWorldId();
  const nextId = Math.min(wId + 1, WORLDS.length - 1), nextName = WORLDS[nextId].name;
  const gain = prestigeGain();
  const runEarned = Math.max(0, ((G.S.stats && G.S.stats.earned) || 0) - (pr0.runStart || 0));
  const nextPtGoal = 8000;
  const progPct = cl(Math.round((runEarned % nextPtGoal) / nextPtGoal * 100), 0, 100);

  const pbox = document.createElement('div'); pbox.className = 'item-row'; pbox.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;border:2px solid #a855f7';
  const pinfo = document.createElement('div'); pinfo.className = 'item-info';
  pinfo.innerHTML = `<div class="item-name">${t('🌟 Prestige · body: {points} (celkovo {total}, ×{count})', { points: pr0.pts, total: pr0.total, count: pr0.count })}</div>` +
    `<div class="item-desc">${ready
      ? t('Hotel je dokončený! Prestige ti dá <b>+{gain} bodov</b>. Resetuje peniaze, stavby, izby a AI tejto mapy a posunie ťa na: {next}. Zostane oblečenie, štatistiky a strom schopností.', { gain, next: wId === nextId ? t('rovnakú mapu (poslednú)') : t(nextName) })
      : t('Dostupný po postavení všetkého na tejto mape ({built}/{total}). Progres k ďalšiemu Prestige bodu: {progress}%', { built: curBuilt(), total: maxB, progress: progPct })}</div>` +
    (!ready ? `<div class="mini-bar" style="margin-top:6px"><div class="mini-bar-fill" style="width:${progPct}%;background:#a855f7"></div></div>` : '');

  const pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'item-act gold';
  const confirming = Date.now() < prConfirmUntil;
  pbtn.textContent = role === 'guest'
    ? t('Iba hostiteľ môže spustiť Prestige.')
    : ready ? (confirming ? t('❗ Naozaj? Ťukni znova') : t('🌟 Prestige (+{gain})', { gain })) : t('🔒 Prestige (nedokončené)');
  pbtn.disabled = !ready || role === 'guest';
  pbtn.onclick = () => {
    if(role === 'guest') return;
    if(Date.now() < prConfirmUntil){ prConfirmUntil = 0; prestige(); }
    else { prConfirmUntil = Date.now() + 4000; renderWorldModal(); setTimeout(() => { if(Date.now() >= prConfirmUntil && document.body.classList.contains('modal-world')) renderWorldModal(); }, 4100); }
  };
  const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'item-act s';
  tbtn.textContent = t('🌳 Strom schopností ({points} b.)', { points: pr0.pts });
  tbtn.onclick = () => { document.body.classList.remove('modal-world'); renderPrestigeModal(); document.body.classList.add('modal-prestige'); };
  pbox.appendChild(pinfo); pbox.appendChild(pbtn); pbox.appendChild(tbtn); box.appendChild(pbox);

  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const mB = (WORLD_BUILDS[w.id] || []).length, bankAmt = Math.floor(ws.bank || 0);
    const resDef = w.resource || { name: 'Zásoby', icon: '📦' };
    const resAmt = Math.floor(ws.resource || 0);

    /* Aktuálna kapitola sveta */
    const curCh = (w.chapters && w.chapters[ws.chapterIndex || 0]) || null;
    const chProg = (active && typeof getChapterObjectiveProgress === 'function') ? getChapterObjectiveProgress(w.id) : null;

    const row = document.createElement('div'); row.className = 'item-row'; row.style.flexDirection = 'column'; row.style.alignItems = 'stretch';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · ${t('Stavby')}: ${ws.built}/${mB} · ${resDef.icon} ${resAmt}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    let chHtml = '';
    if(unlocked && curCh){
      chHtml = `<div style="font-size:11.5px;color:#fde047;margin-top:4px">📜 ${t('Kapitola')}: <b>${t(curCh.name)}</b> (${t(curCh.desc)})</div>`;
    }

    info.innerHTML = `<div class="item-name">${w.icon} ${t(w.name)} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${t(w.desc)}</div>${chHtml}`;

    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;justify-content:flex-end';

    if(active && chProg && chProg.done){
      const chBtn = document.createElement('button'); chBtn.type = 'button';
      chBtn.className = 'item-act gold';
      chBtn.textContent = t('🎁 Prevziať kapitolu');
      chBtn.onclick = () => { claimChapter(w.id); renderWorldModal(); };
      btnRow.appendChild(chBtn);
    }

    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = t('Aktívny'); btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? t('Prejsť ({amount})', { amount: '$' + bankAmt }) : t('Prepnúť');
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = t('🔒 Prestige'); btn.disabled = true;
    }
    btnRow.appendChild(btn);
    row.appendChild(info); row.appendChild(btnRow); box.appendChild(row);
  });
}

function renderPrestigeModal(){
  if(!G) return;
  const box = $('prestigeList'); if(!box) return;
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'item-name'; head.style.cssText = 'font-size:16px;margin-bottom:6px';
  head.textContent = t('🌟 Body na minutie: {points}', { points: G.S.pr.pts });
  box.appendChild(head);
  Object.keys(PRESTIGE_BRANCHES).forEach(bid => {
    const br = PRESTIGE_BRANCHES[bid];
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === bid && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    const branchTitle = document.createElement('div'); branchTitle.className = 'item-name'; branchTitle.style.cssText = 'margin:10px 0 4px;font-size:14px;opacity:.9';
    branchTitle.textContent = `${br.icon} ${t(br.name)} · ${t('úrovne')}: ${sum}`;
    box.appendChild(branchTitle);
    PRESTIGE_SKILLS.filter(o => o.branch === bid).forEach(sd => {
      const lvl = sk(sd.id), av = skillAvailable(sd);
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${sd.icon} ${t(sd.name)}${sd.capstone ? ' ⭐' : ''} [${lvl}/${sd.max}]</div><div class="item-desc">${t(sd.desc)}${(!av.ok && av.why && av.why !== 'MAX' && av.why !== 'Málo bodov') ? '<br>🔒 ' + t(av.why) : ''}</div>`;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'item-act g';
      btn.textContent = lvl >= sd.max ? 'MAX' : `${sd.cost[lvl]} b.`;
      btn.disabled = !av.ok;
      btn.onclick = () => skill(sd.id);
      row.appendChild(info); row.appendChild(btn); box.appendChild(row);
    });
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
    info.innerHTML = `<div class="item-name">${o.icon} ${t(o.name)}</div><div class="item-desc">${t(o.desc)}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'p');
    if(active){ btn.textContent = t('Oblečené'); btn.disabled = true; }
    else if(owned){
      btn.textContent = t('Obliecť');
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'stars'){
      btn.textContent = `⭐ ${o.cost.toFixed(1)}`; btn.disabled = G.S.rate < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'ach'){
      const achDone = G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[o.cost];
      btn.textContent = achDone ? t('Prevziať') : t('🔒 Úspech'); btn.disabled = !achDone;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else{
      btn.textContent = t('Kúpiť {amount}', { amount: '$' + o.cost }); btn.disabled = G.S.money < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderReviewsModal(){
  if(!G) return;
  const r = G.S.rate;
  const trend = typeof getRatingTrend === 'function' ? getRatingTrend() : { label: 'stabilné', change: 0 };
  const trendIcon = trend.label === 'rastúce' ? '📈' : trend.label === 'klesajúce' ? '📉' : '➡️';
  const perks = [];
  if(r >= 4.2) perks.push('🦸 Odomknutý oblek Superhrdina');
  if(r >= 4.5) perks.push('💎 +25 % VIP príjem & Sprepitné v pohári');
  if(r >= 4.7) perks.push('👑 Odomknutý Zlatý VIP oblek');
  if(r >= 4.8) perks.push('🏆 Zlatá socha v lobby!');
  const retList = Array.isArray(G.S.returning) ? G.S.returning : [];
  let satLine = '';
  if(Array.isArray(G.gs) && G.gs.length && typeof getGuestSatAvg === 'function'){
    const avgSat = Math.round(G.gs.reduce((a, g) => a + getGuestSatAvg(g), 0) / G.gs.length);
    satLine = t(' · 😊 Spokojnosť hostí: {average}%', { average: avgSat });
  }
  $('reviewsSummary').textContent = t('Aktuálne hodnotenie: ⭐ {rating} / 5.00{sat} · 🔄 Stáli hostia: {returning}{perks}', {
    rating: r.toFixed(2), sat: satLine, returning: retList.length,
    perks: perks.length ? ' · ' + perks.map(perk => t(perk)).join(' | ') : t(' (Dosiahni ⭐ 4.2 pre prestížne obleky!)')
  });

  const list = $('reviewsList'); list.innerHTML = '';
  const trendCard = document.createElement('div'); trendCard.className = 'review-card';
  trendCard.style.borderColor = trend.label === 'klesajúce' ? '#fb7185' : trend.label === 'rastúce' ? '#4ade80' : '#38bdf8';
  trendCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${trendIcon} ${t('Trend hodnotenia')}</div><div style="color:#e2e8f0">${t(trend.label)} · ${Math.abs(trend.change)} ${t('bodov spokojnosti')}</div>`;
  list.appendChild(trendCard);
  if(retList.length > 0){
    const retCard = document.createElement('div'); retCard.className = 'review-card';
    retCard.style.borderColor = '#38bdf8';
    const preview = retList.slice(0, 4).map(rt => {
      const def = (typeof GUEST_TYPES !== 'undefined' && GUEST_TYPES[rt.type]) ? GUEST_TYPES[rt.type] : { icon: '👤' };
      return `${def.icon} ${rt.name} (${rt.visits || 1}×)`;
    }).join(', ');
    retCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${t('🔄 Vracajúci sa stáli hostia ({count})', { count: retList.length })}</div><div style="color:#cbd5e1">${preview}${retList.length > 4 ? '…' : ''}</div>`;
    list.appendChild(retCard);
  }
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    const reviewNameVars = Object.fromEntries(Object.entries(rv.nameVars || {}).map(([key, value]) => [key, t(value)]));
    const reviewName = rv.nameKey ? t(rv.nameKey, reviewNameVars) : rv.name;
    const reviewVars = Object.fromEntries(Object.entries(rv.textVars || {}).map(([key, value]) => [key, t(value)]));
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${reviewName}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${t(rv.textKey || rv.text, reviewVars)}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const retCount = Array.isArray(G.S.returning) ? G.S.returning.length : 0;
  const items = [
    { val: st.guests || 0, lbl: t('🛎️ Ubytovaní hostia') },
    { val: '$' + Math.floor(st.earned || 0), lbl: t('💵 Celkový zárobok') },
    { val: st.cleaned || 0, lbl: t('🧹 Upratané miestnosti') },
    { val: st.recycled || 0, lbl: t('♻️ Zrecyklovaný odpad') },
    { val: st.bags || 0, lbl: t('🧳 Doručené kufre') },
    { val: st.thieves || 0, lbl: t('🚨 Chytení zlodeji') },
    { val: st.coopTasks || 0, lbl: t('🤝 Dokončené Co-op úlohy') },
    { val: retCount, lbl: t('🔄 Stáli hostia') }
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
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>🚀 ${clItem.ver}</span><span style="color:#94a3b8;font-size:11.5px">${clItem.date}</span></div><div style="color:#e2e8f0">${t(clItem.notes)}</div>`;
    list.appendChild(card);
  });
}

function setBkStatus(txt, ok = true){
  const el = $('bkStatus');
  el.textContent = t(txt);
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.style.display = txt ? 'block' : 'none';
}

function renderAutoBackupList(){
  const list = $('autoBackupList');
  if(!list) return;
  list.innerHTML = '';
  if(role === 'guest'){
    list.textContent = t('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.');
    return;
  }
  const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
  const backups = readAutoBackups(key);
  if(!backups.length){
    list.textContent = t('Automatické zálohy sa zobrazia po prvom uložení.');
    return;
  }
  backups.forEach(backup => {
    const row = document.createElement('div');
    row.className = 'auto-backup-row';
    const date = new Date(backup.savedAt).toLocaleString();
    const label = document.createElement('span');
    label.textContent = t('Záloha z {date}', { date });
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'btn-amber';
    restore.textContent = t('Obnoviť');
    restore.onclick = () => {
      if(!window.confirm(t('Obnoviť tento uložený postup zo zálohy?'))) return;
      const currentIndex = readAutoBackups(key).findIndex(item => item.savedAt === backup.savedAt);
      if(currentIndex >= 0 && restoreAutoBackup(currentIndex)){
        setBkStatus('✅ Záloha obnovená.');
        renderAutoBackupList();
      }else{
        setBkStatus('❌ Záloha sa nedá obnoviť.', false);
      }
    };
    row.append(label, restore);
    list.appendChild(row);
  });
}

$('bbk').onclick = () => {
  setBkStatus('');
  $('backupText').value = '';
  renderAutoBackupList();
  document.body.classList.add('modal-backup');
};
$('bkClose').onclick = () => document.body.classList.remove('modal-backup');

let checkinDeadline = 0;
let checkinTimerHandle = null;

function closeCheckinMinigame(){
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = null;
  checkinDeadline = 0;
  document.body.classList.remove('modal-checkin');
}

function openCheckinMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-checkin')) return;
  const challenge = getCheckinChallenge();
  if(!challenge) return;
  jEnd();
  $('checkinGuest').textContent = t('{guest}, {type}', {
    guest: challenge.guestName,
    type: t(GUEST_TYPES[challenge.guestType]?.name || 'Turista')
  });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room].st === 0) choices.push(room);
  }
  if(!choices.length) return;
  choices.sort((a, b) => a - b);
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  const displayedChoices = choices.includes(challenge.room)
    ? [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4)
    : choices.slice(0, 4);
  $('checkinChoices').innerHTML = '';
  displayedChoices.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerCheckin(room); closeCheckinMinigame(); return; }
      const success = doCheckinAnswer(room, 'ck_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeCheckinMinigame();
      if(success){
        fx(580, 830, t('🛎️ Výborný Check-in!'));
      }else{
        G.S.stats.checkinStreak = 0;
        fx(580, 830, t('🎯 Check-in dopadol menej presne'));
        save();
      }
    };
    $('checkinChoices').appendChild(button);
  });
  checkinDeadline = nowt() + 12000;
  $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: 12 });
  document.body.classList.add('modal-checkin');
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((checkinDeadline - nowt()) / 1000));
    $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.checkinStreak = 0;
      closeCheckinMinigame();
      save();
    }
  }, 250);
}
$('checkinClose').onclick = closeCheckinMinigame;

let luggageDeadline = 0;
let luggageTimerHandle = null;

function closeLuggageMinigame(){
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = null;
  luggageDeadline = 0;
  document.body.classList.remove('modal-luggage');
}

function openLuggageMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-luggage')) return;
  const challenge = getLuggageChallenge();
  if(!challenge) return;
  jEnd();
  $('luggageGuest').textContent = t('Kufor od hosťa: {guest}', { guest: challenge.guestName });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room] && G.rooms[room].st !== 0) choices.push(room);
  }
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  choices.sort((a, b) => a - b);
  const displayed = [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4);
  $('luggageChoices').innerHTML = '';
  displayed.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerLuggage(room); closeLuggageMinigame(); return; }
      const success = doLuggageAnswer(room, 'lg_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeLuggageMinigame();
      if(success){
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Batožina triedená!'));
      }else{
        G.S.stats.luggageStreak = 0;
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Nesprávna izba'));
        save();
      }
    };
    $('luggageChoices').appendChild(button);
  });
  luggageDeadline = nowt() + 10000;
  $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: 10 });
  document.body.classList.add('modal-luggage');
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((luggageDeadline - nowt()) / 1000));
    $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.luggageStreak = 0;
      closeLuggageMinigame();
      save();
    }
  }, 250);
}
$('luggageClose').onclick = closeLuggageMinigame;

$('bkExportBtn').onclick = () => {
  try{
    if(G && (role === 'solo' || role === 'host')) save();
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.12.0';
    const data = (G && (role === 'solo' || role === 'host'))
      ? { saveVersion: sVer, appVersion: aVer, S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }
      : readSaved(role === 'host', role === 'host' ? getActiveCoopSaveSlot() : getActiveSaveSlot());
    if(!data || !data.S){ setBkStatus('Zatiaľ nemáš žiadny uložený hotel!', false); return; }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    $('backupText').value = b64;
    if(navigator.clipboard) navigator.clipboard.writeText(b64).catch(() => {});
    setBkStatus('✅ Kód vygenerovaný a skopírovaný do schránky!');
  }catch(_){ setBkStatus('❌ Nepodarilo sa exportovať zálohu.', false); }
};

$('bkImportBtn').onclick = () => {
  if(role === 'guest'){ setBkStatus('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.', false); return; }
  const raw = $('backupText').value.trim();
  if(!raw){ setBkStatus('Vlož najprv kód zálohy do rámčeka!', false); return; }
  try{
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    const migrated = migrateSave(parsed);
    if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    const isCoop=role==='host';
    persistSaveData(isCoop?coopSaveSlotKey():saveSlotKey(), migrated, jsonStr);
    if(isCoop)refreshCoopSaveButton();else refreshSaveButton();
    if(G && (role === 'solo' || role === 'host')){ loadSavedDataIntoG(migrated); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

document.querySelectorAll('[data-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.saveSlot);
    if(!selectSaveSlot(slot))return;
    refreshSaveButton();
  };
});
document.querySelectorAll('[data-coop-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.coopSaveSlot);
    if(selectCoopSaveSlot(slot))refreshCoopSaveButton();
  };
});
if($('deleteSaveBtn'))$('deleteSaveBtn').onclick=()=>{
  if(!sv || !window.confirm(t('Vymazať uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:getActiveSaveSlot()+1})))return;
  if(deleteSaveSlot(getActiveSaveSlot(),false))setMsg(t('Sólo uloženie bolo vymazané.'));
};
if($('deleteCoopSaveBtn'))$('deleteCoopSaveBtn').onclick=()=>{
  const slot=getActiveCoopSaveSlot(),row=getCoopSaveSlotSummaries()[slot];
  if(!row.occupied || !window.confirm(t('Vymazať Co-op uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:slot+1})))return;
  if(deleteSaveSlot(slot,true))setMsg(t('Co-op uloženie bolo vymazané.'));
};
if($('continueCoopBtn'))$('continueCoopBtn').onclick=()=>startNet(true,{continueSaved:true});
if($('heatmapBtn'))$('heatmapBtn').onclick=()=>{
  heatmapEnabled=!heatmapEnabled;
  if(G&&G.S&&G.S.settings)G.S.settings.heatmap=heatmapEnabled;
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  save();
  if(typeof draw==='function')draw(0);
};
if($('postcardBtn'))$('postcardBtn').onclick=downloadPostcard;
if($('contrastBtn'))$('contrastBtn').onclick=()=>{
  const active=document.body.classList.toggle('high-contrast');
  if(G&&G.S&&G.S.settings)G.S.settings.highContrast=active;
  $('contrastBtn').setAttribute('aria-pressed',String(active));
  try{localStorage.setItem('hotel_tycoon_high_contrast',active?'1':'0');}catch(_){}
  save();
};
try{
  if(localStorage.getItem('hotel_tycoon_high_contrast')==='1'){
    document.body.classList.add('high-contrast');
    if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed','true');
  }
}catch(_){}

$('staffBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastStaffSig = ''; renderStaffModal(); document.body.classList.add('modal-staff'); };
$('staffClose').onclick = () => document.body.classList.remove('modal-staff');
$('finBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastFinSig = ''; renderFinanceModal(); document.body.classList.add('modal-finance'); };
$('finClose').onclick = () => document.body.classList.remove('modal-finance');
$('achBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderAchModal(); document.body.classList.add('modal-ach'); };
$('achClose').onclick = () => document.body.classList.remove('modal-ach');
$('worldBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); };
$('worldClose').onclick = () => document.body.classList.remove('modal-world');
{ const pcb = $('prestigeClose'); if(pcb) pcb.onclick = () => { document.body.classList.remove('modal-prestige'); lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); }; }
$('wardrobeBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWardrobeSig = ''; renderWardrobeModal(); document.body.classList.add('modal-wardrobe'); };
$('wardrobeClose').onclick = () => document.body.classList.remove('modal-wardrobe');
$('reviewsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
if($('hudRes')) $('hudRes').onclick = () => { if(!G || inMenu()) return; const wb = $('worldBtn'); if(wb) wb.click(); };
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  const sec = txt => { const d = document.createElement('div'); d.textContent = txt; d.className = 'upgrade-section'; list.appendChild(d); };
  const mkBtn = (id, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'upgrade-btn'; b.onclick = fn; list.appendChild(b); return b; };
  if(activeUpTab === 'hire'){
    sec(t('Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}', {
      built: curBuilt(), slots: staffExpansionSlots()
    }));
    sec(t('Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.', { money: Math.floor(G.S.money) }));
    for(const k in STAFF) mkBtn('h' + k, () => hire(k));
  }else if(activeUpTab === 'bots'){
    const stf = (G && G.S && G.S.staff) || {};
    let any = false;
    for(const k in STAFF){
      if(!(stf[k] > 0)) continue;
      any = true;
      sec(`${STAFF[k].icon} ${STAFF[k].name}${STAFF[k].max > 1 ? ' (×' + stf[k] + ')' : ''}`);
      for(const t in BOT_UP) mkBtn('b' + k + '_' + t, () => botUp(k, t));
    }
    lastBotSig = botSig();
    if(!any) sec('Zatiaľ nemáš nikoho. Najprv najmi zamestnanca v záložke ➕ Nábor AI.');
  }else{
    for(const k in UPS){
      if(UPS[k].tab !== 'player') continue;
      mkBtn('u' + k, () => buy(k));
    }
  }
}

let lastBotSig = '', lastPrSig = '', lastStaffSig = '', lastFinSig = '', lastDailyChallengeSig = '', lastChapterSig = '';
function botSig(){ const stf = (G && G.S && G.S.staff) || {}; return STAFF_KINDS.map(k => stf[k] > 0 ? 1 : 0).join(''); }

(function(){
  const u = $('up');
  u.innerHTML = `<div class="modal-title" style="text-align:center;margin-bottom:2px">🏢 Kancelária vylepšení</div>
    <div class="up-tabs"><button type="button" id="tabPlayer" class="up-tab active">🏃 Hráč</button><button type="button" id="tabHire" class="up-tab">➕ Nábor AI</button><button type="button" id="tabBots" class="up-tab">⬆️ Vylepšenia AI</button></div>
    <div id="upList"></div><button type="button" id="upClose">Zavrieť</button>`;
  const tabMap = { tabPlayer: 'player', tabHire: 'hire', tabBots: 'bots' };
  Object.keys(tabMap).forEach(id => {
    $(id).onclick = () => {
      activeUpTab = tabMap[id];
      Object.keys(tabMap).forEach(o => $(o).classList.toggle('active', o === id));
      renderUpgradesList();
    };
  });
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

function addStickyModalClose(container,targetId){
  if(!container || container.querySelector('.modal-sticky-close'))return;
  const button=document.createElement('button');
  button.type='button';
  button.className='modal-sticky-close';
  button.textContent='✕';
  button.setAttribute('aria-label',t('Zavrieť'));
  button.title=t('Zavrieť');
  button.onclick=()=>{const target=$(targetId);if(target)target.click();};
  container.prepend(button);
}

[
  ['#audioModal .modal-box','audioClose'],
  ['#confirmModal .modal-box','confNo'],
  ['#staffModal .modal-box','staffClose'],
  ['#financeModal .modal-box','finClose'],
  ['#achModal .modal-box','achClose'],
  ['#worldModal .modal-box','worldClose'],
  ['#prestigeModal .modal-box','prestigeClose'],
  ['#wardrobeModal .modal-box','wardrobeClose'],
  ['#reviewsModal .modal-box','reviewsClose'],
  ['#statsModal .modal-box','statsClose'],
  ['#checkinModal .modal-box','checkinClose'],
  ['#luggageModal .modal-box','luggageClose'],
  ['#changelogModal .modal-box','changelogClose'],
  ['#backupModal .modal-box','bkClose'],
  ['#up','upClose']
].forEach(([selector,target])=>addStickyModalClose(document.querySelector(selector),target));

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};
$('hqBtn').onclick = openHQPanel;

function closeMobileHudMenu(){
  document.body.classList.remove('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'false');
}

function openMobileHudMenu(){
  jEnd();
  document.body.classList.add('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'true');
}

if($('mobileHudMenuBtn')) $('mobileHudMenuBtn').onclick = () => {
  if(document.body.classList.contains('mobile-hud-open')) closeMobileHudMenu();
  else openMobileHudMenu();
};
if($('mobileHudMenuClose')) $('mobileHudMenuClose').onclick = closeMobileHudMenu;
document.querySelectorAll('[data-mobile-action]').forEach(button => {
  button.onclick = () => {
    const targetId = button.dataset.mobileAction;
    closeMobileHudMenu();
    const target = $(targetId);
    if(target) target.click();
  };
});

function closeDailyCalendar(){
  document.body.classList.remove('modal-daily-calendar');
  if($('dailyCalendarModal'))$('dailyCalendarModal').setAttribute('aria-hidden','true');
}

function renderDailyCalendar(selectedDay = ''){
  const data=typeof getDailyCalendarMonth==='function'?getDailyCalendarMonth():null;
  const grid=$('dailyCalendarGrid'),detail=$('dailyCalendarDetail');
  if(!data || !grid || !detail)return;
  const locale={sk:'sk-SK',en:'en-GB',cz:'cs-CZ',ru:'ru-RU'}[currentLang]||'sk-SK';
  const monthName=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'})
    .format(new Date(Date.UTC(data.year,data.month-1,1)));
  $('dailyCalendarMonth').textContent=monthName;
  const days=data.days.filter(Boolean);
  const claimed=days.filter(day=>day.status==='claimed').length;
  const complete=days.filter(day=>day.status==='complete').length;
  const missed=days.filter(day=>day.status==='missed').length;
  const unknown=days.filter(day=>day.status==='unknown').length;
  $('dailyCalendarSummary').textContent=t('Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}',{claimed,complete,missed,unknown});
  grid.innerHTML='';
  ['Po','Ut','St','Št','Pi','So','Ne'].forEach(key=>{
    const weekday=document.createElement('span');
    weekday.className='daily-calendar-weekday';
    weekday.textContent=t(key);
    grid.appendChild(weekday);
  });
  const statusKeys={claimed:'Odmena vyzdvihnutá',complete:'Hotové, odmena čaká',missed:'Nesplnené',today:'Dnes',future:'Ešte nezačalo',unknown:'Bez záznamu'};
  const icon={claimed:'✓',complete:'!',missed:'×',today:'•',future:'·',unknown:'?'};
  data.days.forEach(day=>{
    if(!day){
      const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.appendChild(blank);return;
    }
    const button=document.createElement('button');
    button.type='button';
    button.className=`daily-calendar-day ${day.status}`;
    button.textContent=`${day.number}\n${icon[day.status]}`;
    button.title=`${day.day} · ${t(statusKeys[day.status])}`;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(day.day===(selectedDay||data.current)));
    button.onclick=()=>renderDailyCalendar(day.day);
    grid.appendChild(button);
  });
  const selected=days.find(day=>day.day===(selectedDay||data.current))||days.find(day=>day.day===data.current);
  if(!selected)return;
  const challenge=selected.challenge;
  const currentStatus=t(statusKeys[selected.status]);
  detail.textContent=`${selected.day} · ${t(challenge.label)} — ${t('Postup: {current}/{target}',{current:challenge.progress||0,target:challenge.target})} · ${currentStatus}.`;
  const claim=$('dailyCalendarClaim');
  const canClaim=selected.day===data.current && selected.status==='complete' && !challenge.claimed;
  claim.style.display=canClaim?'block':'none';
  claim.textContent=t('🎁 VYZDVIHNI ${amount} + surovinu',{amount:Math.round(getScaledTaskReward(challenge.reward,18)*(1+0.15*sk('eco_events')))});
  claim.onclick=()=>{
    if(claimDailyChallenge())renderDailyCalendar(data.current);
    else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
  };
}

if($('dailyCalendarBtn'))$('dailyCalendarBtn').onclick=()=>{
  closeMobileHudMenu();
  jEnd();
  renderDailyCalendar();
  document.body.classList.add('modal-daily-calendar');
  $('dailyCalendarModal').setAttribute('aria-hidden','false');
};
if($('dailyCalendarClose'))$('dailyCalendarClose').onclick=closeDailyCalendar;
if($('dailyCalendarModal'))$('dailyCalendarModal').onclick=event=>{
  if(event.target===$('dailyCalendarModal'))closeDailyCalendar();
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('modal-daily-calendar'))closeDailyCalendar();
});

let lastTutorialSignature = '';
function renderTutorialPanel(active){
  if(typeof updateTutorial !== 'function') return;
  const state = updateTutorial();
  const visible = active && role !== 'guest' && curWorldId() === 0 && state && !state.skipped && state.step < TUTORIAL_STEPS.length;
  let panel = $('tutorialPanel');
  if(!visible){ if(panel) panel.hidden = true; return; }
  if(!panel){
    panel = document.createElement('aside'); panel.id = 'tutorialPanel'; panel.setAttribute('aria-label', t('Tutoriál'));
    document.body.appendChild(panel);
  }
  panel.hidden = false;
  const signature = `${state.step}|${currentLang}`;
  if(signature === lastTutorialSignature) return;
  lastTutorialSignature = signature;
  panel.innerHTML = '';
  const title = document.createElement('b');
  title.textContent = t('Tutoriál {step}/4', { step: state.step + 1 });
  const hint = document.createElement('p'); hint.textContent = t(TUTORIAL_STEPS[state.step].text);
  const action = document.createElement('button'); action.type = 'button'; action.id = 'tutorialAction';
  action.textContent = t(TUTORIAL_STEPS[state.step].action); action.onclick = tutorialAction;
  const skip = document.createElement('button'); skip.type = 'button'; skip.id = 'tutorialSkip';
  skip.textContent = t('Preskočiť tutoriál'); skip.onclick = () => { skipTutorial(); renderTutorialPanel(false); };
  panel.append(title, hint, action, skip);
}

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();
  renderTutorialPanel(activeGame);

  if(activeGame && typeof checkAchievements === 'function') checkAchievements();

  /* Kapitoly sveta HUD */
  const mStr = activeGame ? ('💵 $' + Math.floor(G.S.money).toLocaleString()) : '💵 $0';
  if(mStr !== lastHudMoney){
    lastHudMoney = mStr;
    const hudM = $('hudMoney');
    if(hudM) hudM.textContent = mStr;
  }
  /* Hodnotenie hotela a ikona aktuálneho sveta v HUD (predtým sa nikdy neaktualizovali a ostali na ⭐ 3.0 / 🏙️) */
  const rateStr = '⭐ ' + (activeGame && Number.isFinite(G.S.rate) ? G.S.rate.toFixed(1) : '3.0');
  if(rateStr !== lastHudRate){
    lastHudRate = rateStr;
    const hudR = $('hudRate');
    if(hudR) hudR.textContent = rateStr;
  }
  const worldDef = activeGame && typeof getWorld === 'function' ? getWorld() : null;
  const worldStr = worldDef ? worldDef.icon : '🏙️';
  if(worldStr !== lastHudWorld){
    lastHudWorld = worldStr;
    const hudW = $('hudWorld');
    if(hudW){ hudW.textContent = worldStr; hudW.title = worldDef ? t(worldDef.name) : ''; }
  }
  /* Špeciálna mena aktuálneho sveta (Kontakty, Slnečné body, Energia…) vedľa peňazí */
  const resDef = worldDef && worldDef.resource ? worldDef.resource : null;
  const resAmt = activeGame && resDef ? Math.floor(Number(getWorldState().resource) || 0) : 0;
  const resStr = (resDef ? resDef.icon : '🤝') + ' ' + resAmt.toLocaleString();
  if(resStr !== lastHudRes){
    lastHudRes = resStr;
    const hudRes = $('hudRes');
    if(hudRes){ hudRes.textContent = resStr; hudRes.title = resDef ? t(resDef.name) : ''; }
  }
  const curCh = activeGame && typeof getCurrentChapter === 'function' ? getCurrentChapter() : null;
  const chProg = activeGame && typeof getChapterObjectiveProgress === 'function' ? getChapterObjectiveProgress() : null;
  const chapterClaimed=!!(curCh && getWorldState().chapterClaimed && getWorldState().chapterClaimed[curCh.id]);
  const showChapter=!!(curCh && chProg && chProg.pct>0 && !chapterClaimed);
  let chBanner = $('chapterBanner');
  if(!chBanner && $('bannersStack')){
    chBanner = document.createElement('div');
    chBanner.id = 'chapterBanner';
    chBanner.setAttribute('role','status');
    chBanner.setAttribute('aria-live','polite');
    $('bannersStack').prepend(chBanner);
  }
  document.body.classList.toggle('has-chapter', showChapter);
  if(chBanner){
    if(showChapter){
      const chSig = `${curCh.id}|${chProg.pct}|${chProg.done}|${currentLang}`;
      if(chSig !== lastChapterSig){
        lastChapterSig = chSig;
        chBanner.innerHTML = '';
        const chLabel = document.createElement('span');
        chLabel.className='chapter-title';
        chLabel.textContent = t(chProg.done ? '🏆 Kapitola splnená: {name}' : '📜 Kapitola: {name} · {pct}%', {
          name: t(curCh.name), pct: chProg.pct
        });
        chBanner.appendChild(chLabel);
        const description=document.createElement('small');
        description.className='chapter-description';
        description.textContent=t(curCh.desc);
        chBanner.appendChild(description);
        const progress=document.createElement('div');
        progress.className='chapter-progress';
        progress.setAttribute('role','progressbar');
        progress.setAttribute('aria-valuemin','0');
        progress.setAttribute('aria-valuemax','100');
        progress.setAttribute('aria-valuenow',String(chProg.pct));
        const fill=document.createElement('span');
        fill.style.width=`${chProg.pct}%`;
        progress.appendChild(fill);
        chBanner.appendChild(progress);
        if(chProg.done){
          const clBtn = document.createElement('button');
          clBtn.type = 'button';
          clBtn.className = 'daily-challenge-claim';
          clBtn.textContent = t('🎁 VYZDVIHNI ODMENU');
          clBtn.onclick = () => {
            if(claimChapter()){lastChapterSig='';upUI();}
            else setMsg(t('Kapitolu sa nepodarilo prevziať. Skontroluj pripojenie a skús znova.'));
          };
          chBanner.appendChild(clBtn);
        }
      }
    }else if(lastChapterSig || chBanner.childNodes.length){
      lastChapterSig = '';
      chBanner.innerHTML = '';
    }
  }

  const challenge = activeGame && typeof getDailyChallenge === 'function' ? getDailyChallenge() : null;
  const dailyBanner = $('dailyChallengeBanner');
  const showDailyChallenge=!!(challenge && !challenge.claimed);
  document.body.classList.toggle('has-daily-challenge', showDailyChallenge);
  if(dailyBanner){
    if(showDailyChallenge){
      const signature = `${challenge.day}|${challenge.id}|${challenge.progress}|${challenge.claimed}|${role}|${currentLang}|${getScaledTaskReward(challenge.reward, 18)}|${sk('eco_events')}`;
      if(signature !== lastDailyChallengeSig){
        lastDailyChallengeSig = signature;
        dailyBanner.innerHTML = '';
        const label = document.createElement('span');
        label.textContent = t(challenge.claimed ? '✅ Denná výzva splnená' : '🌟 Denná výzva: {challenge} ({current}/{target})', {
          challenge: t(challenge.label), current: challenge.progress, target: challenge.target
        });
        dailyBanner.appendChild(label);
        if(challenge.modifier){
          const resource = WORLD_DEFS[challenge.rewardWorld || 0].resource;
          const info = document.createElement('small');
          info.textContent = t('{modifier} · Odmena: {amount} {resource}', {
            modifier: t(challenge.modifier.label), amount: challenge.resourceReward, resource: t(resource.name)
          });
          dailyBanner.appendChild(info);
        }
        if(challenge.progress >= challenge.target && !challenge.claimed){
          const claim = document.createElement('button');
          claim.type = 'button';
          claim.className = 'daily-challenge-claim';
          claim.textContent = t('🎁 VYZDVIHNI ${amount} + surovinu', {
            amount: Math.round(getScaledTaskReward(challenge.reward, 18) * (1 + 0.15 * sk('eco_events')))
          });
          claim.onclick = () => {
            if(claimDailyChallenge()){lastDailyChallengeSig='';upUI();}
            else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
          };
          dailyBanner.appendChild(claim);
        }
      }
    }else if(lastDailyChallengeSig || dailyBanner.childNodes.length){
      lastDailyChallengeSig = '';
      dailyBanner.innerHTML = '';
    }
  }

  const hasCoopTask = activeGame && net && connected() && G.S && G.S.coopTask;
  document.body.classList.toggle('has-coop-task', !!hasCoopTask);
  if(hasCoopTask){
    const ct = G.S.coopTask;
    const banner = $('coopTaskBanner');
    if(banner) banner.textContent = t('🤝 {task}: {current}/{target} (+${reward})', {
     task: t(ct.label), current: ct.cur, target: ct.target,
     reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(ct.reward, 15) : ct.reward
    });
  }

  const roleBtn = $('coopRoleBtn');
  if(roleBtn){
    const curR = (G.S && G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
    const defR = COOP_ROLES[curR] || COOP_ROLES.all;
    roleBtn.textContent = t(defR.label.split(' ')[0] + ' Rola');
    roleBtn.title = `${t(defR.label)} — ${t(defR.desc)}`;
  }

  const hasBoost = activeGame && G.boost && G.boost.rem > 0;
  document.body.classList.toggle('has-boost', !!hasBoost);
  if(hasBoost) $('boostHud').textContent = t('🧳 {boost} · {seconds}s', {
    boost: t(G.boost.type === 'speed' ? '⚡ 2x Rýchlosť' : '💰 2x Zárobok'), seconds: Math.ceil(G.boost.rem)
  });

  const hasBus = activeGame && G.bus && G.bus.active;
  document.body.classList.toggle('has-bus', !!hasBus);
  if(hasBus) $('bonus-banner').textContent = t('🚌 AUTOBUS TURISTOV ({served}/{total})', { served: G.bus.served, total: G.bus.total });

  const hasVip = activeGame && G.vip && G.vip.active;
  document.body.classList.toggle('has-vip', !!hasVip);
  if(hasVip) $('vipBanner').textContent = t('👑 VIP INŠPEKCIA · {seconds}s', { seconds: Math.max(0, Math.ceil(G.vip.rem)) });

  const hasRush = activeGame && G.rush && G.rush.active;
  document.body.classList.toggle('has-rush', !!hasRush);
  if(hasRush){
    const goals = G.rush.goals;
    if(goals){
      const stat = G.S.stats || makeDefaultStats();
      const guest = Math.min(goals.guests.target, Math.max(0, (stat.guests || 0) - goals.guests.base));
      const clean = Math.min(goals.cleaned.target, Math.max(0, (stat.cleaned || 0) - goals.cleaned.base));
      const bags = Math.min(goals.bags.target, Math.max(0, (stat.bags || 0) - goals.bags.base));
      $('rushBanner').textContent = t('🔥 RUSH · {seconds}s · {guests}/4 hostia · {clean}/3 uprat · {bags}/2 kufre', {
        seconds: Math.max(0, Math.ceil(G.rush.rem)),
        guests: guest,
        clean,
        bags
      });
    }else{
      $('rushBanner').textContent = t('🔥 RUSH HOUR · {seconds}s', { seconds: Math.max(0, Math.ceil(G.rush.rem)) });
    }
  }

  const hasFever = activeGame && G.fever && G.fever.rem > 0;
  document.body.classList.toggle('has-fever', !!hasFever);
  if(hasFever) $('feverBanner').textContent = t('⚡ CO-OP FEVER (2x ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.fever.rem)) });

  const hasParty = activeGame && G.party && G.party.active;
  document.body.classList.toggle('has-party', !!hasParty);
  if(hasParty) $('partyBanner').textContent = t('🎉 VIP PÁRTY (+50% ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.party.rem)) });

  const hasHyg = activeGame && G.hygiene && G.hygiene.active;
  document.body.classList.toggle('has-hygiene', !!hasHyg);
  if(hasHyg){
    const streak = G.hygiene.streak || 0;
    $('hygieneBanner').textContent = t('🧼 HYGIENICKÁ KONTROLA ZA {seconds}s!{streak}', {
      seconds: Math.max(0, Math.ceil(G.hygiene.rem)),
      streak: streak > 0 ? t(' · Séria: {count}×', { count: streak }) : ''
    });
  }

  const evTxt = (activeGame && typeof getEventBannerText === 'function') ? getEventBannerText() : '';
  document.body.classList.toggle('has-event', !!evTxt);
  if(evTxt && $('eventBanner')) $('eventBanner').textContent = evTxt;

  const me = G.p[myId];
  const invN = me ? (me.st || 0) + (me.towels || 0) + (me.food || 0) + (me.trash || 0) : 0;
  const invBtn = $('clearInvBtn');
  if(invBtn){
    invBtn.style.display = (activeGame && invN > 0) ? 'flex' : 'none';
    const lbl = '🗑️' + invN; if(invBtn.textContent !== lbl) invBtn.textContent = lbl;
  }
  const hasAlert = activeGame && me && me.warn && me.warnT > 0;
  document.body.classList.toggle('has-alert', !!hasAlert);
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + t(me.warn);

  if(activeGame && document.body.classList.contains('modal-staff')){
    const m0 = G.npc && G.npc[0] ? Math.round(getStaffMeta(G.npc[0].k, G.npc[0].i || 0).energy / 5) : 0;
    const activitySig = (G.npc || []).map(n => `${n.k}${n.i || 0}:${n.navKey || ''}:${n.actIcon || ''}`).join('|');
    const sSig = `${botSig()}|${G.npc.length}|${m0}|${JSON.stringify(G.S.staffCfg)}|${activitySig}`;
    if(sSig !== lastStaffSig){ lastStaffSig = sSig; renderStaffModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-finance') && activeFinTab === 'over'){
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { totalIn: 0, totalOut: 0, occPct: 0 };
    const fSig = `${tot.totalIn}|${tot.totalOut}|${tot.occPct}|${JSON.stringify(G.S.eco.income)}|${JSON.stringify(G.S.eco.expense)}`;
    if(fSig !== lastFinSig){ lastFinSig = fSig; renderFinanceModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money / 50)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}|${G.S.pr.pts}|${G.S.pr.count}|${getWorldState().chapterIndex}`;
    if(wSig !== lastWorldSig){ lastWorldSig = wSig; renderWorldModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-prestige')){
    const pSig = G.S.pr.pts + '|' + JSON.stringify(G.S.pr.skills);
    if(pSig !== lastPrSig){ lastPrSig = pSig; renderPrestigeModal(); }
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
  const REQ_TXT = { rest: 'Reštauráciu', cinema: 'Kino', skybar: 'Sky Lounge Bar', heli: 'Heliport', aquapark: 'Aquapark' };
  if(activeUpTab === 'bots' && lastBotSig !== botSig()) renderUpgradesList();
  if(activeUpTab === 'hire') for(const k in STAFF){
    const b = $('h' + k); if(!b) continue;
    const d = STAFF[k], have = (G.S.staff && G.S.staff[k]) || 0;
    const locked = d.reqT && !hasT(d.reqT);
    const mx = staffMax(k);
    b.disabled = locked || have >= mx || G.S.money < hireCost(k);
    b.textContent = locked
      ? `${d.icon} ${t(d.name)} (${t('Postav')} ${t(REQ_TXT[d.reqT] || d.reqT)})`
      : `${d.icon} ${t('Najať')}: ${t(d.name)} [${have}/${mx}] ` + (have >= mx ? 'MAX' : '$' + hireCost(k));
  }
  if(activeUpTab === 'bots') for(const k in STAFF){
    if(!((G.S.staff && G.S.staff[k]) > 0)) continue;
    for(const upKey in BOT_UP){
      const b = $('b' + k + '_' + upKey); if(!b) continue;
      const l = (G.S.bu && G.S.bu[k] && G.S.bu[k][upKey]) || 0, def = BOT_UP[upKey];
      const nm = upKey === 'cap' ? STAFF[k].capName : def.name, ic = upKey === 'cap' ? STAFF[k].capIcon : def.icon;
      b.disabled = l >= def.max || G.S.money < botUpCost(k, upKey);
      b.textContent = `${ic} ${t(nm)} [${l}/${def.max}] ` + (l >= def.max ? 'MAX' : '$' + botUpCost(k, upKey));
    }
  }
  if(activeUpTab === 'player') for(const k in UPS){
    if(UPS[k].tab !== 'player') continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    b.disabled = l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = `${UPS[k].icon} ${t(UPS[k].name)} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
  }
}

window.addEventListener('keydown', e => {
  if(e.defaultPrevented)return;
  if(e.code==='Escape'){
    if(document.body.classList.contains('photo-mode'))document.body.classList.remove('photo-mode');
    else if(document.body.classList.contains('mobile-hud-open'))closeMobileHudMenu();
    else if(document.body.classList.contains('up-open'))$('upClose').click();
    return;
  }
  if(inMenu() || isModalOpen() || (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))) return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault(); if(keysDown) keysDown.add(e.code); applyKeysToJv();
    return;
  }
  if(e.repeat)return;
  const action=Object.keys(shortcutBindings).find(key=>shortcutBindings[key]===e.code);
  if(action){e.preventDefault();$(action).click();}
});
window.addEventListener('keyup', e => { if(keysDown && keysDown.delete(e.code)) applyKeysToJv(); });

document.addEventListener('keydown',e=>{
  if(document.querySelectorAll('dialog[open]').length)return;
  const modal=Array.from(document.querySelectorAll('.modal-bg,#hqPanel,#up')).find(el=>getComputedStyle(el).display!=='none'&&el.getClientRects().length);
  if(!modal)return;
  if(e.key==='Escape'){
    const close=modal.querySelector('button[id$="Close"],button[id$="close"]')||modal.querySelector('#confNo');
    if(close)close.click();
    return;
  }
  if(e.key==='Tab'){
    const focusable=Array.from(modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')).filter(el=>el.getClientRects().length);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
});

function ensureButtonAccessible(button){
  if(button.hasAttribute('aria-label'))return;
  const label=button.getAttribute('title')||button.getAttribute('data-i18n')||button.textContent.trim();
  if(label){button.setAttribute('aria-label',label.replace(/\s+/g,' ').slice(0,120));button.dataset.generatedAriaLabel='true';}
}
document.querySelectorAll('button').forEach(ensureButtonAccessible);
document.addEventListener('click',event=>{
  if(event.target.closest&&event.target.closest('button')&&typeof sfx.click==='function')sfx.click();
});
if(typeof MutationObserver!=='undefined'){
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType!==1)return;
    if(node.matches&&node.matches('button'))ensureButtonAccessible(node);
    if(node.querySelectorAll)node.querySelectorAll('button').forEach(ensureButtonAccessible);
  }))).observe(document.body,{childList:true,subtree:true});
}

const DEFAULT_SHORTCUTS={heatmapBtn:'KeyH',postcardBtn:'KeyP',contrastBtn:'KeyC',mobileHudMenuBtn:'KeyM'};
let shortcutBindings={...DEFAULT_SHORTCUTS};
try{
  const stored=JSON.parse(localStorage.getItem('hotel_tycoon_shortcuts')||'{}');
  const used=new Set();
  for(const action of Object.keys(DEFAULT_SHORTCUTS)){
    const code=stored[action]||DEFAULT_SHORTCUTS[action];
    if(/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(code)&&!used.has(code)){
      shortcutBindings[action]=code;used.add(code);
    }
  }
}catch(_){}

function openShortcutSettings(){
  closeMobileHudMenu();
  let dialog=$('shortcutDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='shortcutDialog';
    document.body.appendChild(dialog);
  }
  dialog.innerHTML='';
  const heading=document.createElement('h2');heading.textContent=t('Klávesové skratky');dialog.appendChild(heading);
  const names={heatmapBtn:'Heatmapa',postcardBtn:'Stiahnuť pohľadnicu',contrastBtn:'Vysoký kontrast',mobileHudMenuBtn:'Menu'};
  Object.entries(shortcutBindings).forEach(([action,code])=>{
    const label=document.createElement('label');label.textContent=t(names[action])+' ';
    const input=document.createElement('input');input.value=code;input.readOnly=true;
    input.setAttribute('aria-label',t(names[action]));input.dataset.shortcutAction=action;
    input.onkeydown=e=>{
      if(e.key==='Tab'||e.key==='Escape')return;
      e.preventDefault();e.stopPropagation();
      if(!/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(e.code))return;
      if(Object.entries(shortcutBindings).some(([other,value])=>other!==action&&value===e.code))return;
      shortcutBindings[action]=e.code;input.value=e.code;
      try{localStorage.setItem('hotel_tycoon_shortcuts',JSON.stringify(shortcutBindings));}catch(_){}
    };
    label.appendChild(input);dialog.appendChild(label);
  });
  const help=document.createElement('p');help.textContent=t('Vyber pole a stlač kláves. Pohyb a Escape sú rezervované.');dialog.appendChild(help);
  const close=document.createElement('button');close.textContent=t('Zavrieť');close.onclick=()=>dialog.close();dialog.appendChild(close);
  dialog.addEventListener('close', () => requestAnimationFrame(() => cv.focus()), { once: true });
  dialog.showModal();
}
if($('shortcutsBtn'))$('shortcutsBtn').onclick=openShortcutSettings;

cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;
  if(!REDUCED_MOTION&&juiceBursts.length<12){
    const rect=cv.getBoundingClientRect();
    const px=camX+(e.clientX-rect.left-W/2)/camZoom,py=camY+(e.clientY-rect.top-H/2)/camZoom;
    const building=done().find(b=>Math.abs(px-b[3])<=b[5]/2&&Math.abs(py-b[4])<=b[6]/2);
    juiceBursts.push({x:building?building[3]:px,y:building?building[4]:py,w:building?building[5]:0,h:building?building[6]:0,t:0,life:.35,scale:.35});
    spawnSparks(px,py,building?7:4,'star');
  }
  if(joy && !e.isPrimary) return;

  if(typeof initAudio === 'function') initAudio();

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
window.addEventListener('blur', () => { if(keysDown) keysDown.clear(); jEnd(); });
document.addEventListener('mouseleave', () => { if(!joy) jEnd(); });
document.addEventListener('touchstart', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if(e.target === cv) e.preventDefault(); }, { passive: false });
['gesturestart', 'contextmenu'].forEach(n => document.addEventListener(n, e => e.preventDefault()));

$('bh').onclick = () => startNet(true,{continueSaved:false});
$('bj').onclick = () => startNet(false);
$('rc').onclick = () => { if(role === 'guest'){ autoRetry = true; coopRetryCount = 0; gConnect(); } };
$('bd').onclick = () => {
  save(); closeNet(); role = 'solo'; net = null; myId = 0; code = '';
  setMsg('Co-op bol ukončený'); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  updateTopBarsVisibility();
};

function begin(old){
  closeNet();
  if(typeof tutorialCameraFocus !== 'undefined') tutorialCameraFocus = null;
  role = 'solo'; net = null; myId = 0; code = ''; userPausedInMenu = false;
  setMsg(''); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  if(typeof clearClaimedIds === 'function') clearClaimedIds(); else claimedActionIds.clear();
  clearVisualCache(); chatBubbles = []; mapPins = [];
  G = fresh();
  normalizePR7State(G.S);
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  if($('heatmapBtn'))$('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  if(old && sv){
    loadSavedDataIntoG(sv);
  }else{
    try{
      localStorage.removeItem(saveSlotKey());
      localStorage.removeItem(saveSlotKey()+'_auto');
      if(getActiveSaveSlot()===0){
        localStorage.removeItem('mph_ult_1160');
        localStorage.setItem(LEGACY_SOLO_MIGRATED_KEY,'1');
      }
    }catch(_){}
    try{G.S.settings.highContrast=localStorage.getItem('hotel_tycoon_high_contrast')==='1';}catch(_){}
    refreshSaveButton();
  }
  const curW = curWorldId();
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  $('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  syncWorldLayoutGlobals(curW);
  if(typeof clearNavCache === 'function') clearNavCache();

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
  if(document.hidden){ save(); if(keysDown) keysDown.clear(); jEnd(); closeEmoteBar(); releaseWakeLock(); }
  else {
    requestWakeLock();
    if(!mute && typeof initAudio === 'function') initAudio();
  }
});) + Math.abs(tot.netProfit), lbl: t('💎 Čistý zisk'), col: tot.netProfit >= 0 ? '#fde047' : '#f87171' },
    { val: tot.occPct + ' %', lbl: t('🛏️ Obsadenosť izieb'), col: '#7dd3fc' }
  ];
  cards.forEach(c => {
    const d = document.createElement('div'); d.className = 'stat-card';
    d.innerHTML = `<div class="stat-val" style="color:${c.col}">${c.val}</div><div class="stat-lbl">${c.lbl}</div>`;
    grid.appendChild(d);
  });
  body.appendChild(grid);

  const inCard = document.createElement('div'); inCard.className = 'fin-card';
  inCard.innerHTML = `<div class="item-name" style="color:#4ade80">${t('📈 Príjmy podľa služieb')}</div>`;
  const incLabels = [
    ['rooms', '🛏️ Ubytovanie'], ['rest', '🍽️ Reštaurácia'], ['wellness', '🧖 Wellness & Bazén'],
    ['gym', '💪 Fitness'], ['cinema', '🎬 Kino'], ['casino', '🎰 Kasíno'],
    ['skybar', '🍹 Sky Bar'], ['heli', '🚁 Heliport'], ['east', '🏰 Východné krídlo'],
    ['tips', '🫙 Prepitné & Kufre'], ['recycle', '♻️ Recyklácia'], ['events', '🎉 Špeciálne udalosti']
  ];
  const topIncome = incLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.income[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topIncome && topIncome.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('🏆 Najvyšší príjem: {category} · ${amount}', { category: t(topIncome.lbl), amount: topIncome.value });
    inCard.appendChild(top);
  }
  incLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.income[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalIn > 0 ? Math.min(100, Math.max(0, v / tot.totalIn * 100)) : 0}%;background:#22c55e"></div>`;
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    r.appendChild(share);
    inCard.appendChild(r);
  });
  body.appendChild(inCard);

  const outCard = document.createElement('div'); outCard.className = 'fin-card';
  outCard.innerHTML = `<div class="item-name" style="color:#f87171">${t('📉 Prevádzkové výdavky')}</div>`;
  const expLabels = [
    ['wages', '👥 Mzdy zamestnancov'], ['power', '⚡ Elektrina'], ['water', '🚰 Voda'],
    ['food', '🍲 Jedlo & kuchyňa'], ['linen', '🧺 Uteráky & bielizeň'],
    ['cleaning', '🧹 Čistiace prostriedky'], ['repairs', '🔧 Opravy porúch'], ['maint', '🛠️ Údržba hotela'],
    ['thief', t('🚨 Krádeže zlodejov')]
  ];
  const topExpense = expLabels.map(([k, lbl]) => ({ k, lbl, value: Math.round(eco.expense[k] || 0) })).sort((a, b) => b.value - a.value)[0];
  if(topExpense && topExpense.value > 0){
    const top = document.createElement('div'); top.className = 'item-desc';
    top.textContent = t('📌 Najvyšší výdavok: {category} · ${amount}', { category: t(topExpense.lbl), amount: topExpense.value });
    outCard.appendChild(top);
  }
  expLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.expense[k] || 0);
    if(k === 'thief' && v <= 0) return;
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${t(lbl)}</span><b>$${v}</b>`;
    r.style.flexWrap = 'wrap';
    const share = document.createElement('div'); share.className = 'finance-share';
    share.innerHTML = `<div style="width:${tot.totalOut > 0 ? Math.min(100, Math.max(0, v / tot.totalOut * 100)) : 0}%;background:#ef4444"></div>`;
    r.appendChild(share);
    outCard.appendChild(r);
  });
  body.appendChild(outCard);
}

$('finTabOver').onclick = () => {
  activeFinTab = 'over';
  $('finTabOver').classList.add('active'); $('finTabPrice').classList.remove('active');
  renderFinanceModal();
};
$('finTabPrice').onclick = () => {
  activeFinTab = 'price';
  $('finTabPrice').classList.add('active'); $('finTabOver').classList.remove('active');
  renderFinanceModal();
};

/* ===== ÚSPECHY & FARBY HOTELA ===== */
let activeAchTab = 'list';
function renderAchModal(){
  if(!G) return;
  const body = $('achBody'); if(!body) return;
  body.innerHTML = '';

  if(activeAchTab === 'theme'){
    const curTheme = (G.S && G.S.theme) || 'default';
    HOTEL_THEMES.forEach(th => {
      const owned = !th.reqAch || (G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[th.reqAch]);
      const active = curTheme === th.id;
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${th.icon} ${t(th.name)}</div><div class="item-desc">${t(th.desc)}</div>`;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'gold');
      if(active){ btn.textContent = t('Aktívna'); btn.disabled = true; }
      else if(owned){ btn.textContent = t('Nastaviť'); btn.onclick = () => equipTheme(th.id); }
      else{ btn.textContent = t('🔒 Zamknuté'); btn.disabled = true; }
      row.appendChild(info); row.appendChild(btn); body.appendChild(row);
    });
    return;
  }

  const ach = (G.S && G.S.achievements) || makeDefaultAchievements();
  ACHIEVEMENTS.forEach(ac => {
    const unlocked = !!(ach.unlocked && ach.unlocked[ac.id]);
    const claimed = !!(ach.claimed && ach.claimed[ac.id]);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    info.innerHTML = `<div class="item-name">${ac.icon} ${t(ac.name)} ${claimed ? '✅' : unlocked ? '⭐' : '🔒'}</div>` +
      `<div class="item-desc">${t(ac.desc)}<br><b style="color:#86efac">${t('Odmena')}: +$${ac.cash} &amp; +${ac.pts} ${t('Prestige b.')}</b></div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (claimed ? 's' : unlocked ? 'gold' : 's');
    if(claimed){ btn.textContent = t('Prevzaté'); btn.disabled = true; }
    else if(unlocked){ btn.textContent = t('🎁 Prevziať'); btn.onclick = () => claimAchievement(ac.id); }
    else{ btn.textContent = t('Nedokončené'); btn.disabled = true; }
    row.appendChild(info); row.appendChild(btn); body.appendChild(row);
  });
}

$('achTabList').onclick = () => {
  activeAchTab = 'list';
  $('achTabList').classList.add('active'); $('achTabTheme').classList.remove('active');
  renderAchModal();
};
$('achTabTheme').onclick = () => {
  activeAchTab = 'theme';
  $('achTabTheme').classList.add('active'); $('achTabList').classList.remove('active');
  renderAchModal();
};

let prConfirmUntil = 0;
function renderWorldModal(){
  if(!G) return;
  const box = $('worldList'); box.innerHTML = '';
  const pr0 = G.S.pr, ready = prestigeReady(), maxB = bl().length, wId = curWorldId();
  const nextId = Math.min(wId + 1, WORLDS.length - 1), nextName = WORLDS[nextId].name;
  const gain = prestigeGain();
  const runEarned = Math.max(0, ((G.S.stats && G.S.stats.earned) || 0) - (pr0.runStart || 0));
  const nextPtGoal = 8000;
  const progPct = cl(Math.round((runEarned % nextPtGoal) / nextPtGoal * 100), 0, 100);

  const pbox = document.createElement('div'); pbox.className = 'item-row'; pbox.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;border:2px solid #a855f7';
  const pinfo = document.createElement('div'); pinfo.className = 'item-info';
  pinfo.innerHTML = `<div class="item-name">${t('🌟 Prestige · body: {points} (celkovo {total}, ×{count})', { points: pr0.pts, total: pr0.total, count: pr0.count })}</div>` +
    `<div class="item-desc">${ready
      ? t('Hotel je dokončený! Prestige ti dá <b>+{gain} bodov</b>. Resetuje peniaze, stavby, izby a AI tejto mapy a posunie ťa na: {next}. Zostane oblečenie, štatistiky a strom schopností.', { gain, next: wId === nextId ? t('rovnakú mapu (poslednú)') : t(nextName) })
      : t('Dostupný po postavení všetkého na tejto mape ({built}/{total}). Progres k ďalšiemu Prestige bodu: {progress}%', { built: curBuilt(), total: maxB, progress: progPct })}</div>` +
    (!ready ? `<div class="mini-bar" style="margin-top:6px"><div class="mini-bar-fill" style="width:${progPct}%;background:#a855f7"></div></div>` : '');

  const pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'item-act gold';
  const confirming = Date.now() < prConfirmUntil;
  pbtn.textContent = role === 'guest'
    ? t('Iba hostiteľ môže spustiť Prestige.')
    : ready ? (confirming ? t('❗ Naozaj? Ťukni znova') : t('🌟 Prestige (+{gain})', { gain })) : t('🔒 Prestige (nedokončené)');
  pbtn.disabled = !ready || role === 'guest';
  pbtn.onclick = () => {
    if(role === 'guest') return;
    if(Date.now() < prConfirmUntil){ prConfirmUntil = 0; prestige(); }
    else { prConfirmUntil = Date.now() + 4000; renderWorldModal(); setTimeout(() => { if(Date.now() >= prConfirmUntil && document.body.classList.contains('modal-world')) renderWorldModal(); }, 4100); }
  };
  const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'item-act s';
  tbtn.textContent = t('🌳 Strom schopností ({points} b.)', { points: pr0.pts });
  tbtn.onclick = () => { document.body.classList.remove('modal-world'); renderPrestigeModal(); document.body.classList.add('modal-prestige'); };
  pbox.appendChild(pinfo); pbox.appendChild(pbtn); pbox.appendChild(tbtn); box.appendChild(pbox);

  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const mB = (WORLD_BUILDS[w.id] || []).length, bankAmt = Math.floor(ws.bank || 0);
    const resDef = w.resource || { name: 'Zásoby', icon: '📦' };
    const resAmt = Math.floor(ws.resource || 0);

    /* Aktuálna kapitola sveta */
    const curCh = (w.chapters && w.chapters[ws.chapterIndex || 0]) || null;
    const chProg = (active && typeof getChapterObjectiveProgress === 'function') ? getChapterObjectiveProgress(w.id) : null;

    const row = document.createElement('div'); row.className = 'item-row'; row.style.flexDirection = 'column'; row.style.alignItems = 'stretch';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · ${t('Stavby')}: ${ws.built}/${mB} · ${resDef.icon} ${resAmt}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    let chHtml = '';
    if(unlocked && curCh){
      chHtml = `<div style="font-size:11.5px;color:#fde047;margin-top:4px">📜 ${t('Kapitola')}: <b>${t(curCh.name)}</b> (${t(curCh.desc)})</div>`;
    }

    info.innerHTML = `<div class="item-name">${w.icon} ${t(w.name)} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${t(w.desc)}</div>${chHtml}`;

    const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;justify-content:flex-end';

    if(active && chProg && chProg.done){
      const chBtn = document.createElement('button'); chBtn.type = 'button';
      chBtn.className = 'item-act gold';
      chBtn.textContent = t('🎁 Prevziať kapitolu');
      chBtn.onclick = () => { claimChapter(w.id); renderWorldModal(); };
      btnRow.appendChild(chBtn);
    }

    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = t('Aktívny'); btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? t('Prejsť ({amount})', { amount: '$' + bankAmt }) : t('Prepnúť');
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = t('🔒 Prestige'); btn.disabled = true;
    }
    btnRow.appendChild(btn);
    row.appendChild(info); row.appendChild(btnRow); box.appendChild(row);
  });
}

function renderPrestigeModal(){
  if(!G) return;
  const box = $('prestigeList'); if(!box) return;
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'item-name'; head.style.cssText = 'font-size:16px;margin-bottom:6px';
  head.textContent = t('🌟 Body na minutie: {points}', { points: G.S.pr.pts });
  box.appendChild(head);
  Object.keys(PRESTIGE_BRANCHES).forEach(bid => {
    const br = PRESTIGE_BRANCHES[bid];
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === bid && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    const branchTitle = document.createElement('div'); branchTitle.className = 'item-name'; branchTitle.style.cssText = 'margin:10px 0 4px;font-size:14px;opacity:.9';
    branchTitle.textContent = `${br.icon} ${t(br.name)} · ${t('úrovne')}: ${sum}`;
    box.appendChild(branchTitle);
    PRESTIGE_SKILLS.filter(o => o.branch === bid).forEach(sd => {
      const lvl = sk(sd.id), av = skillAvailable(sd);
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${sd.icon} ${t(sd.name)}${sd.capstone ? ' ⭐' : ''} [${lvl}/${sd.max}]</div><div class="item-desc">${t(sd.desc)}${(!av.ok && av.why && av.why !== 'MAX' && av.why !== 'Málo bodov') ? '<br>🔒 ' + t(av.why) : ''}</div>`;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'item-act g';
      btn.textContent = lvl >= sd.max ? 'MAX' : `${sd.cost[lvl]} b.`;
      btn.disabled = !av.ok;
      btn.onclick = () => skill(sd.id);
      row.appendChild(info); row.appendChild(btn); box.appendChild(row);
    });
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
    info.innerHTML = `<div class="item-name">${o.icon} ${t(o.name)}</div><div class="item-desc">${t(o.desc)}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'p');
    if(active){ btn.textContent = t('Oblečené'); btn.disabled = true; }
    else if(owned){
      btn.textContent = t('Obliecť');
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'stars'){
      btn.textContent = `⭐ ${o.cost.toFixed(1)}`; btn.disabled = G.S.rate < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else if(o.costType === 'ach'){
      const achDone = G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[o.cost];
      btn.textContent = achDone ? t('Prevziať') : t('🔒 Úspech'); btn.disabled = !achDone;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }else{
      btn.textContent = t('Kúpiť {amount}', { amount: '$' + o.cost }); btn.disabled = G.S.money < o.cost;
      btn.onclick = () => { const a = 'o_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ outfit: o.id, pid: myId, aid: a }); else doEquipOrBuyOutfit(o.id, myId, a); };
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderReviewsModal(){
  if(!G) return;
  const r = G.S.rate;
  const trend = typeof getRatingTrend === 'function' ? getRatingTrend() : { label: 'stabilné', change: 0 };
  const trendIcon = trend.label === 'rastúce' ? '📈' : trend.label === 'klesajúce' ? '📉' : '➡️';
  const perks = [];
  if(r >= 4.2) perks.push('🦸 Odomknutý oblek Superhrdina');
  if(r >= 4.5) perks.push('💎 +25 % VIP príjem & Sprepitné v pohári');
  if(r >= 4.7) perks.push('👑 Odomknutý Zlatý VIP oblek');
  if(r >= 4.8) perks.push('🏆 Zlatá socha v lobby!');
  const retList = Array.isArray(G.S.returning) ? G.S.returning : [];
  let satLine = '';
  if(Array.isArray(G.gs) && G.gs.length && typeof getGuestSatAvg === 'function'){
    const avgSat = Math.round(G.gs.reduce((a, g) => a + getGuestSatAvg(g), 0) / G.gs.length);
    satLine = t(' · 😊 Spokojnosť hostí: {average}%', { average: avgSat });
  }
  $('reviewsSummary').textContent = t('Aktuálne hodnotenie: ⭐ {rating} / 5.00{sat} · 🔄 Stáli hostia: {returning}{perks}', {
    rating: r.toFixed(2), sat: satLine, returning: retList.length,
    perks: perks.length ? ' · ' + perks.map(perk => t(perk)).join(' | ') : t(' (Dosiahni ⭐ 4.2 pre prestížne obleky!)')
  });

  const list = $('reviewsList'); list.innerHTML = '';
  const trendCard = document.createElement('div'); trendCard.className = 'review-card';
  trendCard.style.borderColor = trend.label === 'klesajúce' ? '#fb7185' : trend.label === 'rastúce' ? '#4ade80' : '#38bdf8';
  trendCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${trendIcon} ${t('Trend hodnotenia')}</div><div style="color:#e2e8f0">${t(trend.label)} · ${Math.abs(trend.change)} ${t('bodov spokojnosti')}</div>`;
  list.appendChild(trendCard);
  if(retList.length > 0){
    const retCard = document.createElement('div'); retCard.className = 'review-card';
    retCard.style.borderColor = '#38bdf8';
    const preview = retList.slice(0, 4).map(rt => {
      const def = (typeof GUEST_TYPES !== 'undefined' && GUEST_TYPES[rt.type]) ? GUEST_TYPES[rt.type] : { icon: '👤' };
      return `${def.icon} ${rt.name} (${rt.visits || 1}×)`;
    }).join(', ');
    retCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">${t('🔄 Vracajúci sa stáli hostia ({count})', { count: retList.length })}</div><div style="color:#cbd5e1">${preview}${retList.length > 4 ? '…' : ''}</div>`;
    list.appendChild(retCard);
  }
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    const reviewNameVars = Object.fromEntries(Object.entries(rv.nameVars || {}).map(([key, value]) => [key, t(value)]));
    const reviewName = rv.nameKey ? t(rv.nameKey, reviewNameVars) : rv.name;
    const reviewVars = Object.fromEntries(Object.entries(rv.textVars || {}).map(([key, value]) => [key, t(value)]));
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${reviewName}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${t(rv.textKey || rv.text, reviewVars)}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const retCount = Array.isArray(G.S.returning) ? G.S.returning.length : 0;
  const items = [
    { val: st.guests || 0, lbl: t('🛎️ Ubytovaní hostia') },
    { val: '$' + Math.floor(st.earned || 0), lbl: t('💵 Celkový zárobok') },
    { val: st.cleaned || 0, lbl: t('🧹 Upratané miestnosti') },
    { val: st.recycled || 0, lbl: t('♻️ Zrecyklovaný odpad') },
    { val: st.bags || 0, lbl: t('🧳 Doručené kufre') },
    { val: st.thieves || 0, lbl: t('🚨 Chytení zlodeji') },
    { val: st.coopTasks || 0, lbl: t('🤝 Dokončené Co-op úlohy') },
    { val: retCount, lbl: t('🔄 Stáli hostia') }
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
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>🚀 ${clItem.ver}</span><span style="color:#94a3b8;font-size:11.5px">${clItem.date}</span></div><div style="color:#e2e8f0">${t(clItem.notes)}</div>`;
    list.appendChild(card);
  });
}

function setBkStatus(txt, ok = true){
  const el = $('bkStatus');
  el.textContent = t(txt);
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.style.display = txt ? 'block' : 'none';
}

function renderAutoBackupList(){
  const list = $('autoBackupList');
  if(!list) return;
  list.innerHTML = '';
  if(role === 'guest'){
    list.textContent = t('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.');
    return;
  }
  const key = role === 'host' ? coopSaveSlotKey() : saveSlotKey();
  const backups = readAutoBackups(key);
  if(!backups.length){
    list.textContent = t('Automatické zálohy sa zobrazia po prvom uložení.');
    return;
  }
  backups.forEach(backup => {
    const row = document.createElement('div');
    row.className = 'auto-backup-row';
    const date = new Date(backup.savedAt).toLocaleString();
    const label = document.createElement('span');
    label.textContent = t('Záloha z {date}', { date });
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'btn-amber';
    restore.textContent = t('Obnoviť');
    restore.onclick = () => {
      if(!window.confirm(t('Obnoviť tento uložený postup zo zálohy?'))) return;
      const currentIndex = readAutoBackups(key).findIndex(item => item.savedAt === backup.savedAt);
      if(currentIndex >= 0 && restoreAutoBackup(currentIndex)){
        setBkStatus('✅ Záloha obnovená.');
        renderAutoBackupList();
      }else{
        setBkStatus('❌ Záloha sa nedá obnoviť.', false);
      }
    };
    row.append(label, restore);
    list.appendChild(row);
  });
}

$('bbk').onclick = () => {
  setBkStatus('');
  $('backupText').value = '';
  renderAutoBackupList();
  document.body.classList.add('modal-backup');
};
$('bkClose').onclick = () => document.body.classList.remove('modal-backup');

let checkinDeadline = 0;
let checkinTimerHandle = null;

function closeCheckinMinigame(){
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = null;
  checkinDeadline = 0;
  document.body.classList.remove('modal-checkin');
}

function openCheckinMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-checkin')) return;
  const challenge = getCheckinChallenge();
  if(!challenge) return;
  jEnd();
  $('checkinGuest').textContent = t('{guest}, {type}', {
    guest: challenge.guestName,
    type: t(GUEST_TYPES[challenge.guestType]?.name || 'Turista')
  });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room].st === 0) choices.push(room);
  }
  if(!choices.length) return;
  choices.sort((a, b) => a - b);
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  const displayedChoices = choices.includes(challenge.room)
    ? [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4)
    : choices.slice(0, 4);
  $('checkinChoices').innerHTML = '';
  displayedChoices.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerCheckin(room); closeCheckinMinigame(); return; }
      const success = doCheckinAnswer(room, 'ck_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeCheckinMinigame();
      if(success){
        fx(580, 830, t('🛎️ Výborný Check-in!'));
      }else{
        G.S.stats.checkinStreak = 0;
        fx(580, 830, t('🎯 Check-in dopadol menej presne'));
        save();
      }
    };
    $('checkinChoices').appendChild(button);
  });
  checkinDeadline = nowt() + 12000;
  $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: 12 });
  document.body.classList.add('modal-checkin');
  if(checkinTimerHandle) clearInterval(checkinTimerHandle);
  checkinTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((checkinDeadline - nowt()) / 1000));
    $('checkinTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.checkinStreak = 0;
      closeCheckinMinigame();
      save();
    }
  }, 250);
}
$('checkinClose').onclick = closeCheckinMinigame;

let luggageDeadline = 0;
let luggageTimerHandle = null;

function closeLuggageMinigame(){
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = null;
  luggageDeadline = 0;
  document.body.classList.remove('modal-luggage');
}

function openLuggageMinigame(){
  if(!G || inMenu() || document.body.classList.contains('modal-luggage')) return;
  const challenge = getLuggageChallenge();
  if(!challenge) return;
  jEnd();
  $('luggageGuest').textContent = t('Kufor od hosťa: {guest}', { guest: challenge.guestName });
  const choices = [];
  for(let room = 0; room < nrooms(); room++){
    if(G.rooms[room] && G.rooms[room].st !== 0) choices.push(room);
  }
  if(!choices.includes(challenge.room)) choices.push(challenge.room);
  choices.sort((a, b) => a - b);
  const displayed = [challenge.room, ...choices.filter(room => room !== challenge.room)].slice(0, 4);
  $('luggageChoices').innerHTML = '';
  displayed.forEach(room => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'checkin-choice';
    button.textContent = t('Izba {room}', { room: room + 1 });
    button.onclick = () => {
      if(role === 'guest'){ answerLuggage(room); closeLuggageMinigame(); return; }
      const success = doLuggageAnswer(room, 'lg_' + sessionTag + '_' + myId + '_' + (++gseq));
      closeLuggageMinigame();
      if(success){
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Batožina triedená!'));
      }else{
        G.S.stats.luggageStreak = 0;
        fx(LUGGAGE_PAD[0], LUGGAGE_PAD[1] - 64, t('🧳 Nesprávna izba'));
        save();
      }
    };
    $('luggageChoices').appendChild(button);
  });
  luggageDeadline = nowt() + 10000;
  $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: 10 });
  document.body.classList.add('modal-luggage');
  if(luggageTimerHandle) clearInterval(luggageTimerHandle);
  luggageTimerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((luggageDeadline - nowt()) / 1000));
    $('luggageTimer').textContent = t('Čas: {seconds}s', { seconds: remaining });
    if(remaining <= 0){
      G.S.stats.luggageStreak = 0;
      closeLuggageMinigame();
      save();
    }
  }, 250);
}
$('luggageClose').onclick = closeLuggageMinigame;

$('bkExportBtn').onclick = () => {
  try{
    if(G && (role === 'solo' || role === 'host')) save();
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 7;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.12.0';
    const data = (G && (role === 'solo' || role === 'host'))
      ? { saveVersion: sVer, appVersion: aVer, S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }
      : readSaved(role === 'host', role === 'host' ? getActiveCoopSaveSlot() : getActiveSaveSlot());
    if(!data || !data.S){ setBkStatus('Zatiaľ nemáš žiadny uložený hotel!', false); return; }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    $('backupText').value = b64;
    if(navigator.clipboard) navigator.clipboard.writeText(b64).catch(() => {});
    setBkStatus('✅ Kód vygenerovaný a skopírovaný do schránky!');
  }catch(_){ setBkStatus('❌ Nepodarilo sa exportovať zálohu.', false); }
};

$('bkImportBtn').onclick = () => {
  if(role === 'guest'){ setBkStatus('Automatické zálohy dostupné iba v sólovej hre alebo u hostiteľa.', false); return; }
  const raw = $('backupText').value.trim();
  if(!raw){ setBkStatus('Vlož najprv kód zálohy do rámčeka!', false); return; }
  try{
    const jsonStr = raw.startsWith('{') ? raw : decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    const migrated = migrateSave(parsed);
    if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    const isCoop=role==='host';
    persistSaveData(isCoop?coopSaveSlotKey():saveSlotKey(), migrated, jsonStr);
    if(isCoop)refreshCoopSaveButton();else refreshSaveButton();
    if(G && (role === 'solo' || role === 'host')){ loadSavedDataIntoG(migrated); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

document.querySelectorAll('[data-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.saveSlot);
    if(!selectSaveSlot(slot))return;
    refreshSaveButton();
  };
});
document.querySelectorAll('[data-coop-save-slot]').forEach(button=>{
  button.onclick=()=>{
    const slot=Number(button.dataset.coopSaveSlot);
    if(selectCoopSaveSlot(slot))refreshCoopSaveButton();
  };
});
if($('deleteSaveBtn'))$('deleteSaveBtn').onclick=()=>{
  if(!sv || !window.confirm(t('Vymazať uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:getActiveSaveSlot()+1})))return;
  if(deleteSaveSlot(getActiveSaveSlot(),false))setMsg(t('Sólo uloženie bolo vymazané.'));
};
if($('deleteCoopSaveBtn'))$('deleteCoopSaveBtn').onclick=()=>{
  const slot=getActiveCoopSaveSlot(),row=getCoopSaveSlotSummaries()[slot];
  if(!row.occupied || !window.confirm(t('Vymazať Co-op uloženie v slote {slot} vrátane jeho automatických záloh?',{slot:slot+1})))return;
  if(deleteSaveSlot(slot,true))setMsg(t('Co-op uloženie bolo vymazané.'));
};
if($('continueCoopBtn'))$('continueCoopBtn').onclick=()=>startNet(true,{continueSaved:true});
if($('heatmapBtn'))$('heatmapBtn').onclick=()=>{
  heatmapEnabled=!heatmapEnabled;
  if(G&&G.S&&G.S.settings)G.S.settings.heatmap=heatmapEnabled;
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  save();
  if(typeof draw==='function')draw(0);
};
if($('postcardBtn'))$('postcardBtn').onclick=downloadPostcard;
if($('contrastBtn'))$('contrastBtn').onclick=()=>{
  const active=document.body.classList.toggle('high-contrast');
  if(G&&G.S&&G.S.settings)G.S.settings.highContrast=active;
  $('contrastBtn').setAttribute('aria-pressed',String(active));
  try{localStorage.setItem('hotel_tycoon_high_contrast',active?'1':'0');}catch(_){}
  save();
};
try{
  if(localStorage.getItem('hotel_tycoon_high_contrast')==='1'){
    document.body.classList.add('high-contrast');
    if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed','true');
  }
}catch(_){}

$('staffBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastStaffSig = ''; renderStaffModal(); document.body.classList.add('modal-staff'); };
$('staffClose').onclick = () => document.body.classList.remove('modal-staff');
$('finBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastFinSig = ''; renderFinanceModal(); document.body.classList.add('modal-finance'); };
$('finClose').onclick = () => document.body.classList.remove('modal-finance');
$('achBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderAchModal(); document.body.classList.add('modal-ach'); };
$('achClose').onclick = () => document.body.classList.remove('modal-ach');
$('worldBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); };
$('worldClose').onclick = () => document.body.classList.remove('modal-world');
{ const pcb = $('prestigeClose'); if(pcb) pcb.onclick = () => { document.body.classList.remove('modal-prestige'); lastWorldSig = ''; renderWorldModal(); document.body.classList.add('modal-world'); }; }
$('wardrobeBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; lastWardrobeSig = ''; renderWardrobeModal(); document.body.classList.add('modal-wardrobe'); };
$('wardrobeClose').onclick = () => document.body.classList.remove('modal-wardrobe');
$('reviewsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
if($('hudRes')) $('hudRes').onclick = () => { if(!G || inMenu()) return; const wb = $('worldBtn'); if(wb) wb.click(); };
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  const sec = txt => { const d = document.createElement('div'); d.textContent = txt; d.className = 'upgrade-section'; list.appendChild(d); };
  const mkBtn = (id, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'upgrade-btn'; b.onclick = fn; list.appendChild(b); return b; };
  if(activeUpTab === 'hire'){
    sec(t('Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}', {
      built: curBuilt(), slots: staffExpansionSlots()
    }));
    sec(t('Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.', { money: Math.floor(G.S.money) }));
    for(const k in STAFF) mkBtn('h' + k, () => hire(k));
  }else if(activeUpTab === 'bots'){
    const stf = (G && G.S && G.S.staff) || {};
    let any = false;
    for(const k in STAFF){
      if(!(stf[k] > 0)) continue;
      any = true;
      sec(`${STAFF[k].icon} ${STAFF[k].name}${STAFF[k].max > 1 ? ' (×' + stf[k] + ')' : ''}`);
      for(const t in BOT_UP) mkBtn('b' + k + '_' + t, () => botUp(k, t));
    }
    lastBotSig = botSig();
    if(!any) sec('Zatiaľ nemáš nikoho. Najprv najmi zamestnanca v záložke ➕ Nábor AI.');
  }else{
    for(const k in UPS){
      if(UPS[k].tab !== 'player') continue;
      mkBtn('u' + k, () => buy(k));
    }
  }
}

let lastBotSig = '', lastPrSig = '', lastStaffSig = '', lastFinSig = '', lastDailyChallengeSig = '', lastChapterSig = '';
function botSig(){ const stf = (G && G.S && G.S.staff) || {}; return STAFF_KINDS.map(k => stf[k] > 0 ? 1 : 0).join(''); }

(function(){
  const u = $('up');
  u.innerHTML = `<div class="modal-title" style="text-align:center;margin-bottom:2px">🏢 Kancelária vylepšení</div>
    <div class="up-tabs"><button type="button" id="tabPlayer" class="up-tab active">🏃 Hráč</button><button type="button" id="tabHire" class="up-tab">➕ Nábor AI</button><button type="button" id="tabBots" class="up-tab">⬆️ Vylepšenia AI</button></div>
    <div id="upList"></div><button type="button" id="upClose">Zavrieť</button>`;
  const tabMap = { tabPlayer: 'player', tabHire: 'hire', tabBots: 'bots' };
  Object.keys(tabMap).forEach(id => {
    $(id).onclick = () => {
      activeUpTab = tabMap[id];
      Object.keys(tabMap).forEach(o => $(o).classList.toggle('active', o === id));
      renderUpgradesList();
    };
  });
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

function addStickyModalClose(container,targetId){
  if(!container || container.querySelector('.modal-sticky-close'))return;
  const button=document.createElement('button');
  button.type='button';
  button.className='modal-sticky-close';
  button.textContent='✕';
  button.setAttribute('aria-label',t('Zavrieť'));
  button.title=t('Zavrieť');
  button.onclick=()=>{const target=$(targetId);if(target)target.click();};
  container.prepend(button);
}

[
  ['#audioModal .modal-box','audioClose'],
  ['#confirmModal .modal-box','confNo'],
  ['#staffModal .modal-box','staffClose'],
  ['#financeModal .modal-box','finClose'],
  ['#achModal .modal-box','achClose'],
  ['#worldModal .modal-box','worldClose'],
  ['#prestigeModal .modal-box','prestigeClose'],
  ['#wardrobeModal .modal-box','wardrobeClose'],
  ['#reviewsModal .modal-box','reviewsClose'],
  ['#statsModal .modal-box','statsClose'],
  ['#checkinModal .modal-box','checkinClose'],
  ['#luggageModal .modal-box','luggageClose'],
  ['#changelogModal .modal-box','changelogClose'],
  ['#backupModal .modal-box','bkClose'],
  ['#up','upClose']
].forEach(([selector,target])=>addStickyModalClose(document.querySelector(selector),target));

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};
$('hqBtn').onclick = openHQPanel;

function closeMobileHudMenu(){
  document.body.classList.remove('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'false');
}

function openMobileHudMenu(){
  jEnd();
  document.body.classList.add('mobile-hud-open');
  const button = $('mobileHudMenuBtn');
  if(button) button.setAttribute('aria-expanded', 'true');
}

if($('mobileHudMenuBtn')) $('mobileHudMenuBtn').onclick = () => {
  if(document.body.classList.contains('mobile-hud-open')) closeMobileHudMenu();
  else openMobileHudMenu();
};
if($('mobileHudMenuClose')) $('mobileHudMenuClose').onclick = closeMobileHudMenu;
document.querySelectorAll('[data-mobile-action]').forEach(button => {
  button.onclick = () => {
    const targetId = button.dataset.mobileAction;
    closeMobileHudMenu();
    const target = $(targetId);
    if(target) target.click();
  };
});

function closeDailyCalendar(){
  document.body.classList.remove('modal-daily-calendar');
  if($('dailyCalendarModal'))$('dailyCalendarModal').setAttribute('aria-hidden','true');
}

function renderDailyCalendar(selectedDay = ''){
  const data=typeof getDailyCalendarMonth==='function'?getDailyCalendarMonth():null;
  const grid=$('dailyCalendarGrid'),detail=$('dailyCalendarDetail');
  if(!data || !grid || !detail)return;
  const locale={sk:'sk-SK',en:'en-GB',cz:'cs-CZ',ru:'ru-RU'}[currentLang]||'sk-SK';
  const monthName=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'})
    .format(new Date(Date.UTC(data.year,data.month-1,1)));
  $('dailyCalendarMonth').textContent=monthName;
  const days=data.days.filter(Boolean);
  const claimed=days.filter(day=>day.status==='claimed').length;
  const complete=days.filter(day=>day.status==='complete').length;
  const missed=days.filter(day=>day.status==='missed').length;
  const unknown=days.filter(day=>day.status==='unknown').length;
  $('dailyCalendarSummary').textContent=t('Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}',{claimed,complete,missed,unknown});
  grid.innerHTML='';
  ['Po','Ut','St','Št','Pi','So','Ne'].forEach(key=>{
    const weekday=document.createElement('span');
    weekday.className='daily-calendar-weekday';
    weekday.textContent=t(key);
    grid.appendChild(weekday);
  });
  const statusKeys={claimed:'Odmena vyzdvihnutá',complete:'Hotové, odmena čaká',missed:'Nesplnené',today:'Dnes',future:'Ešte nezačalo',unknown:'Bez záznamu'};
  const icon={claimed:'✓',complete:'!',missed:'×',today:'•',future:'·',unknown:'?'};
  data.days.forEach(day=>{
    if(!day){
      const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.appendChild(blank);return;
    }
    const button=document.createElement('button');
    button.type='button';
    button.className=`daily-calendar-day ${day.status}`;
    button.textContent=`${day.number}\n${icon[day.status]}`;
    button.title=`${day.day} · ${t(statusKeys[day.status])}`;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(day.day===(selectedDay||data.current)));
    button.onclick=()=>renderDailyCalendar(day.day);
    grid.appendChild(button);
  });
  const selected=days.find(day=>day.day===(selectedDay||data.current))||days.find(day=>day.day===data.current);
  if(!selected)return;
  const challenge=selected.challenge;
  const currentStatus=t(statusKeys[selected.status]);
  detail.textContent=`${selected.day} · ${t(challenge.label)} — ${t('Postup: {current}/{target}',{current:challenge.progress||0,target:challenge.target})} · ${currentStatus}.`;
  const claim=$('dailyCalendarClaim');
  const canClaim=selected.day===data.current && selected.status==='complete' && !challenge.claimed;
  claim.style.display=canClaim?'block':'none';
  claim.textContent=t('🎁 VYZDVIHNI ${amount} + surovinu',{amount:Math.round(getScaledTaskReward(challenge.reward,18)*(1+0.15*sk('eco_events')))});
  claim.onclick=()=>{
    if(claimDailyChallenge())renderDailyCalendar(data.current);
    else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
  };
}

if($('dailyCalendarBtn'))$('dailyCalendarBtn').onclick=()=>{
  closeMobileHudMenu();
  jEnd();
  renderDailyCalendar();
  document.body.classList.add('modal-daily-calendar');
  $('dailyCalendarModal').setAttribute('aria-hidden','false');
};
if($('dailyCalendarClose'))$('dailyCalendarClose').onclick=closeDailyCalendar;
if($('dailyCalendarModal'))$('dailyCalendarModal').onclick=event=>{
  if(event.target===$('dailyCalendarModal'))closeDailyCalendar();
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('modal-daily-calendar'))closeDailyCalendar();
});

let lastTutorialSignature = '';
function renderTutorialPanel(active){
  if(typeof updateTutorial !== 'function') return;
  const state = updateTutorial();
  const visible = active && role !== 'guest' && curWorldId() === 0 && state && !state.skipped && state.step < TUTORIAL_STEPS.length;
  let panel = $('tutorialPanel');
  if(!visible){ if(panel) panel.hidden = true; return; }
  if(!panel){
    panel = document.createElement('aside'); panel.id = 'tutorialPanel'; panel.setAttribute('aria-label', t('Tutoriál'));
    document.body.appendChild(panel);
  }
  panel.hidden = false;
  const signature = `${state.step}|${currentLang}`;
  if(signature === lastTutorialSignature) return;
  lastTutorialSignature = signature;
  panel.innerHTML = '';
  const title = document.createElement('b');
  title.textContent = t('Tutoriál {step}/4', { step: state.step + 1 });
  const hint = document.createElement('p'); hint.textContent = t(TUTORIAL_STEPS[state.step].text);
  const action = document.createElement('button'); action.type = 'button'; action.id = 'tutorialAction';
  action.textContent = t(TUTORIAL_STEPS[state.step].action); action.onclick = tutorialAction;
  const skip = document.createElement('button'); skip.type = 'button'; skip.id = 'tutorialSkip';
  skip.textContent = t('Preskočiť tutoriál'); skip.onclick = () => { skipTutorial(); renderTutorialPanel(false); };
  panel.append(title, hint, action, skip);
}

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();
  renderTutorialPanel(activeGame);

  if(activeGame && typeof checkAchievements === 'function') checkAchievements();

  /* Kapitoly sveta HUD */
  const mStr = activeGame ? ('💵 $' + Math.floor(G.S.money).toLocaleString()) : '💵 $0';
  if(mStr !== lastHudMoney){
    lastHudMoney = mStr;
    const hudM = $('hudMoney');
    if(hudM) hudM.textContent = mStr;
  }
  /* Hodnotenie hotela a ikona aktuálneho sveta v HUD (predtým sa nikdy neaktualizovali a ostali na ⭐ 3.0 / 🏙️) */
  const rateStr = '⭐ ' + (activeGame && Number.isFinite(G.S.rate) ? G.S.rate.toFixed(1) : '3.0');
  if(rateStr !== lastHudRate){
    lastHudRate = rateStr;
    const hudR = $('hudRate');
    if(hudR) hudR.textContent = rateStr;
  }
  const worldDef = activeGame && typeof getWorld === 'function' ? getWorld() : null;
  const worldStr = worldDef ? worldDef.icon : '🏙️';
  if(worldStr !== lastHudWorld){
    lastHudWorld = worldStr;
    const hudW = $('hudWorld');
    if(hudW){ hudW.textContent = worldStr; hudW.title = worldDef ? t(worldDef.name) : ''; }
  }
  /* Špeciálna mena aktuálneho sveta (Kontakty, Slnečné body, Energia…) vedľa peňazí */
  const resDef = worldDef && worldDef.resource ? worldDef.resource : null;
  const resAmt = activeGame && resDef ? Math.floor(Number(getWorldState().resource) || 0) : 0;
  const resStr = (resDef ? resDef.icon : '🤝') + ' ' + resAmt.toLocaleString();
  if(resStr !== lastHudRes){
    lastHudRes = resStr;
    const hudRes = $('hudRes');
    if(hudRes){ hudRes.textContent = resStr; hudRes.title = resDef ? t(resDef.name) : ''; }
  }
  const curCh = activeGame && typeof getCurrentChapter === 'function' ? getCurrentChapter() : null;
  const chProg = activeGame && typeof getChapterObjectiveProgress === 'function' ? getChapterObjectiveProgress() : null;
  const chapterClaimed=!!(curCh && getWorldState().chapterClaimed && getWorldState().chapterClaimed[curCh.id]);
  const showChapter=!!(curCh && chProg && chProg.pct>0 && !chapterClaimed);
  let chBanner = $('chapterBanner');
  if(!chBanner && $('bannersStack')){
    chBanner = document.createElement('div');
    chBanner.id = 'chapterBanner';
    chBanner.setAttribute('role','status');
    chBanner.setAttribute('aria-live','polite');
    $('bannersStack').prepend(chBanner);
  }
  document.body.classList.toggle('has-chapter', showChapter);
  if(chBanner){
    if(showChapter){
      const chSig = `${curCh.id}|${chProg.pct}|${chProg.done}|${currentLang}`;
      if(chSig !== lastChapterSig){
        lastChapterSig = chSig;
        chBanner.innerHTML = '';
        const chLabel = document.createElement('span');
        chLabel.className='chapter-title';
        chLabel.textContent = t(chProg.done ? '🏆 Kapitola splnená: {name}' : '📜 Kapitola: {name} · {pct}%', {
          name: t(curCh.name), pct: chProg.pct
        });
        chBanner.appendChild(chLabel);
        const description=document.createElement('small');
        description.className='chapter-description';
        description.textContent=t(curCh.desc);
        chBanner.appendChild(description);
        const progress=document.createElement('div');
        progress.className='chapter-progress';
        progress.setAttribute('role','progressbar');
        progress.setAttribute('aria-valuemin','0');
        progress.setAttribute('aria-valuemax','100');
        progress.setAttribute('aria-valuenow',String(chProg.pct));
        const fill=document.createElement('span');
        fill.style.width=`${chProg.pct}%`;
        progress.appendChild(fill);
        chBanner.appendChild(progress);
        if(chProg.done){
          const clBtn = document.createElement('button');
          clBtn.type = 'button';
          clBtn.className = 'daily-challenge-claim';
          clBtn.textContent = t('🎁 VYZDVIHNI ODMENU');
          clBtn.onclick = () => {
            if(claimChapter()){lastChapterSig='';upUI();}
            else setMsg(t('Kapitolu sa nepodarilo prevziať. Skontroluj pripojenie a skús znova.'));
          };
          chBanner.appendChild(clBtn);
        }
      }
    }else if(lastChapterSig || chBanner.childNodes.length){
      lastChapterSig = '';
      chBanner.innerHTML = '';
    }
  }

  const challenge = activeGame && typeof getDailyChallenge === 'function' ? getDailyChallenge() : null;
  const dailyBanner = $('dailyChallengeBanner');
  const showDailyChallenge=!!(challenge && !challenge.claimed);
  document.body.classList.toggle('has-daily-challenge', showDailyChallenge);
  if(dailyBanner){
    if(showDailyChallenge){
      const signature = `${challenge.day}|${challenge.id}|${challenge.progress}|${challenge.claimed}|${role}|${currentLang}|${getScaledTaskReward(challenge.reward, 18)}|${sk('eco_events')}`;
      if(signature !== lastDailyChallengeSig){
        lastDailyChallengeSig = signature;
        dailyBanner.innerHTML = '';
        const label = document.createElement('span');
        label.textContent = t(challenge.claimed ? '✅ Denná výzva splnená' : '🌟 Denná výzva: {challenge} ({current}/{target})', {
          challenge: t(challenge.label), current: challenge.progress, target: challenge.target
        });
        dailyBanner.appendChild(label);
        if(challenge.modifier){
          const resource = WORLD_DEFS[challenge.rewardWorld || 0].resource;
          const info = document.createElement('small');
          info.textContent = t('{modifier} · Odmena: {amount} {resource}', {
            modifier: t(challenge.modifier.label), amount: challenge.resourceReward, resource: t(resource.name)
          });
          dailyBanner.appendChild(info);
        }
        if(challenge.progress >= challenge.target && !challenge.claimed){
          const claim = document.createElement('button');
          claim.type = 'button';
          claim.className = 'daily-challenge-claim';
          claim.textContent = t('🎁 VYZDVIHNI ${amount} + surovinu', {
            amount: Math.round(getScaledTaskReward(challenge.reward, 18) * (1 + 0.15 * sk('eco_events')))
          });
          claim.onclick = () => {
            if(claimDailyChallenge()){lastDailyChallengeSig='';upUI();}
            else setMsg(t('Odmenu sa nepodarilo vyzdvihnúť. Skús to znova.'));
          };
          dailyBanner.appendChild(claim);
        }
      }
    }else if(lastDailyChallengeSig || dailyBanner.childNodes.length){
      lastDailyChallengeSig = '';
      dailyBanner.innerHTML = '';
    }
  }

  const hasCoopTask = activeGame && net && connected() && G.S && G.S.coopTask;
  document.body.classList.toggle('has-coop-task', !!hasCoopTask);
  if(hasCoopTask){
    const ct = G.S.coopTask;
    const banner = $('coopTaskBanner');
    if(banner) banner.textContent = t('🤝 {task}: {current}/{target} (+${reward})', {
     task: t(ct.label), current: ct.cur, target: ct.target,
     reward: typeof getScaledTaskReward === 'function' ? getScaledTaskReward(ct.reward, 15) : ct.reward
    });
  }

  const roleBtn = $('coopRoleBtn');
  if(roleBtn){
    const curR = (G.S && G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
    const defR = COOP_ROLES[curR] || COOP_ROLES.all;
    roleBtn.textContent = t(defR.label.split(' ')[0] + ' Rola');
    roleBtn.title = `${t(defR.label)} — ${t(defR.desc)}`;
  }

  const hasBoost = activeGame && G.boost && G.boost.rem > 0;
  document.body.classList.toggle('has-boost', !!hasBoost);
  if(hasBoost) $('boostHud').textContent = t('🧳 {boost} · {seconds}s', {
    boost: t(G.boost.type === 'speed' ? '⚡ 2x Rýchlosť' : '💰 2x Zárobok'), seconds: Math.ceil(G.boost.rem)
  });

  const hasBus = activeGame && G.bus && G.bus.active;
  document.body.classList.toggle('has-bus', !!hasBus);
  if(hasBus) $('bonus-banner').textContent = t('🚌 AUTOBUS TURISTOV ({served}/{total})', { served: G.bus.served, total: G.bus.total });

  const hasVip = activeGame && G.vip && G.vip.active;
  document.body.classList.toggle('has-vip', !!hasVip);
  if(hasVip) $('vipBanner').textContent = t('👑 VIP INŠPEKCIA · {seconds}s', { seconds: Math.max(0, Math.ceil(G.vip.rem)) });

  const hasRush = activeGame && G.rush && G.rush.active;
  document.body.classList.toggle('has-rush', !!hasRush);
  if(hasRush){
    const goals = G.rush.goals;
    if(goals){
      const stat = G.S.stats || makeDefaultStats();
      const guest = Math.min(goals.guests.target, Math.max(0, (stat.guests || 0) - goals.guests.base));
      const clean = Math.min(goals.cleaned.target, Math.max(0, (stat.cleaned || 0) - goals.cleaned.base));
      const bags = Math.min(goals.bags.target, Math.max(0, (stat.bags || 0) - goals.bags.base));
      $('rushBanner').textContent = t('🔥 RUSH · {seconds}s · {guests}/4 hostia · {clean}/3 uprat · {bags}/2 kufre', {
        seconds: Math.max(0, Math.ceil(G.rush.rem)),
        guests: guest,
        clean,
        bags
      });
    }else{
      $('rushBanner').textContent = t('🔥 RUSH HOUR · {seconds}s', { seconds: Math.max(0, Math.ceil(G.rush.rem)) });
    }
  }

  const hasFever = activeGame && G.fever && G.fever.rem > 0;
  document.body.classList.toggle('has-fever', !!hasFever);
  if(hasFever) $('feverBanner').textContent = t('⚡ CO-OP FEVER (2x ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.fever.rem)) });

  const hasParty = activeGame && G.party && G.party.active;
  document.body.classList.toggle('has-party', !!hasParty);
  if(hasParty) $('partyBanner').textContent = t('🎉 VIP PÁRTY (+50% ZISK) · {seconds}s', { seconds: Math.max(0, Math.ceil(G.party.rem)) });

  const hasHyg = activeGame && G.hygiene && G.hygiene.active;
  document.body.classList.toggle('has-hygiene', !!hasHyg);
  if(hasHyg){
    const streak = G.hygiene.streak || 0;
    $('hygieneBanner').textContent = t('🧼 HYGIENICKÁ KONTROLA ZA {seconds}s!{streak}', {
      seconds: Math.max(0, Math.ceil(G.hygiene.rem)),
      streak: streak > 0 ? t(' · Séria: {count}×', { count: streak }) : ''
    });
  }

  const evTxt = (activeGame && typeof getEventBannerText === 'function') ? getEventBannerText() : '';
  document.body.classList.toggle('has-event', !!evTxt);
  if(evTxt && $('eventBanner')) $('eventBanner').textContent = evTxt;

  const me = G.p[myId];
  const invN = me ? (me.st || 0) + (me.towels || 0) + (me.food || 0) + (me.trash || 0) : 0;
  const invBtn = $('clearInvBtn');
  if(invBtn){
    invBtn.style.display = (activeGame && invN > 0) ? 'flex' : 'none';
    const lbl = '🗑️' + invN; if(invBtn.textContent !== lbl) invBtn.textContent = lbl;
  }
  const hasAlert = activeGame && me && me.warn && me.warnT > 0;
  document.body.classList.toggle('has-alert', !!hasAlert);
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + t(me.warn);

  if(activeGame && document.body.classList.contains('modal-staff')){
    const m0 = G.npc && G.npc[0] ? Math.round(getStaffMeta(G.npc[0].k, G.npc[0].i || 0).energy / 5) : 0;
    const activitySig = (G.npc || []).map(n => `${n.k}${n.i || 0}:${n.navKey || ''}:${n.actIcon || ''}`).join('|');
    const sSig = `${botSig()}|${G.npc.length}|${m0}|${JSON.stringify(G.S.staffCfg)}|${activitySig}`;
    if(sSig !== lastStaffSig){ lastStaffSig = sSig; renderStaffModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-finance') && activeFinTab === 'over'){
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { totalIn: 0, totalOut: 0, occPct: 0 };
    const fSig = `${tot.totalIn}|${tot.totalOut}|${tot.occPct}|${JSON.stringify(G.S.eco.income)}|${JSON.stringify(G.S.eco.expense)}`;
    if(fSig !== lastFinSig){ lastFinSig = fSig; renderFinanceModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money / 50)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}|${G.S.pr.pts}|${G.S.pr.count}|${getWorldState().chapterIndex}`;
    if(wSig !== lastWorldSig){ lastWorldSig = wSig; renderWorldModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-prestige')){
    const pSig = G.S.pr.pts + '|' + JSON.stringify(G.S.pr.skills);
    if(pSig !== lastPrSig){ lastPrSig = pSig; renderPrestigeModal(); }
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
  const REQ_TXT = { rest: 'Reštauráciu', cinema: 'Kino', skybar: 'Sky Lounge Bar', heli: 'Heliport', aquapark: 'Aquapark' };
  if(activeUpTab === 'bots' && lastBotSig !== botSig()) renderUpgradesList();
  if(activeUpTab === 'hire') for(const k in STAFF){
    const b = $('h' + k); if(!b) continue;
    const d = STAFF[k], have = (G.S.staff && G.S.staff[k]) || 0;
    const locked = d.reqT && !hasT(d.reqT);
    const mx = staffMax(k);
    b.disabled = locked || have >= mx || G.S.money < hireCost(k);
    b.textContent = locked
      ? `${d.icon} ${t(d.name)} (${t('Postav')} ${t(REQ_TXT[d.reqT] || d.reqT)})`
      : `${d.icon} ${t('Najať')}: ${t(d.name)} [${have}/${mx}] ` + (have >= mx ? 'MAX' : '$' + hireCost(k));
  }
  if(activeUpTab === 'bots') for(const k in STAFF){
    if(!((G.S.staff && G.S.staff[k]) > 0)) continue;
    for(const upKey in BOT_UP){
      const b = $('b' + k + '_' + upKey); if(!b) continue;
      const l = (G.S.bu && G.S.bu[k] && G.S.bu[k][upKey]) || 0, def = BOT_UP[upKey];
      const nm = upKey === 'cap' ? STAFF[k].capName : def.name, ic = upKey === 'cap' ? STAFF[k].capIcon : def.icon;
      b.disabled = l >= def.max || G.S.money < botUpCost(k, upKey);
      b.textContent = `${ic} ${t(nm)} [${l}/${def.max}] ` + (l >= def.max ? 'MAX' : '$' + botUpCost(k, upKey));
    }
  }
  if(activeUpTab === 'player') for(const k in UPS){
    if(UPS[k].tab !== 'player') continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    b.disabled = l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = `${UPS[k].icon} ${t(UPS[k].name)} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
  }
}

window.addEventListener('keydown', e => {
  if(e.defaultPrevented)return;
  if(e.code==='Escape'){
    if(document.body.classList.contains('photo-mode'))document.body.classList.remove('photo-mode');
    else if(document.body.classList.contains('mobile-hud-open'))closeMobileHudMenu();
    else if(document.body.classList.contains('up-open'))$('upClose').click();
    return;
  }
  if(inMenu() || isModalOpen() || (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))) return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault(); if(keysDown) keysDown.add(e.code); applyKeysToJv();
    return;
  }
  if(e.repeat)return;
  const action=Object.keys(shortcutBindings).find(key=>shortcutBindings[key]===e.code);
  if(action){e.preventDefault();$(action).click();}
});
window.addEventListener('keyup', e => { if(keysDown && keysDown.delete(e.code)) applyKeysToJv(); });

document.addEventListener('keydown',e=>{
  if(document.querySelectorAll('dialog[open]').length)return;
  const modal=Array.from(document.querySelectorAll('.modal-bg,#hqPanel,#up')).find(el=>getComputedStyle(el).display!=='none'&&el.getClientRects().length);
  if(!modal)return;
  if(e.key==='Escape'){
    const close=modal.querySelector('button[id$="Close"],button[id$="close"]')||modal.querySelector('#confNo');
    if(close)close.click();
    return;
  }
  if(e.key==='Tab'){
    const focusable=Array.from(modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')).filter(el=>el.getClientRects().length);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
});

function ensureButtonAccessible(button){
  if(button.hasAttribute('aria-label'))return;
  const label=button.getAttribute('title')||button.getAttribute('data-i18n')||button.textContent.trim();
  if(label){button.setAttribute('aria-label',label.replace(/\s+/g,' ').slice(0,120));button.dataset.generatedAriaLabel='true';}
}
document.querySelectorAll('button').forEach(ensureButtonAccessible);
document.addEventListener('click',event=>{
  if(event.target.closest&&event.target.closest('button')&&typeof sfx.click==='function')sfx.click();
});
if(typeof MutationObserver!=='undefined'){
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType!==1)return;
    if(node.matches&&node.matches('button'))ensureButtonAccessible(node);
    if(node.querySelectorAll)node.querySelectorAll('button').forEach(ensureButtonAccessible);
  }))).observe(document.body,{childList:true,subtree:true});
}

const DEFAULT_SHORTCUTS={heatmapBtn:'KeyH',postcardBtn:'KeyP',contrastBtn:'KeyC',mobileHudMenuBtn:'KeyM'};
let shortcutBindings={...DEFAULT_SHORTCUTS};
try{
  const stored=JSON.parse(localStorage.getItem('hotel_tycoon_shortcuts')||'{}');
  const used=new Set();
  for(const action of Object.keys(DEFAULT_SHORTCUTS)){
    const code=stored[action]||DEFAULT_SHORTCUTS[action];
    if(/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(code)&&!used.has(code)){
      shortcutBindings[action]=code;used.add(code);
    }
  }
}catch(_){}

function openShortcutSettings(){
  closeMobileHudMenu();
  let dialog=$('shortcutDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='shortcutDialog';
    document.body.appendChild(dialog);
  }
  dialog.innerHTML='';
  const heading=document.createElement('h2');heading.textContent=t('Klávesové skratky');dialog.appendChild(heading);
  const names={heatmapBtn:'Heatmapa',postcardBtn:'Stiahnuť pohľadnicu',contrastBtn:'Vysoký kontrast',mobileHudMenuBtn:'Menu'};
  Object.entries(shortcutBindings).forEach(([action,code])=>{
    const label=document.createElement('label');label.textContent=t(names[action])+' ';
    const input=document.createElement('input');input.value=code;input.readOnly=true;
    input.setAttribute('aria-label',t(names[action]));input.dataset.shortcutAction=action;
    input.onkeydown=e=>{
      if(e.key==='Tab'||e.key==='Escape')return;
      e.preventDefault();e.stopPropagation();
      if(!/^Key[BCEFGHIJKLMNOPQRTUVXYZ]$|^Digit[0-9]$|^F[2-9]$/.test(e.code))return;
      if(Object.entries(shortcutBindings).some(([other,value])=>other!==action&&value===e.code))return;
      shortcutBindings[action]=e.code;input.value=e.code;
      try{localStorage.setItem('hotel_tycoon_shortcuts',JSON.stringify(shortcutBindings));}catch(_){}
    };
    label.appendChild(input);dialog.appendChild(label);
  });
  const help=document.createElement('p');help.textContent=t('Vyber pole a stlač kláves. Pohyb a Escape sú rezervované.');dialog.appendChild(help);
  const close=document.createElement('button');close.textContent=t('Zavrieť');close.onclick=()=>dialog.close();dialog.appendChild(close);
  dialog.addEventListener('close', () => requestAnimationFrame(() => cv.focus()), { once: true });
  dialog.showModal();
}
if($('shortcutsBtn'))$('shortcutsBtn').onclick=openShortcutSettings;

cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;
  if(!REDUCED_MOTION&&juiceBursts.length<12){
    const rect=cv.getBoundingClientRect();
    const px=camX+(e.clientX-rect.left-W/2)/camZoom,py=camY+(e.clientY-rect.top-H/2)/camZoom;
    const building=done().find(b=>Math.abs(px-b[3])<=b[5]/2&&Math.abs(py-b[4])<=b[6]/2);
    juiceBursts.push({x:building?building[3]:px,y:building?building[4]:py,w:building?building[5]:0,h:building?building[6]:0,t:0,life:.35,scale:.35});
    spawnSparks(px,py,building?7:4,'star');
  }
  if(joy && !e.isPrimary) return;

  if(typeof initAudio === 'function') initAudio();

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
window.addEventListener('blur', () => { if(keysDown) keysDown.clear(); jEnd(); });
document.addEventListener('mouseleave', () => { if(!joy) jEnd(); });
document.addEventListener('touchstart', e => { if(e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if(e.target === cv) e.preventDefault(); }, { passive: false });
['gesturestart', 'contextmenu'].forEach(n => document.addEventListener(n, e => e.preventDefault()));

$('bh').onclick = () => startNet(true,{continueSaved:false});
$('bj').onclick = () => startNet(false);
$('rc').onclick = () => { if(role === 'guest'){ autoRetry = true; coopRetryCount = 0; gConnect(); } };
$('bd').onclick = () => {
  save(); closeNet(); role = 'solo'; net = null; myId = 0; code = '';
  setMsg('Co-op bol ukončený'); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  updateTopBarsVisibility();
};

function begin(old){
  closeNet();
  if(typeof tutorialCameraFocus !== 'undefined') tutorialCameraFocus = null;
  role = 'solo'; net = null; myId = 0; code = ''; userPausedInMenu = false;
  setMsg(''); $('cp').style.display = 'none'; $('bs').style.display = 'none';
  if(typeof clearClaimedIds === 'function') clearClaimedIds(); else claimedActionIds.clear();
  clearVisualCache(); chatBubbles = []; mapPins = [];
  G = fresh();
  normalizePR7State(G.S);
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  if($('heatmapBtn'))$('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  if($('contrastBtn'))$('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  if(old && sv){
    loadSavedDataIntoG(sv);
  }else{
    try{
      localStorage.removeItem(saveSlotKey());
      localStorage.removeItem(saveSlotKey()+'_auto');
      if(getActiveSaveSlot()===0){
        localStorage.removeItem('mph_ult_1160');
        localStorage.setItem(LEGACY_SOLO_MIGRATED_KEY,'1');
      }
    }catch(_){}
    try{G.S.settings.highContrast=localStorage.getItem('hotel_tycoon_high_contrast')==='1';}catch(_){}
    refreshSaveButton();
  }
  const curW = curWorldId();
  heatmapEnabled=G.S.settings.heatmap;
  document.body.classList.toggle('heatmap-enabled',heatmapEnabled);
  document.body.classList.toggle('high-contrast',G.S.settings.highContrast);
  $('heatmapBtn').setAttribute('aria-pressed',String(heatmapEnabled));
  $('contrastBtn').setAttribute('aria-pressed',String(G.S.settings.highContrast));
  syncWorldLayoutGlobals(curW);
  if(typeof clearNavCache === 'function') clearNavCache();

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
  if(document.hidden){ save(); if(keysDown) keysDown.clear(); jEnd(); closeEmoteBar(); releaseWakeLock(); }
  else {
    requestWakeLock();
    if(!mute && typeof initAudio === 'function') initAudio();
  }
});