/* =========================================================
   ETAPA 3: HOTELOVÁ EKONOMIKA (financie, náklady, ceny)
   ========================================================= */

function ensureEcoState(){
  if(!G || !G.S) return null;
  if(!G.S.eco || typeof G.S.eco !== 'object') G.S.eco = makeDefaultEco();
  const def = makeDefaultEco();
  if(!G.S.eco.income || typeof G.S.eco.income !== 'object') G.S.eco.income = def.income;
  else Object.keys(def.income).forEach(k => { if(!isFinite(G.S.eco.income[k])) G.S.eco.income[k] = 0; });
  if(!G.S.eco.expense || typeof G.S.eco.expense !== 'object') G.S.eco.expense = { ...def.expense };
  else Object.keys(def.expense).forEach(k => { if(!isFinite(G.S.eco.expense[k])) G.S.eco.expense[k] = 0; });
  // Older saves recorded only paid expenses. Preserve their historical ledger.
  if(!G.S.eco.paidExpense || typeof G.S.eco.paidExpense !== 'object'){
    G.S.eco.paidExpense = { ...G.S.eco.expense };
  }else{
    Object.keys(def.expense).forEach(k => { if(!Number.isFinite(G.S.eco.paidExpense[k])) G.S.eco.paidExpense[k] = 0; });
  }
  if(!G.S.eco.liabilities || typeof G.S.eco.liabilities !== 'object') G.S.eco.liabilities = { ...def.expense };
  else Object.keys(def.expense).forEach(k => { if(!Number.isFinite(G.S.eco.liabilities[k]) || G.S.eco.liabilities[k] < 0) G.S.eco.liabilities[k] = 0; });
  if(!isFinite(G.S.eco.billTimer)) G.S.eco.billTimer = 25;
  if(!Number.isFinite(G.S.eco.investments) || G.S.eco.investments < 0) G.S.eco.investments = 0;
  if(!Number.isFinite(G.S.eco.eventCosts) || G.S.eco.eventCosts < 0) G.S.eco.eventCosts = 0;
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

function getMarketFactors(key){
  if(!G || !G.S) return { season: 1, weather: 1, demand: 1, total: 1 };
  const service = key === 'wellness' ? 'pool' : key;
  const season = G.season && Array.isArray(G.season.types) && G.season.types.includes(service) ? 1.08 : 1;
  const env = getWorldState().env || {};
  const storm = (G.dynEv && G.dynEv.weather > 0) || env.rain || env.blizzard;
  const indoor = ['roomStd', 'roomVip', 'cinema', 'wellness', 'rest'].includes(key);
  const weather = storm ? (indoor ? 1.06 : 0.92) : (curWorldId() === 1 && key === 'wellness' ? 1.04 : 1);
  const occupancy = getRoomOccupancyPct() / 100;
  const demand = 0.96 + occupancy * 0.10;
  return { season, weather, demand, total: cl(season * weather * demand, ECONOMY_RULES.marketMin, ECONOMY_RULES.marketMax) };
}
function getPricePayMult(key){ return (getPriceOpt(key).pay || 1) * getMarketFactors(key).total; }
function getPriceSatMod(key){ return getPriceOpt(key).sat || 0; }

function getPriceDemandMult(key){
  const priceKey = ['shower', 'pool', 'sauna'].includes(key) ? 'wellness' : key;
  let demand;
  if(key){
    demand = getPriceOpt(priceKey).demand || 1;
  }else{
    const s = getPriceOpt('roomStd').demand || 1;
    const v = getPriceOpt('roomVip').demand || 1;
    demand = s * 0.7 + v * 0.3;
  }
  return demand
    * (typeof getDailyModifier === 'function' ? getDailyModifier().demand : 1)
    / getMarketFactors(priceKey || 'roomStd').total
    * (1 + getWorldSynergyBonus(curWorldId(), 'sun-occupancy') + getWorldSynergyBonus(curWorldId(), 'trophies-demand'))
    * getHQTrendMultiplier(curWorldId());
}

const HQ_OFFLINE_LIMIT_MS = 8 * 60 * 60 * 1000;
const HQ_SYNERGY_TYPES = {
  'contacts-manager': { source: 0 },
  'sun-occupancy': { source: 1 },
  'energy-cost': { source: 2 },
  'reputation-income': { source: 3 },
  'technology-build': { source: 4 },
  'trophies-demand': { source: 5 }
};

function getManagedBranchIncomePerHour(worldId){
  if(!G || !G.S || !G.S.unlockedWorlds[worldId]) return 0;
  const ws = getWorldState(worldId);
  if(!ws.manager || !(ws.built > 0)) return 0;
  const base = 12 + ws.built * 9;
  const networkBonus = 1 + 0.05 * Math.min(6, sk('eco_network'));
  const repBonus = getWorldSynergyBonus(worldId, 'reputation-income');
  return Math.min(360, Math.round(base * Math.pow(WORLDS[worldId].payMult || 1, 0.25)
    * networkBonus * (1 + repBonus) * getHQTrendMultiplier(worldId)));
}

function getHQTrendMultiplier(worldId){
  return G && G.S && G.S.hq && G.S.hq.news && G.S.hq.news.trend >= 0 && G.S.hq.news.trend === worldId ? 1.15 : 1;
}

function getWorldSynergyBonus(targetWorldId, type){
  if(!G || !G.S || !G.S.hq || !Array.isArray(G.S.hq.links)) return 0;
  const rule = HQ_SYNERGY_TYPES[type];
  if(!rule) return 0;
  return G.S.hq.links.reduce((bonus, link) => {
    if(link.target !== targetWorldId || link.type !== type || link.source !== rule.source) return bonus;
    const amount = Number(getWorldState(link.source).resource) || 0;
    return bonus + Math.min(0.15, amount / 500);
  }, 0);
}

function getHQBranchSummary(worldId){
  if(!G || !G.S || !WORLDS[worldId]) return null;
  const ws = getWorldState(worldId);
  const crisis = worldId === curWorldId() && G.dynEv && G.dynEv.active
    ? (G.dynEv.active.type || G.dynEv.active.name || 'active')
    : (ws.crisis || '');
  return {
    unlocked: !!G.S.unlockedWorlds[worldId],
    manager: !!ws.manager,
    incomePerHour: getManagedBranchIncomePerHour(worldId),
    stars: worldId === curWorldId() ? G.S.rate : (Number(ws.stars) || 3),
    crisis,
    resourceAmount: Math.floor(Number(ws.resource) || 0)
  };
}

function getHQManagerCost(worldId){
  const base = 1200 + worldId * 250;
  const contacts = getWorldSynergyBonus(worldId, 'contacts-manager');
  return Math.max(400, Math.round(base * (1 - contacts)));
}

function makeHQActionId(prefix){
  return `${prefix}_${sessionTag}_${myId}_${++gseq}`;
}

function doHQHireManager(worldId, aid){
  if(!claimId(aid) || !G || !Number.isInteger(worldId) || !G.S.unlockedWorlds[worldId]) return false;
  const ws = getWorldState(worldId), cost = getHQManagerCost(worldId);
  if(ws.manager || G.S.money < cost) return false;
  G.S.money -= cost;
  recordInvestment(cost);
  ws.manager = true;
  ws.lastManagedAt = Date.now();
  save();
  return true;
}

function hqHireManager(worldId){
  if(!G || !Number.isInteger(worldId)) return false;
  const aid = makeHQActionId('hqmgr');
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ hqHire: worldId, aid });
    return false;
  }
  return doHQHireManager(worldId, aid);
}

