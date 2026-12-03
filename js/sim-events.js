const FILMS = [
  { id: 'action', icon: '💥', name: 'Akčný film', likes: ['athlete', 'business'] },
  { id: 'comedy', icon: '😂', name: 'Komédia', likes: ['tourist', 'grumpy'] },
  { id: 'cartoon', icon: '🧸', name: 'Animák', likes: ['family'] },
  { id: 'drama', icon: '🎭', name: 'Dráma', likes: ['millionaire', 'business'] }
];
const filmLikes = typ => !!(G && G.film && G.film.likes.includes(typ));

function updateFilm(dt){
  if(!G || !G.S || !hasT('cinema')) return;
  G.filmT = (G.filmT == null ? 0 : G.filmT) - dt;
  if(G.filmT > 0 && G.film) return;
  G.filmT = 150;
  const opts = FILMS.filter(f => !G.film || f.id !== G.film.id);
  G.film = opts[Math.floor(Math.random() * opts.length)];
  const pd = attrPad('cinema');
  if(pd) fx(pd[0], pd[1] - 56, t('🎬 Nový film: {film}', { film: G.film.icon + ' ' + t(G.film.name) }));
}

const SEASONS = [
  { id: 'summer', icon: '☀️', name: 'Leto', types: ['aquapark', 'kids', 'garden'] },
  { id: 'xmas', icon: '🎄', name: 'Vianoce', types: ['skybar', 'rooftop', 'boutique'] },
  { id: 'festival', icon: '🎉', name: 'Festival', types: ['nightclub', 'bowling', 'casino'] },
  { id: 'congress', icon: '💼', name: 'Veľtrh', types: ['congress', 'heli', 'vipwing'] }
];

function updateSeason(dt){
  if(G.season){ G.season.t -= dt; if(G.season.t <= 0) G.season = null; return; }
  G.seasonWait = (G.seasonWait == null ? 90 : G.seasonWait) - dt;
  if(G.seasonWait > 0) return;
  G.seasonWait = 180 + Math.random() * 90;
  const opts = SEASONS.filter(s => s.types.some(t => hasT(t)));
  if(!opts.length) return;
  const fav = opts.find(s => s.id === worldRule().season); if(fav) opts.push(fav);
  const s = opts[Math.floor(Math.random() * opts.length)];
  G.season = { id: s.id, icon: s.icon, name: s.name, types: s.types.slice(), t: 120 };
  fx(OFF_ZONE[0], OFF_ZONE[1] - 90, t('{icon} {name}: ×1,5 tržby pre {count} atrakcie (2 min)', {
    icon: s.icon, name: t(s.name), count: s.types.filter(t => hasT(t)).length
  }));
  snd('boost', OFF_ZONE[0], OFF_ZONE[1]);
}

function specialMult(type, sp, arr){
  if(type === 'aquapark'){
    if(arr.some(o => o !== sp && o.st === 1)){ fx(sp.x, sp.y - 30, t('🌊 Spoločný zjazd ×1,5')); return 1.5; }
    return 1;
  }
  if(type === 'bowling'){
    const now = G.simT || 0, b = G.bowl || (G.bowl = { n: 0, last: -99 });
    b.n = (now - b.last <= 25) ? Math.min(5, b.n + 1) : 1; b.last = now;
    if(b.n >= 2) fx(sp.x, sp.y - 30, t('🎳 Séria ×{count}', { count: b.n }));
    return 1 + 0.12 * (b.n - 1);
  }
  if(type === 'nightclub'){
    const c = G.club || (G.club = { e: 0, party: 0 });
    if(c.party > 0) return 2;
    c.e++;
    if(c.e >= 4){ c.party = 20; c.e = 0; fx(sp.x, sp.y - 34, t('🪩 PARTY! ×2 na 20 s')); spawnSparks(sp.x, sp.y - 10, 16, 'star'); snd('boost', sp.x, sp.y); }
    return 1;
  }
  return 1;
}

/* ===== MECHANIKY SVETOV 1–3 (PR 4) ===== */

/* 1. MESTO: Dopravné špičky a Tématické kongresy */
const CITY_CONGRESSES = [
  { name: 'IT & AI Summit', boost: 'heli', gain: 15 },
  { name: 'Módny týždeň (Fashion Week)', boost: 'boutique', gain: 18 },
  { name: 'Medzinárodné finančné fórum', boost: 'casino', gain: 22 }
];

