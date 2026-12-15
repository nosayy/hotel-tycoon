const NAV_NODES = [
  /* 0 - 44: Pôvodný uzlový graf hlavnej budovy */
  [580, 1205], [580, 1095], [580, 965], [690, 965], [690, 845],
  [580, 845],  [580, 640],  [715, 640], [985, 640], [445, 640],
  [175, 640],  [445, 415],  [175, 415], [715, 415], [985, 415],
  [246, 715],  [246, 865],  [246, 955], [355, 955], [246, 1050],
  [485, 1050], [690, 1045], [785, 1055],[785, 855], [875, 895],
  [1045, 895], [960, 775],  [325, 200], [835, 200], [580, 415],
  [485, 955],  [310, 415],  [310, 200], [580, 200], [850, 415],
  [850, 200],  [1125, 415], [1125, 640],[1125, 320],[1125, 545],
  [1125, 775], [1125, 1015],[485, 845], [655, 1058],[785, 1058],

  /* 45 - 60: Uzly Východného krídla s bezpečnou obchádzkou Heliportu */
  [1125, 200],  /* 45: Spojovací koridor severovýchod */
  [1445, 165],  /* 46: Vstup Aquapark */
  [1445, 360],  /* 47: Vstup Masáže */
  [1445, 575],  /* 48: Vstup Detský klub */
  [1445, 790],  /* 49: Vstup Bowling */
  [1445, 1015], /* 50: Vstup Kongresová sála */
  [1850, 140],  /* 51: Vstup Kaderníctvo & Suveníry */
  [1850, 360],  /* 52: Vstup Nočný klub */
  [1850, 575],  /* 53: Vstup Strešná reštaurácia */
  [1850, 790],  /* 54: Chodba Východ */
  [1850, 910],  /* 55: Vstup VIP apartmány */
  [1445, 1122], /* 56: Bezpečná chodba pod Heliportom */
  [1660, 1205], /* 57: Stred VIP Parkoviska */
  [1850, 1205], /* 58: Cesta k parkovisku východ */
  [1230, 200],  /* 59: Zimná záhrada */
  [1445, 640],  /* 60: Stredová spojovacia chodba do Východného krídla */
  [1445, 246], [1850, 246], [1445, 467], [1850, 467], [1445, 682], [1850, 682], [1445, 897], [1850, 897], /* 61 - 68: Chodby v medzerách medzi miestnosťami */
  [1660, 1131] /* 69: Chodba nad južnou stenou pri Kongresovej sále (pred stenou y=1148) */
];

const NAV_EDGES = [
  /* Pôvodné hrany (0 - 44) */
  [0,1],[1,2],[1,20],[20,19],[19,17],[17,16],[16,15],[17,18],[18,2],[18,30],[30,2],[30,20],
  [2,3],[3,4],[4,5],[5,6],[4,6],[30,42],[42,5],[42,6],
  [1,21],[21,3],[21,22],[22,44],[1,43],[43,44],
  [4,23],[23,7],[7,6],[6,9],[9,10],[7,8],
  [6,29],[12,31],[31,11],[11,29],[29,13],[13,34],[34,14],
  [31,32],[32,27],[29,33],[33,27],[33,28],[34,35],[35,28],[27,28],
  [14,36],[8,37],[38,36],[36,39],[39,37],[37,40],[40,41],
  [23,24],[24,25],[24,26],[25,26],

  /* Bezpečné prepojenia Východného krídla (obchádzajú stenu Heliportu) */
  [35,45],[45,59],[59,46],[45,38],[38,47],[39,48],
  [37,60],[60,48],[60,49],               /* Hlavný stredový prechod popri Sky Bare */
  [26,40],[56,50],[56,69],[0,57],[57,58],/* Chodba nad stenou k Sále + vonkajšia cesta k parkovisku (hrana 56-57 viedla cez stenu) */
  [46,47],[47,48],[48,49],[49,50],
  [46,61],[61,62],[62,51],[62,52],[47,63],[63,64],[64,52],[64,53],[48,65],[65,66],[66,53],[66,54],[49,67],[67,68],[68,54],[68,55],[61,47],[63,48],[65,49],[67,50],
  [51,52],[52,53],[53,54],[54,55]
];

