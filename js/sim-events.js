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

function updateHotSpot(dt){
  if(!G || !G.S) return;
  G.simT = (G.simT || 0) + dt;
  if(G.club){ if(G.club.party > 0) G.club.party = Math.max(0, G.club.party - dt); else G.club.e = Math.max(0, G.club.e - dt / 150); }
  if(G.ruleShown !== curWorldId()){
    G.ruleShown = curWorldId();
    const wr = worldRule();
    fx(OFF_ZONE[0], OFF_ZONE[1] - 110, t('🌍 {name}: {description}', { name: t(wr.name), description: t(wr.desc) }));
  }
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