function updateCityMechanics(dt, ws){
  const env = ws.env || (ws.env = makeDefaultWorldEnv(0));

  /* Dopravná špička */
  if(!env.trafficRush){
    env.rushTimer -= dt;
    if(env.rushTimer <= 0 && curBuilt() >= 2){
      env.trafficRush = true;
      env.rushDuration = 35;
      env.rushTimer = 110;
      fx(580, 1120, t('🏙️ RANNÁ BIZNIS ŠPIČKA! Nával podnikateľov!'));
      snd('alarm');
    }
  }else{
    env.rushDuration -= dt;
    if(Math.random() < 0.45 * dt && G.q.length < 7){
      if(typeof spawnGuestAtEntrance === 'function'){
        spawnGuestAtEntrance(true, false, 0, false);
      }
    }
    if(env.rushDuration <= 0){
      env.trafficRush = false;
      const contactsGained = 4 + Math.floor(Math.random() * 4);
      ws.resource = (ws.resource || 0) + contactsGained;
      fx(580, 890, t('🤝 Biznis špička skončila: +{amount} kontaktov', { amount: contactsGained }));
      snd('cash', 580, 890);
    }
  }

  /* Tematický kongres v sále */
  if(hasT('congress')){
    env.congressTimer = (env.congressTimer || 180) - dt;
    if(env.congressTimer <= 0){
      env.congressTimer = 190;
      const pick = CITY_CONGRESSES[Math.floor(Math.random() * CITY_CONGRESSES.length)];
      env.congressName = pick.name;
      ws.resource = (ws.resource || 0) + pick.gain;
      fx(CONG_ROOM.x + 140, CONG_ROOM.y + 40, t('🏛️ KONGRES: {name}! +{amount} kontaktov', { name: pick.name, amount: pick.gain }));
      snd('boost', CONG_ROOM.x + 140, CONG_ROOM.y + 40);
      burst(CONG_ROOM.x + 140, CONG_ROOM.y + 40);
    }
  }
}

/* 2. PLÁŽ: Príliv/odliv, Beach Party a dážď */
function updateBeachMechanics(dt, ws){
  const env = ws.env || (ws.env = makeDefaultWorldEnv(1));

  /* Cyklus prílivu a odlivu (tide: 0 = odliv, 1 = plný príliv) */
  env.tide = (env.tide || 0) + (env.tideDir || 1) * (env.tideSpeed || 0.05) * dt;
  if(env.tide >= 1){ env.tide = 1; env.tideDir = -1; }
  else if(env.tide <= 0){ env.tide = 0; env.tideDir = 1; }

  /* Zber slnečných bodov počas dňa (ak neprší) */
  if(!env.rain && typeof getNightLevel === 'function' && getNightLevel(nowt() / 1000) < 0.4){
    ws.resource = (ws.resource || 0) + 0.06 * dt;
  }

  /* Počasie: dážď / búrka */
  env.rainTimer = (env.rainTimer || 140) - dt;
  if(env.rainTimer <= 0){
    env.rain = !env.rain;
    env.rainTimer = env.rain ? 40 : 150;
    if(env.rain){
      fx(580, 960, t('🌧️ Letná búrka na pláži! Hostia utekajú do baru.'));
      snd('alarm');
    }else{
      fx(580, 960, t('☀️ Slnko vyšlo! Pláž je opäť plná.'));
      snd('boost', 580, 960);
    }
  }

  /* Večerná Beach Party */
  const chapter = typeof getCurrentChapter === 'function' ? getCurrentChapter() : null;
  const reserve = chapter && !ws.chapterClaimed[chapter.id] ? (chapter.target.resource || 0) : 0;
  if(!env.partyActive && typeof getNightLevel === 'function' && getNightLevel(nowt() / 1000) > 0.6 && (ws.resource || 0) >= 15 + reserve && curBuilt() >= 3){
    if(Math.random() < 0.15 * dt){
      env.partyActive = true;
      env.partyRem = 30;
      ws.resource = Math.max(0, (ws.resource || 0) - 15);
      fx(580, 960, t('🏖️ VEČERNÁ BEACH PARTY! 2x sprepitné!'));
      burst(580, 960); snd('boost', 580, 960);
    }
  }else if(env.partyActive){
    env.partyRem -= dt;
    if(env.partyRem <= 0) env.partyActive = false;
  }
}