const NAV_ADJ = NAV_NODES.map(() => []);
NAV_EDGES.forEach(([a, b]) => { NAV_ADJ[a].push(b); NAV_ADJ[b].push(a); });

function nearestNavNode(px, py){
  let best = 0, bestD = Infinity;
  for(let i = 0; i < NAV_NODES.length; i++){
    const d = Math.hypot(px - NAV_NODES[i][0], py - NAV_NODES[i][1]);
    if(d < bestD){ bestD = d; best = i; }
  }
  return best;
}

const PATH_CACHE = new Map();
function clearNavCache(){
  PATH_CACHE.clear();
  cachedObs = null;
  cachedObsSig = '';
}

function findCorridorPath(sx, sy, tx, ty){
  const start = nearestNavNode(sx, sy), goal = nearestNavNode(tx, ty);
  if(start === goal) return [NAV_NODES[goal]];
  const cKey = (start << 8) | goal;
  if(PATH_CACHE.has(cKey)) return PATH_CACHE.get(cKey);
  const prev = new Int16Array(NAV_NODES.length).fill(-1), vis = new Uint8Array(NAV_NODES.length), q = [start];
  vis[start] = 1;
  let head = 0;
  while(head < q.length){
    const u = q[head++];
    if(u === goal) break;
    const adj = NAV_ADJ[u];
    for(let i = 0; i < adj.length; i++){
      const v = adj[i];
      if(!vis[v]){ vis[v] = 1; prev[v] = u; q.push(v); }
    }
  }
  if(!vis[goal]) {
    PATH_CACHE.set(cKey, []);
    return [];
  }
  const path = [];
  for(let cur = goal; cur !== -1; cur = prev[cur]){
    path.push(NAV_NODES[cur]);
    if(cur === start) break;
  }
  path.reverse();
  PATH_CACHE.set(cKey, path);
  return path;
}

function getZoneExitPoints(zone){
  if(!zone) return [];
  if(/^r\d+$/.test(zone)){
    const r = +zone.slice(1), door = ROOM_DOOR(r), entry = ROOM_ENTRY(r);
    return [{ x: door[0], y: door[1] }, { x: entry[0], y: entry[1], clearZone: true }];
  }
  if(zone.startsWith('sh')) return [{ x: 355, y: 827 }, { x: 355, y: 955, clearZone: true }];
  if(zone.startsWith('gm')) return [{ x: 355, y: 978 }, { x: 355, y: 955, clearZone: true }];
  if(zone === 'pool') return [{ x: 325, y: 200, clearZone: true }];
  if(zone === 'sauna') return [{ x: 835, y: 200, clearZone: true }];
  if(zone === 'cinema') return [{ x: 1145, y: 320 }, { x: 1125, y: 320, clearZone: true }];
  if(zone === 'casino') return [{ x: 1145, y: 545 }, { x: 1125, y: 545, clearZone: true }];
  if(zone === 'skybar') return [{ x: 1145, y: 775 }, { x: 1125, y: 775, clearZone: true }];
  if(zone === 'heli') return [{ x: 1145, y: 1015 }, { x: 1125, y: 1015, clearZone: true }];
  if(zone.startsWith('rest_t') || zone === 'rest_k') return [{ x: 815, y: 855 }, { x: 785, y: 855, clearZone: true }];
  if(zone === 'deskback') return [{ x: 690, y: 845, clearZone: true }];
  if(zone === 'recyc') return [{ x: 815, y: 1055 }, { x: 785, y: 1055, clearZone: true }];
  if(zone === 'wc') return [{ x: 217, y: 865 }, { x: 246, y: 865, clearZone: true }];
  if(zone === 'sup') return [{ x: 217, y: 715 }, { x: 246, y: 715, clearZone: true }];
  if(zone === 'laun') return [{ x: 217, y: 1050 }, { x: 246, y: 1050, clearZone: true }];

  /* Exity pre Východné krídlo */
  if(zone === 'aquapark') return [{ x: 1490, y: 165 }, { x: 1445, y: 165, clearZone: true }];
  if(zone === 'massage')  return [{ x: 1490, y: 360 }, { x: 1445, y: 360, clearZone: true }];
  if(zone === 'kids')     return [{ x: 1490, y: 575 }, { x: 1445, y: 575, clearZone: true }];
  if(zone === 'bowling')  return [{ x: 1490, y: 790 }, { x: 1445, y: 790, clearZone: true }];
  if(zone === 'congress') return [{ x: 1490, y: 1015 }, { x: 1445, y: 1015, clearZone: true }];
  if(zone === 'boutique') return [{ x: 1895, y: 140 }, { x: 1850, y: 140, clearZone: true }];
  if(zone === 'nightclub')return [{ x: 1895, y: 360 }, { x: 1850, y: 360, clearZone: true }];
  if(zone === 'rooftop')  return [{ x: 1895, y: 575 }, { x: 1850, y: 575, clearZone: true }];
  if(zone === 'vipwing')  return [{ x: 1895, y: 910 }, { x: 1850, y: 910, clearZone: true }];
  if(zone === 'parking')  return [{ x: 1660, y: 1205, clearZone: true }];
  if(zone === 'garden')   return [{ x: 1230, y: 200, clearZone: true }];
  return [];
}

