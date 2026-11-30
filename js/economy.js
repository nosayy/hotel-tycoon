/* =========================================================
   ETAPA 3: HOTELOVÁ EKONOMIKA (financie, náklady, ceny)
   ========================================================= */

function ensureEcoState(){
  if(!G || !G.S) return null;
  if(!G.S.eco || typeof G.S.eco !== 'object') G.S.eco = makeDefaultEco();
  const def = makeDefaultEco();
  if(!G.S.eco.income || typeof G.S.eco.income !== 'object') G.S.eco.income = def.income;
  else Object.keys(def.income).forEach(k => { if(!isFinite(G.S.eco.income[k])) G.S.eco.income[k] = 0; });
  if(!G.S.eco.expense || typeof G.S.eco.expense !== 'object') G.S.eco.expense = def.expense;
  else Object.keys(def.expense).forEach(k => { if(!isFinite(G.S.eco.expense[k])) G.S.eco.expense[k] = 0; });
  if(!isFinite(G.S.eco.billTimer)) G.S.eco.billTimer = 25;
  return G.S.eco;
}

function ensurePriceState(){
  if(!G || !G.S) return makeDefaultPrices();
  if(!G.S.prices || typeof G.S.prices !== 'object') G.S.prices = makeDefaultPrices();
  const def = makeDefaultPrices();
  Object.keys(def).forEach(k => {
    const opts = PRICE_CONFIG[k] && PRICE_CONFIG[k].opts;
    if(!opts || !opts[G.S.prices[k]]) G.S.prices[k] = def[k];
  });
  return G.S.prices;
}

function getPriceOpt(key){
  const prices = ensurePriceState();
  const cfg = PRICE_CONFIG[key];
  if(!cfg) return { pay: 1, demand: 1, sat: 0 };
  return cfg.opts[prices[key]] || Object.values(cfg.opts)[0];
}

function getPricePayMult(key){ return getPriceOpt(key).pay || 1; }
function getPriceSatMod(key){ return getPriceOpt(key).sat || 0; }

function getPriceDemandMult(key){
  if(key){
    const priceKey = ['shower', 'pool', 'sauna'].includes(key) ? 'wellness' : key;
    return getPriceOpt(priceKey).demand || 1;
  }
  const s = getPriceOpt('roomStd').demand || 1;
  const v = getPriceOpt('roomVip').demand || 1;
  return (s * 0.7 + v * 0.3);
}

function recordIncome(cat, amt){
  const eco = ensureEcoState();
  if(!eco || !isFinite(amt) || amt <= 0) return;
  const key = (cat in eco.income) ? cat : 'events';
  eco.income[key] += Math.round(amt);
}

function recordExpense(cat, amt){
  const eco = ensureEcoState();
  if(!eco || !isFinite(amt) || amt <= 0) return;
  const key = (cat in eco.expense) ? cat : 'maint';
  eco.expense[key] += Math.round(amt);
}

function moneyCat(v, px, py, cat = 'events'){
  const eventMult = cat === 'events' && typeof sk === 'function' ? 1 + 0.15 * sk('eco_events') : 1;
  const amt = Math.max(0, Math.round(v * eventMult));
  money(amt, px, py);
  recordIncome(cat, amt);
  return amt;
}

function getRoomOccupancyPct(){
  if(!G || !Array.isArray(G.rooms)) return 0;
  const tot = Math.max(1, nrooms());
  let occ = 0;
  for(let i = 0; i < tot; i++){
    if(G.rooms[i] && G.rooms[i].st === 1) occ++;
  }
  return Math.round((occ / tot) * 100);
}

function getEcoTotals(){
  const eco = ensureEcoState();
  if(!eco) return { totalIn: 0, totalOut: 0, netProfit: 0, occPct: 0 };
  const totalIn = Object.values(eco.income).reduce((a, b) => a + (Number(b) || 0), 0);
  const totalOut = Object.values(eco.expense).reduce((a, b) => a + (Number(b) || 0), 0);
  return {
    totalIn: Math.round(totalIn),
    totalOut: Math.round(totalOut),
    netProfit: Math.round(totalIn - totalOut),
    occPct: getRoomOccupancyPct()
  };
}

function getShiftDef(){
  const cfg = (G && G.S && G.S.staffCfg) ? G.S.staffCfg : { shift: 'normal' };
  return SHIFT_MODES[cfg.shift] || SHIFT_MODES.normal;
}

