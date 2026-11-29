function rs(){
  DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  W = Math.max(240, window.innerWidth);
  H = Math.max(320, window.innerHeight);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
}
window.addEventListener('resize', rs);
window.addEventListener('orientationchange', () => setTimeout(rs, 120));

$('zoomInBtn').onclick = () => { targetZoom = cl(targetZoom + 0.18, 0.6, 2.4); };
$('zoomOutBtn').onclick = () => { targetZoom = cl(targetZoom - 0.18, 0.6, 2.4); };
cv.addEventListener('wheel', e => {
  if(inMenu() || isModalOpen()) return;
  e.preventDefault();
  targetZoom = cl(targetZoom + (e.deltaY < 0 ? 0.1 : -0.1), 0.6, 2.4);
}, { passive: false });

$('mute').onclick = () => {
  mute = !mute; $('mute').textContent = mute ? '🔇' : '🔊';
  if(!mute && typeof initAudio === 'function') initAudio();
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
{ const cib = $('clearInvBtn'); if(cib) cib.onclick = clearInv; }
$('sprintBtn').onclick = triggerSprint;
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
  topCard.innerHTML = `<div class="item-name">⚙️ Pracovný režim &amp; prestávky</div>` +
    `<div class="item-desc">Smena ovplyvňuje tempo, únavu a mzdy.${mgrBon > 0 ? ` 👔 Vedúci dáva tímu +${mgrBon}% výkon &amp; -25% únavu.` : ''}</div>`;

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
  abBtn.textContent = autoB ? '☕ Automatické prestávky: ZAPNUTÉ' : '☕ Automatické prestávky: VYPNUTÉ';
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

      const card = document.createElement('div'); card.className = 'fin-card';
      card.innerHTML = `<div class="fin-row"><b>${def.icon} ${def.name}${cnt > 1 ? ' #' + (i + 1) : ''}</b><span style="color:#fde047">★ Lvl ${meta.lvl}${meta.lvl >= 10 ? ' MAX' : ` (${Math.floor(meta.xp)}/${needXp} XP)`}</span></div>` +
        `<div class="fin-row"><span>Efektivita: <b>${effPct}%</b> · Úlohy: <b>${meta.tasks || 0}</b></span><span>Mzda: <b>$${def.wage}/25s</b></span></div>` +
        `<div class="fin-row"><span>${meta.rest ? '💤 Oddychuje' : '⚡ Energia'}: <b>${en}%</b></span></div>` +
        `<div class="mini-bar"><div class="mini-bar-fill" style="width:${en}%;background:${enCol}"></div></div>`;

      if(k === 'mai'){
        const curZ = getMaidZone(i);
        const zRow = document.createElement('div'); zRow.className = 'seg-row';
        STAFF_ZONES.forEach(z => {
          const zb = document.createElement('button'); zb.type = 'button';
          zb.className = 'seg-btn' + (curZ === z.id ? ' active' : '');
          zb.textContent = z.label;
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
    empty.textContent = 'Zatiaľ nemáš žiadnych zamestnancov. Najmi ich v 🏢 Kancelárii vylepšení (záložka ➕ Nábor AI).';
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
      card.innerHTML = `<div class="fin-row"><b>${cfg.label}</b><span style="color:#fde047">${Math.round((curOpt.pay || 1) * 100)}% cena · ${Math.round((curOpt.demand || 1) * 100)}% dopyt</span></div>`;
      const row = document.createElement('div'); row.className = 'seg-row';
      Object.keys(cfg.opts).forEach(optKey => {
        const opt = cfg.opts[optKey];
        const btn = document.createElement('button'); btn.type = 'button';
        btn.className = 'seg-btn' + (curVal === optKey ? ' active' : '');
        btn.textContent = opt.name;
        btn.onclick = () => setPrice(key, optKey);
        row.appendChild(btn);
      });
      card.appendChild(row);
      body.appendChild(card);
    });
    return;
  }

  const eco = ensureEcoState();
  const tot = getEcoTotals();
  const grid = document.createElement('div'); grid.className = 'stat-grid';
  const cards = [
    { val: '$' + tot.totalIn, lbl: '📈 Celkové príjmy', col: '#4ade80' },
    { val: '$' + tot.totalOut, lbl: '📉 Celkové výdavky', col: '#f87171' },
    { val: (tot.netProfit >= 0 ? '+$' : '-$') + Math.abs(tot.netProfit), lbl: '💎 Čistý zisk', col: tot.netProfit >= 0 ? '#fde047' : '#f87171' },
    { val: tot.occPct + ' %', lbl: '🛏️ Obsadenosť izieb', col: '#7dd3fc' }
  ];
  cards.forEach(c => {
    const d = document.createElement('div'); d.className = 'stat-card';
    d.innerHTML = `<div class="stat-val" style="color:${c.col}">${c.val}</div><div class="stat-lbl">${c.lbl}</div>`;
    grid.appendChild(d);
  });
  body.appendChild(grid);

  const inCard = document.createElement('div'); inCard.className = 'fin-card';
  inCard.innerHTML = '<div class="item-name" style="color:#4ade80">📈 Príjmy podľa služieb</div>';
  const incLabels = [
    ['rooms', '🛏️ Ubytovanie'], ['rest', '🍽️ Reštaurácia'], ['wellness', '🧖 Wellness & Bazén'],
    ['gym', '💪 Fitness'], ['cinema', '🎬 Kino'], ['casino', '🎰 Kasíno'],
    ['skybar', '🍹 Sky Bar'], ['heli', '🚁 Heliport'], ['east', '🏰 Východné krídlo'],
    ['tips', '🫙 Prepitné & Kufre'], ['recycle', '♻️ Recyklácia'], ['events', '🎉 Špeciálne udalosti']
  ];
  incLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.income[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${lbl}</span><b>$${v}</b>`;
    inCard.appendChild(r);
  });
  body.appendChild(inCard);

  const outCard = document.createElement('div'); outCard.className = 'fin-card';
  outCard.innerHTML = '<div class="item-name" style="color:#f87171">📉 Prevádzkové výdavky</div>';
  const expLabels = [
    ['wages', '👥 Mzdy zamestnancov'], ['power', '⚡ Elektrina'], ['water', '🚰 Voda'],
    ['food', '🍲 Jedlo & kuchyňa'], ['linen', '🧺 Uteráky & bielizeň'],
    ['cleaning', '🧹 Čistiace prostriedky'], ['repairs', '🔧 Opravy porúch'], ['maint', '🛠️ Údržba hotela']
  ];
  expLabels.forEach(([k, lbl]) => {
    const v = Math.round(eco.expense[k] || 0);
    const r = document.createElement('div'); r.className = 'fin-row';
    r.innerHTML = `<span>${lbl}</span><b>$${v}</b>`;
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

/* ===== ÚSPECHY & FARBY ===== */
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
      info.innerHTML = `<div class="item-name">${th.icon} ${th.name}</div><div class="item-desc">${th.desc}</div>`;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'item-act ' + (active ? 's' : owned ? 'g' : 'gold');
      if(active){ btn.textContent = 'Aktívna'; btn.disabled = true; }
      else if(owned){ btn.textContent = 'Nastaviť'; btn.onclick = () => equipTheme(th.id); }
      else{ btn.textContent = '🔒 Zamknuté'; btn.disabled = true; }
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
    info.innerHTML = `<div class="item-name">${ac.icon} ${ac.name} ${claimed ? '✅' : unlocked ? '⭐' : '🔒'}</div>` +
      `<div class="item-desc">${ac.desc}<br><b style="color:#86efac">Odmena: +$${ac.cash} &amp; +${ac.pts} Prestige b.</b></div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (claimed ? 's' : unlocked ? 'gold' : 's');
    if(claimed){ btn.textContent = 'Prevzaté'; btn.disabled = true; }
    else if(unlocked){ btn.textContent = '🎁 Prevziať'; btn.onclick = () => claimAchievement(ac.id); }
    else{ btn.textContent = 'Nedokončené'; btn.disabled = true; }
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
  const pbox = document.createElement('div'); pbox.className = 'item-row'; pbox.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;border:2px solid #a855f7';
  const pinfo = document.createElement('div'); pinfo.className = 'item-info';
  pinfo.innerHTML = `<div class="item-name">🌟 Prestige · body: ${pr0.pts} (celkovo ${pr0.total}, ×${pr0.count})</div>` +
    `<div class="item-desc">${ready
      ? `Hotel je dokončený! Prestige ti dá <b>+${prestigeGain()} bodov</b>. Resetuje peniaze, stavby, izby a AI tejto mapy a posunie ťa na: ${wId === nextId ? 'rovnakú mapu (poslednú)' : nextName}. Zostane oblečenie, štatistiky a strom schopností.`
      : `Dostupný po postavení všetkého na tejto mape (${curBuilt()}/${maxB}). Tvoj postup medzi mapami je teraz cez Prestige.`}</div>`;
  const pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'item-act gold';
  const confirming = Date.now() < prConfirmUntil;
  pbtn.textContent = ready ? (confirming ? '❗ Naozaj? Ťukni znova' : `🌟 Prestige (+${prestigeGain()})`) : '🔒 Prestige (nedokončené)';
  pbtn.disabled = !ready;
  pbtn.onclick = () => {
    if(Date.now() < prConfirmUntil){ prConfirmUntil = 0; prestige(); }
    else { prConfirmUntil = Date.now() + 4000; renderWorldModal(); setTimeout(() => { if(Date.now() >= prConfirmUntil && document.body.classList.contains('modal-world')) renderWorldModal(); }, 4100); }
  };
  const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'item-act s';
  tbtn.textContent = `🌳 Strom schopností (${pr0.pts} b.)`;
  tbtn.onclick = () => { document.body.classList.remove('modal-world'); renderPrestigeModal(); document.body.classList.add('modal-prestige'); };
  pbox.appendChild(pinfo); pbox.appendChild(pbtn); pbox.appendChild(tbtn); box.appendChild(pbox);

  WORLDS.forEach(w => {
    const unlocked = !!G.S.unlockedWorlds[w.id], active = curWorldId() === w.id, ws = getWorldState(w.id);
    const mB = (WORLD_BUILDS[w.id] || []).length, bankAmt = Math.floor(ws.bank || 0);
    const row = document.createElement('div'); row.className = 'item-row';
    const info = document.createElement('div'); info.className = 'item-info';
    const progTxt = unlocked ? ` · Stavby: ${ws.built}/${mB}${bankAmt > 0 ? ' · 💵 $' + bankAmt : ''}` : '';
    info.innerHTML = `<div class="item-name">${w.icon} ${w.name} (${w.payMult.toFixed(1)}x)${progTxt}</div><div class="item-desc">${w.desc}</div>`;
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = 'item-act ' + (active ? 's' : unlocked ? 'g' : 'gold');
    if(active){ btn.textContent = 'Aktívny'; btn.disabled = true; }
    else if(unlocked){
      btn.textContent = bankAmt > 0 ? `Prejsť (+$${bankAmt})` : 'Prepnúť';
      btn.onclick = () => { const a = 'w_' + sessionTag + '_' + myId + '_' + (++gseq); if(role === 'guest' && conn && conn.open) conn.send({ worldId: w.id, aid: a }); else doSelectWorld(w.id, a); };
    }else{
      btn.textContent = '🔒 Prestige'; btn.disabled = true;
    }
    row.appendChild(info); row.appendChild(btn); box.appendChild(row);
  });
}

function renderPrestigeModal(){
  if(!G) return;
  const box = $('prestigeList'); if(!box) return;
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'item-name'; head.style.cssText = 'font-size:16px;margin-bottom:6px';
  head.textContent = `🌟 Body na minutie: ${G.S.pr.pts}`;
  box.appendChild(head);
  Object.keys(PRESTIGE_BRANCHES).forEach(bid => {
    const br = PRESTIGE_BRANCHES[bid];
    const sum = PRESTIGE_SKILLS.filter(o => o.branch === bid && !o.capstone).reduce((a, o) => a + sk(o.id), 0);
    const t = document.createElement('div'); t.className = 'item-name'; t.style.cssText = 'margin:10px 0 4px;font-size:14px;opacity:.9';
    t.textContent = `${br.icon} ${br.name} · úrovne: ${sum}`;
    box.appendChild(t);
    PRESTIGE_SKILLS.filter(o => o.branch === bid).forEach(sd => {
      const lvl = sk(sd.id), av = skillAvailable(sd);
      const row = document.createElement('div'); row.className = 'item-row';
      const info = document.createElement('div'); info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${sd.icon} ${sd.name}${sd.capstone ? ' ⭐' : ''} [${lvl}/${sd.max}]</div><div class="item-desc">${sd.desc}${(!av.ok && av.why && av.why !== 'MAX' && av.why !== 'Málo bodov') ? '<br>🔒 ' + av.why : ''}</div>`;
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
    }else if(o.costType === 'ach'){
      const achDone = G.S.achievements && G.S.achievements.claimed && G.S.achievements.claimed[o.cost];
      btn.textContent = achDone ? 'Prevziať' : '🔒 Úspech'; btn.disabled = !achDone;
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
  const retList = Array.isArray(G.S.returning) ? G.S.returning : [];
  let satLine = '';
  if(Array.isArray(G.gs) && G.gs.length && typeof getGuestSatAvg === 'function'){
    const avgSat = Math.round(G.gs.reduce((a, g) => a + getGuestSatAvg(g), 0) / G.gs.length);
    satLine = ` · 😊 Spokojnosť hostí: ${avgSat}%`;
  }
  $('reviewsSummary').textContent = `Aktuálne hodnotenie: ⭐ ${r.toFixed(2)} / 5.00${satLine} · 🔄 Stáli hostia: ${retList.length}` +
    (perks.length ? ' · ' + perks.join(' | ') : ' (Dosiahni ⭐ 4.2 pre prestížne obleky!)');

  const list = $('reviewsList'); list.innerHTML = '';
  if(retList.length > 0){
    const retCard = document.createElement('div'); retCard.className = 'review-card';
    retCard.style.borderColor = '#38bdf8';
    const preview = retList.slice(0, 4).map(rt => {
      const def = (typeof GUEST_TYPES !== 'undefined' && GUEST_TYPES[rt.type]) ? GUEST_TYPES[rt.type] : { icon: '👤' };
      return `${def.icon} ${rt.name} (${rt.visits || 1}×)`;
    }).join(', ');
    retCard.innerHTML = `<div style="font-weight:900;color:#7dd3fc">🔄 Vracajúci sa stáli hostia (${retList.length})</div><div style="color:#cbd5e1">${preview}${retList.length > 4 ? '…' : ''}</div>`;
    list.appendChild(retCard);
  }
  (G.reviews || []).forEach(rv => {
    const card = document.createElement('div'); card.className = 'review-card';
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900;color:#fde047"><span>${rv.name}</span><span>${'⭐'.repeat(rv.stars)}</span></div><div style="color:#e2e8f0">${rv.text}</div>`;
    list.appendChild(card);
  });
}

function renderStatsModal(){
  if(!G) return;
  const st = G.S.stats || makeDefaultStats();
  const retCount = Array.isArray(G.S.returning) ? G.S.returning.length : 0;
  const items = [
    { val: st.guests || 0, lbl: '🛎️ Ubytovaní hostia' },
    { val: '$' + Math.floor(st.earned || 0), lbl: '💵 Celkový zárobok' },
    { val: st.cleaned || 0, lbl: '🧹 Upratané miestnosti' },
    { val: st.recycled || 0, lbl: '♻️ Zrecyklovaný odpad' },
    { val: st.bags || 0, lbl: '🧳 Doručené kufre' },
    { val: st.thieves || 0, lbl: '🚨 Chytení zlodeji' },
    { val: st.coopTasks || 0, lbl: '🤝 Dokončené Co-op úlohy' },
    { val: retCount, lbl: '🔄 Stáli hostia' }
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
    const sVer = typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : 4;
    const aVer = typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v3.9.0';
    const data = (G && role === 'solo')
      ? { saveVersion: sVer, appVersion: aVer, S: G.S, quests: G.quests, qi: G.qi, reviews: G.reviews }
      : readSaved(false);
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
    const migrated = migrateSave(parsed);
    if(!migrated || !migrated.S || !Array.isArray(migrated.S.worlds)){
      setBkStatus('❌ Neplatný formát kódu zálohy.', false); return;
    }
    localStorage.setItem('mph_ult_1160', JSON.stringify(migrated));
    refreshSaveButton();
    if(G && role === 'solo'){ loadSavedDataIntoG(migrated); clearVisualCache(); }
    setBkStatus('✅ Hotel úspešne načítaný! Klikni na ▶ Pokračovať.');
  }catch(_){ setBkStatus('❌ Chybný alebo poškodený kód zálohy.', false); }
};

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
$('hudRate').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderReviewsModal(); document.body.classList.add('modal-reviews'); };
$('reviewsClose').onclick = () => document.body.classList.remove('modal-reviews');
$('statsBtn').onclick = () => { if(!G || inMenu()) return; jEnd(); manualUpOpen = false; renderStatsModal(); document.body.classList.add('modal-stats'); };
$('statsClose').onclick = () => document.body.classList.remove('modal-stats');
$('bcl').onclick = () => { renderChangelogModal(); document.body.classList.add('modal-changelog'); };
$('changelogClose').onclick = () => document.body.classList.remove('modal-changelog');

function renderUpgradesList(){
  const list = $('upList'); if(!list) return;
  list.innerHTML = '';
  const sec = txt => { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = 'font-weight:900;font-size:13px;opacity:.85;margin:6px 2px 0;text-align:left'; list.appendChild(d); };
  const mkBtn = (id, fn) => { const b = document.createElement('button'); b.id = id; b.style.padding = '10px 14px'; b.style.fontSize = '15px'; b.onclick = fn; list.appendChild(b); return b; };
  if(activeUpTab === 'hire'){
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
let lastBotSig = '', lastPrSig = '', lastStaffSig = '', lastFinSig = '';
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

$('menuBtn').onclick = () => {
  jEnd(); save(); manualUpOpen = false; userPausedInMenu = true;
  $('menu').style.display = 'flex'; updateTopBarsVisibility();
};

function upUI(){
  if(!G) return;
  const activeGame = !inMenu();

  if(activeGame && typeof checkAchievements === 'function') checkAchievements();

  const hasCoopTask = activeGame && net && connected() && G.S && G.S.coopTask;
  document.body.classList.toggle('has-coop-task', !!hasCoopTask);
  if(hasCoopTask){
    const ct = G.S.coopTask;
    const banner = $('coopTaskBanner');
    if(banner) banner.textContent = `🤝 ${ct.label}: ${ct.cur}/${ct.target} (+$${ct.reward})`;
  }

  const roleBtn = $('coopRoleBtn');
  if(roleBtn){
    const curR = (G.S && G.S.coopRoles && G.S.coopRoles[myId]) || 'all';
    const defR = COOP_ROLES[curR] || COOP_ROLES.all;
    roleBtn.textContent = defR.label.split(' ')[0] + ' Rola';
  }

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
  if(hasAlert) $('alertToast').textContent = '⚠️ ' + me.warn;

  if(activeGame && document.body.classList.contains('modal-staff')){
    const m0 = G.npc && G.npc[0] ? Math.round(getStaffMeta(G.npc[0].k, G.npc[0].i || 0).energy / 5) : 0;
    const sSig = `${botSig()}|${G.npc.length}|${m0}|${JSON.stringify(G.S.staffCfg)}`;
    if(sSig !== lastStaffSig){ lastStaffSig = sSig; renderStaffModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-finance') && activeFinTab === 'over'){
    const tot = typeof getEcoTotals === 'function' ? getEcoTotals() : { totalIn: 0, totalOut: 0, occPct: 0 };
    const fSig = `${tot.totalIn}|${tot.totalOut}|${tot.occPct}`;
    if(fSig !== lastFinSig){ lastFinSig = fSig; renderFinanceModal(); }
  }
  if(activeGame && document.body.classList.contains('modal-world')){
    const wSig = `${Math.floor(G.S.money / 50)}|${curWorldId()}|${G.S.unlockedWorlds.join(',')}|${curBuilt()}|${G.S.pr.pts}|${G.S.pr.count}`;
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
  const REQ_TXT = { rest: 'Reštauráciu', cinema: 'Kino', skybar: 'Sky Lounge Bar', heli: 'Heliport' };
  if(activeUpTab === 'bots' && lastBotSig !== botSig()) renderUpgradesList();
  if(activeUpTab === 'hire') for(const k in STAFF){
    const b = $('h' + k); if(!b) continue;
    const d = STAFF[k], have = (G.S.staff && G.S.staff[k]) || 0;
    const locked = d.reqT && !hasT(d.reqT);
    const mx = staffMax(k);
    b.disabled = locked || have >= mx || G.S.money < hireCost(k);
    b.textContent = locked
      ? `${d.icon} ${d.name} (Postav ${REQ_TXT[d.reqT] || d.reqT})`
      : `${d.icon} Najať: ${d.name} [${have}/${mx}] ` + (have >= mx ? 'MAX' : '$' + hireCost(k));
  }
  if(activeUpTab === 'bots') for(const k in STAFF){
    if(!((G.S.staff && G.S.staff[k]) > 0)) continue;
    for(const t in BOT_UP){
      const b = $('b' + k + '_' + t); if(!b) continue;
      const l = (G.S.bu && G.S.bu[k] && G.S.bu[k][t]) || 0, def = BOT_UP[t];
      const nm = t === 'cap' ? STAFF[k].capName : def.name, ic = t === 'cap' ? STAFF[k].capIcon : def.icon;
      b.disabled = l >= def.max || G.S.money < botUpCost(k, t);
      b.textContent = `${ic} ${nm} [${l}/${def.max}] ` + (l >= def.max ? 'MAX' : '$' + botUpCost(k, t));
    }
  }
  if(activeUpTab === 'player') for(const k in UPS){
    if(UPS[k].tab !== 'player') continue;
    const b = $('u' + k); if(!b) continue;
    const l = G.S.up[k] || 0;
    b.disabled = l >= UPS[k].max || G.S.money < cost(k);
    b.textContent = `${UPS[k].icon} ${UPS[k].name} [${l}/${UPS[k].max}] ` + (l >= UPS[k].max ? 'MAX' : '$' + cost(k));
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

/* ============================================================
   OVLÁDANIE NA CANVASE (2.5D): JOYSTICK + DRAG KAMERY + PINCH ZOOM
   ============================================================ */
const activePointers = new Map(); // pointerId -> {x, y, type}
let camDrag = null;               // {sx, sy, camX, camY}
let pinchStart = 0;               // začiatočná vzdialenosť
let pinchStartZoom = 1;
let isPinching = false;

cv.addEventListener('pointerdown', e => {
  if(document.body.classList.contains('emote-open')) closeEmoteBar();
  if(inMenu() || isModalOpen()) return;

  if(typeof initAudio === 'function') initAudio();
  requestWakeLock();

  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

  // --- PINCH START (2 prsty) ---
  if(activePointers.size === 2){
    const pts = [...activePointers.values()];
    pinchStart = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    pinchStartZoom = targetZoom;
    isPinching = true;
    // zruš drag aj joystick
    camDrag = null; joy = null; jv = [0, 0];
    return;
  }

  // --- 1 prst ---
  if(activePointers.size === 1){
    // Ťuknutie na pravú dolnú štvrtinu obrazovky = drag kamery, inak = joystick
    const isDragZone = e.clientX > W * 0.55 && e.clientY > H * 0.55;
    if(isDragZone){
      camDrag = { sx: e.clientX, sy: e.clientY, camX: camX, camY: camY };
      joy = null; jv = [0, 0];
    }else{
      joy = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY };
      jv = [0, 0];
    }
  }
});

window.addEventListener('pointermove', e => {
  if(!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

  // --- PINCH MOVE ---
  if(isPinching && activePointers.size === 2){
    const pts = [...activePointers.values()];
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if(pinchStart > 10){
      const ratio = d / pinchStart;
      targetZoom = cl(pinchStartZoom * ratio, 0.6, 2.4);
    }
    return;
  }

  // --- DRAG MOVE (kamera) ---
  if(camDrag){
    const dx = e.clientX - camDrag.sx;
    const dy = e.clientY - camDrag.sy;
    camX = camDrag.camX - dx / camZoom;
    camY = camDrag.camY - dy / camZoom;
    return;
  }

  // --- JOYSTICK MOVE ---
  if(!joy || joy.id !== e.pointerId) return;
  joy.cx = e.clientX; joy.cy = e.clientY;
  let dx = joy.cx - joy.sx, dy = joy.cy - joy.sy, m = Math.hypot(dx, dy);
  if(m > 50){ joy.sx = joy.cx - dx / m * 50; joy.sy = joy.cy - dy / m * 50; dx = joy.cx - joy.sx; dy = joy.cy - joy.sy; m = 50; }
  jv = m < 6 ? [0, 0] : [dx / 50, dy / 50];
});

['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, e => {
  activePointers.delete(e.pointerId);

  if(isPinching){
    if(activePointers.size < 2){ isPinching = false; }
    if(activePointers.size === 0){
      camDrag = null; joy = null; jv = [0, 0];
    }
    return;
  }

  if(camDrag){ camDrag = null; return; }
  if(joy && (e.pointerId === undefined || joy.id === e.pointerId)) jEnd();
}));

window.addEventListener('blur', () => {
  keysDown.clear(); jEnd();
  camDrag = null; isPinching = false; activePointers.clear();
});
document.addEventListener('mouseleave', () => { if(!joy && !camDrag) jEnd(); });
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
  if(typeof clearClaimedIds === 'function') clearClaimedIds(); else claimedActionIds.clear();
  clearVisualCache(); chatBubbles = []; mapPins = [];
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
    if(!mute && typeof initAudio === 'function') initAudio();
  }
});