function detectEntityZone(px, py){
  if(px > SUP_ROOM.x && px < SUP_ROOM.x + SUP_ROOM.w && py > SUP_ROOM.y && py < SUP_ROOM.y + SUP_ROOM.h) return 'sup';
  if(px > WC_ROOM.x && px < WC_ROOM.x + WC_ROOM.w && py > WC_ROOM.y && py < WC_ROOM.y + WC_ROOM.h) return 'wc';
  if(px > LAUN_ROOM.x && px < LAUN_ROOM.x + LAUN_ROOM.w && py > LAUN_ROOM.y && py < LAUN_ROOM.y + LAUN_ROOM.h) return 'laun';
  if(px > RECYC_ROOM.x && px < RECYC_ROOM.x + RECYC_ROOM.w && py > RECYC_ROOM.y && py < RECYC_ROOM.y + RECYC_ROOM.h) return 'recyc';
  if(hasT('shw') && px > SHW_ROOM.x && px < SHW_ROOM.x + SHW_ROOM.w && py > SHW_ROOM.y && py < SHW_ROOM.y + SHW_ROOM.h) return 'sh0';
  if(hasT('gym') && px > GYM_ROOM.x && px < GYM_ROOM.x + GYM_ROOM.w && py > GYM_ROOM.y && py < GYM_ROOM.y + GYM_ROOM.h) return 'gm0';
  if(hasT('rest') && px > REST_ROOM.x && px < REST_ROOM.x + REST_ROOM.w && py > REST_ROOM.y && py < REST_ROOM.y + REST_ROOM.h) return 'rest_k';
  if(hasT('cinema') && px > CINEMA_ROOM.x && px < CINEMA_ROOM.x + CINEMA_ROOM.w && py > CINEMA_ROOM.y && py < CINEMA_ROOM.y + CINEMA_ROOM.h) return 'cinema';
  if(hasT('casino') && px > CASINO_ROOM.x && px < CASINO_ROOM.x + CASINO_ROOM.w && py > CASINO_ROOM.y && py < CASINO_ROOM.y + CASINO_ROOM.h) return 'casino';
  if(hasT('skybar') && px > SKYBAR_ROOM.x && px < SKYBAR_ROOM.x + SKYBAR_ROOM.w && py > SKYBAR_ROOM.y && py < SKYBAR_ROOM.y + SKYBAR_ROOM.h) return 'skybar';
  if(hasT('heli') && px > HELI_ROOM.x && px < HELI_ROOM.x + HELI_ROOM.w && py > HELI_ROOM.y && py < HELI_ROOM.y + HELI_ROOM.h) return 'heli';

  /* Východné krídlo */
  if(hasT('parking') && px > PARK_ZONE.x && px < PARK_ZONE.x + PARK_ZONE.w && py > PARK_ZONE.y && py < PARK_ZONE.y + PARK_ZONE.h) return 'parking';
  if(hasT('garden') && px > GARDEN_ROOM.x && px < GARDEN_ROOM.x + GARDEN_ROOM.w && py > GARDEN_ROOM.y && py < GARDEN_ROOM.y + GARDEN_ROOM.h) return 'garden';
  if(hasT('aquapark') && px > AQUA_ROOM.x && px < AQUA_ROOM.x + AQUA_ROOM.w && py > AQUA_ROOM.y && py < AQUA_ROOM.y + AQUA_ROOM.h) return 'aquapark';
  if(hasT('massage') && px > MASSAGE_ROOM.x && px < MASSAGE_ROOM.x + MASSAGE_ROOM.w && py > MASSAGE_ROOM.y && py < MASSAGE_ROOM.y + MASSAGE_ROOM.h) return 'massage';
  if(hasT('kids') && px > KIDS_ROOM.x && px < KIDS_ROOM.x + KIDS_ROOM.w && py > KIDS_ROOM.y && py < KIDS_ROOM.y + KIDS_ROOM.h) return 'kids';
  if(hasT('bowling') && px > BOWL_ROOM.x && px < BOWL_ROOM.x + BOWL_ROOM.w && py > BOWL_ROOM.y && py < BOWL_ROOM.y + BOWL_ROOM.h) return 'bowling';
  if(hasT('congress') && px > CONG_ROOM.x && px < CONG_ROOM.x + CONG_ROOM.w && py > CONG_ROOM.y && py < CONG_ROOM.y + CONG_ROOM.h) return 'congress';
  if(hasT('boutique') && px > BOUTIQUE_ROOM.x && px < BOUTIQUE_ROOM.x + BOUTIQUE_ROOM.w && py > BOUTIQUE_ROOM.y && py < BOUTIQUE_ROOM.y + BOUTIQUE_ROOM.h) return 'boutique';
  if(hasT('nightclub') && px > CLUB_ROOM.x && px < CLUB_ROOM.x + CLUB_ROOM.w && py > CLUB_ROOM.y && py < CLUB_ROOM.y + CLUB_ROOM.h) return 'nightclub';
  if(hasT('rooftop') && px > ROOF_ROOM.x && px < ROOF_ROOM.x + ROOF_ROOM.w && py > ROOF_ROOM.y && py < ROOF_ROOM.y + ROOF_ROOM.h) return 'rooftop';
  if(hasT('vipwing') && px > VIPW_ROOM.x && px < VIPW_ROOM.x + VIPW_ROOM.w && py > VIPW_ROOM.y && py < VIPW_ROOM.y + VIPW_ROOM.h) return 'vipwing';

  const w = getRoomW();
  const h = getRoomH();
  for(let r = 0; r < nrooms(); r++){
    const [rx, ry] = getRoomPos(r);
    if(Math.abs(px - rx) < w / 2 && Math.abs(py - ry) < h / 2) return 'r' + r;
  }
  return '';
}