/* Mierne prevádzkové náklady každých 25 sekúnd bez rizika soft-locku */
function updateEconomy(dt){
  if(!G || !G.S) return;
  const eco = ensureEcoState();
  eco.billTimer = (eco.billTimer ?? 25) - dt;
  if(eco.billTimer > 0) return;
  eco.billTimer = 25;

  /* Provízie, dane a údržba rastú s tržbami: 10 % príjmu za posledných 25 s */
  const inNow = Object.values(eco.income).reduce((a, b) => a + (Number(b) || 0), 0);
  const inPrev = isFinite(eco.lastIn) ? eco.lastIn : inNow;
  eco.lastIn = inNow;
  const overhead = Math.round(Math.max(0, inNow - inPrev) * 0.10 * worldRule().bill);

  const S = G.S;
  const built = curBuilt();
  const shift = getShiftDef();
  const wMult = 1 + curWorldId() * 0.35;

  /* Začiatočnícka ochrana: pri málo peniazoch alebo bez stavieb sú účty minimálne/nulové */
  if(S.money < 65 && built < 2) return;

  let wages = 0;
  if(S.staff){
    STAFF_KINDS.forEach(k => {
      const cnt = S.staff[k] || 0;
      if(cnt > 0) wages += cnt * (STAFF[k].wage || 10);
    });
  }
  wages = Math.round(wages * shift.wage * wMult);

  const power = built >= 1 ? Math.round((3 + built * 1.8) * wMult * (typeof isPowerOut === 'function' && isPowerOut() ? 0.3 : 1)) : 0;
  const water = built >= 1 ? Math.round((2 + (hasT('shw') ? 2 : 0) + (hasT('pool') ? 3 : 0) + (hasT('sauna') ? 2 : 0)) * wMult * (typeof isWaterOut === 'function' && isWaterOut() ? 0.3 : 1)) : 0;
  const food = hasT('rest') ? Math.round(4 * wMult) : 0;
  const linen = built >= 1 ? Math.round((2 + (hasT('shw') ? 2 : 0)) * wMult) : 0;
  const cleaning = built >= 1 ? Math.round((2 + built * 0.5) * wMult) : 0;
  const maint = (built >= 3 ? Math.round((2 + built * 0.6) * wMult) : 0) + overhead;

  const parts = [
    ['wages', wages],
    ['power', power],
    ['water', water],
    ['food', food],
    ['linen', linen],
    ['cleaning', cleaning],
    ['maint', maint]
  ];
  const billMult = Math.max(0, 1 - 0.08 * (typeof sk === 'function' ? sk('eco_bills') : 0));
  parts.forEach(part => { part[1] = Math.round(part[1] * billMult); });
  const rawTotal = parts.reduce((a, p) => a + p[1], 0);
  if(rawTotal <= 0) return;

  /* Nikdy nestiahne viac než 18 % aktuálnej hotovosti hráča */
  const maxAllowed = Math.floor(Math.max(0, S.money - 20) * 0.18);
  const actualTotal = Math.min(rawTotal, maxAllowed);
  if(actualTotal <= 0) return;

  const ratio = actualTotal / rawTotal;
  S.money = Math.max(0, S.money - actualTotal);
  parts.forEach(([cat, amt]) => {
    const partAmt = Math.round(amt * ratio);
    if(partAmt > 0) recordExpense(cat, partAmt);
  });

  if(actualTotal >= 12){
    fx(OFF_ZONE[0], OFF_ZONE[1] - 32, t('📑 Prevádzka -${amount}', { amount: actualTotal }));
  }
}

function doSetPrice(key, val, aid){
  if(!claimId(aid)) return;
  if(!G || !G.S || !PRICE_CONFIG[key] || !PRICE_CONFIG[key].opts[val]) return;
  ensurePriceState()[key] = val;
  snd('pick');
  save();
  if(typeof renderFinanceModal === 'function' && document.body.classList.contains('modal-finance')) renderFinanceModal();
}

function setPrice(key, val){
  if(!G) return;
  const a = 'pr_' + sessionTag + '_' + myId + '_' + (++gseq);
  if(role === 'guest'){ if(conn && conn.open) conn.send({ spc: [key, val], aid: a }); }
  else doSetPrice(key, val, a);
}