/* 3. HORY: Tepelný okruh, mráz a zásobovací vrtuľník */
function updateMountainMechanics(dt, ws){
  const env = ws.env || (ws.env = makeDefaultWorldEnv(2));

  /* Tepelný okruh a spotreba energie na vyhrievanie */
  const heatDrain = (curBuilt() * 0.04 + 0.4) * dt;
  if((ws.resource || 0) > 0){
    ws.resource = Math.max(0, ws.resource - heatDrain * 0.1);
    env.heatLevel = Math.min(100, (env.heatLevel ?? 100) + 5 * dt);
    env.frozenPipes = false;
  }else{
    env.heatLevel = Math.max(0, (env.heatLevel ?? 100) - 6 * dt);
    if(env.heatLevel <= 0 && !env.frozenPipes){
      env.frozenPipes = true;
      fx(WATER_VALVE[0], WATER_VALVE[1] - 40, t('❄️ MRÁZ! Potrubie vody zamrzlo! Doplň energiu.'));
      snd('alarm');
    }
  }

  /* Produkcia energie z geotermálnej elektrárne a termálnych prameňov */
  if(hasT('congress')){
    ws.resource = (ws.resource || 0) + 0.35 * dt;
  }
  if(hasT('sauna')){
    ws.resource = (ws.resource || 0) + 0.15 * dt;
  }

  /* Snehová búrka (Blizzard) */
  if(!env.blizzard){
    env.blizzardTimer = (env.blizzardTimer || 160) - dt;
    if(env.blizzardTimer <= 0 && curBuilt() >= 2){
      env.blizzard = true;
      env.blizzardDuration = 35;
      env.blizzardTimer = 170;
      fx(580, 960, t('🏔️ SNEHOVÁ KALAMITA! Cesta k hotelu je odrezaná.'));
      snd('alarm');
    }
  }else{
    env.blizzardDuration -= dt;
    if(env.blizzardDuration <= 0){
      env.blizzard = false;
      fx(580, 960, t('☀️ Kalamita ustúpila, cesty sú opäť prejazdné.'));
    }
  }
}

function updateWorldMechanics(dt){
  if(!G || !G.S) return;
  const wId = curWorldId(), ws = getWorldState();
  if(wId === 0) updateCityMechanics(dt, ws);
  else if(wId === 1) updateBeachMechanics(dt, ws);
  else if(wId === 2) updateMountainMechanics(dt, ws);
  if(wId >= 3){
    // Resource generation follows the world's activities, not its pay multiplier.
    const activity = wId === 3 ? (hasT('vipwing') || hasT('casino'))
      : wId === 4 ? (hasT('cinema') || hasT('gym')) : (hasT('garden') || hasT('kids'));
    if(activity) ws.resource = Math.min(1e6, (ws.resource || 0) + dt * (wId === 3 ? 0.12 : 0.15));
  }
  if(ws.env.weatherOverride) setWorldWeather(ws.env.weatherOverride);
  if(wId === 1 && Number.isFinite(ws.env.tideLocked)) ws.env.tide = ws.env.tideLocked;
}

function setWorldWeather(mode){
  if(!G || !['clear', 'rain', 'snow'].includes(mode)) return false;
  const env = getWorldState().env;
  env.weatherOverride = mode;
  if(curWorldId() === 1) env.rain = mode === 'rain';
  if(curWorldId() === 2){ env.blizzard = mode === 'snow'; env.blizzardDuration = mode === 'snow' ? 60 : 0; }
  ensureDynEvents().weather = mode === 'clear' ? 0 : 60;
  return true;
}

function updateHotSpot(dt){
  if(!G || !G.S) return;
  G.simT = (G.simT || 0) + dt;
  if(G.club){ if(G.club.party > 0) G.club.party = Math.max(0, G.club.party - dt); else G.club.e = Math.max(0, G.club.e - dt / 150); }
  if(G.ruleShown !== curWorldId()){
    G.ruleShown = curWorldId();
    const wr = worldRule();
    fx(OFF_ZONE[0], OFF_ZONE[1] - 110, t('🌍 {name}: {description}', { name: t(wr.name), description: t(wr.desc) }));
  }
  updateWorldMechanics(dt);
  updateSeason(dt);
  updateFilm(dt);
  if(G.hot){
    G.hot.t -= dt;
    if(G.hot.t <= 0 || !hasT(G.hot.type)) G.hot = null;
    return;
  }
  G.hotWait = (G.hotWait == null ? 120 : G.hotWait) - dt;
  if(G.hotWait > 0) return;
  G.hotWait = 150 + Math.random() * 90;
  const opts = ATTR_TYPES.filter(t => hasT(t));
  if(!opts.length) return;
  const typeKey = opts[Math.floor(Math.random() * opts.length)], b = attrBuild(typeKey), pd = attrPad(typeKey);
  G.hot = { type: typeKey, t: 60 };
  if(pd) fx(pd[0], pd[1] - 44, t('🔥 HORÚCA ATRAKCIA ×2'));
  fx(OFF_ZONE[0], OFF_ZONE[1] - 60, t('🔥 {name} ×2 tržby (60 s)', { name: t(b ? b[0] : typeKey) }));
  snd('cash', OFF_ZONE[0], OFF_ZONE[1]);
}