function isSameZoneGroup(z1, z2){
  if(!z1 || !z2) return z1 === z2;
  if(z1 === z2) return true;
  if(z1.startsWith('sh') && z2.startsWith('sh')) return true;
  if(z1.startsWith('gm') && z2.startsWith('gm')) return true;
  if(z1.startsWith('rest_') && z2.startsWith('rest_')) return true;
  return false;
}

function buildEntityPath(entity, dest){
  const wps = [];
  let startX = entity.x, startY = entity.y;
  const actualZone = detectEntityZone(startX, startY) || entity.inZone || '';
  entity.inZone = actualZone;
  if(actualZone && !isSameZoneGroup(actualZone, dest.zone)){
    const exits = getZoneExitPoints(actualZone);
    exits.forEach(pt => wps.push(pt));
    if(exits.length){ startX = exits[exits.length - 1].x; startY = exits[exits.length - 1].y; }
  }
  if(!actualZone || !isSameZoneGroup(actualZone, dest.zone)){
    const entryX = dest.entry[0], entryY = dest.entry[1];
    const corridorPath = findCorridorPath(startX, startY, entryX, entryY);
    if(!corridorPath.length) return [];
    corridorPath.forEach(pt => {
      if(!wps.length || Math.hypot(pt[0] - wps[wps.length - 1].x, pt[1] - wps[wps.length - 1].y) > 8){
        wps.push({ x: pt[0], y: pt[1] });
      }
    });
    if(!wps.length || Math.hypot(entryX - wps[wps.length - 1].x, entryY - wps[wps.length - 1].y) > 6){
      wps.push({ x: entryX, y: entryY });
    }
    if(dest.door) wps.push({ x: dest.door[0], y: dest.door[1], setZone: dest.zone || '' });
    wps.push({ x: dest.target[0], y: dest.target[1], setZone: dest.zone || '' });
  }else{
    wps.push({ x: dest.target[0], y: dest.target[1], setZone: dest.zone || '' });
  }
  return wps;
}