function doHQSetSynergy(sourceId, targetId, type, aid){
  if(!claimId(aid) || !G || !Number.isInteger(sourceId) || !Number.isInteger(targetId)
    || sourceId === targetId || !WORLDS[sourceId] || !WORLDS[targetId]
    || !G.S.unlockedWorlds[sourceId] || !G.S.unlockedWorlds[targetId]) return false;
  const rule = HQ_SYNERGY_TYPES[type];
  if(!rule || sourceId !== rule.source) return false;
  const links = G.S.hq.links;
  const index = links.findIndex(link => link.source === sourceId && link.target === targetId && link.type === type);
  if(index >= 0) links.splice(index, 1);
  else links.push({ source: sourceId, target: targetId, type });
  save();
  return true;
}

function hqSetSynergy(sourceId, targetId, type){
  if(!G) return false;
  const aid = makeHQActionId('hqlink');
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ hqLink: [sourceId, targetId, type], aid });
    return false;
  }
  return doHQSetSynergy(sourceId, targetId, type, aid);
}

function hqSwitchBranch(worldId){
  if(!G || !Number.isInteger(worldId) || !G.S.unlockedWorlds[worldId]) return false;
  if(net) return hqAssignBranch(myId, worldId);
  const aid = makeHQActionId('hqworld');
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ worldId, aid });
    return true;
  }
  doSelectWorld(worldId, aid);
  return true;
}

