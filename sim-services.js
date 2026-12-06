function isNearDesk(px, py){ return Math.abs(px - DESK[0]) <= 76 && py >= 810 && py <= 865; }

function moneyX(v, px, py, mult, cat = 'rooms'){
  return moneyCat(mult === 1 ? v : Math.round(v * mult), px, py, cat);
}

function getHygieneInspectionReward(){
  const streak = G && G.hygiene && isFinite(G.hygiene.streak) ? G.hygiene.streak : 0;
  const base = 350 + Math.min(5, streak) * 75;
  return typeof getScaledTaskReward === 'function' ? getScaledTaskReward(base, 18) : Math.round(base * getWorld().payMult);
}

function canContinueUpgrade(p){
  return !!p && p.upLock !== true;
}
function updateServiceOperations(dt, S, pwrOut, wtrOut, inMult, chefPay){
  const restPriceM = typeof getPricePayMult === 'function' ? getPricePayMult('rest') : 1;
  const wellPriceM = typeof getPricePayMult === 'function' ? getPricePayMult('wellness') : 1;
  const cinPriceM = typeof getPricePayMult === 'function' ? getPricePayMult('cinema') : 1;
  const stormPoolM = (typeof isStormActive === 'function' && isStormActive()) ? 0.85 : 1.0;

  (G.tables || []).forEach(tbl => {
    if(tbl.guestId && tbl.dish){
      tbl.waitEatT = (tbl.waitEatT || 0) + dt;
      if(tbl.waitEatT > 35){
        const g = G.gs.find(a => a.id === tbl.guestId);
        tbl.guestId = null; tbl.dish = false; tbl.waitEatT = 0;
        if(g){
          mood(g, 0);
          finishGuestSatisfaction(g, 'dlhé čakanie na jedlo v reštaurácii');
          if(g.vip && G.vip) G.vip.active = false;
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
    if(tbl.guestId && !tbl.dish && !tbl.dirty && tbl.eatT > 0){
      tbl.eatT -= dt;
      if(tbl.eatT <= 0){
        tbl.eatT = 0; tbl.waitEatT = 0; tbl.dirty = true;
        tbl.cash = Math.round((pr() * .75 + 16) * restPriceM * chefPay * inMult);
        const g = G.gs.find(a => a.id === tbl.guestId);
        if(g){
          adjGuestSat(g, 'f', 12); adjGuestSat(g, 's', 8);
          applyServicePriceSatisfaction(g, 'rest');
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
        tbl.guestId = null;
      }
    }
  });

  if(!Array.isArray(G.showers)) G.showers = makeShowers();
  if(hasT('shw')) G.showers.forEach(sh => {
    if(sh.st === 1 && !wtrOut){
      if(Math.random() < .25) spawnSparks(sh.x, sh.y - 16, 1, 'water');
      sh.t -= dt;
      if(sh.t <= 0){
        sh.st = 2; sh.cash += Math.round((pr() * .65 + 12) * wellPriceM);
        if(G.laundry) G.laundry.dirty = Math.min(10, (G.laundry.dirty || 0) + 1);
        const g = G.gs.find(a => a.id === sh.guestId); sh.guestId = null;
        if(g){
          adjGuestSat(g, 'c', 8); adjGuestSat(g, 'f', 8);
          applyServicePriceSatisfaction(g, 'wellness');
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.gym)) G.gym = makeGymMachines();
  if(hasT('gym')) G.gym.forEach(gm => {
    if(gm.st === 1){
      gm.t -= dt;
      if(gm.t <= 0){
        gm.st = 0; gm.cash += Math.round(pr() * .85 + 20);
        const g = G.gs.find(a => a.id === gm.guestId); gm.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 14);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.pool)) G.pool = makePoolSpots();
  if(hasT('pool')) G.pool.forEach(pl => {
    if(pl.st === 1){
      if(Math.random() < .2) spawnSparks(pl.x, pl.y - 45, 1, 'water');
      pl.t -= dt;
      if(pl.t <= 0){
        pl.st = 0; pl.cash += Math.round((pr() * 1.15 + 35) * wellPriceM * stormPoolM);
        const g = G.gs.find(a => a.id === pl.guestId); pl.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 16);
          applyServicePriceSatisfaction(g, 'wellness');
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.sauna)) G.sauna = makeSaunaSpots();
  if(hasT('sauna')) G.sauna.forEach(sn => {
    if(sn.st === 1 && !pwrOut){
      if(Math.random() < .25) spawnSparks(sn.x, sn.y - 45, 1, 'steam');
      sn.t -= dt;
      if(sn.t <= 0){
        sn.st = 0; sn.cash += Math.round((pr() * 1.35 + 48) * wellPriceM * inMult);
        const g = G.gs.find(a => a.id === sn.guestId); sn.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 14); adjGuestSat(g, 'k', 8);
          applyServicePriceSatisfaction(g, 'wellness');
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.cinema)) G.cinema = makeCinemaSpots();
  if(hasT('cinema')) G.cinema.forEach(cn => {
    if(cn.st === 1 && !pwrOut){
      if(Math.random() < .14) spawnSparks(cn.x, cn.y - 40, 1, 'star');
      cn.t -= dt;
      if(cn.t <= 0){
        cn.st = 0;
        const gFilm = G.gs.find(a => a.id === cn.guestId), loved = !!(gFilm && gFilm.prof && filmLikes(gFilm.prof.t));
        cn.cash += Math.round((pr() * 1.65 + 65) * cinPriceM * inMult * attrMult('cinema') * (loved ? 1.6 : 1));
        if(loved && gFilm) fx(cn.x, cn.y - 30, '😍 Milovaný film!');
        const g = G.gs.find(a => a.id === cn.guestId); cn.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 16);
          applyServicePriceSatisfaction(g, 'cinema');
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.casino)) G.casino = makeCasinoSpots();
  if(hasT('casino')) G.casino.forEach(cs => {
    if(cs.st === 1 && !pwrOut){
      if(Math.random() < .18) spawnSparks(cs.x, cs.y - 10, 1, 'cash');
      cs.t -= dt;
      if(cs.t <= 0){
        cs.st = 0;
        const csBase = Math.round((pr() * 2.10 + 95) * inMult * attrMult('casino')), csRoll = Math.random();
        if(csRoll < .06){ cs.cash += csBase * 4; fx(cs.x, cs.y - 30, t('🎰 JACKPOT! +${amount}', { amount: csBase * 4 })); spawnSparks(cs.x, cs.y - 10, 14, 'star'); snd('cash', cs.x, cs.y); }
        else if(csRoll < .24){ const lost = Math.min(cs.cash, Math.round(csBase * .8)); cs.cash -= lost; fx(cs.x, cs.y - 30, t('💸 Hosť vyhral{loss}', { loss: lost > 0 ? ' -$' + lost : '' })); }
        else cs.cash += Math.round(csBase * 1.2);
        const g = G.gs.find(a => a.id === cs.guestId); cs.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 16);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.skybar)) G.skybar = makeSkybarSpots();
  if(hasT('skybar')) G.skybar.forEach(sb => {
    if(sb.st === 1){
      if(Math.random() < .18) spawnSparks(sb.x, sb.y - 12, 1, 'bubble');
      sb.t -= dt;
      if(sb.t <= 0){
        sb.st = 0; sb.cash += Math.round((pr() * 2.50 + 130) * inMult * attrMult('skybar'));
        const g = G.gs.find(a => a.id === sb.guestId); sb.guestId = null;
        if(g){
          adjGuestSat(g, 'f', 18);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  if(!Array.isArray(G.heli)) G.heli = makeHeliSpots();
  if(hasT('heli')){
    if(!G.heliEv) G.heliEv = { timer: 45 };
    G.heliEv.timer -= dt;
    const hpad = G.heli[0];
    if(G.heliEv.timer <= 10 && G.heliEv.timer > 0 && !G.heliEv.warned && hpad && !hpad.guestId){ G.heliEv.warned = true; fx(hpad.x, hpad.y - 50, '🚁 Vrtuľník pristane o 10 s – čakaj pri heliporte!'); snd('boost', hpad.x, hpad.y); }
    if(G.heliEv.greetT > 0 && hpad){
      G.heliEv.greetT -= dt;
      if(G.p.some(pl => pl && dist(pl.x, pl.y, hpad.x, hpad.y + 30) < 85)){ G.heliEv.greetT = 0; hpad.greeted = true; fx(hpad.x, hpad.y - 40, '🤝 Privítaný! VIP platí o 50 % viac'); spawnSparks(hpad.x, hpad.y, 10, 'star'); }
    }
    if(G.heliEv.timer <= 0){
      const pad = G.heli.find(h => h.st === 0 && !h.guestId);
      if(pad && G.gs.length < 40){
        G.heliEv.timer = 70 + Math.random() * 30;
        const gid = nid++;
        const prof = createGuestProfile({ rich: true, isBus: false, isVip: false });
        G.gs.push({ id: gid, x: pad.x, y: pad.y + 32, mode: 'heli', heliIdx: pad.id, rich: true, heliVip: true, pt: 0, wt: 0, inZone: 'heli', wps: [], navKey: '', prof, wantIcon: '🚁' });
        pad.guestId = gid; G.heliEv.warned = false; G.heliEv.greetT = 10; pad.greeted = false;
        snd('boost', pad.x, pad.y); spawnSparks(pad.x, pad.y, 16, 'star');
        fx(pad.x, pad.y - 40, '🚁 VIP hosť priletel vrtuľníkom!');
      }else G.heliEv.timer = 8;
    }
  }
  if(hasT('heli')) G.heli.forEach(hl => {
    if(hl.st === 1){
      if(Math.random() < .25) spawnSparks(hl.x, hl.y - 10, 1, 'star');
      hl.t -= dt;
      if(hl.t <= 0){
        hl.st = 0;
        const g = G.gs.find(a => a.id === hl.guestId); hl.guestId = null;
        hl.cash += Math.round((pr() * 4.0 + 350) * (g && g.heliVip ? 1.5 : 1) * (hl.greeted ? 1.5 : 1) * attrMult('heli')); hl.greeted = false;
        if(g){
          adjGuestSat(g, 'f', 18);
          mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
          if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
          finishGuestSatisfaction(g);
          g.mode = 'leave'; g.navKey = ''; g.wps = [];
        }
      }
    }
  });

  const simEastSpot = (arr, typeName, baseRew, satKey, satAmt) => {
    if(!Array.isArray(arr) || !hasT(typeName)) return;
    arr.forEach(sp => {
      if(sp.st === 1){
        sp.t -= dt;
        if(sp.t <= 0){
          sp.st = 0;
          sp.cash = (sp.cash || 0) + Math.round((pr() * baseRew + 45) * inMult * attrMult(typeName) * specialMult(typeName, sp, arr));
          const g = G.gs.find(a => a.id === sp.guestId); sp.guestId = null;
          if(g){
            adjGuestSat(g, satKey, satAmt);
            mood(g, 1); recordBusGuestCompleted(g); recordVipGuestCompleted(g);
            if(typeof recordWeddingGuestCompleted === 'function') recordWeddingGuestCompleted(g);
            finishGuestSatisfaction(g);
            g.mode = 'leave'; g.navKey = ''; g.wps = [];
          }
        }
      }
    });
  };

  simEastSpot(G.aquapark, 'aquapark', 1.8, 'f', 18);
  simEastSpot(G.garden,   'garden',   1.4, 'k', 16);
  simEastSpot(G.massage,  'massage',  2.0, 'k', 15);
  simEastSpot(G.kids,     'kids',     1.6, 'f', 16);
  simEastSpot(G.bowling,  'bowling',  2.2, 'f', 18);
  simEastSpot(G.congress, 'congress', 2.6, 'k', 14);
  simEastSpot(G.boutique, 'boutique', 1.9, 'f', 15);
  if(!pwrOut) simEastSpot(G.nightclub, 'nightclub', 2.9, 'f', 22);
  simEastSpot(G.rooftop,  'rooftop',  3.2, 'f', 18);
  simEastSpot(G.vipwing,  'vipwing',  4.2, 'k', 25);

  if(!Array.isArray(G.wcStalls)) G.wcStalls = makeWcStalls();
}