function setNavTarget(entity, key, dest){
  if(entity.navKey === key && entity.wps && entity.wps.length > 0) return;
  if(entity.navKey === key && (!entity.wps || entity.wps.length === 0)){
    if(Math.hypot(entity.x - dest.target[0], entity.y - dest.target[1]) <= 6){
      entity.navBlocked = false;
      return;
    }
  }
  entity.navKey = key;
  entity.wps = buildEntityPath(entity, dest);
  entity.navBlocked = entity.wps.length === 0 &&
    Math.hypot(entity.x - dest.target[0], entity.y - dest.target[1]) > 6;
}

function followWaypoints(entity, speed, dt){
  if(entity.navBlocked) return true;
  if(!entity.wps || !entity.wps.length) return false;
  let moved = false, rem = speed * dt, maxIter = 20;
  while(entity.wps.length && rem > 0 && maxIter-- > 0){
    const wp = entity.wps[0], dx = wp.x - entity.x, dy = wp.y - entity.y, d = Math.hypot(dx, dy);
    if(d <= rem || d < 3.5){
      entity.x = wp.x; entity.y = wp.y;
      if(wp.clearZone) entity.inZone = '';
      if(wp.setZone !== undefined) entity.inZone = wp.setZone;
      entity.wps.shift();
      rem = Math.max(0, rem - Math.max(d, 0.1));
      moved = true;
    }else{
      entity.x += (dx / d) * rem;
      entity.y += (dy / d) * rem;
      rem = 0;
      moved = true;
    }
  }
  return moved;
}

let cachedObs = null, cachedObsSig = '';
function addRoomWalls(o, rx, ry, rw, rh, doorSide, doorPos, doorWidth = 54){
  const t = 12, hd = doorWidth / 2;
  if(doorSide !== 'top') o.push([rx, ry, rw, t]);
  else {
    if(doorPos - hd > rx) o.push([rx, ry, (doorPos - hd) - rx, t]);
    if(rx + rw > doorPos + hd) o.push([doorPos + hd, ry, (rx + rw) - (doorPos + hd), t]);
  }
  if(doorSide !== 'bottom') o.push([rx, ry + rh - t, rw, t]);
  else {
    if(doorPos - hd > rx) o.push([rx, ry + rh - t, (doorPos - hd) - rx, t]);
    if(rx + rw > doorPos + hd) o.push([doorPos + hd, ry + rh - t, (rx + rw) - (doorPos + hd), t]);
  }
  if(doorSide !== 'left') o.push([rx, ry, t, rh]);
  else {
    if(doorPos - hd > ry) o.push([rx, ry, t, (doorPos - hd) - ry]);
    if(ry + rh > doorPos + hd) o.push([rx, doorPos + hd, t, (ry + rh) - (doorPos + hd)]);
  }
  if(doorSide !== 'right') o.push([rx + rw - t, ry, t, rh]);
  else {
    if(doorPos - hd > ry) o.push([rx + rw - t, ry, t, (doorPos - hd) - ry]);
    if(ry + rh > doorPos + hd) o.push([rx + rw - t, doorPos + hd, t, (ry + rh) - (doorPos + hd)]);
  }
}