function doHQNominate(worldId, discipline, aid){
  if(!claimId(aid) || !G || !G.S.hq.expo.active || !G.S.unlockedWorlds[worldId]
    || !['luxury', 'ecology', 'technology', 'fun'].includes(discipline)) return false;
  G.S.hq.expo.nominee = { worldId, discipline };
  save();
  return true;
}

function hqNominate(worldId, discipline){
  if(!G) return false;
  const aid = makeHQActionId('hqexpo');
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ hqNominate: [worldId, discipline], aid });
    return false;
  }
  return doHQNominate(worldId, discipline, aid);
}

function doHQAcquireRival(rivalId, aid){
  if(!claimId(aid) || !G || G.S.unlockedWorlds.filter(Boolean).length < WORLDS.length) return false;
  const rival = G.S.hq.rivals.find(item => item.id === rivalId && !item.owned);
  if(!rival || G.S.money < 25000) return false;
  const required = [[0, 30], [2, 25], [4, 20]];
  if(required.some(([id, amount]) => getWorldState(id).resource < amount)) return false;
  G.S.money -= 25000;
  recordInvestment(25000);
  required.forEach(([id, amount]) => { getWorldState(id).resource -= amount; });
  rival.owned = true;
  G.S.hq.playerShare = Math.min(100, G.S.hq.playerShare + rival.share);
  save();
  return true;
}

function hqAcquireRival(rivalId){
  if(!G) return false;
  const aid = makeHQActionId('hqrival');
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ hqAcquire: rivalId, aid });
    return false;
  }
  return doHQAcquireRival(rivalId, aid);
}

function doHQTransferResource(fromId, targetId, amount, aid){
  if(!claimId(aid) || !G || !G.S.hq || !Number.isInteger(fromId) || !Number.isInteger(targetId)
    || !G.S.unlockedWorlds[fromId] || !G.S.unlockedWorlds[targetId] || fromId === targetId
    || !Number.isFinite(amount) || amount <= 0 || amount > 1000) return false;
  const from = getWorldState(fromId), to = getWorldState(targetId);
  const transfer = Math.min(Math.floor(amount), Math.floor(from.resource));
  if(transfer <= 0) return false;
  const resourceId = WORLD_DEFS[fromId].resource.id;
  from.resource -= transfer;
  to.imports[resourceId] = (Number(to.imports[resourceId]) || 0) + transfer;
  save();
  return true;
}

function hqTransferResource(targetWorldId, amount){
  if(!G || !Number.isInteger(targetWorldId)) return false;
  const fromId = net ? G.S.hq.coopBranches[myId] : curWorldId();
  const aid = makeHQActionId('hqtransfer');
  if(role === 'guest'){
    if(conn && conn.open) conn.send({ hqTransfer: [fromId, targetWorldId, amount], aid });
    return false;
  }
  return doHQTransferResource(fromId, targetWorldId, amount, aid);
}

function doHQAssignBranch(playerId, worldId, aid){
  if(!claimId(aid) || !G || !Number.isInteger(playerId) || playerId < 0 || playerId > 1
    || !Number.isInteger(worldId) || !G.S.unlockedWorlds[worldId]) return false;
  G.S.hq.coopBranches[playerId] = worldId;
  save();
  return true;
}

function hqAssignBranch(playerId, worldId){
  if(!G || !Number.isInteger(playerId) || !Number.isInteger(worldId)) return false;
  if(role === 'guest' && playerId !== myId) return false;
  const aid = makeHQActionId('hqassign');
  if(role === 'guest'){
    if(conn && conn.open){
      conn.send({ hqAssign: [playerId, worldId], aid });
      // Keep the guest's HQ panel responsive until the authoritative snapshot arrives.
      G.S.hq.coopBranches[playerId] = worldId;
      return true;
    }
    return false;
  }
  return doHQAssignBranch(playerId, worldId, aid);
}