function obs(){
  const sig = `${curWorldId()}_${curBuilt()}`;
  if(cachedObs && cachedObsSig === sig) return cachedObs;
  cachedObsSig = sig;
  const o = [
    [515, 865, 130, 34],
    [680, 1068, 90, 34],
    [20, 1148, 505, 22], [635, 1148, WORLD_W - 655, 22]
  ];
  addRoomWalls(o, SUP_ROOM.x, SUP_ROOM.y, SUP_ROOM.w, SUP_ROOM.h, 'right', SUP_ROOM.doorY, 54);
  o.push([56, 675, 44, 80]);

  addRoomWalls(o, WC_ROOM.x, WC_ROOM.y, WC_ROOM.w, WC_ROOM.h, 'right', WC_ROOM.doorY, 54);
  o.push([54, 860, 62, 10]);

  addRoomWalls(o, LAUN_ROOM.x, LAUN_ROOM.y, LAUN_ROOM.w, LAUN_ROOM.h, 'right', LAUN_ROOM.doorY, 54);
  o.push([58, 985, 58, 42], [58, 1065, 58, 42]);

  addRoomWalls(o, RECYC_ROOM.x, RECYC_ROOM.y, RECYC_ROOM.w, RECYC_ROOM.h, 'left', RECYC_ROOM.doorY, 56);
  o.push([990, 1015, 70, 56]);

  if(hasT('shw')){
    addRoomWalls(o, SHW_ROOM.x, SHW_ROOM.y, SHW_ROOM.w, SHW_ROOM.h, 'bottom', SHW_ROOM.doorX, 56);
    o.push([324, 694, 6, 75], [384, 694, 6, 75]);
  }
  if(hasT('gym')){
    addRoomWalls(o, GYM_ROOM.x, GYM_ROOM.y, GYM_ROOM.w, GYM_ROOM.h, 'top', GYM_ROOM.doorX, 56);
    o.push([282, 1020, 44, 34], [382, 1020, 44, 34]);
  }
  if(hasT('rest')){
    addRoomWalls(o, REST_ROOM.x, REST_ROOM.y, REST_ROOM.w, REST_ROOM.h, 'left', REST_ROOM.doorY, 58);
    o.push([895, 705, 130, 34]);
    o.push([850, 828, 50, 32], [935, 828, 50, 32], [1020, 828, 50, 32]);
  }
  if(hasT('pool')) o.push([145, 55, 360, 110]);
  if(hasT('sauna')) o.push([655, 55, 360, 110]);

  if(hasT('cinema')){
    addRoomWalls(o, CINEMA_ROOM.x, CINEMA_ROOM.y, CINEMA_ROOM.w, CINEMA_ROOM.h, 'left', CINEMA_ROOM.doorY, 56);
    o.push([1185, 234, 190, 22], [1213, 295, 44, 24], [1303, 295, 44, 24]);
  }
  if(hasT('casino')){
    addRoomWalls(o, CASINO_ROOM.x, CASINO_ROOM.y, CASINO_ROOM.w, CASINO_ROOM.h, 'left', CASINO_ROOM.doorY, 56);
    o.push([1213, 503, 44, 34], [1303, 503, 44, 34]);
  }
  if(hasT('skybar')){
    addRoomWalls(o, SKYBAR_ROOM.x, SKYBAR_ROOM.y, SKYBAR_ROOM.w, SKYBAR_ROOM.h, 'left', SKYBAR_ROOM.doorY, 58);
    o.push([1205, 688, 150, 34], [1215, 748, 40, 26], [1305, 748, 40, 26]);
  }
  if(hasT('heli')){
    addRoomWalls(o, HELI_ROOM.x, HELI_ROOM.y, HELI_ROOM.w, HELI_ROOM.h, 'left', HELI_ROOM.doorY, 62);
    o.push([1360, 930, 36, 36]);
  }

  /* Stenové prekážky nových stavieb Východného krídla */
  if(hasT('aquapark')) addRoomWalls(o, AQUA_ROOM.x, AQUA_ROOM.y, AQUA_ROOM.w, AQUA_ROOM.h, 'left', AQUA_ROOM.doorY, 56);
  if(hasT('massage')) addRoomWalls(o, MASSAGE_ROOM.x, MASSAGE_ROOM.y, MASSAGE_ROOM.w, MASSAGE_ROOM.h, 'left', MASSAGE_ROOM.doorY, 56);
  if(hasT('kids')) addRoomWalls(o, KIDS_ROOM.x, KIDS_ROOM.y, KIDS_ROOM.w, KIDS_ROOM.h, 'left', KIDS_ROOM.doorY, 56);
  if(hasT('bowling')) addRoomWalls(o, BOWL_ROOM.x, BOWL_ROOM.y, BOWL_ROOM.w, BOWL_ROOM.h, 'left', BOWL_ROOM.doorY, 56);
  if(hasT('congress')) addRoomWalls(o, CONG_ROOM.x, CONG_ROOM.y, CONG_ROOM.w, CONG_ROOM.h, 'left', CONG_ROOM.doorY, 58);
  if(hasT('boutique')) addRoomWalls(o, BOUTIQUE_ROOM.x, BOUTIQUE_ROOM.y, BOUTIQUE_ROOM.w, BOUTIQUE_ROOM.h, 'left', BOUTIQUE_ROOM.doorY, 56);
  if(hasT('nightclub')) addRoomWalls(o, CLUB_ROOM.x, CLUB_ROOM.y, CLUB_ROOM.w, CLUB_ROOM.h, 'left', CLUB_ROOM.doorY, 56);
  if(hasT('rooftop')) addRoomWalls(o, ROOF_ROOM.x, ROOF_ROOM.y, ROOF_ROOM.w, ROOF_ROOM.h, 'left', ROOF_ROOM.doorY, 56);
  if(hasT('vipwing')) addRoomWalls(o, VIPW_ROOM.x, VIPW_ROOM.y, VIPW_ROOM.w, VIPW_ROOM.h, 'left', VIPW_ROOM.doorY, 62);

  const rw = getRoomW(), rh = getRoomH(), hw = rw / 2, hh = rh / 2;
  for(let r = 0; r < nrooms(); r++){
    const [rx, ry] = getRoomPos(r);
    addRoomWalls(o, rx - hw, ry - hh, rw, rh, 'bottom', rx, 56);
    o.push([rx + 28, ry - hh + 12, 10, 56]);
    o.push([rx - 78, ry - 46, 64, 68]);
  }
  cachedObs = o;
  return o;
}

function isFreePoint(px, py, OB, r = 10){
  if(px < 26 + r || px > WORLD_W - 26 - r || py < 30 + r || py > WORLD_H - 18 - r) return false;
  for(let i = 0; i < OB.length; i++){
    const [a, b, w, h] = OB[i];
    const cx = cl(px, a, a + w), cy = cl(py, b, b + h);
    if(Math.hypot(px - cx, py - cy) < r + 1) return false;
  }
  return true;
}

function findNearestFree(px, py, OB, r = 10){
  if(isFreePoint(px, py, OB, r)) return [px, py];
  for(let rad = 12; rad <= 220; rad += 12){
    for(let a = 0; a < Math.PI * 2; a += Math.PI / 8){
      const nx = cl(px + Math.cos(a) * rad, 30 + r, WORLD_W - 30 - r);
      const ny = cl(py + Math.sin(a) * rad, 36 + r, WORLD_H - 22 - r);
      if(isFreePoint(nx, ny, OB, r)) return [nx, ny];
    }
  }
  return [580, 1020];
}

function col(e, OB, r = 9){
  for(let k = 0; k < 2; k++){
    for(let i = 0; i < OB.length; i++){
      const [a, b, w, h] = OB[i];
      const cx = cl(e.x, a, a + w), cy = cl(e.y, b, b + h);
      const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy);
      if(d < r){
        if(d > .01){ e.x = cx + dx / d * r; e.y = cy + dy / d * r; }
        else{
          const topD = Math.abs(e.y - b), botD = Math.abs(e.y - (b + h)), leftD = Math.abs(e.x - a), rightD = Math.abs(e.x - (a + w));
          const m = Math.min(topD, botD, leftD, rightD);
          if(m === topD) e.y = b - r; else if(m === botD) e.y = b + h + r; else if(m === leftD) e.x = a - r; else e.x = a + w + r;
        }
      }
    }
  }
  e.x = cl(e.x, 26 + r, WORLD_W - 26 - r);
  e.y = cl(e.y, 30 + r, WORLD_H - 18 - r);
}