function updateHQ(dt){
  if(!G || !G.S || !G.S.hq) return;
  const hq = G.S.hq;
  const unlockedCount = G.S.unlockedWorlds.filter(Boolean).length;
  if(unlockedCount >= 3){
    if(hq.expo.active){
      hq.expo.activeFor = Math.max(0, hq.expo.activeFor - dt);
      if(hq.expo.activeFor === 0){
        if(hq.expo.nominee){
          const nominee = hq.expo.nominee, ws = getWorldState(nominee.worldId);
          const reward = 1500 + ws.built * 250;
          G.S.money += reward;
          recordIncome('events', reward);
          ws.resource += 20;
          hq.expo.lastWinner = nominee.worldId;
          if(typeof fx === 'function') fx(580, 895, t('🏆 Expo reward +${amount}', { amount: reward }));
        }
        hq.expo.active = false;
        hq.expo.nominee = null;
        hq.expo.timer = 240;
      }
    }else{
      hq.expo.timer = Math.max(0, hq.expo.timer - dt);
      if(hq.expo.timer === 0){
        hq.expo.active = true;
        hq.expo.activeFor = 90;
        const disciplines = ['luxury', 'ecology', 'technology', 'fun'];
        hq.expo.discipline = disciplines[Math.floor((hq.expo.lastWinner || 0) + G.S.pr.count) % disciplines.length];
      }
    }
  }
  hq.news.timer = Math.max(0, hq.news.timer - dt);
  if(hq.news.timer === 0){
    hq.news.timer = 300;
    hq.news.trend = (hq.news.trend + 1 + Math.floor(Math.random() * (WORLDS.length - 1))) % WORLDS.length;
  }

  WORLDS.forEach(world => {
    const ws = getWorldState(world.id);
    if(!G.S.unlockedWorlds[world.id]) return;
    const resourceRate = 0.008 + (ws.built || 0) * 0.003;
    ws.resource = Math.min(1e6, (Number(ws.resource) || 0) + resourceRate * dt);
    if(world.id !== curWorldId() && ws.manager){
      const bankMax = Math.round(35000 * world.payMult);
      ws.bank = Math.min(bankMax, (Number(ws.bank) || 0) + getManagedBranchIncomePerHour(world.id) * dt / 3600);
    }
    ws.lastManagedAt = Date.now();
    if(world.id === curWorldId()){
      ws.stars = G.S.rate;
      ws.crisis = G.dynEv && G.dynEv.active ? (G.dynEv.active.type || G.dynEv.active.name || '') : '';
    }
  });
  const owned = hq.rivals.filter(rival => rival.owned).reduce((sum, rival) => sum + rival.share, 0);
  hq.playerShare = Math.min(100, Math.max(hq.playerShare, 8 + owned));
}

function applyHQOfflineEarnings(now = Date.now()){
  if(!G || !G.S || !Array.isArray(G.S.worlds)) return 0;
  let total = 0;
  G.S.worlds.forEach((ws, worldId) => {
    if(!ws || !ws.manager || !G.S.unlockedWorlds[worldId] || worldId === curWorldId()) return;
    const last = Number(ws.lastManagedAt) || now;
    const elapsed = Math.min(HQ_OFFLINE_LIMIT_MS, Math.max(0, now - last));
    const earned = getManagedBranchIncomePerHour(worldId) * elapsed / 3600000;
    const cap = Math.round(35000 * (WORLDS[worldId].payMult || 1));
    ws.bank = Math.min(cap, (Number(ws.bank) || 0) + earned);
    ws.resource = Math.min(1e6, (Number(ws.resource) || 0) + (0.008 + ws.built * 0.003) * elapsed / 1000);
    ws.lastManagedAt = now;
    total += earned;
  });
  return Math.floor(total);
}

function recordIncome(cat, amt){
  const eco = ensureEcoState();
  if(!eco || !isFinite(amt) || amt <= 0) return;
  const key = (cat in eco.income) ? cat : 'events';
  eco.income[key] += Math.round(amt);
}

function recordAccruedExpense(cat, amt, isEventCost = false){
  const eco = ensureEcoState();
  if(!eco || !Number.isFinite(amt) || amt <= 0) return;
  const key = (cat in eco.expense) ? cat : 'maint';
  eco.expense[key] += Math.round(amt);
  if(isEventCost) eco.eventCosts = (eco.eventCosts || 0) + Math.round(amt);
}

function recordPaidExpense(cat, amt){
  const eco = ensureEcoState();
  if(!eco || !Number.isFinite(amt) || amt <= 0) return;
  const key = (cat in eco.paidExpense) ? cat : 'maint';
  eco.paidExpense[key] += Math.round(amt);
}

function recordExpense(cat, amt, isEventCost = false){
  if(!Number.isFinite(amt) || amt <= 0) return;
  // One-off fines and repairs are deducted immediately at their call sites.
  recordAccruedExpense(cat, amt, isEventCost);
  recordPaidExpense(cat, amt);
}

function recordInvestment(amount){
  const eco = ensureEcoState();
  if(eco && Number.isFinite(amount) && amount > 0) eco.investments = (eco.investments || 0) + amount;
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
  let totalBeds=0,occupiedBeds=0;
  for(let i=0;i<nrooms();i++){totalBeds+=getRoomBedCapacity(i);occupiedBeds+=ensureRoomOccupants(i).length;}
  return totalBeds?Math.round(occupiedBeds/totalBeds*100):0;
}

function getEcoTotals(){
  const eco = ensureEcoState();
  if(!eco) return { totalIn: 0, totalOut: 0, netProfit: 0, occPct: 0 };
  const totalIn = Object.values(eco.income).reduce((a, b) => a + (Number(b) || 0), 0);
  const totalOut = Object.values(eco.expense).reduce((a, b) => a + (Number(b) || 0), 0);
  const paidOut = Object.values(eco.paidExpense).reduce((a, b) => a + (Number(b) || 0), 0);
  const outstandingBills = Object.values(eco.liabilities).reduce((a, b) => a + (Number(b) || 0), 0);
  return {
    totalIn: Math.round(totalIn),
    totalOut: Math.round(totalOut),
    paidOut: Math.round(paidOut),
    outstandingBills: Math.round(outstandingBills),
    netProfit: Math.round(totalIn - totalOut),
    operatingProfit: Math.round(totalIn - (eco.income.events || 0) - (totalOut - Math.min(totalOut, eco.eventCosts || 0))),
    investments: Math.round(eco.investments || 0),
    cashFlow: Math.round(totalIn - paidOut - (eco.investments || 0)),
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

  /* Overhead follows operating revenue only; one-off event rewards are excluded
     from operating profit below and must not create operating costs here. */
  const operatingInNow = Object.entries(eco.income)
    .filter(([category]) => category !== 'events')
    .reduce((sum, [, amount]) => sum + (Number(amount) || 0), 0);
  const operatingInPrev = Number.isFinite(eco.lastOperatingIn) ? eco.lastOperatingIn : operatingInNow;
  eco.lastOperatingIn = operatingInNow;
  const overhead = Math.round(Math.max(0, operatingInNow - operatingInPrev) * 0.10 * worldRule().bill);

  const S = G.S;
  const built = curBuilt();
  const shift = getShiftDef();
  const wMult = Math.max(0.8, Math.min(1.2, worldRule().bill || 1));

  /* Začiatočnícka ochrana: pri málo peniazoch alebo bez stavieb sú účty minimálne/nulové */
  if((S.clock && S.clock.elapsed < ECONOMY_RULES.startingGrace) || (S.money < 65 && built < 2)) return;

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
  const billMult = (typeof getDailyModifier === 'function' ? getDailyModifier().bills : 1)
    * Math.max(0, 1 - 0.08 * (typeof sk === 'function' ? sk('eco_bills') : 0))
    * Math.max(0, 1 - getWorldSynergyBonus(curWorldId(), 'energy-cost'));
  parts.forEach(part => { part[1] = Math.round(part[1] * billMult); });
  const rawTotal = parts.reduce((a, p) => a + p[1], 0);
  const existingDebt = Object.values(eco.liabilities).reduce((sum, amount) => sum + (Number(amount) || 0), 0);
  if(rawTotal <= 0 && existingDebt <= 0) return;

  // Accrue the complete invoice first. Unpaid amounts remain liabilities
  // and are settled from future cash instead of silently disappearing.
  parts.forEach(([cat, amt]) => {
    if(amt <= 0) return;
    recordAccruedExpense(cat, amt);
    eco.liabilities[cat] = (Number(eco.liabilities[cat]) || 0) + amt;
  });

  // Preserve a small emergency cash reserve, but remove the old 18% payment
  // cap: when the hotel can afford the invoice it should pay it in full.
  let available = Math.max(0, Math.floor(S.money - 20));
  const dueTotal = Object.values(eco.liabilities).reduce((sum, amount) => sum + (Number(amount) || 0), 0);
  let remaining = Math.min(available, dueTotal);
  const paidNow = remaining;
  const paymentOrder = [...parts.map(part => part[0]), ...Object.keys(eco.liabilities)];
  const visited = new Set();
  paymentOrder.forEach(cat => {
    if(remaining <= 0 || visited.has(cat)) return;
    visited.add(cat);
    const due = Math.max(0, Number(eco.liabilities[cat]) || 0);
    const payment = Math.min(due, remaining);
    if(payment <= 0) return;
    eco.liabilities[cat] = Math.max(0, due - payment);
    recordPaidExpense(cat, payment);
    remaining -= payment;
  });
  const actualTotal = paidNow - remaining;
  S.money = Math.max(0, S.money - actualTotal);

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
