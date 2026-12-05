/* ===== Fáza 4: deň/noc, efekty, častice, prostredia svetov 1–3 ===== */
const LAMP_SPOTS = [[280,415],[580,415],[880,415],[1125,415],[280,640],[580,640],[880,640],[1125,640],[450,955],[710,955],[1445,415],[1445,640],[1850,415],[1850,640]];
const DAY_CYCLE_SEC = 300;
const CONFETTI_COLS = ['#ff4d6d', '#ffd23f', '#4ade80', '#38bdf8', '#c084fc', '#ff9f43'];
let glowSprite = null;
let heatmapEnabled = false, postcardExporting = false, lastJuiceBuild = -1;
let vehicleVisualAudit = [];
let lastWalkDustAt = 0;
const juiceBursts = [];
const WORLD_VEHICLES = [
  ['🚕','TAXI'],['⛵','YACHT'],['🛷','SNOW'],['🐎','ROYAL'],['🛸','HOVER'],['🚙','SAFARI']
];
const REDUCED_MOTION = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function downloadPostcard(){
  if(!cv||typeof cv.toDataURL!=='function'||postcardExporting)return false;
  try{
    postcardExporting=true;
    document.body.classList.add('photo-mode');
    draw(0);
    const link=document.createElement('a');
    link.download=`hotel-tycoon-${APP_VERSION}-${curWorldId()+1}.png`;
    link.href=cv.toDataURL('image/png');
    link.click();
    document.body.classList.remove('photo-mode');
    postcardExporting=false;
    return true;
  }catch(_){
    postcardExporting=false;
    document.body.classList.remove('photo-mode');
    if(typeof fx==='function'&&G)fx(camX,camY-72,t('Pohľadnicu sa nepodarilo uložiť'));
    return false;
  }
}

function detectBuildingJuice(dt,worldId){
  if(!G||!G.S)return;
  const state=getWorldState();
  const built=curBuilt(),signature=`${worldId}:${built}:${JSON.stringify({rl:state.rl||[],al:state.al||{}})}`;
  if(lastJuiceBuild<0){lastJuiceBuild=signature;return;}
  if(signature!==lastJuiceBuild&&String(lastJuiceBuild).split(':')[0]===String(worldId)){
    if(built>Number(String(lastJuiceBuild).split(':')[1]||0)){
      const b=bl()[Math.max(0,built-1)];
      if(b){
        juiceBursts.push({x:b[3],y:b[4],w:b[5],h:b[6],t:0,life:REDUCED_MOTION?.25:.8,scale:0.65});
        if(!REDUCED_MOTION)spawnSparks(b[3],b[4]-10,10,'star');
      }
    }else if(built===Number(String(lastJuiceBuild).split(':')[1]||0)){
      const previous=JSON.parse(String(lastJuiceBuild).split(':').slice(2).join(':'));
      const room=(state.rl||[]).findIndex((level,index)=>level!==(previous.rl||[])[index]);
      const attraction=Object.keys(state.al||{}).find(kind=>state.al[kind]!==(previous.al||{})[kind]);
      const building=done().find(b=>room>=0?b[2]==='r'&&b[7]===room:b[2]===attraction);
      if(building){
        juiceBursts.push({x:building[3],y:building[4],w:building[5],h:building[6],t:0,life:REDUCED_MOTION?.2:.55,scale:.35});
        if(!REDUCED_MOTION)spawnSparks(building[3],building[4]-8,8,'star');
      }
    }
    lastJuiceBuild=signature;
  }
  lastJuiceBuild=signature;
  juiceBursts.forEach(b=>{b.t+=Math.max(0,dt);b.scale+=(1-b.scale)*Math.min(1,dt*12);});
  while(juiceBursts.length&&juiceBursts[0].t>=juiceBursts[0].life)juiceBursts.shift();
}

function drawBuildingDetails(now){
  const state=getWorldState();
  done().forEach((building,index)=>{
    const [name,,kind,bx,by,bw,bh,roomIndex]=building;
    const shadowAngle=(now/DAY_CYCLE_SEC)*Math.PI*2;
    const shadowX=Math.cos(shadowAngle)*13,shadowY=7+Math.sin(shadowAngle)*3;
    x.fillStyle='rgba(15,23,42,.13)';x.beginPath();
    x.moveTo(bx-bw/2,by+bh/2);x.lineTo(bx+bw/2,by+bh/2);
    x.lineTo(bx+bw/2+shadowX,by+bh/2+shadowY);x.lineTo(bx-bw/2+shadowX,by+bh/2+shadowY);x.fill();
    const level=kind==='r'?cl(Number(state.rl[roomIndex]||1),1,3):cl(Number(state.al[kind]||1),1,3);
    const pulse=REDUCED_MOTION?1:1+Math.sin(now*2+index)*.008;
    x.save();x.translate(bx,by);x.scale(pulse,1);x.translate(-bx,-by);
    if(level>=2){
      x.fillStyle='#fef3c7';x.fillRect(bx-bw*.28,by-bh*.37,Math.max(18,bw*.56),4);
      x.fillStyle='#92400e';x.fillRect(bx-bw*.3,by-bh*.34,Math.max(20,bw*.6),5);
      x.fillStyle='rgba(14,165,233,.8)';x.fillRect(bx-bw*.42,by+bh*.12,Math.max(14,bw*.84),5);
    }
    if(level>=3){
      x.fillStyle=curWorldId()===3?'#ef4444':'#fde047';
      x.fillRect(bx-bw*.34,by+bh*.27,Math.max(18,bw*.68),5);
      x.fillStyle=curWorldId()===4?'#22d3ee':'#f8fafc';
      x.fillRect(bx+ bw*.34,by-bh*.42,4,Math.max(16,bh*.34));
      x.beginPath();x.moveTo(bx+bw*.34,by-bh*.42);x.lineTo(bx+bw*.49,by-bh*.36);x.lineTo(bx+bw*.34,by-bh*.3);x.fill();
    }
    x.restore();
  });
}

function drawHeatmap(){
  if(!heatmapEnabled||!G||!G.S||postcardExporting)return;
  done().forEach((building,index)=>{
    const [name,,kind,bx,by,bw,bh,roomIndex]=building;
    const collection=kind==='rest'?'tables':kind==='shw'?'showers':kind;
    const items=Array.isArray(G[collection])?G[collection]:[];
    const occupied=kind==='r'?!!(G.rooms[roomIndex]&&G.rooms[roomIndex].st===1):items.some(item=>item.st===1||item.guestId!=null||item.eatT>0);
    const wallet=kind==='r'?(G.rooms[roomIndex]?.cash||0):items.reduce((sum,item)=>sum+(item.cash||0),0);
    const intensity=cl(Math.min(1,(wallet+ (occupied?160:0))/600),.12,1);
    x.fillStyle=occupied?`rgba(34,197,94,${.18+intensity*.3})`:`rgba(249,115,22,${.12+intensity*.3})`;
    x.fillRect(bx-bw/2,by-bh/2,bw,bh);
    x.strokeStyle=occupied?'#4ade80':'#fb923c';x.lineWidth=2;x.strokeRect(bx-bw/2,by-bh/2,bw,bh);
    drawRoomBadge(bx,by+bh/2-10,`$${Math.floor(wallet)} · ${occupied?t('Obsadené'):t('Voľné')}`,occupied?'#166534':'#9a3412','#fff',occupied?'#4ade80':'#fb923c');
  });
}

function drawAmbientWorld(now,dt,worldId){
  if(REDUCED_MOTION)return;
  const theme = WORLD_THEMES[worldId] || WORLD_THEMES[0];
  // Small bird silhouettes and soft ground shadows; coordinates stay local to the active world.
  for(let i=0;i<3;i++){
    const bx=((now*(28+i*9)+i*640)%(WORLD_W+100))-50,by=130+i*28+Math.sin(now*2+i)*10;
    x.fillStyle='rgba(15,23,42,.14)';x.beginPath();x.ellipse(bx,1210+i*8,7,2,0,0,Math.PI*2);x.fill();
    x.strokeStyle='rgba(15,23,42,.52)';x.lineWidth=2;x.beginPath();x.moveTo(bx-5,by);x.quadraticCurveTo(bx,by-5-Math.sin(now*8+i)*3,bx+5,by);x.stroke();
  }
  // Biome motes add motion without replacing the fully rendered road vehicles.
  for(let i = 0; i < 12; i++){
    const seed = i * 173;
    const px = ((seed + now * (18 + i % 5 * 7) + worldId * 97) % WORLD_W);
    const py = 1182 + ((seed * 7 + Math.sin(now * 1.8 + i) * 16) % 62);
    const twinkle = .2 + .35 * (0.5 + .5 * Math.sin(now * 4 + i * 1.7));
    x.save();
    x.globalAlpha = twinkle;
    if(theme.particles === 'snow'){
      x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 2 + i % 3, 0, Math.PI * 2); x.fill();
    }else if(theme.particles === 'sparkle'){
      x.strokeStyle = worldId === 3 ? '#ffe58a' : '#e5ffff'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(px - 4, py); x.lineTo(px + 4, py); x.moveTo(px, py - 4); x.lineTo(px, py + 4); x.stroke();
    }else if(theme.particles === 'energy'){
      x.fillStyle = '#00f0ff'; x.beginPath(); x.arc(px, py, 2 + i % 2, 0, Math.PI * 2); x.fill();
    }else if(theme.particles === 'dust'){
      x.fillStyle = '#f4c976'; x.beginPath(); x.arc(px, py, 2 + i % 3, 0, Math.PI * 2); x.fill();
    }else if(theme.particles === 'leaf'){
      x.fillStyle = i % 2 ? '#a3e635' : '#fbbf24';
      x.beginPath(); x.ellipse(px, py, 4, 2, Math.sin(now + i) * .8, 0, Math.PI * 2); x.fill();
    }else{
      x.fillStyle = '#7df9ef'; x.beginPath(); x.arc(px, py, 2 + i % 2, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }
  if(worldId===1||worldId===4){
    x.strokeStyle='rgba(224,242,254,.45)';x.lineWidth=2;
    for(let wave=0;wave<4;wave++){
      const waveX = (now * 32 + wave * 180 + worldId * 80) % WORLD_W;
      x.beginPath();x.ellipse(waveX,1220,8+wave*3,2+Math.sin(now*2+wave),0,0,Math.PI);x.stroke();
    }
  }
  if(worldId===2||worldId===1){
    for(let i=0;i<5;i++){
      const tx=(i*263+Math.floor(now*10))%WORLD_W,ty=1214+(i%2)*10;
      x.globalAlpha=Math.max(0,.28-((now*0.2+i*.13)%0.28));x.fillStyle=worldId===2?'#fff':'#f8fafc';
      x.beginPath();x.ellipse(tx,ty,11,3,0,0,Math.PI*2);x.fill();
    }
    x.globalAlpha=1;
  }
  done().forEach(b=>{
    if(['rest','congress','casino'].includes(b[2])&&Math.sin(now*1.7+b[3])>.3){
      x.globalAlpha=.25;x.fillStyle='#e2e8f0';x.beginPath();x.arc(b[3]+b[5]*.28,b[4]-b[6]*.5-Math.sin(now*2+b[4])*7,4,0,Math.PI*2);x.fill();x.globalAlpha=1;
    }
  });
}

function getNightLevel(now){
  const ph = (now % DAY_CYCLE_SEC) / DAY_CYCLE_SEC;
  const d = 0.5 + 0.5 * Math.cos(ph * Math.PI * 2);
  return Math.max(0, Math.min(1, (0.5 - d) / 0.4));
}
function mixRgb(a, b, t){ return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
function getDayTint(n){
  if(n <= 0.01) return null;
  const white = [255, 255, 255], dusk = [255, 196, 150], night = [118, 134, 214];
  const c = n < 0.5 ? mixRgb(white, dusk, n / 0.5) : mixRgb(dusk, night, (n - 0.5) / 0.5);
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
}
function getGlowSprite(){
  if(glowSprite) return glowSprite;
  glowSprite = document.createElement('canvas'); glowSprite.width = glowSprite.height = 128;
  const g = glowSprite.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,236,150,0.95)'); gr.addColorStop(0.35, 'rgba(255,205,90,0.38)'); gr.addColorStop(1, 'rgba(255,190,70,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return glowSprite;
}
function drawStarShape(ctx, cx, cy, R, rot){
  ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const rad = i % 2 ? R * 0.45 : R, a = rot + i * Math.PI / 5 - Math.PI / 2;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if(i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function drawCoin(ctx, cx, cy, r){
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#7c4a0a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.32, cy - r * 0.34, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
}
function getMoneyFlightPoint(coin, targetX, targetY){
  const progress = cl(coin.t / Math.max(.1, coin.d || .62), 0, 1);
  const ease = 1 - Math.pow(1 - progress, 3);
  const startX = W / 2 + (coin.x - camX) * camZoom;
  const startY = H / 2 + (coin.y - camY) * camZoom;
  const lift = Math.sin(progress * Math.PI) * Math.min(42, 24 + camZoom * 10);
  return {
    x: startX + (targetX - startX) * ease,
    y: startY + (targetY - startY) * ease - lift,
    progress
  };
}
function drawMoneyFlights(ctx = x){
  if(!G || !Array.isArray(G.bl) || !cv || typeof document === 'undefined') return;
  const hud = $('hudMoney');
  if(!hud || !hud.getBoundingClientRect) return;
  const canvasRect = cv.getBoundingClientRect(), targetRect = hud.getBoundingClientRect();
  const targetX = targetRect.left - canvasRect.left + targetRect.width * .52;
  const targetY = targetRect.top - canvasRect.top + targetRect.height * .52;
  G.bl.forEach(coin => {
    if(coin.t < 0) return;
    const point = getMoneyFlightPoint(coin, targetX, targetY);
    ctx.save();
    ctx.globalAlpha = 1 - point.progress * .18;
    ctx.globalCompositeOperation = point.progress > .82 ? 'lighter' : 'source-over';
    drawCoin(ctx, point.x, point.y, Math.max(2.2, (6.5 - point.progress * 3.8) * Math.min(1, camZoom)));
    ctx.restore();
  });
}
function drawParticle(ctx, pt){
  const a = Math.min(1, pt.t * 2), sz = pt.size;
  ctx.globalAlpha = a;
  if(pt.kind === 'dust'){
    ctx.fillStyle = pt.c || 'rgba(126,91,55,.48)';
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y, sz * 1.15, sz * .6, pt.rot || 0, 0, Math.PI * 2); ctx.fill();
  }else if(pt.kind === 'star'){
    ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.2;
    drawStarShape(ctx, pt.x, pt.y, sz * 0.95, pt.rot || 0); ctx.fill(); ctx.stroke();
  }else if(pt.kind === 'confetti'){
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot || 0);
    ctx.fillStyle = CONFETTI_COLS[Math.floor((pt.rot || 0) * 7.3) % 6 < 0 ? 0 : Math.floor((pt.rot || 0) * 7.3) % 6];
    ctx.fillRect(-sz * 0.6, -sz * 0.3, sz * 1.2, sz * 0.6); ctx.restore();
  }else if(pt.kind === 'cash'){
    drawCoin(ctx, pt.x, pt.y, sz * 0.7);
  }else if(pt.kind === 'recycle'){
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot || 0); ctx.fillStyle = pt.c;
    ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.8, sz * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }else if(pt.kind === 'steam'){
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(pt.x, pt.y, sz * (0.9 + (1 - Math.min(1, pt.t)) * 1.3), 0, Math.PI * 2); ctx.fill();
  }else if(pt.kind === 'water' || pt.kind === 'bubble'){
    ctx.fillStyle = pt.kind === 'water' ? '#38bdf8' : 'rgba(186,230,253,0.85)'; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, sz * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(pt.x - sz * 0.15, pt.y - sz * 0.15, sz * 0.14, 0, Math.PI * 2); ctx.fill();
  }else if(pt.kind === 'snow'){
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(pt.x, pt.y, sz * 0.4, 0, Math.PI * 2); ctx.fill();
  }else{
    ctx.fillStyle = pt.c; ctx.beginPath(); ctx.arc(pt.x, pt.y, sz * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}
function drawFloatText(ctx, f){
  const t = f.t, pop = 1 + Math.sin(Math.min(1, t / 0.22) * Math.PI) * 0.28;
  const alpha = t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35);
  const isNum = typeof f.v === 'number';
  const txt = isNum ? '+$' + f.v : String(f.v);
  const fy = f.y - Math.sqrt(t) * 38;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(f.x, fy); ctx.scale(pop, pop);
  ctx.font = '700 15px "Fredoka","Nunito",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const tw = ctx.measureText(txt).width, tx0 = isNum ? 8 : 0;
  if(isNum) drawCoin(ctx, tx0 - tw / 2 - 12, -5, 7);
  ctx.lineJoin = 'round'; ctx.lineWidth = 4.2; ctx.strokeStyle = '#5a2a00'; ctx.strokeText(txt, tx0, 0);
  ctx.fillStyle = isNum ? '#ffe14d' : '#fff'; ctx.fillText(txt, tx0, 0);
  ctx.restore(); ctx.globalAlpha = 1;
}

function V(k, e){
  if(!e) return { x: 580, y: 1020, ph: 0, mv: 0 };
  if(role !== 'guest') return e;
  let v = VM[k];
  const dtSafe = Math.max(0.008, Math.min(0.05, frameDt || 0.016));
  if(!v || !isFinite(v.x) || !isFinite(v.y) || Math.hypot(e.x - v.x, e.y - v.y) > 220){
    v = VM[k] = { x: e.x, y: e.y, ph: e.ph || 0, mv: e.mv || 0 };
    return v;
  }
  const dx = e.x - v.x, dy = e.y - v.y;
  const alpha = 1 - Math.exp(-22 * dtSafe);
  v.x += dx * alpha; v.y += dy * alpha;
  if(Math.hypot(dx, dy) > .35){ v.ph = (v.ph || 0) + dtSafe * 13; v.mv = 1; } else v.mv = 0;
  return v;
}

function rrPathC(ctx, a, b, w, h, r = 6){
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(a + rad, b);
  ctx.arcTo(a + w, b, a + w, b + h, rad);
  ctx.arcTo(a + w, b + h, a, b + h, rad);
  ctx.arcTo(a, b + h, a, b, rad);
  ctx.arcTo(a, b, a + w, b, rad);
  ctx.closePath();
}
function rrC(ctx, a, b, w, h, c, r = 6){ if(w <= 0 || h <= 0) return; ctx.fillStyle = c; rrPathC(ctx, a, b, w, h, r); ctx.fill(); }
function rrStrokeC(ctx, a, b, w, h, stroke = '#1e293b', lw = 2, r = 6){ if(w <= 0 || h <= 0) return; ctx.strokeStyle = stroke; ctx.lineWidth = lw; rrPathC(ctx, a, b, w, h, r); ctx.stroke(); }
function box25DC(ctx, bx, by, bw, bh, topCol, frontCol, depth = 8, r = 7, outline = '#1e293b'){
  rrC(ctx, bx + 3, by + depth + 5, bw, bh, 'rgba(30,20,60,0.26)', r + 1);
  rrC(ctx, bx, by + depth, bw, bh, frontCol, r);
  if(bw > 6 && depth > 2){
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    rrPathC(ctx, bx + 1, by + bh + depth - Math.min(4, depth * .5), bw - 2, Math.min(4, depth * .5), 2); ctx.fill();
  }
  rrC(ctx, bx, by, bw, bh, topCol, r);
  if(bw > 4 && bh > 2){
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    rrPathC(ctx, bx + 2, by + 1.5, bw - 4, Math.min(5, bh * .26), Math.max(2, r - 2)); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    rrPathC(ctx, bx + 2, by + bh - Math.min(4, bh * .2), bw - 4, Math.min(3.5, bh * .18), 2); ctx.fill();
  }
  if(outline) rrStrokeC(ctx, bx, by, bw, bh + depth, outline, 2.2, r);
}

const rrPath = (a, b, w, h, r = 6) => rrPathC(x, a, b, w, h, r);
const rr = (a, b, w, h, c, r = 6) => rrC(x, a, b, w, h, c, r);
const rrStroke = (a, b, w, h, stroke = '#1e293b', lw = 2, r = 6) => rrStrokeC(x, a, b, w, h, stroke, lw, r);
const box25D = (bx, by, bw, bh, topCol, frontCol, depth = 8, r = 7, outline = '#1e293b') => box25DC(x, bx, by, bw, bh, topCol, frontCol, depth, r, outline);

function drawFloorTilesC(ctx, fx, fy, fw, fh, altCol, step = 64, worldId = 0){
  ctx.save();
  rrPathC(ctx, fx, fy, fw, fh, 12);
  ctx.clip();
  const tile = worldId === 1 ? 42 : worldId === 2 ? 96 : worldId === 5 ? 72 : step;
  ctx.fillStyle = worldId === 4 ? 'rgba(0,240,255,.045)' : worldId === 3 ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,0.1)';
  for(let gx = fx, ix = 0; gx < fx + fw; gx += tile, ix++){
    for(let gy = fy, iy = 0; gy < fy + fh; gy += tile, iy++){
      if((ix + iy) % 2 === 0) ctx.fillRect(gx, gy, tile, tile);
    }
  }
  ctx.strokeStyle = altCol;
  ctx.lineWidth = worldId === 4 ? 1.4 : 1;
  if(worldId === 1 || worldId === 2 || worldId === 5){
    for(let gy = fy; gy <= fy + fh; gy += tile){
      ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); ctx.stroke();
      const offset = Math.floor((gy - fy) / tile) % 2 ? tile * .55 : tile * .12;
      const plank = worldId === 1 ? tile * 1.5 : tile;
      for(let gx = fx + offset; gx < fx + fw; gx += plank){
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, Math.min(fy + fh, gy + tile)); ctx.stroke();
      }
    }
    if(worldId === 1){
      // Fine bamboo seams and small nail heads make the boardwalk read as timber,
      // rather than a generic grid, without adding any animated draw cost.
      ctx.strokeStyle = 'rgba(104,68,31,.18)';
      ctx.lineWidth = .7;
      for(let gy = fy + 6; gy < fy + fh; gy += tile){
        ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); ctx.stroke();
      }
    }else if(worldId === 2){
      ctx.strokeStyle = 'rgba(247,229,198,.24)';
      ctx.lineWidth = 2;
      for(let gx = fx + 14; gx < fx + fw; gx += tile * 2){
        ctx.beginPath(); ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); ctx.stroke();
      }
    }else{
      ctx.strokeStyle = 'rgba(111,61,34,.16)';
      ctx.lineWidth = 1;
      for(let gy = fy + tile * .5; gy < fy + fh; gy += tile){
        for(let gx = fx + tile * .25; gx < fx + fw; gx += tile){
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 10, gy + 5); ctx.stroke();
        }
      }
    }
  }else{
    for(let gx = fx; gx <= fx + fw; gx += step){
      ctx.beginPath(); ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); ctx.stroke();
    }
    for(let gy = fy; gy <= fy + fh; gy += step){
      ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); ctx.stroke();
    }
  }
  if(worldId === 0 || worldId === 3){
    ctx.strokeStyle = worldId === 3 ? 'rgba(171,128,42,.2)' : 'rgba(132,92,54,.14)';
    ctx.lineWidth = 1;
    for(let gx = fx + 80; gx < fx + fw; gx += 180){
      ctx.beginPath(); ctx.moveTo(gx, fy + 12); ctx.quadraticCurveTo(gx + 22, fy + 55, gx - 6, fy + 96); ctx.stroke();
    }
    if(worldId === 3){
      ctx.strokeStyle = 'rgba(171,128,42,.33)';
      ctx.lineWidth = 1.5;
      for(let gx = fx + 36; gx < fx + fw; gx += 72){
        for(let gy = fy + 36; gy < fy + fh; gy += 72){
          ctx.beginPath(); ctx.moveTo(gx - 5, gy); ctx.lineTo(gx, gy - 5); ctx.lineTo(gx + 5, gy); ctx.lineTo(gx, gy + 5); ctx.closePath(); ctx.stroke();
        }
      }
    }
  }else if(worldId === 4){
    ctx.strokeStyle = altCol; ctx.lineWidth = 1;
    for(let gy = fy + 24; gy < fy + fh; gy += 52){
      for(let gx = fx + 22; gx < fx + fw; gx += 46){
        ctx.beginPath();
        for(let i = 0; i < 7; i++){
          const a = Math.PI / 3 * i, hx = gx + Math.cos(a) * 14, hy = gy + Math.sin(a) * 14;
          if(i) ctx.lineTo(hx, hy); else ctx.moveTo(hx, hy);
        }
        ctx.closePath(); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawRoomShellC(ctx, rx, ry, rw, rh, wallTop, wallFront, doorSide, doorPos, doorWidth = 54){
  const worldId = curWorldId();
  const architecture = [
    { top: '#e8d4b2', front: '#8b5b39', trim: '#f5b942' },
    { top: '#f0d89d', front: '#a9753d', trim: '#38e8d8' },
    { top: '#dce8f0', front: '#634a34', trim: '#a3e4ff' },
    { top: '#f4e7c5', front: '#74428a', trim: '#ffd700' },
    { top: '#315062', front: '#142536', trim: '#00f0ff' },
    { top: '#e7b66c', front: '#77401f', trim: '#f59e0b' }
  ][worldId] || { top: wallTop, front: wallFront, trim: '#f5b942' };
  wallTop = architecture.top;
  wallFront = architecture.front;
  const t = 12, hd = doorWidth / 2;
  if(doorSide !== 'top') box25DC(ctx, rx, ry, rw, t, wallTop, wallFront, 7, 4, '#1e293b');
  else {
    if(doorPos - hd > rx) box25DC(ctx, rx, ry, (doorPos - hd) - rx, t, wallTop, wallFront, 7, 4, '#1e293b');
    if(rx + rw > doorPos + hd) box25DC(ctx, doorPos + hd, ry, (rx + rw) - (doorPos + hd), t, wallTop, wallFront, 7, 4, '#1e293b');
    rrC(ctx, doorPos - hd, ry + 2, doorWidth, t, 'rgba(217,119,6,0.35)', 3);
  }
  if(doorSide !== 'bottom') box25DC(ctx, rx, ry + rh - t, rw, t, wallTop, wallFront, 7, 4, '#1e293b');
  else {
    if(doorPos - hd > rx) box25DC(ctx, rx, ry + rh - t, (doorPos - hd) - rx, t, wallTop, wallFront, 7, 4, '#1e293b');
    if(rx + rw > doorPos + hd) box25DC(ctx, doorPos + hd, ry + rh - t, (rx + rw) - (doorPos + hd), t, wallTop, wallFront, 7, 4, '#1e293b');
    rrC(ctx, doorPos - hd, ry + rh - t + 2, doorWidth, t, 'rgba(217,119,6,0.35)', 3);
  }
  if(doorSide !== 'left') box25DC(ctx, rx, ry, t, rh, wallTop, wallFront, 6, 4, '#1e293b');
  else {
    if(doorPos - hd > ry) box25DC(ctx, rx, ry, t, (doorPos - hd) - ry, wallTop, wallFront, 6, 4, '#1e293b');
    if(ry + rh > doorPos + hd) box25DC(ctx, rx, doorPos + hd, t, (ry + rh) - (doorPos + hd), wallTop, wallFront, 6, 4, '#1e293b');
    rrC(ctx, rx, doorPos - hd, t, doorWidth, 'rgba(217,119,6,0.35)', 3);
  }
  if(doorSide !== 'right') box25DC(ctx, rx + rw - t, ry, t, rh, wallTop, wallFront, 6, 4, '#1e293b');
  else {
    if(doorPos - hd > ry) box25DC(ctx, rx + rw - t, ry, t, (doorPos - hd) - ry, wallTop, wallFront, 6, 4, '#1e293b');
    if(ry + rh > doorPos + hd) box25DC(ctx, rx + rw - t, doorPos + hd, t, (ry + rh) - (doorPos + hd), wallTop, wallFront, 6, 4, '#1e293b');
    rrC(ctx, rx + rw - t, doorPos - hd, t, doorWidth, 'rgba(217,119,6,0.35)', 3);
  }
  // The shell trim changes with the biome too: palace gold, beach turquoise,
  // ski ice, future neon, and warm wood in the city and safari.
  ctx.save();
  ctx.strokeStyle = architecture.trim;
  ctx.globalAlpha = worldId === 4 ? .78 : .62;
  ctx.lineWidth = worldId === 3 || worldId === 4 ? 2 : 1.5;
  ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  if(worldId === 2){
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.fillRect(rx + 4, ry + 1, rw - 8, 2);
  }else if(worldId === 1 || worldId === 5){
    ctx.strokeStyle = 'rgba(255,238,193,.58)'; ctx.lineWidth = 1;
    for(let sx = rx + 22; sx < rx + rw - 12; sx += 30){
      ctx.beginPath(); ctx.moveTo(sx, ry + rh - 7); ctx.lineTo(sx, ry + rh - 2); ctx.stroke();
    }
  }else if(worldId === 4){
    for(let sx = rx + 20; sx < rx + rw - 12; sx += 48){
      ctx.fillStyle = architecture.trim; ctx.beginPath(); ctx.arc(sx, ry + 6, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlantC(ctx, px, py){
  const worldId = curWorldId();
  const pot = worldId === 3 ? ['#f5c84b','#a16207'] : worldId === 4 ? ['#39e9f2','#0e7490'] : worldId === 2 ? ['#e2e8f0','#64748b'] : worldId === 1 ? ['#d7a65d','#8b5e34'] : worldId === 5 ? ['#c96838','#78350f'] : ['#e2742a','#b85616'];
  const leaves = worldId === 3 ? ['#2f9d62','#6fd18d'] : worldId === 4 ? ['#0e7490','#67e8f9'] : worldId === 2 ? ['#315f4d','#6fa684'] : worldId === 5 ? ['#4b7c35','#9eaf43'] : ['#1fa14a','#58d36e'];
  ctx.fillStyle = 'rgba(30,20,60,0.26)'; ctx.beginPath(); ctx.ellipse(px, py + 10, 14.5, 6, 0, 0, Math.PI * 2); ctx.fill();
  rrC(ctx, px - 8, py - 2, 16, 12, pot[0], 3); rrC(ctx, px - 8, py + 5, 16, 5, pot[1], 3); rrStrokeC(ctx, px - 8, py - 2, 16, 12, '#4b3626', 2, 3);
  rrC(ctx, px - 10, py - 5, 20, 5, worldId === 3 ? '#ffdf72' : pot[0], 2); rrStrokeC(ctx, px - 10, py - 5, 20, 5, '#4b3626', 2, 2);
  ctx.strokeStyle = '#4b3626'; ctx.lineWidth = 2;
  ctx.fillStyle = leaves[0];
  ctx.beginPath(); ctx.arc(px - 7, py - 12, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(px + 7, py - 12, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = leaves[1]; ctx.beginPath(); ctx.arc(px, py - 18, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(px - 3, py - 22, 4, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();
}

function drawLobbySofaC(ctx, sx, sy){
  const worldId = curWorldId();
  const colors = worldId === 3 ? ['#70319a','#4b1768','#bc87d1'] : worldId === 4 ? ['#127a90','#0c4a6e','#67e8f9'] : worldId === 2 ? ['#743f2b','#4a2a20','#c69a74'] : worldId === 1 ? ['#e19a51','#a85a35','#f6c979'] : worldId === 5 ? ['#986136','#633b25','#dfaa5f'] : ['#0284c7','#0369a1','#7dd3fc'];
  const trim = worldId === 3 ? '#ffd700' : worldId === 4 ? '#00f0ff' : worldId === 2 ? '#a3e4ff' : worldId === 1 ? '#38e8d8' : worldId === 5 ? '#f5b942' : '#f5b942';
  ctx.fillStyle = 'rgba(20,10,0,.2)'; ctx.beginPath(); ctx.ellipse(sx, sy + 13, 35, 8, 0, 0, Math.PI * 2); ctx.fill();
  box25DC(ctx, sx - 28, sy - 14, 56, 26, colors[0], colors[1], 6, 7, '#4b3626');
  box25DC(ctx, sx - 28, sy - 18, 56, 8, colors[2], colors[0], 4, 4, '#4b3626');
  rrC(ctx, sx - 22, sy - 8, 20, 14, colors[2], 4); rrStrokeC(ctx, sx - 22, sy - 8, 20, 14, '#4b3626', 1.3, 4);
  rrC(ctx, sx + 2, sy - 8, 20, 14, colors[2], 4); rrStrokeC(ctx, sx + 2, sy - 8, 20, 14, '#4b3626', 1.3, 4);
  ctx.strokeStyle = trim; ctx.lineWidth = worldId === 4 ? 2 : 1.25;
  ctx.beginPath(); ctx.moveTo(sx - 23, sy + 7); ctx.lineTo(sx + 23, sy + 7); ctx.stroke();
  if(worldId === 2){
    ctx.strokeStyle = 'rgba(240,248,255,.65)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sx - 23, sy - 1); ctx.lineTo(sx + 23, sy - 1); ctx.stroke();
  }else if(worldId === 3){
    [-14, 14].forEach(dx => { ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(sx + dx, sy - 1, 1.5, 0, Math.PI * 2); ctx.fill(); });
  }else if(worldId === 1 || worldId === 5){
    for(let i = -18; i <= 18; i += 9){
      ctx.strokeStyle = 'rgba(255,239,196,.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx + i, sy + 11); ctx.lineTo(sx + i + 3, sy + 14); ctx.stroke();
    }
  }
}

function getBedMotion(occupied, phase = 0, seconds = nowt() / 1000){
  if(REDUCED_MOTION) return { clothLift: 0, pulse: 1, sheen: .24 };
  const wave = Math.sin(seconds * 2.6 + phase);
  return {
    clothLift: wave * (occupied ? 3.1 : .65),
    pulse: 1 + wave * (occupied ? .035 : .006),
    sheen: occupied ? .32 + (Math.sin(seconds * 3 + phase) + 1) * .25 : .12 + (Math.sin(seconds * 3 + phase) + 1) * .11
  };
}
function drawHotelBedC(ctx, cx, cy, worldId, level = 1, isVip = false, occupied = false, phase = 0, motionSeconds = nowt() / 1000){
  const palette = [
    { wood: '#8a4f2d', edge: '#4b281d', sheet: '#fff7e8', blanket: '#a51f32', trim: '#f5b942', rug: '#c9a577' },
    { wood: '#9b6036', edge: '#58351f', sheet: '#fff8dd', blanket: '#3ba890', trim: '#e7c273', rug: '#dfc487' },
    { wood: '#573b2a', edge: '#241b17', sheet: '#f1f5f9', blanket: '#375a7a', trim: '#a3e4ff', rug: '#8793a1' },
    { wood: '#8e5f28', edge: '#573313', sheet: '#fff9e8', blanket: '#702488', trim: '#ffd700', rug: '#dfc57f' },
    { wood: '#253b4c', edge: '#09141e', sheet: '#dffbff', blanket: '#087f9b', trim: '#00f0ff', rug: '#263e4c' },
    { wood: '#80502f', edge: '#422919', sheet: '#f5e4c1', blanket: '#9c4c22', trim: '#f5b942', rug: '#ca914a' }
  ][worldId] || { wood: '#8a4f2d', edge: '#4b281d', sheet: '#fff7e8', blanket: '#a51f32', trim: '#f5b942', rug: '#c9a577' };
  const accent = isVip ? palette.trim : palette.blanket;
  const time = REDUCED_MOTION ? 0 : motionSeconds;
  const bedMotion = getBedMotion(occupied, phase, time);
  const clothLift = bedMotion.clothLift;
  const pulse = bedMotion.pulse;
  ctx.fillStyle = 'rgba(20,10,0,.28)'; ctx.beginPath(); ctx.ellipse(cx + 4, cy + 24, 49, 11, 0, 0, Math.PI * 2); ctx.fill();
  rrC(ctx, cx - 50, cy - 42, 100, 88, palette.rug, 10);
  rrStrokeC(ctx, cx - 50, cy - 42, 100, 88, palette.trim, 2, 10);
  ctx.strokeStyle = 'rgba(255,255,255,.36)'; ctx.lineWidth = 1;
  for(let row = 0; row < 3; row++){
    ctx.beginPath(); ctx.moveTo(cx - 43, cy + 27 + row * 4); ctx.lineTo(cx + 43, cy + 27 + row * 4); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(76,45,22,.38)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx - 42, cy - 29); ctx.quadraticCurveTo(cx, cy - 39, cx + 42, cy - 29); ctx.stroke();
  if(worldId === 1 || worldId === 5){
    ctx.strokeStyle = 'rgba(255,248,210,.6)'; ctx.lineWidth = 1;
    for(let stripe = -1; stripe <= 1; stripe++){
      ctx.beginPath(); ctx.moveTo(cx - 39, cy + stripe * 5 + 34); ctx.quadraticCurveTo(cx, cy + stripe * 5 + 40, cx + 39, cy + stripe * 5 + 34); ctx.stroke();
    }
  }
  for(let i = 0; i < 4; i++){
    ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 37 + i * 20, cy + 31); ctx.lineTo(cx - 33 + i * 20, cy + 35); ctx.stroke();
  }
  if(worldId === 3){
    // Palace suite canopy, mounted on the same bed footprint.
    ctx.strokeStyle = palette.trim; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx - 38, cy - 39); ctx.lineTo(cx - 38, cy - 25); ctx.moveTo(cx + 38, cy - 39); ctx.lineTo(cx + 38, cy - 25); ctx.moveTo(cx - 38, cy - 39); ctx.lineTo(cx + 38, cy - 39); ctx.stroke();
    ctx.fillStyle = '#ffd700'; ctx.beginPath(); ctx.arc(cx, cy - 41, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, pulse); ctx.translate(-cx, -cy);
  if(worldId !== 4){
    rrC(ctx, cx - 42, cy - 43, 84, 17, palette.wood, 7);
    rrStrokeC(ctx, cx - 42, cy - 43, 84, 17, palette.edge, 2, 7);
    rrC(ctx, cx - 34, cy - 40, 68, 8, palette.trim, 4);
    ctx.strokeStyle = 'rgba(255,255,255,.44)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 30, cy - 37); ctx.lineTo(cx + 30, cy - 37); ctx.stroke();
  }
  if(worldId === 4){
    box25DC(ctx, cx - 42, cy - 32, 84, 64, '#123244', '#09141e', 13, 9, '#07111b');
    rrStrokeC(ctx, cx - 42, cy - 32, 84, 64, '#00f0ff', 2.4, 13);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(0,240,255,.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy - 2, 36, Math.PI, Math.PI * 2); ctx.stroke(); ctx.restore();
  }else{
    box25DC(ctx, cx - 40, cy - 34, 80, 65, palette.wood, palette.edge, 8, 7, '#2b211b');
  }
  rrC(ctx, cx - 34, cy - 30, 68, 54, palette.sheet, 7);
  rrStrokeC(ctx, cx - 34, cy - 30, 68, 54, palette.edge, 1.3, 7);
  // Two outlined pillows sit above the duvet so the bed reads clearly at a glance.
  rrC(ctx, cx - 28, cy - 28, 24, 16, '#fffdf7', 5); rrStrokeC(ctx, cx - 28, cy - 28, 24, 16, palette.edge, 1.3, 5);
  rrC(ctx, cx + 4, cy - 28, 24, 16, '#fffdf7', 5); rrStrokeC(ctx, cx + 4, cy - 28, 24, 16, palette.edge, 1.3, 5);
  rrC(ctx, cx - 34, cy - 9 + clothLift, 68, 33 + clothLift, accent, 6);
  rrStrokeC(ctx, cx - 34, cy - 9 + clothLift, 68, 33 + clothLift, palette.trim, 1.6, 6);
  ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx - 28, cy - 3 + clothLift); ctx.quadraticCurveTo(cx, cy + clothLift, cx + 28, cy - 3 + clothLift); ctx.stroke();
  if(worldId === 1){
    for(let i = 0; i < 5; i++){
      ctx.fillStyle = i % 2 ? '#f7dc8c' : '#ecfbce';
      ctx.beginPath(); ctx.arc(cx - 22 + i * 11, cy + 2 + (i % 2) * 6, 2, 0, Math.PI * 2); ctx.fill();
    }
  }else if(worldId === 2){
    ctx.strokeStyle = 'rgba(240,248,255,.65)'; ctx.lineWidth = 1;
    for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.moveTo(cx - 23 + i * 14, cy - 6); ctx.lineTo(cx - 23 + i * 14, cy + 18); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - 28, cy + 5); ctx.lineTo(cx + 28, cy + 5); ctx.stroke();
  }else if(worldId === 4){
    ctx.strokeStyle = '#71f7ff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - 20, cy + 1); ctx.lineTo(cx + 20, cy + 1); ctx.moveTo(cx - 16, cy + 9); ctx.lineTo(cx + 16, cy + 9); ctx.stroke();
    ctx.fillStyle = 'rgba(0,240,255,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy + 3, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
  }else if(worldId === 5){
    ctx.strokeStyle = 'rgba(255,218,148,.72)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 26, cy + 2); ctx.lineTo(cx + 26, cy + 2); ctx.moveTo(cx - 26, cy + 10); ctx.lineTo(cx + 26, cy + 10); ctx.stroke();
  }else{
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 22, cy + 4); ctx.lineTo(cx + 22, cy + 4); ctx.stroke();
  }
  if(level >= 3 || isVip){
    ctx.strokeStyle = palette.trim; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(cx - 40, cy - 29); ctx.lineTo(cx - 40, cy + 29); ctx.moveTo(cx + 40, cy - 29); ctx.lineTo(cx + 40, cy + 29); ctx.stroke();
  }
  if(occupied && !REDUCED_MOTION){
    const sparkleX = cx - 26 + ((time * 30 + phase * 9) % 52);
    ctx.save(); ctx.globalAlpha = bedMotion.sheen;
    ctx.globalCompositeOperation = worldId === 4 ? 'lighter' : 'screen';
    ctx.fillStyle = worldId === 4 ? '#67f7ff' : '#fff6cf';
    ctx.beginPath(); ctx.ellipse(sparkleX, cy + 7 + clothLift, 5, 1.5, -.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }else if(!REDUCED_MOTION){
    const sparkleX = cx - 26 + ((time * 18 + phase * 9) % 52);
    ctx.save(); ctx.globalAlpha = bedMotion.sheen;
    ctx.globalCompositeOperation = worldId === 4 ? 'lighter' : 'screen';
    ctx.fillStyle = worldId === 4 ? '#67f7ff' : '#fff6cf';
    ctx.beginPath(); ctx.ellipse(sparkleX, cy + 7 + clothLift, 3.4, 1, -.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function drawBedsideLampC(ctx, cx, cy, worldId){
  const glow = worldId === 4 ? 'rgba(0,240,255,.26)' : worldId === 1 ? 'rgba(255,228,137,.3)' : 'rgba(255,204,98,.32)';
  const light = worldId === 4 ? '#67e8f9' : worldId === 3 ? '#ffe58a' : '#ffd166';
  const glowPulse = REDUCED_MOTION ? 1 : .88 + (Math.sin(nowt() / 420 + cx) + 1) * .06;
  ctx.fillStyle = 'rgba(20,10,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy + 4, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  box25DC(ctx, cx - 10, cy - 5, 20, 10, worldId === 4 ? '#233f50' : worldId === 3 ? '#aa7c32' : '#7c4d2b', '#36251b', 3, 3, '#2b211b');
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
   const halo = ctx.createRadialGradient(cx, cy - 13, 1, cx, cy - 13, 21 * glowPulse);
  halo.addColorStop(0, glow); halo.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy - 13, 21, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#4b3626'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy - 14); ctx.stroke();
  ctx.fillStyle = light; ctx.strokeStyle = '#4b3626'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(cx - 7, cy - 15); ctx.lineTo(cx - 5, cy - 22); ctx.lineTo(cx + 5, cy - 22); ctx.lineTo(cx + 7, cy - 15); ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawFireplaceC(ctx, cx, cy){
  ctx.fillStyle = 'rgba(20,10,0,.22)'; ctx.beginPath(); ctx.ellipse(cx, cy + 17, 37, 8, 0, 0, Math.PI * 2); ctx.fill();
  box25DC(ctx, cx - 31, cy - 23, 62, 38, '#72513b', '#38281f', 7, 7, '#201811');
  rrC(ctx, cx - 21, cy - 17, 42, 26, '#18222b', 5); rrStrokeC(ctx, cx - 21, cy - 17, 42, 26, '#b7a18a', 2, 5);
  for(let i = 0; i < 5; i++){
    const stone = i % 2 ? '#9d846b' : '#c0a58b';
    rrC(ctx, cx - 29 + i * 13, cy - 21, 11, 5, stone, 2);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(cx, cy - 4, 1, cx, cy - 4, 25);
  glow.addColorStop(0, 'rgba(255,170,64,.85)'); glow.addColorStop(1, 'rgba(255,92,25,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy - 4, 25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.quadraticCurveTo(cx - 11, cy - 2, cx - 4, cy - 11); ctx.quadraticCurveTo(cx, cy - 4, cx + 3, cy - 12); ctx.quadraticCurveTo(cx + 13, cy - 1, cx, cy + 6); ctx.fill();
}

function drawSkiRackC(ctx, cx, cy){
  ctx.fillStyle = 'rgba(20,10,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy + 7, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3f2a1d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 20, cy + 5); ctx.lineTo(cx - 20, cy - 24); ctx.moveTo(cx + 20, cy + 5); ctx.lineTo(cx + 20, cy - 24); ctx.moveTo(cx - 21, cy - 1); ctx.lineTo(cx + 21, cy - 1); ctx.stroke();
  [-14, -5, 5, 14].forEach((dx, i) => {
    ctx.strokeStyle = i % 2 ? '#ef6a3c' : '#43a8d9'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + dx, cy - 27); ctx.lineTo(cx + dx + 5, cy + 4); ctx.stroke();
    ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.arc(cx + dx, cy - 28, 2, 0, Math.PI * 2); ctx.fill();
  });
  ctx.lineCap = 'butt';
}

function drawReceptionDeskC(ctx, x, y, worldId){
  const palettes = [
    { body: '#7c3f2b', front: '#9d5637', top: '#bd8252', trim: '#f5b942', edge: '#4b281d' },
    { body: '#95602f', front: '#bb8045', top: '#e3bd72', trim: '#39d8cf', edge: '#59381d' },
    { body: '#4a3222', front: '#755037', top: '#a87b54', trim: '#a3e4ff', edge: '#281d17' },
    { body: '#6e1d3b', front: '#87244a', top: '#f3e6be', trim: '#ffd700', edge: '#431225' },
    { body: '#162635', front: '#1e3b4d', top: '#416879', trim: '#00f0ff', edge: '#08131e' },
    { body: '#754522', front: '#9c6234', top: '#c28a4e', trim: '#f5b942', edge: '#482b19' }
  ][worldId] || { body: '#7c3f2b', front: '#9d5637', top: '#bd8252', trim: '#f5b942', edge: '#4b281d' };
  ctx.fillStyle = 'rgba(20,10,0,.24)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 27, 72, 11, 0, 0, Math.PI * 2); ctx.fill();
  box25DC(ctx, x - 65, y, 130, 34, palettes.body, palettes.edge, 9, 8, '#211916');
  rrC(ctx, x - 58, y + 6, 116, 21, palettes.front, 5);
  rrStrokeC(ctx, x - 58, y + 6, 116, 21, palettes.trim, 1.6, 5);
  for(let i = 0; i < 4; i++){
    const px = x - 45 + i * 30;
    if(worldId === 1 || worldId === 5){
      ctx.strokeStyle = 'rgba(255,235,185,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, y + 9); ctx.lineTo(px, y + 24); ctx.stroke();
    }else if(worldId === 3){
      ctx.strokeStyle = palettes.trim; ctx.lineWidth = 1;
      rrStrokeC(ctx, px - 6, y + 10, 12, 12, palettes.trim, 1, 2);
    }else{
      rrC(ctx, px - 5, y + 11, 10, 11, worldId === 4 ? '#284c5c' : palettes.body, 2);
      rrStrokeC(ctx, px - 5, y + 11, 10, 11, palettes.trim, .8, 2);
    }
  }
  rrC(ctx, x - 67, y - 7, 134, 10, palettes.top, 4);
  rrStrokeC(ctx, x - 67, y - 7, 134, 10, palettes.edge, 1.8, 4);
  rrC(ctx, x - 62, y - 6, 124, 2.2, palettes.trim, 1);
  if(worldId === 1){
    ctx.fillStyle = '#d7ac62'; ctx.strokeStyle = '#65451f'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 57, y - 25); ctx.lineTo(x - 45, y - 35); ctx.lineTo(x + 45, y - 35); ctx.lineTo(x + 57, y - 25); ctx.closePath(); ctx.fill(); ctx.stroke();
    for(let i = -5; i <= 5; i++){
      const fx = x + i * 10;
      ctx.strokeStyle = i % 2 ? '#f2d58c' : '#a9753d'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(fx, y - 26); ctx.lineTo(fx + 2, y - 21); ctx.stroke();
    }
  }
  // Small monitor and brass service bell add familiar hotel reception detail.
  rrC(ctx, x - 40, y - 20, 28, 13, worldId === 4 ? '#071923' : '#26394a', 3);
  rrStrokeC(ctx, x - 40, y - 20, 28, 13, palettes.trim, 1.2, 3);
  rrC(ctx, x - 36, y - 17, 20, 7, worldId === 4 ? '#20cdd5' : '#83c5cc', 1.5);
  rrC(ctx, x + 37, y - 12, 14, 5, '#e4b94e', 2);
  ctx.fillStyle = '#fff2b2'; ctx.beginPath(); ctx.arc(x + 44, y - 13, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a531d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 44, y - 13, 2.4, 0, Math.PI * 2); ctx.stroke();
  if(worldId === 1){
    ctx.fillStyle = '#f5df91'; ctx.beginPath(); ctx.arc(x + 4, y - 14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8b5e34'; ctx.lineWidth = 1; ctx.stroke();
  }else if(worldId === 3){
    ctx.fillStyle = '#ffd700'; ctx.beginPath(); ctx.arc(x + 4, y - 14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8b5e34'; ctx.lineWidth = 1; ctx.stroke();
  }else if(worldId === 4){
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(0,240,255,.45)'; ctx.beginPath(); ctx.arc(x + 4, y - 14, 8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#d8ffff'; ctx.beginPath(); ctx.arc(x + 4, y - 14, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWallLampC(ctx, lx, ly, rad = 28){
  const worldId = curWorldId();
  const light = worldId === 4 ? ['rgba(103,232,249,.8)','rgba(34,211,238,.22)','rgba(103,232,249,0)']
    : worldId === 2 ? ['rgba(255,240,210,.82)','rgba(253,186,116,.24)','rgba(255,240,210,0)']
      : worldId === 3 ? ['rgba(255,229,138,.84)','rgba(250,204,21,.25)','rgba(255,229,138,0)']
        : worldId === 1 ? ['rgba(255,245,205,.76)','rgba(245,223,145,.2)','rgba(255,245,205,0)']
          : worldId === 5 ? ['rgba(255,215,128,.78)','rgba(245,158,11,.23)','rgba(255,215,128,0)']
            : ['rgba(254,240,138,0.75)','rgba(253,224,71,0.22)','rgba(254,240,138,0)'];
  const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
  grad.addColorStop(0, light[0]);
  grad.addColorStop(0.5, light[1]);
  grad.addColorStop(1, light[2]);
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(lx, ly, rad, 0, Math.PI * 2); ctx.fill();
  rrC(ctx, lx - 5, ly - 6, 10, 10, worldId === 4 ? '#67e8f9' : worldId === 2 ? '#ffe8c2' : '#fde047', 4);
  rrStrokeC(ctx, lx - 5, ly - 6, 10, 10, '#1e293b', 2, 4);
}

function drawWallArtC(ctx, ax, ay, goldFrame){
  const worldId = curWorldId();
  const frame = goldFrame || worldId === 3 ? '#e9b94e' : worldId === 4 ? '#00dce8' : '#67452d';
  const art = worldId === 1 ? '#1bb6ad' : worldId === 2 ? '#7aaec4' : worldId === 3 ? '#8b5cb0' : worldId === 4 ? '#125b78' : worldId === 5 ? '#b36b39' : '#c28b4c';
  rrC(ctx, ax - 13, ay - 9, 26, 17, frame, 3);
  rrStrokeC(ctx, ax - 13, ay - 9, 26, 17, '#4b3626', 2, 3);
  rrC(ctx, ax - 9, ay - 5, 18, 9, art, 1.5);
  ctx.fillStyle = worldId === 4 ? '#53f6ff' : '#fde68a'; ctx.beginPath(); ctx.arc(ax - 4, ay - 1.5, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = worldId === 2 ? '#e8f7ff' : worldId === 5 ? '#6c943d' : '#4c8b50'; ctx.fillRect(ax - 9, ay + 1, 18, 3);
}

function drawSceneryBushC(ctx, bx, by, wId){
  ctx.fillStyle = 'rgba(30,20,60,0.24)';
  ctx.beginPath(); ctx.ellipse(bx, by + 11, 21, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  const base = WORLD_THEMES[wId] && WORLD_THEMES[wId].foliage;
  const c1 = base || (wId === 2 ? '#5f7a94' : wId === 3 ? '#2f9a63' : '#1fa14a');
  const c2 = wId === 4 ? '#D946EF' : wId === 2 ? '#b9d0de' : wId === 5 ? '#a9c66b' : wId === 3 ? '#8ebd63' : wId === 1 ? '#72bf66' : '#7bd66b';
  ctx.fillStyle = c1; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(bx - 9, by - 1, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(bx + 9, by - 1, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.arc(bx, by - 8, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.beginPath(); ctx.ellipse(bx - 4, by - 13, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();
}

function drawTreeC(ctx, tx, ty, wId, sc = 1){
  ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(30,20,12,.28)'; ctx.beginPath(); ctx.ellipse(5, 13, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#3c2b23';
  const foliage = (WORLD_THEMES[wId] && WORLD_THEMES[wId].foliage) || '#4C9A2A';
  ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if(wId === 1){
    // Beach: curved palm trunk with layered, individually outlined fronds.
    ctx.fillStyle = '#bd8050'; ctx.strokeStyle = outline;
    ctx.beginPath(); ctx.moveTo(-5, 12); ctx.quadraticCurveTo(3, -20, 8, -53); ctx.lineTo(16, -54); ctx.quadraticCurveTo(13, -17, 5, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e6b27b'; ctx.lineWidth = 2;
    for(let y = -12; y > -48; y -= 11){ ctx.beginPath(); ctx.moveTo(1 + (y + 12) * -.12, y); ctx.lineTo(9 + (y + 12) * -.1, y + 2); ctx.stroke(); }
    const leaf = [foliage,'#2f7740','#5a9e4a','#e4b747','#427c3f'];
    for(let i = 0; i < 9; i++){
      const a = Math.PI * 2 * i / 9, ex = 8 + Math.cos(a) * (28 + (i % 2) * 5), ey = -54 + Math.sin(a) * (20 + (i % 3) * 3);
      ctx.fillStyle = leaf[i % leaf.length]; ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(9, -54); ctx.quadraticCurveTo(15 + Math.cos(a) * 11, -48 + Math.sin(a) * 12, ex, ey); ctx.quadraticCurveTo(18 + Math.cos(a) * 14, -49 + Math.sin(a) * 8, 9, -54); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(247,226,150,.72)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(9, -54); ctx.lineTo(ex, ey); ctx.stroke();
    }
   }else if(wId === 2){
    // Ski: tiered fir silhouette, snow caps and a visible warm-brown trunk.
    rrC(ctx, -7, -5, 14, 20, '#795438', 3); rrStrokeC(ctx, -7, -5, 14, 20, outline, 2, 3);
    for(let tier = 0; tier < 4; tier++){
      const top = -75 + tier * 17, half = 8 + tier * 7;
      ctx.fillStyle = tier % 2 ? foliage : '#2e8068'; ctx.strokeStyle = outline; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(half, top + 25); ctx.lineTo(half * .64, top + 22); ctx.lineTo(half + 8, top + 38); ctx.lineTo(-half - 8, top + 38); ctx.lineTo(-half * .64, top + 22); ctx.lineTo(-half, top + 25); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(half, top + 25); ctx.lineTo(half * .64, top + 22); ctx.lineTo(0, top + 28); ctx.lineTo(-half * .64, top + 22); ctx.closePath(); ctx.fill();
    }
  }else if(wId === 3){
    // Palace: manicured topiary balls with a gold finial and carved planter.
    box25DC(ctx, -13, -2, 26, 16, '#d7b461', '#8b5b2b', 5, 5, outline);
    ctx.fillStyle = foliage; ctx.strokeStyle = outline; ctx.lineWidth = 2.2;
    [[0,-35,21],[-15,-25,13],[15,-25,13],[0,-13,13]].forEach(([cx,cy,r])=>{ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.stroke();});
    ctx.fillStyle = '#8ebd63';
    [[-7,-42,5],[-20,-28,4],[9,-29,4],[-3,-19,5]].forEach(([cx,cy,r])=>{ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();});
    ctx.fillStyle = '#f3d36d'; ctx.strokeStyle = '#76511f'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0,-57,4,0,Math.PI*2); ctx.fill(); ctx.stroke();
  }else if(wId === 4){
    // Future: sculptural metallic trunk and neon-lit geometric canopy.
    ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 15;
    box25DC(ctx, -7, -22, 14, 38, '#476477', '#1c3448', 5, 4, '#0b1727');
    ctx.shadowBlur = 0; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2;
    [-20,-38,-56].forEach((y,i)=>{ctx.beginPath();ctx.ellipse(0,y,27-i*4,11-i,0,0,Math.PI*2);ctx.stroke();});
    ctx.fillStyle = '#27485b'; ctx.strokeStyle = '#0b1727'; ctx.lineWidth = 2.2;
    for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(Math.cos(a)*8,-39+Math.sin(a)*6);ctx.lineTo(Math.cos(a)*35,-39+Math.sin(a)*22);ctx.lineTo(Math.cos(a)*27,-39+Math.sin(a)*13);ctx.closePath();ctx.fill();ctx.stroke();}
    ctx.fillStyle = '#8bffff'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 9;
    ctx.beginPath();ctx.arc(0,-40,5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  }else if(wId === 5){
    // Safari: broad flat acacia canopy with an irregular umbrella profile.
    ctx.fillStyle = '#765032'; ctx.strokeStyle = outline;
    ctx.beginPath();ctx.moveTo(-7,13);ctx.quadraticCurveTo(-4,-15,-12,-39);ctx.lineTo(-4,-43);ctx.quadraticCurveTo(7,-18,7,13);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle = '#a77733'; ctx.lineWidth = 3;
    ctx.beginPath();ctx.moveTo(0,-40);ctx.lineTo(-24,-55);ctx.moveTo(2,-39);ctx.lineTo(24,-55);ctx.moveTo(0,-39);ctx.lineTo(0,-66);ctx.stroke();
     ctx.fillStyle = foliage; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    [[-28,-59,20,12],[0,-68,27,14],[29,-58,19,12],[-8,-53,28,13],[20,-51,21,12]].forEach(([cx,cy,rx,ry])=>{ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,-.08,0,Math.PI*2);ctx.fill();ctx.stroke();});
     ctx.fillStyle = '#d7b864';
    [[-32,-62,7,4],[2,-73,10,4],[28,-59,8,4],[-4,-54,9,4]].forEach(([cx,cy,rx,ry])=>{ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.fill();});
  }else{
    // City: layered broadleaf crown with thick outline and warm highlights.
    ctx.fillStyle = '#9b6740'; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    ctx.beginPath();ctx.moveTo(-6,13);ctx.quadraticCurveTo(-2,-20,5,-42);ctx.lineTo(12,-40);ctx.quadraticCurveTo(9,-16,7,13);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle = '#795032';ctx.lineWidth = 4;
    ctx.beginPath();ctx.moveTo(4,-28);ctx.lineTo(-13,-44);ctx.moveTo(6,-31);ctx.lineTo(22,-45);ctx.stroke();
     const leaves = [foliage,'#2f7740','#45a04b','#68b85d','#245e36'];
    [[-20,-45,19], [1,-55,23], [22,-44,19], [-8,-31,18], [14,-30,17], [-2,-41,21]].forEach(([cx,cy,r],i)=>{
      ctx.fillStyle=leaves[i%leaves.length];ctx.strokeStyle=outline;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='rgba(210,246,164,.45)';ctx.beginPath();ctx.ellipse(cx-r*.28,cy-r*.42,r*.42,r*.18,-.45,0,Math.PI*2);ctx.fill();
    });
  }
  ctx.restore();
}

function drawFlowerBedC(ctx, fx, fy, n = 5){
  const cols = ['#ff6b81', '#ffd23f', '#ffffff', '#c084fc', '#ff9f43'];
  for(let i = 0; i < n; i++){
    const ox = fx + (i - (n - 1) / 2) * 11, oy = fy + ((i * 7) % 5) - 2;
    ctx.fillStyle = '#2fa84f'; ctx.beginPath(); ctx.ellipse(ox, oy + 3, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[i % cols.length]; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ox, oy - 1, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff7a8'; ctx.beginPath(); ctx.arc(ox, oy - 1, 1.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFloorArrowC(ctx, ax, ay, label){
  const palette = WORLD_THEMES[curWorldId()] || WORLD_THEMES[0];
  ctx.save();
  rrC(ctx, ax - 70, ay - 12, 140, 24, palette.uiFrame, 8);
  rrStrokeC(ctx, ax - 70, ay - 12, 140, 24, palette.uiBorder, 1.5, 8);
  ctx.fillStyle = palette.uiAccent;
  ctx.font = '900 9.5px "Nunito",sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, ax, ay + 3.5);
  ctx.restore();
}

function drawWorldBuildingFrameC(ctx, worldId){
  const theme = WORLD_THEMES[worldId] || WORLD_THEMES[0];
  done().forEach((building,index)=>{
    const [, , kind, bx, by, bw, bh] = building;
    if(!bw || !bh || bw < 48 || bh < 42) return;
    const left = bx - bw / 2, top = by - bh / 2, right = bx + bw / 2, bottom = by + bh / 2;
    const room = kind === 'r';
    const trim = theme.uiBorder, frame = theme.uiCard, depth = worldId === 4 ? 8 : 6;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // A shared 2.5D plinth, framed timber and hand-inked outline unify every
    // service building while leaving its interactive interior unobstructed.
    ctx.fillStyle = 'rgba(25,15,8,.2)';
    ctx.beginPath(); ctx.ellipse(bx + 4, bottom - 2, bw * .47, Math.max(7, depth), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = worldId === 4 ? '#0b1727' : worldId === 2 ? '#392a20' : '#4b3626';
    ctx.beginPath();
    ctx.moveTo(left + 4, bottom - 13); ctx.lineTo(right - 4, bottom - 13);
    ctx.lineTo(right + 2, bottom - 5); ctx.lineTo(right - 2, bottom + 1);
    ctx.lineTo(left + 7, bottom + 1); ctx.lineTo(left - 2, bottom - 5); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#25190f'; ctx.lineWidth = 2.2; ctx.stroke();

    // Raised corner posts and twin cornices make the flat map read as a small
    // illustrated resort model rather than unframed colored rectangles.
    const postW = room ? 8 : 10;
    [[left + 4, top + 4], [right - postW - 4, top + 4],
      [left + 4, bottom - 25], [right - postW - 4, bottom - 25]].forEach(([px,py],postIndex)=>{
      box25DC(ctx, px, py, postW, 20, frame, worldId === 4 ? '#0a1722' : '#4b3626', 4, 3, '#24170f');
      ctx.fillStyle = postIndex < 2 ? trim : 'rgba(255,255,255,.48)';
      ctx.fillRect(px + 2, py + 2, 2, 15);
    });
    rrC(ctx, left + 7, top + 3, bw - 14, 8, frame, 4);
    rrStrokeC(ctx, left + 7, top + 3, bw - 14, 8, trim, worldId === 4 ? 2.2 : 1.7, 4);
    ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(left + 13, top + 5); ctx.lineTo(right - 13, top + 5); ctx.stroke();

    // Biome-specific architectural trim: masonry, bamboo, alpine snow,
    // palace gilding, neon ribs, or woven canvas/acacia.
    if(worldId === 0){
      ctx.strokeStyle = 'rgba(255,239,197,.6)'; ctx.lineWidth = 1;
      for(let seam = left + 22; seam < right - 14; seam += 44){
        ctx.beginPath(); ctx.moveTo(seam, bottom - 16); ctx.lineTo(seam + 8, bottom - 13); ctx.stroke();
      }
      rrC(ctx, bx - 20, top + 16, 40, 8, '#b72a31', 3);
      for(let stripe = -15; stripe <= 15; stripe += 10) ctx.fillRect(bx + stripe, top + 17, 4, 6);
    }else if(worldId === 1){
      ctx.strokeStyle = 'rgba(255,240,194,.72)'; ctx.lineWidth = 1.4;
      for(let seam = left + 15; seam < right - 10; seam += 18){
        ctx.beginPath(); ctx.moveTo(seam, bottom - 16); ctx.lineTo(seam + 5, bottom - 12); ctx.stroke();
      }
      ctx.strokeStyle = trim; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(left + 15, top + 16); ctx.quadraticCurveTo(bx, top + 25, right - 15, top + 16); ctx.stroke();
    }else if(worldId === 2){
      ctx.fillStyle = 'rgba(250,253,255,.96)';
      ctx.beginPath(); ctx.moveTo(left + 7, top + 9); ctx.quadraticCurveTo(bx, top - 2, right - 7, top + 9); ctx.lineTo(right - 13, top + 16); ctx.quadraticCurveTo(bx, top + 10, left + 13, top + 16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#9bd5ef'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = 'rgba(224,190,146,.8)'; ctx.lineWidth = 2;
      for(let seam = left + 16; seam < right - 12; seam += 38){ctx.beginPath();ctx.moveTo(seam,bottom-19);ctx.lineTo(seam,bottom-13);ctx.stroke();}
    }else if(worldId === 3){
      ctx.strokeStyle = trim; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx - 24, top + 12); ctx.quadraticCurveTo(bx, top - 5, bx + 24, top + 12); ctx.stroke();
      for(let ornament = -1; ornament <= 1; ornament++){
        ctx.fillStyle = ornament === 0 ? '#fff0a8' : trim;
        ctx.beginPath(); ctx.arc(bx + ornament * 15, top + 17, ornament === 0 ? 2.3 : 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }else if(worldId === 4){
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = trim; ctx.shadowBlur = 7;
      ctx.strokeStyle = trim; ctx.lineWidth = 1.6;
      ctx.strokeRect(left + 3, top + 2, bw - 6, bh - 17);
      ctx.restore();
      for(let node = left + 20; node < right - 12; node += 42){
        ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(node, bottom - 16, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }else{
      ctx.strokeStyle = 'rgba(245,211,140,.72)'; ctx.lineWidth = 1.2;
      for(let slat = left + 20; slat < right - 12; slat += 26){
        ctx.beginPath(); ctx.moveTo(slat, bottom - 18); ctx.lineTo(slat + 5, bottom - 13); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,220,146,.42)';
      for(let panel = -1; panel <= 1; panel++){
        ctx.beginPath(); ctx.moveTo(bx + panel * 24 - 10, top + 15); ctx.lineTo(bx + panel * 24, top + 22); ctx.lineTo(bx + panel * 24 + 10, top + 15); ctx.fill();
      }
    }
    ctx.restore();
  });
}

function rebuildStaticBg(){
  if(!bgCanvas){
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = WORLD_W;
    bgCanvas.height = WORLD_H;
    bgCtx = bgCanvas.getContext('2d', { alpha: false });
  }
  const c = bgCtx;
  const wId = curWorldId(), rl = curRl();
  const palette = WORLD_THEMES[wId] || WORLD_THEMES[0];
  const signNames = ['METROPOLITAN GRAND HOTEL', 'SUNSET BEACH RESORT', 'ALPINE SKI RESORT', 'ROYAL PALACE', 'CYBER ISLAND', 'SAFARI RESORT'];
  const thm = {
    out: palette.outdoor, turfAlt: palette.outdoorAlt, path: palette.road, mat: palette.carpet,
    carpet: palette.carpet, carpetTrim: palette.carpetTrim, floor: palette.floor,
    floorLine: palette.floorLine, sign: signNames[wId] || signNames[0]
  };
  const activeTheme = (G && G.S && HOTEL_THEMES.find(t => t.id === G.S.theme)) || HOTEL_THEMES[0];

  c.fillStyle = thm.out; c.fillRect(0, 0, WORLD_W, WORLD_H);
  c.fillStyle = thm.turfAlt;
  for(let gx = 0; gx < WORLD_W; gx += 64){
    for(let gy = 0; gy < WORLD_H; gy += 64){
      if(((gx + gy) / 64) % 2 === 0) c.fillRect(gx, gy, 64, 64);
    }
  }

  for(let i = 0; i < 520; i++){
    const tx = (i * 197 + 41) % WORLD_W, ty = 1160 + ((i * 53) % 90);
    if(ty > 1240) continue;
    c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.ellipse(tx, ty, 5, 2, 0, 0, Math.PI * 2); c.fill();
    if(i % 9 === 0 && (wId === 0 || wId === 2)){ c.fillStyle = ['#ff6b81', '#ffd23f', '#ffffff'][i % 3]; c.beginPath(); c.arc(tx + 4, ty - 2, 2.2, 0, Math.PI * 2); c.fill(); }
  }

  c.fillStyle = thm.path; c.fillRect(0, 1245, WORLD_W, 215);
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, 1260, WORLD_W, 90);
  c.fillStyle = '#e9dfc9'; c.fillRect(0, 1238, WORLD_W, 20);
  c.fillStyle = 'rgba(120,90,50,0.25)';
  for(let sx = 0; sx < WORLD_W; sx += 60) c.fillRect(sx, 1238, 2, 20);
  c.fillStyle = wId === 1 ? '#f2dc9c' : wId === 2 ? '#d7e3ed' : wId === 4 ? '#00d9e8' : '#2f3b52'; c.fillRect(0, 1258, WORLD_W, 5);
  c.fillStyle = '#b7c3d6'; c.fillRect(0, 1446, WORLD_W, 14);
  c.fillStyle = wId === 2 ? '#fff' : wId === 4 ? '#00f0ff' : '#fcd34d';
  for(let lx = 24; lx < WORLD_W; lx += 76) c.fillRect(lx, 1349, 42, 6);
  if(wId === 0){
    c.fillStyle = 'rgba(248,250,252,.92)';
    for(let lx = 72; lx < WORLD_W; lx += 220) for(let stripe = 0; stripe < 5; stripe++) c.fillRect(lx + stripe * 18, 1266, 10, 38);
  }

  rrC(c, 486, 1155, 188, 92, wId === 4 ? '#263b4c' : wId === 3 ? '#FAF8F5' : '#e9dfc9', 8);
  rrStrokeC(c, 486, 1155, 188, 92, palette.carpetTrim, 2.2, 8);
  rrC(c, 525, 1155, 110, 92, activeTheme.carpet || thm.mat, 5);
  rrStrokeC(c, 525, 1155, 110, 92, thm.carpetTrim, 2.5, 5);

  [[1040, 1195], [1440, 1195], [1860, 1195], [2180, 1195], [140, 1195]].forEach(([tx, ty]) => drawTreeC(c, tx, ty, wId, 1));
  [[445, 1185], [715, 1185], [375, 1195], [785, 1195], [270, 1200], [900, 1200], [1240, 1200], [1650, 1200], [2030, 1200]].forEach(([bx, by]) => drawSceneryBushC(c, bx, by, wId));
  [[330, 1215], [840, 1215], [1140, 1215], [1540, 1215], [1950, 1215]].forEach(([fx, fy]) => drawFlowerBedC(c, fx, fy, 5));

  const floorW = WORLD_W - 44;
  rrC(c, 26, 44, floorW, 1138, 'rgba(15,23,42,0.25)', 20);

  const baseFloor = activeTheme.floor || thm.floor;
  rrC(c, 20, 35, floorW, 1135, baseFloor, 18);
  drawFloorTilesC(c, 20, 35, floorW, 1135, thm.floorLine, 64, wId);

  const carpetCol = activeTheme.carpet || thm.carpet;
  rrC(c, 528, 895, 104, 245, carpetCol, 10);
  rrStrokeC(c, 528, 895, 104, 245, thm.carpetTrim, 2, 10);
  rrC(c, 120, 405, 920, 22, 'rgba(217,119,6,0.15)', 8);
  rrC(c, 120, 630, 920, 22, 'rgba(217,119,6,0.15)', 8);

  drawFloorArrowC(c, 1270, 640, 'VÝCHODNÉ KRÍDLO ➔');
  drawFloorArrowC(c, 1270, 1130, 'VÝCHODNÉ KRÍDLO ➔');
  drawFloorArrowC(c, 1650, 682, 'VIP ZÓNA ➔');

  LAMP_SPOTS.forEach(([lx, ly]) => drawWallLampC(c, lx, ly, 36));

  const wallTop = activeTheme.wallTop || (wId === 1 ? '#bae6fd' : wId === 2 ? '#f1f5f9' : wId === 3 ? '#581c87' : '#f1dfbd');
  const wallFront = activeTheme.wallFront || (wId === 1 ? '#0369a1' : wId === 2 ? '#64748b' : wId === 3 ? '#3b0764' : '#b5834f');
  box25DC(c, 20, 26, floorW, 16, wallTop, wallFront, 9, 6, '#0f172a');
  box25DC(c, 20, 26, 16, 1144, wallTop, wallFront, 8, 6, '#0f172a');
  box25DC(c, WORLD_W - 36, 26, 16, 1144, wallTop, wallFront, 8, 6, '#0f172a');
  box25DC(c, 20, 1148, 505, 18, wallTop, wallFront, 9, 6, '#0f172a');
  box25DC(c, 635, 1148, WORLD_W - 655, 18, wallTop, wallFront, 9, 6, '#0f172a');

  rrC(c, SUP_ROOM.x, SUP_ROOM.y, SUP_ROOM.w, SUP_ROOM.h, techPattern, 8);
  drawRoomShellC(c, SUP_ROOM.x, SUP_ROOM.y, SUP_ROOM.w, SUP_ROOM.h, wallTop, wallFront, 'right', SUP_ROOM.doorY, 54);
  box25DC(c, SUP_ROOM.x + 14, SUP_ROOM.y + 16, 44, 78, '#f59e0b', '#b45309', 6, 5, '#1e293b');
  for(let sy = SUP_ROOM.y + 26; sy <= SUP_ROOM.y + 78; sy += 24){
    rrC(c, SUP_ROOM.x + 20, sy, 32, 8, '#fff', 2); rrStrokeC(c, SUP_ROOM.x + 20, sy, 32, 8, '#1e293b', 1.5, 2);
  }
  c.font = '20px serif'; c.fillText('📦', SUP_ROOM.x + 115, SUP_ROOM.y + 56);
  rrC(c, SUP_ROOM.x + 18, SUP_ROOM.y - 8, 132, 16, '#1e293b', 6);
  c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText(has('Sklad 2 (Rozšírenie)') || has('Sklad 2 (Plážový Sklad)') || has('Zásobovací Sklad 2') ? '📦 SKLAD I & II (+3)' : '📦 SKLAD ZÁSOB', SUP_ROOM.x + 84, SUP_ROOM.y + 3);

  rrC(c, WC_ROOM.x, WC_ROOM.y, WC_ROOM.w, WC_ROOM.h, bathPattern, 8);
  drawRoomShellC(c, WC_ROOM.x, WC_ROOM.y, WC_ROOM.w, WC_ROOM.h, wallTop, wallFront, 'right', WC_ROOM.doorY, 54);
  box25DC(c, WC_ROOM.x + 12, WC_ROOM.y + 75, 62, 10, '#0284c7', '#0369a1', 5, 3, '#1e293b');
  box25DC(c, WC_PAPER_RACK[0] - 18, WC_PAPER_RACK[1] - 14, 36, 26, '#22c55e', '#15803d', 5, 6, '#1e293b');
  box25DC(c, WC_SINKS[0] - 18, WC_SINKS[1] - 12, 36, 24, '#f8fafc', '#94a3b8', 5, 5, '#1e293b');
  rrC(c, WC_SINKS[0] - 12, WC_SINKS[1] - 8, 24, 6, '#38bdf8', 2);
  c.font = '14px serif'; c.fillText('🚰', WC_SINKS[0], WC_SINKS[1] + 8);
  rrC(c, WC_ROOM.x + 25, WC_ROOM.y - 8, 115, 16, '#1e293b', 6);
  c.fillStyle = '#bae6fd'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText('🚻 TOALETY (WC)', WC_ROOM.x + 82, WC_ROOM.y + 3);

  rrC(c, LAUN_ROOM.x, LAUN_ROOM.y, LAUN_ROOM.w, LAUN_ROOM.h, techPattern, 8);
  drawRoomShellC(c, LAUN_ROOM.x, LAUN_ROOM.y, LAUN_ROOM.w, LAUN_ROOM.h, wallTop, wallFront, 'right', LAUN_ROOM.doorY, 54);
  box25DC(c, LAUNDRY_BASKET[0] - 18, LAUNDRY_BASKET[1] - 14, 36, 26, '#d97706', '#92400e', 5, 5, '#1e293b');
  rrC(c, LAUN_ROOM.x + 25, LAUN_ROOM.y - 8, 115, 16, '#1e293b', 6);
  c.fillStyle = '#7dd3fc'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText('🧺 PRÁČOVŇA', LAUN_ROOM.x + 82, LAUN_ROOM.y + 3);

  rrC(c, RECYC_ROOM.x, RECYC_ROOM.y, RECYC_ROOM.w, RECYC_ROOM.h, techPattern, 8);
  drawRoomShellC(c, RECYC_ROOM.x, RECYC_ROOM.y, RECYC_ROOM.w, RECYC_ROOM.h, wallTop, wallFront, 'left', RECYC_ROOM.doorY, 56);
  rrC(c, RECYC_ROOM.x + 65, RECYC_ROOM.y - 8, 160, 16, '#1e293b', 6);
  c.fillStyle = '#86efac'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText('♻️ RECYKLOVŇA & TRIEDIAREŇ', RECYC_ROOM.x + 145, RECYC_ROOM.y + 3);

  if(wId === 2){
    drawFireplaceC(c, 455, 1070);
    drawSkiRackC(c, 845, 1110);
  }else{
    drawLobbySofaC(c, 455, 1070);
    drawLobbySofaC(c, 845, 1110);
  }
  drawPlantC(c, 498, 882); drawPlantC(c, 662, 882);
  drawPlantC(c, 505, 1135); drawPlantC(c, 655, 1135);

  drawReceptionDeskC(c, 580, 865, wId);
  const deskTheme = WORLD_THEMES[wId] || WORLD_THEMES[0];
  rrC(c, 542, 884, 76, 9, deskTheme.uiFrame, 3);
  c.fillStyle = deskTheme.uiAccent; c.font = '900 7px "Nunito",sans-serif'; c.textAlign = 'center';
  c.fillText('🛎️ RECEPCIA', 580, 891);

  box25DC(c, TIPS_JAR[0] - 12, TIPS_JAR[1] - 10, 24, 20, '#fde047', '#ca8a04', 5, 6, '#1e293b');
  c.font = '13px serif'; c.fillText('🫙', TIPS_JAR[0], TIPS_JAR[1] + 4);

  rrC(c, LUGGAGE_PAD[0] - 32, LUGGAGE_PAD[1] - 18, 72, 36, 'rgba(217,119,6,0.22)', 8);
  rrStrokeC(c, LUGGAGE_PAD[0] - 32, LUGGAGE_PAD[1] - 18, 72, 36, '#d97706', 2, 8);
  c.fillStyle = '#92400e'; c.font = '900 7.5px "Nunito",sans-serif';
  c.fillText('🧳 KUFRE', LUGGAGE_PAD[0] + 4, LUGGAGE_PAD[1] + 26);

  box25DC(c, OFF_ZONE[0] - 45, OFF_ZONE[1] - 17, 90, 34, palette.uiCard, palette.uiFrame, 8, 8, '#1e293b');
  rrStrokeC(c, OFF_ZONE[0] - 41, OFF_ZONE[1] - 13, 82, 26, palette.uiBorder, 1.6, 5);
  rrC(c, OFF_ZONE[0] - 15, OFF_ZONE[1] - 11, 30, 13, wId === 4 ? '#071923' : '#26394a', 3);
  rrStrokeC(c, OFF_ZONE[0] - 15, OFF_ZONE[1] - 11, 30, 13, palette.uiBorder, 1, 3);
  c.fillStyle = palette.uiAccent; c.font = '900 8px "Nunito",sans-serif'; c.fillText('🏢 KANCELÁRIA', OFF_ZONE[0], OFF_ZONE[1] + 9);

  if(hasT('shw')){
    const { x: rx, y: ry, w: rw, h: rh, doorX } = SHW_ROOM;
    rrC(c, rx, ry, rw, rh, bathPattern, 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#38bdf8', '#0284c7', 'bottom', doorX, 56);
    G.showers.forEach((sh, idx) => {
      if(idx > 0) box25DC(c, sh.x - 31, ry + 12, 6, 75, '#7dd3fc', '#0284c7', 5, 2, '#1e293b');
      c.fillStyle = '#475569'; c.beginPath(); c.arc(sh.x, sh.y - 10, 6.5, 0, Math.PI * 2); c.fill();
    });
  }
  if(hasT('gym')){
    const { x: rx, y: ry, w: rw, h: rh, doorX } = GYM_ROOM;
    rrC(c, rx, ry, rw, rh, gymPattern, 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#fb923c', '#c2410c', 'top', doorX, 56);
    G.gym.forEach(gm => {
      box25DC(c, gm.x - 22, gm.y - 22, 44, 34, gm.type === 'treadmill' ? '#475569' : '#1e293b', '#0f172a', 6, 5, '#1e293b');
      c.font = '15px serif'; c.fillText(gm.type === 'treadmill' ? '🏃' : '🏋️', gm.x, gm.y - 2);
    });
    rrC(c, rx + 35, ry + rh - 10, 120, 16, '#1e293b', 6);
    c.fillStyle = '#fed7aa'; c.font = '900 9px "Nunito",sans-serif';
    c.fillText('💪 FITNESS KLUB', rx + 95, ry + rh + 1);
  }
  if(hasT('rest')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = REST_ROOM;
    rrC(c, rx, ry, rw, rh, woodPattern, 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#f59e0b', '#b45309', 'left', doorY, 58);
    box25DC(c, 895, 705, 130, 34, '#f8fafc', '#94a3b8', 7, 7, '#1e293b');
    (G.tables || []).forEach(tbl => {
      box25DC(c, tbl.x - 25, tbl.y - 16, 50, 32, '#f59e0b', '#b45309', 6, 7, '#1e293b');
    });
    rrC(c, rx + 65, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif';
    c.fillText('🍽️ REŠTAURÁCIA & KAVIAREŇ', rx + 145, ry + 3);
  }
  if(hasT('sauna')){
    box25DC(c, 655, 55, 360, 110, '#9a3412', '#7c2d12', 8, 14, '#1e293b');
    rrC(c, 665, 63, 340, 94, '#d97706', 10);
    c.font = '20px serif'; c.fillStyle = '#fff'; c.fillText('🧖 SAUNA & WELLNESS', 835, 115);
  }

  if(hasT('cinema')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CINEMA_ROOM;
    rrC(c, rx, ry, rw, rh, '#2e1065', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#a855f7', '#6b21a8', 'left', doorY, 56);
    box25DC(c, 1185, 234, 190, 22, '#e2e8f0', '#475569', 5, 4, '#0f172a');
    rrC(c, 1192, 238, 176, 13, '#38bdf8', 3);
    (G.cinema || []).forEach(cn => {
      box25DC(c, cn.x - 22, cn.y - 20, 44, 24, '#e11d48', '#881337', 5, 6, '#1e293b');
      c.font = '14px serif'; c.fillText('🍿', cn.x, cn.y - 4);
    });
    rrC(c, rx + 70, ry - 8, 130, 16, '#1e293b', 6);
    c.fillStyle = '#e9d5ff'; c.font = '900 9.5px "Nunito",sans-serif';
    c.fillText('🎬 VIP KINO', rx + 135, ry + 3);
  }
  if(hasT('casino')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CASINO_ROOM;
    rrC(c, rx, ry, rw, rh, '#064e3b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#eab308', '#a16207', 'left', doorY, 56);
    (G.casino || []).forEach((cs, idx) => {
      box25DC(c, cs.x - 22, cs.y - 22, 44, 34, '#16a34a', '#14532d', 6, 9, '#fde047');
      c.font = '16px serif'; c.fillText(idx === 0 ? '🎰' : '🃏', cs.x, cs.y - 1);
    });
    rrC(c, rx + 65, ry - 8, 140, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif';
    c.fillText('🎰 KASÍNO & RULETA', rx + 135, ry + 3);
  }
  if(hasT('skybar')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = SKYBAR_ROOM;
    rrC(c, rx, ry, rw, rh, '#1e293b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#ec4899', '#9d174d', 'left', doorY, 58);
    box25DC(c, 1205, 688, 150, 34, '#f472b6', '#be185d', 7, 8, '#fde047');
    c.font = '16px serif'; c.fillText('🍸 🎶 🍹', 1280, 710);
    (G.skybar || []).forEach(sb => {
      box25DC(c, sb.x - 20, sb.y - 17, 40, 26, '#38bdf8', '#0284c7', 5, 7, '#1e293b');
    });
    rrC(c, rx + 55, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fbcfe8'; c.font = '900 9.5px "Nunito",sans-serif';
    c.fillText('🍹 SKY LOUNGE BAR', rx + 135, ry + 3);
  }
  if(hasT('heli')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = HELI_ROOM;
    rrC(c, rx, ry, rw, rh, '#334155', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#facc15', '#a16207', 'left', doorY, 62);
    c.save();
    c.strokeStyle = '#fde047'; c.lineWidth = 4; c.setLineDash([10, 8]);
    c.beginPath(); c.arc(1280, 1005, 58, 0, Math.PI * 2); c.stroke();
    c.restore();
    c.fillStyle = 'rgba(250,204,21,0.38)'; c.font = '900 42px "Nunito",sans-serif'; c.textAlign = 'center';
    c.fillText('H', 1280, 1020);
    box25DC(c, 1360, 930, 36, 36, '#0284c7', '#0369a1', 5, 6, '#1e293b');
    c.font = '15px serif'; c.fillText('🛋️', 1378, 953);
    rrC(c, rx + 45, ry - 8, 180, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif';
    c.fillText('🚁 STREŠNÝ HELIPORT', rx + 135, ry + 3);
  }

  if(hasT('garden')){
    const { x: rx, y: ry, w: rw, h: rh } = GARDEN_ROOM;
    rrC(c, rx, ry, rw, rh, '#064e3b', 12);
    rrStrokeC(c, rx, ry, rw, rh, '#22c55e', 2, 12);
    drawPlantC(c, rx + 50, ry + 60); drawPlantC(c, rx + 170, ry + 60); drawPlantC(c, rx + 290, ry + 60);
    drawFlowerBedC(c, rx + 110, ry + 82, 4); drawFlowerBedC(c, rx + 230, ry + 82, 4);
    c.fillStyle = '#86efac'; c.font = '900 11px "Nunito",sans-serif'; c.textAlign = 'center';
    c.fillText('🌿 ZIMNÁ ZÁHRADA & RELAX', rx + 170, ry + 24);
  }
  if(hasT('parking')){
    const { x: px, y: py, w: pw, h: ph } = PARK_ZONE;
    rrC(c, px, py, pw, ph, '#1e293b', 8);
    rrStrokeC(c, px, py, pw, ph, '#fde047', 2, 8);
    rrC(c, px + 16, py + ph - 24, pw - 32, 10, '#64748b', 5);
    c.setLineDash([18, 12]); c.strokeStyle = '#fde047'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px + 24, py + ph - 19); c.lineTo(px + pw - 24, py + ph - 19); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#fde047'; c.font = '900 9px "Nunito",sans-serif'; c.textAlign = 'right';
    c.fillText('← VÝCHOD', px + pw - 18, py + ph - 34);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    for(let i = 0; i < 3; i++){
      c.fillRect(px + 30 + i * 110, py + 15, 6, ph - 30);
    }
    c.fillStyle = '#fde047'; c.font = '900 10px "Nunito",sans-serif'; c.textAlign = 'center';
    c.fillText(wId === 1 ? '⚓ PRÍSTAV PRE JACHTY' : (wId === 2 ? '🚠 LANOVKA & PARKOVISKO' : '🅿️ VIP PARKOVISKO'), px + pw / 2, py + 22);
  }
  if(hasT('aquapark')){
    const { x: rx, y: ry, w: rw, h: rh } = AQUA_ROOM;
    box25DC(c, rx, ry, rw, rh, '#0284c7', '#0369a1', 8, 12, '#1e293b');
    rrC(c, rx + 10, ry + 10, rw - 20, rh - 20, '#38bdf8', 10);
    rrC(c, rx + 28, ry + 28, 70, 20, '#facc15', 8); rrStrokeC(c, rx + 28, ry + 28, 70, 20, '#1e293b', 1.8, 8);
    rrC(c, rx + rw - 98, ry + 28, 70, 20, '#f472b6', 8); rrStrokeC(c, rx + rw - 98, ry + 28, 70, 20, '#1e293b', 1.8, 8);
    c.fillStyle = '#fff'; c.font = '900 14px "Nunito",sans-serif'; c.textAlign = 'center';
    c.fillText(wId === 1 ? '🛟 ZÁCHRANNÁ VEŽA & SURF 🏄' : (wId === 2 ? '⛷️ LANOVKA & SKI VLEK 🎿' : '🌊 AQUAPARK & TOBOGANY 🏄'), rx + rw / 2, ry + rh / 2 + 12);
  }
  if(hasT('massage')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = MASSAGE_ROOM;
    rrC(c, rx, ry, rw, rh, '#78350f', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#d97706', '#92400e', 'left', doorY, 56);
    [1590, 1710].forEach(bx => {
      box25DC(c, bx - 26, ry + 48, 52, 76, '#fef3c7', '#b45309', 6, 7, '#1e293b');
      rrC(c, bx - 18, ry + 54, 36, 14, '#fff', 4);
      rrC(c, bx - 22, ry + 84, 44, 24, '#f59e0b', 4);
      c.font = '14px serif'; c.fillText('🕯️', bx, ry + 42);
    });
    drawPlantC(c, rx + rw - 26, ry + rh - 26);
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('💆 MASÁŽE & SPA', rx + 125, ry + 3);
  }
  if(hasT('kids')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = KIDS_ROOM;
    rrC(c, rx, ry, rw, rh, '#047857', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#10b981', '#065f46', 'left', doorY, 56);
    rrC(c, rx + 40, ry + 32, rw - 80, rh - 64, '#fef08a', 14);
    rrStrokeC(c, rx + 40, ry + 32, rw - 80, rh - 64, '#f59e0b', 2, 14);
    box25DC(c, rx + 65, ry + 52, 42, 42, '#ef4444', '#991b1b', 6, 8, '#1e293b');
    box25DC(c, rx + rw - 107, ry + 52, 42, 42, '#38bdf8', '#0284c7', 6, 8, '#1e293b');
    c.font = '18px serif'; c.fillText('🧸', rx + 86, ry + 78); c.fillText('🎨', rx + rw - 86, ry + 78);
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🎈 DETSKÝ KLUB', rx + 125, ry + 3);
  }
  if(hasT('bowling')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = BOWL_ROOM;
    rrC(c, rx, ry, rw, rh, '#1e1b4b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#4f46e5', '#312e81', 'left', doorY, 56);
    [1590, 1710].forEach(lx => {
      rrC(c, lx - 24, ry + 24, 48, 128, '#fde68a', 4);
      rrStrokeC(c, lx - 24, ry + 24, 48, 128, '#92400e', 2, 4);
      rrC(c, lx - 20, ry + 24, 40, 16, '#ef4444', 3);
      c.font = '13px serif'; c.fillText('🎳', lx, ry + 48);
    });
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#c7d2fe'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🎳 BOWLING & HERŇA', rx + 125, ry + 3);
  }
  if(hasT('congress')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CONG_ROOM;
    rrC(c, rx, ry, rw, rh, '#1e293b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#94a3b8', '#475569', 'left', doorY, 58);
    box25DC(c, rx + 65, ry + 54, rw - 130, 88, '#f8fafc', '#94a3b8', 7, 10, '#0f172a');
    rrC(c, rx + 85, ry + 68, rw - 170, 60, '#e2e8f0', 6);
    c.font = '18px serif'; c.fillText('🎤', rx + rw / 2, ry + 42); c.fillText('💐', rx + rw / 2, ry + 104);
    rrC(c, rx + 45, ry - 8, 190, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText(wId === 2 ? '⚡ GEOTERMÁLNA ELEKTRÁREŇ' : '🏛️ KONGRES & SVADBY', rx + 140, ry + 3);
  }
  if(hasT('boutique')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = BOUTIQUE_ROOM;
    rrC(c, rx, ry, rw, rh, '#831843', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#ec4899', '#9d174d', 'left', doorY, 56);
    [1990, 2120].forEach((bx, bi) => {
      box25DC(c, bx - 28, ry + 36, 56, 36, '#fbcfe8', '#be185d', 5, 6, '#1e293b');
      c.font = '16px serif'; c.fillText(bi === 0 ? '👗' : '💇', bx, ry + 59);
    });
    box25DC(c, rx + 45, ry + rh - 44, rw - 90, 22, '#f9a8d4', '#be185d', 4, 5, '#1e293b');
    rrC(c, rx + 45, ry - 8, 180, 16, '#1e293b', 6);
    c.fillStyle = '#fbcfe8'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🛍️ BUTIK & KADERNÍCTVO', rx + 135, ry + 3);
  }
  if(hasT('nightclub')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CLUB_ROOM;
    rrC(c, rx, ry, rw, rh, '#09090b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#a21caf', '#701a75', 'left', doorY, 56);
    const padCols = ['#ec4899', '#38bdf8', '#a855f7', '#facc15'];
    for(let gx = 0; gx < 4; gx++){
      for(let gy = 0; gy < 2; gy++){
        rrC(c, rx + 62 + gx * 54, ry + 48 + gy * 44, 48, 38, padCols[(gx + gy) % 4], 5);
      }
    }
    box25DC(c, rx + rw - 74, ry + 26, 48, 30, '#e879f9', '#701a75', 5, 5, '#fde047');
    c.font = '16px serif'; c.fillText('🎧', rx + rw - 50, ry + 46);
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#f472b6'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🪩 NOČNÝ KLUB', rx + 125, ry + 3);
  }
  if(hasT('rooftop')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = ROOF_ROOM;
    rrC(c, rx, ry, rw, rh, '#1c1917', 8);
    drawRoomShellC(c, rx, ry, rw, rh, '#d97706', '#b45309', 'left', doorY, 56);
    [1990, 2120].forEach(tx => {
      box25DC(c, tx - 26, ry + 54, 52, 42, '#fef3c7', '#92400e', 6, 12, '#1e293b');
      c.font = '16px serif'; c.fillText('🍷', tx, ry + 80);
    });
    drawPlantC(c, rx + rw - 28, ry + rh - 28);
    rrC(c, rx + 45, ry - 8, 190, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🍷 STREŠNÁ REŠTAURÁCIA', rx + 140, ry + 3);
  }
  if(hasT('vipwing')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = VIPW_ROOM;
    rrC(c, rx, ry, rw, rh, '#4c1d95', 10);
    drawRoomShellC(c, rx, ry, rw, rh, '#c084fc', '#7e22ce', 'left', doorY, 62);
    [800, 990].forEach(sy => {
      rrC(c, rx + 44, sy - 60, rw - 88, 120, '#6d28d9', 10);
      rrStrokeC(c, rx + 44, sy - 60, rw - 88, 120, '#fde047', 2, 10);
      box25DC(c, rx + 62, sy - 42, 76, 80, '#facc15', '#b45309', 7, 7, '#1e293b');
      rrC(c, rx + 68, sy - 36, 28, 14, '#fff', 3); rrC(c, rx + 102, sy - 36, 28, 14, '#fff', 3);
      box25DC(c, rx + rw - 110, sy - 38, 46, 34, '#38bdf8', '#0284c7', 5, 8, '#1e293b');
      c.font = '14px serif'; c.fillText('🛁', rx + rw - 87, sy - 17);
    });
    rrC(c, rx + 45, ry - 8, 190, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('👑 SÚKROMNÉ VIP KRÍDLO', rx + 140, ry + 3);
  }

  const rw = getRoomW(), rh = getRoomH(), hw = rw / 2, hh = rh / 2;
  for(let r = 0; r < nrooms(); r++){
    const [rx, ry] = getRoomPos(r), lvl = rl[r] || 1;
    const isVipSuite = (r === 3 || r === 7);

    const roomFloor = isVipSuite ? (wId === 4 ? '#263b4c' : wId === 3 ? '#fbf5e7' : '#f4e6c7') : (thm.roomFloor || woodPattern);
    rrC(c, rx - hw, ry - hh, rw, rh, roomFloor, 8);
    drawFloorTilesC(c, rx - hw, ry - hh, rw, rh, thm.floorLine, 54, wId);
    rrC(c, rx - 36, ry - 26, 86, 62, isVipSuite ? '#a855f7' : (lvl >= 3 ? '#facc15' : lvl === 2 ? '#e11d48' : '#0284c7'), 8);
    rrStrokeC(c, rx - 36, ry - 26, 86, 62, '#fde047', 1.8, 8);

    drawRoomShellC(c, rx - hw, ry - hh, rw, rh, isVipSuite ? '#7e22ce' : wallTop, isVipSuite ? '#581c87' : wallFront, 'bottom', rx, 56);

    rrC(c, rx + 36, ry - hh + 12, hw - 48, 56, bathPattern, 4);
    box25DC(c, rx + 28, ry - hh + 12, 10, 56, wallTop, wallFront, 5, 2, '#1e293b');
    c.font = '14px serif'; c.fillText('🚽', rx + hw - 26, ry - hh + 42);

    if(isVipSuite){
      box25DC(c, rx - 18, ry - hh + 16, 42, 30, '#38bdf8', '#0284c7', 5, 8, '#1e293b');
      c.font = '13px serif'; c.fillText('🛁', rx + 3, ry - hh + 35);
    }

    drawHotelBedC(c, rx - 46, ry - 12, wId, lvl, isVipSuite, !!(G.rooms[r] && G.rooms[r].st === 1), r);
    drawBedsideLampC(c, rx - 88, ry - 25, wId);
    drawWallArtC(c, rx - 46, ry - hh + 6, lvl >= 3 || isVipSuite);
    drawPlantC(c, rx - hw + 22, ry + hh - 24);
    if(lvl >= 2) drawLobbySofaC(c, rx + 50, ry - 4);

    rrC(c, rx - 48, ry - hh - 8, 96, 16, isVipSuite ? '#7e22ce' : '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.textAlign = 'center';
    const rName = wId === 1 ? 'BUNGALOV ' : (wId === 2 ? 'CHATA ' : 'IZBA ');
    c.fillText((isVipSuite ? '👑 VIP ' : rName) + (r + 1) + ' ' + '★'.repeat(lvl), rx, ry - hh + 3);
  }

  drawWorldBuildingFrameC(c, wId);

  // Hotel nameplate is deliberately painted after landscaping so nearby pots never hide it.
  box25DC(c, 480, 1132, 200, 26, '#1e293b', '#0f172a', 6, 8, '#fde047');
  c.fillStyle = '#fde047'; c.font = '900 12px "Nunito",sans-serif'; c.textAlign = 'center';
  c.fillText('🏨 ' + thm.sign, 580, 1149);

  bgDirty = false;
}

function drawCashPile(px, py, amt){
  if(amt <= 0) return;
  const count = Math.min(5, 1 + Math.floor(amt / 45));
  const bob = Math.sin(nowt() / 260 + px) * 1.2;
  for(let i = 0; i < count; i++){
    const oy = py - i * 3.5;
    box25D(px - 13, oy - 6, 26, 12, '#58d36e', '#1c7a12', 3, 3, '#1e293b');
    rr(px - 4, oy - 5, 8, 10, '#ffe14d', 2);
    x.fillStyle = '#7c4a0a'; x.font = '900 7px "Nunito",sans-serif'; x.textAlign = 'center'; x.fillText('$', px, oy + 2);
  }
  if(amt >= 90) drawCoin(x, px + 11, py - count * 3.5 - 6 + bob, 5.5);
  rr(px - 20, py - count * 3.5 - 21 + bob, 40, 14, 'rgba(15,23,42,0.92)', 7);
  rrStroke(px - 20, py - count * 3.5 - 21 + bob, 40, 14, '#ffd23f', 1.4, 7);
  x.fillStyle = '#ffe14d'; x.font = '900 9.5px "Nunito",sans-serif'; x.textAlign = 'center';
  x.fillText('$' + Math.floor(amt), px, py - count * 3.5 - 11 + bob);
}

function drawRoomBadge(bx, by, text, bg = 'rgba(15,23,42,0.94)', fg = '#fde047', border = '#475569'){
  x.font = '900 9.5px "Nunito",sans-serif';
  const tw = Math.ceil(x.measureText(text).width) + 12;
  const bh = 16;
  rr(bx - tw / 2, by - bh / 2, tw, bh, bg, 6);
  rrStroke(bx - tw / 2, by - bh / 2, tw, bh, border, 1.5, 6);
  x.fillStyle = fg;
  x.textAlign = 'center';
  x.fillText(text, bx, by + 3.5);
}

function drawPerson(px, py, shirtColor, walkPhase, moving, label, skinColor = '#fcd34d', pantsColor = '#1e293b', hatType = '', carry = {}, actIcon = '', outfitStyle = 0, characterKind = ''){
  if(!Number.isFinite(px) || !Number.isFinite(py)) return;
  const OL = '#1E140A';
  const motionTime = REDUCED_MOTION ? 0 : nowt() / 1000 + px * .013;
  const idleBob = !moving && !REDUCED_MOTION ? Math.sin(motionTime * 2.15) * 2.25 : 0;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3.5 : idleBob;
  const swing = moving ? Math.sin(walkPhase) * 4.5 : 0;
  const stretch = moving && !REDUCED_MOTION ? Math.sin(walkPhase * 2) * .075 : !REDUCED_MOTION ? Math.sin(motionTime * 2.15) * .02 : 0;
  const lean = REDUCED_MOTION ? 0 : moving ? Math.sin(walkPhase) * .045 : Math.sin(motionTime * 1.1) * .02;
  const world = curWorldId();
  const isPlayer = characterKind === 'player1' || characterKind === 'player2';
  const isStaff = characterKind === 'staff';
  const spriteScale = isPlayer ? 1.38 : isStaff ? 1.24 : 1.16;
  const worldAccent = ['#f5b942', '#38e8d8', '#a3e4ff', '#ffd700', '#00f0ff', '#f59e0b'][world] || '#f5b942';
  if(isPlayer && moving && !REDUCED_MOTION && typeof spawnSparks === 'function'){
    const dustNow = nowt();
    if(dustNow - lastWalkDustAt > 145){
      lastWalkDustAt = dustNow;
      spawnSparks(px + (Math.sin(walkPhase) > 0 ? -6 : 6), py + 12, 2, 'dust');
    }
  }
  if(isPlayer && typeof window !== 'undefined'){
    window.__hotelAnimationAudit = {
      moving: !!moving, bob, stretch, lean,
      dustParticles: typeof parts === 'undefined' ? 0 : parts.filter(particle => particle.kind === 'dust').length
    };
  }
  if(isPlayer){
    const looks = [
      [['#1e3a8a','#1e293b'],['#047857','#7f1d1d']],
      [['#0284c7','#1e293b'],['#f97316','#78350f']],
      [['#1e4f8a','#334155'],['#d97706','#1f2937']],
      [['#7c3aed','#4a194c'],['#6e1d3b','#4a194c']],
      [['#f8fafc','#0f172a'],['#171923','#0f172a']],
      [['#4f772d','#6b4226'],['#9c4c22','#60452b']]
    ][world] || [['#1e3a8a','#1e293b'],['#047857','#7f1d1d']];
    const look = looks[characterKind === 'player1' ? 0 : 1];
    shirtColor = look[0]; pantsColor = look[1];
  }
  x.save();
  x.translate(px, py);
  x.rotate(lean);
  x.scale((1 + stretch) * spriteScale, (1 - stretch) * spriteScale);
  x.translate(-px, -py);

  const hs = String(shirtColor) + String(skinColor);
  let hh = 0; for(let i = 0; i < hs.length; i++) hh = (hh * 31 + hs.charCodeAt(i)) >>> 0;
  const hairCols = ['#3b2314', '#1f1a17', '#c98a2b', '#8a4b1f', '#d9631e', '#6b2d1a'];
  const hairCol = hairCols[hh % hairCols.length];

  const shadowPulse = REDUCED_MOTION ? 1 : 1 + Math.sin(motionTime * 2.15) * .055;
  x.fillStyle = `rgba(20,10,0,${moving ? .27 : .3})`; x.beginPath(); x.ellipse(px, py + 12, 13.5 * shadowPulse, 5.6 / shadowPulse, 0, 0, Math.PI * 2); x.fill();
  if(isPlayer){
    const ring = characterKind === 'player1' ? ['#00A8FF','#005A8D'] : ['#22C55E','#14532D'];
    x.save(); x.globalCompositeOperation = 'lighter';
    x.strokeStyle = ring[0]; x.shadowColor = ring[0]; x.shadowBlur = 8; x.lineWidth = 3;
    x.beginPath(); x.ellipse(px, py + 12, 13, 5.8, 0, 0, Math.PI * 2); x.stroke();
    x.restore();
    x.strokeStyle = ring[1]; x.lineWidth = 1.4;
    x.beginPath(); x.ellipse(px, py + 12, 13, 5.8, 0, 0, Math.PI * 2); x.stroke();
  }
  const l1 = py + 1 - swing * .45, l2 = py + 1 + swing * .45;
  rr(px - 7, l1, 6, 9, pantsColor, 2.5); rr(px + 1, l2, 6, 9, pantsColor, 2.5);
  rrStroke(px - 7, l1, 6, 9, OL, 1.9, 2.5); rrStroke(px + 1, l2, 6, 9, OL, 1.9, 2.5);
  rr(px - 8, l1 + 7, 8, 4.5, '#6b3a1d', 2); rr(px, l2 + 7, 8, 4.5, '#6b3a1d', 2);
  rrStroke(px - 8, l1 + 7, 8, 4.5, OL, 1.6, 2); rrStroke(px, l2 + 7, 8, 4.5, OL, 1.6, 2);

  const by = py - bob;

  rr(px - 14, by - 11 + swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px - 14, by - 11 + swing * .35, 5, 10.5, OL, 1.8, 2.5);
  rr(px + 9, by - 11 - swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px + 9, by - 11 - swing * .35, 5, 10.5, OL, 1.8, 2.5);
  rr(px - 14, by - 11 + swing * .35, 5, 4.5, shirtColor, 2.5);
  rr(px + 9, by - 11 - swing * .35, 5, 4.5, shirtColor, 2.5);

  const torsoWidth = isPlayer ? 22 : 20;
  const torsoTop = by - 14, torsoHeight = 19;
  const jacket = x.createLinearGradient(px - torsoWidth / 2, torsoTop, px + torsoWidth / 2, by + 4);
  jacket.addColorStop(0, 'rgba(255,255,255,.2)');
  jacket.addColorStop(.42, shirtColor);
  jacket.addColorStop(1, 'rgba(15,23,42,.28)');
  rr(px - torsoWidth / 2, torsoTop, torsoWidth, torsoHeight, jacket, 7);
  rrStroke(px - torsoWidth / 2, torsoTop, torsoWidth, torsoHeight, OL, 1.8, 7);
  x.fillStyle = 'rgba(255,255,255,0.32)'; rrPath(px - 8, by - 12, 7, 13, 4); x.fill();
  // Distinct illustrated uniforms: manager lapels, partner's concierge trim, and staff aprons.
  if(isPlayer && characterKind === 'player1'){
    x.fillStyle = world === 4 ? '#e2f8fa' : '#f8fafc'; x.strokeStyle = OL; x.lineWidth = .9;
    x.beginPath(); x.moveTo(px - 4, by - 13); x.lineTo(px, by - 8); x.lineTo(px - 3, by + 1); x.lineTo(px - 9, by - 4); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(px + 4, by - 13); x.lineTo(px, by - 8); x.lineTo(px + 3, by + 1); x.lineTo(px + 9, by - 4); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = world === 3 ? '#ffd700' : '#eab308'; x.strokeStyle = OL; x.lineWidth = .8;
    x.beginPath(); x.moveTo(px, by - 8); x.lineTo(px + 2, by - 4); x.lineTo(px, by + 1); x.lineTo(px - 2, by - 4); x.closePath(); x.fill(); x.stroke();
    [-3, 2].forEach(dy=>{x.fillStyle='#facc15';x.beginPath();x.arc(px+6,by+dy,1.2,0,Math.PI*2);x.fill();});
  }else if(isPlayer && characterKind === 'player2'){
    x.fillStyle = world === 3 ? '#f4d9ed' : world === 4 ? '#101b32' : '#fee2d2';
    x.beginPath(); x.moveTo(px - 4, by - 13); x.lineTo(px, by - 8); x.lineTo(px + 4, by - 13); x.lineTo(px + 2, by + 1); x.lineTo(px - 2, by + 1); x.closePath(); x.fill();
    x.strokeStyle = OL; x.lineWidth = .9; x.stroke();
    x.strokeStyle = world === 3 ? '#ffd700' : world === 4 ? '#f0abfc' : '#f87171'; x.lineWidth = 1.7;
    x.beginPath(); x.moveTo(px - 9, by - 7); x.lineTo(px - 5, by - 2); x.moveTo(px + 9, by - 7); x.lineTo(px + 5, by - 2); x.moveTo(px - 8, by + 1); x.lineTo(px + 8, by + 1); x.stroke();
    [-4, 1, 6].forEach(dy=>{x.fillStyle='#f8e7a2';x.beginPath();x.arc(px+6,by+dy,1,0,Math.PI*2);x.fill();});
  }else if(isStaff){
    if(hatType === 'maid'){
      x.fillStyle = world === 1 ? '#0e7490' : '#f8fafc'; x.strokeStyle = OL; x.lineWidth = 1;
      x.beginPath(); x.moveTo(px - 7, by - 5); x.lineTo(px + 7, by - 5); x.lineTo(px + 9, by + 4); x.lineTo(px - 9, by + 4); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = worldAccent; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px - 6, by - 12); x.lineTo(px - 3, by - 5); x.moveTo(px + 6, by - 12); x.lineTo(px + 3, by - 5); x.stroke();
    }else if(hatType === 'chef'){
      x.strokeStyle = '#f8fafc'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px - 6, by - 7); x.lineTo(px + 6, by - 7); x.stroke();
      [-3, 2].forEach(dy=>{x.fillStyle='#f8fafc';x.beginPath();x.arc(px+5,by+dy,1.1,0,Math.PI*2);x.fill();});
    }else if(hatType === 'bellboy'){
      x.strokeStyle = '#fde047'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px - 8, by - 4); x.lineTo(px + 8, by - 4); x.stroke();
      x.fillStyle = '#fde047'; x.beginPath(); x.arc(px, by - 6, 1.4, 0, Math.PI * 2); x.fill();
    }
  }
  if(outfitStyle === 1){
    x.fillStyle = '#facc15'; x.fillRect(px - 9, by - 11, 18, 2);
  }else if(outfitStyle === 2){
    x.fillStyle = '#f8fafc'; x.fillRect(px - 7, by - 12, 14, 3);
  }else if(outfitStyle === 3){
    x.fillStyle = '#fb7185'; x.fillRect(px - 11, by - 7, 22, 2);
  }
  // A readable silhouette and role uniform remain visible at the game's mobile zoom.
  if(isPlayer){
    x.fillStyle = worldAccent;
    x.beginPath(); x.moveTo(px - 8, by - 12); x.lineTo(px, by - 7); x.lineTo(px + 8, by - 12);
    x.lineTo(px + 5, by - 4); x.lineTo(px, by - 1); x.lineTo(px - 5, by - 4); x.closePath(); x.fill();
    x.strokeStyle = OL; x.lineWidth = 1.1; x.stroke();
    x.fillStyle = characterKind === 'player1' ? '#facc15' : '#5eead4';
    x.beginPath(); x.arc(px + 6, by - 8, 2.4, 0, Math.PI * 2); x.fill();
    x.strokeStyle = OL; x.lineWidth = 1; x.stroke();
    if(characterKind === 'player1'){
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - 2, by - 10); x.lineTo(px + 2, by - 10); x.lineTo(px, by - 6); x.closePath(); x.fill();
      x.fillStyle = '#facc15'; x.beginPath(); x.moveTo(px, by - 7); x.lineTo(px + 2.2, by - 2); x.lineTo(px, by); x.lineTo(px - 2.2, by - 2); x.closePath(); x.fill();
    }else{
      rr(px - 7, by - 5, 5, 3, '#f8fafc', 1); rrStroke(px - 7, by - 5, 5, 3, OL, .8, 1);
      rr(px + 2, by - 5, 5, 3, '#f8fafc', 1); rrStroke(px + 2, by - 5, 5, 3, OL, .8, 1);
    }
    if(world === 1){
      [[-5,-8],[2,-6],[6,-9],[-1,-2]].forEach(([ox,oy],i)=>{
        x.fillStyle=i%2?'#f8e7a2':'#fff7e2';x.beginPath();x.arc(px+ox,by+oy,1.1,0,Math.PI*2);x.fill();
      });
    }else if(world === 2){
      rr(px-8,by-3,16,3,'#7dd3fc',1.5);rrStroke(px-8,by-3,16,3,OL,.8,1.5);
    }else if(world === 3){
      x.strokeStyle='#ffe7a3';x.lineWidth=1.2;x.beginPath();x.moveTo(px-8,by-4);x.lineTo(px,by-1);x.lineTo(px+8,by-4);x.stroke();
    }else if(world === 4){
      x.strokeStyle='#67e8f9';x.lineWidth=1.4;x.beginPath();x.moveTo(px-7,by-8);x.lineTo(px-3,by-4);x.lineTo(px-7,by);x.moveTo(px+7,by-8);x.lineTo(px+3,by-4);x.lineTo(px+7,by);x.stroke();
      rr(px-2.5,by-8,5,7,'#0e7490',1.5);rrStroke(px-2.5,by-8,5,7,'#a5f3fc',.8,1.5);
    }else if(world === 5){
      x.fillStyle='rgba(120,75,30,.82)';x.beginPath();x.moveTo(px-7,by-11);x.lineTo(px-4,by-4);x.lineTo(px+4,by-4);x.lineTo(px+7,by-11);x.closePath();x.fill();x.strokeStyle=OL;x.lineWidth=1;x.stroke();
      rr(px-5,by-7,3,2.5,'#f4ca72',.7);rr(px+2,by-7,3,2.5,'#f4ca72',.7);
    }
  }else if(isStaff){
    const serviceUniform = hatType === 'maid' || hatType === 'chef' || hatType === 'bellboy';
    if(serviceUniform){
      rr(px - 8, by - 5, 16, 7, world === 1 ? '#f1f5f9' : '#f8fafc', 3);
      rrStroke(px - 8, by - 5, 16, 7, OL, 1.1, 3);
      x.strokeStyle = worldAccent; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px - 5, by - 4); x.lineTo(px - 5, by + 1); x.moveTo(px + 5, by - 4); x.lineTo(px + 5, by + 1); x.stroke();
    }else{
      x.fillStyle = worldAccent;
      x.fillRect(px - 1, by - 10, 2, 7);
      [[-4, -8], [4, -8], [-4, -4], [4, -4]].forEach(([ox, oy]) => {
        x.fillStyle = '#fff4c2'; x.beginPath(); x.arc(px + ox, by + oy, 1, 0, Math.PI * 2); x.fill();
      });
    }
    // Small outlined role badge on every uniform, keyed to the world palette.
    rr(px + 5, by - 11, 4.5, 5, worldAccent, 1.5); rrStroke(px + 5, by - 11, 4.5, 5, OL, .9, 1.5);
  }else if(world === 1){
    // Beach guests get a simple flower/leaf-print shirt instead of a plain block of colour.
    [[-5, -9], [2, -7], [6, -10], [-1, -3]].forEach(([ox, oy], i) => {
      x.fillStyle = i % 2 ? '#fff2a8' : '#fefefe';
      x.beginPath(); x.arc(px + ox, by + oy, 1.2, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#f59e0b'; x.beginPath(); x.arc(px + ox, by + oy, .45, 0, Math.PI * 2); x.fill();
    });
  }else if(world === 2){
    rr(px - 8, by - 3, 16, 3, '#7dd3fc', 1.5);
    rrStroke(px - 8, by - 3, 16, 3, OL, .8, 1.5);
    x.fillStyle = '#fff'; x.fillRect(px - 4, by - 2, 2, 1); x.fillRect(px + 2, by - 2, 2, 1);
  }else if(world === 3){
    x.strokeStyle = '#ffe7a3'; x.lineWidth = 1.25;
    x.beginPath(); x.moveTo(px - 8, by - 4); x.lineTo(px, by - 1); x.lineTo(px + 8, by - 4); x.stroke();
    x.fillStyle = '#ffd700'; x.beginPath(); x.arc(px, by - 2, 1.5, 0, Math.PI * 2); x.fill();
  }else if(world === 4){
    x.strokeStyle = '#67e8f9'; x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(px - 7, by - 8); x.lineTo(px - 3, by - 4); x.lineTo(px - 7, by); x.moveTo(px + 7, by - 8); x.lineTo(px + 3, by - 4); x.lineTo(px + 7, by); x.stroke();
    rr(px - 2.5, by - 8, 5, 7, '#0e7490', 1.5); rrStroke(px - 2.5, by - 8, 5, 7, '#a5f3fc', .8, 1.5);
  }else{
    // Safari-style utility vest with visible pockets and a diagonal strap.
    x.fillStyle = 'rgba(120, 75, 30, .82)';
    x.beginPath(); x.moveTo(px - 7, by - 11); x.lineTo(px - 4, by - 4); x.lineTo(px + 4, by - 4); x.lineTo(px + 7, by - 11); x.closePath(); x.fill();
    x.strokeStyle = OL; x.lineWidth = 1; x.stroke();
    rr(px - 5, by - 7, 3, 2.5, '#f4ca72', .7); rr(px + 2, by - 7, 3, 2.5, '#f4ca72', .7);
  }
  x.fillStyle = 'rgba(0,0,0,0.12)'; rrPath(px - 9, by - 1.5, 18, 4, 3); x.fill();
  rrStroke(px - 10, by - 13, 20, 16, OL, 2.2, 7);

  if(hatType === 'tie'){
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - 4.5, by - 13); x.lineTo(px + 4.5, by - 13); x.lineTo(px, by - 6.5); x.closePath(); x.fill();
    x.fillStyle = '#ef4444'; x.strokeStyle = OL; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px - 1.6, by - 12); x.lineTo(px + 1.6, by - 12); x.lineTo(px + 2.2, by - 4); x.lineTo(px, by - 2.5); x.lineTo(px - 2.2, by - 4); x.closePath(); x.fill(); x.stroke();
  }else if(hatType === 'bellboy'){
    x.fillStyle = '#fde047';
    [[-3.5, -11], [1.5, -11], [-3.5, -7], [1.5, -7]].forEach(([ox, oy]) => { x.beginPath(); x.arc(px + ox + 1, by + oy + 1, 1.1, 0, Math.PI * 2); x.fill(); });
  }else if(hatType === 'hero'){
    x.fillStyle = '#fde047'; x.strokeStyle = OL; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(px, by - 11); x.lineTo(px + 4, by - 6); x.lineTo(px, by - 2); x.lineTo(px - 4, by - 6); x.closePath(); x.fill(); x.stroke();
  }else if(hatType === 'sec'){
    x.fillStyle = '#fde047'; x.strokeStyle = OL; x.lineWidth = 1.1; x.beginPath(); x.arc(px + 4.5, by - 8, 2.6, 0, Math.PI * 2); x.fill(); x.stroke();
  }

  const hx = px, hy = by - 23, hr = 11.5;
  x.fillStyle = hairCol; x.strokeStyle = OL; x.lineWidth = 1.6;
  if(characterKind === 'player2' || (isStaff && hatType === 'maid')){
    x.beginPath(); x.ellipse(hx + 8, hy - 5, 5.2, 7, .35, 0, Math.PI * 2); x.fill(); x.stroke();
    x.beginPath(); x.arc(hx - 7, hy - 9, 5.4, 0, Math.PI * 2); x.fill(); x.stroke();
  }else if(isPlayer || isStaff){
    x.beginPath(); x.ellipse(hx, hy - 3, 12.2, 10.2, 0, Math.PI, Math.PI * 2); x.fill(); x.stroke();
  }
  x.fillStyle = skinColor; x.strokeStyle = OL; x.lineWidth = 2.2;
  x.beginPath(); x.arc(hx, hy, hr, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = skinColor;
  x.beginPath(); x.arc(hx - hr + 0.5, hy + 1.5, 2.6, 0, Math.PI * 2); x.fill(); x.stroke();
  x.beginPath(); x.arc(hx + hr - 0.5, hy + 1.5, 2.6, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = skinColor; x.beginPath(); x.arc(hx, hy, hr - 1, 0, Math.PI * 2); x.fill();

  x.save(); x.beginPath(); x.arc(hx, hy, hr + 0.4, 0, Math.PI * 2); x.clip();
  x.fillStyle = hairCol; x.beginPath();
  x.moveTo(hx - hr - 2, hy - 1); x.quadraticCurveTo(hx - 6, hy - 6.5, hx + 1, hy - 5); x.quadraticCurveTo(hx + 7, hy - 7, hx + hr + 2, hy - 1);
  x.lineTo(hx + hr + 2, hy - hr - 3); x.lineTo(hx - hr - 2, hy - hr - 3); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.22)'; x.beginPath(); x.ellipse(hx - 4, hy - 8, 4.5, 2, -0.4, 0, Math.PI * 2); x.fill();
  x.restore();
  x.strokeStyle = OL; x.lineWidth = 2.2; x.beginPath(); x.arc(hx, hy, hr, 0, Math.PI * 2); x.stroke();

  [-4.2, 4.2].forEach(ox => {
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(hx + ox, hy + 1.2, 2.7, 3.2, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = OL; x.beginPath(); x.arc(hx + ox + 0.3, hy + 1.7, 1.7, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(hx + ox + 0.9, hy + 0.9, 0.7, 0, Math.PI * 2); x.fill();
  });
  if(characterKind === 'player2'){
    x.strokeStyle = '#2a1712'; x.lineWidth = 1;
    [-4.2, 4.2].forEach(ox=>{x.beginPath();x.moveTo(hx+ox-2.4,hy-2.5);x.lineTo(hx+ox,hy-3.2);x.lineTo(hx+ox+2.4,hy-2.5);x.stroke();});
  }
  x.fillStyle = 'rgba(255,100,120,0.42)';
  x.beginPath(); x.ellipse(hx - 7, hy + 5.5, 2.4, 1.5, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(hx + 7, hy + 5.5, 2.4, 1.5, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#7c2d12'; x.lineWidth = 1.4; x.lineCap = 'round';
  x.beginPath(); x.arc(hx, hy + 5.2, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  x.strokeStyle = '#5b341e'; x.lineWidth = 1;
  [-4.2, 4.2].forEach(ox => { x.beginPath(); x.moveTo(hx + ox - 2.3, hy - 2.8); x.lineTo(hx + ox + 2.3, hy - 2.8); x.stroke(); });
  x.fillStyle = '#9a5b3b'; x.beginPath(); x.ellipse(hx, hy + 3.1, 1.1, 1.6, 0, 0, Math.PI * 2); x.fill();
  x.lineCap = 'butt';

  const hb = by - 3;
  if(hatType === 'chef'){
    x.fillStyle = '#fff'; x.strokeStyle = OL; x.lineWidth = 1.9;
    x.beginPath(); x.arc(px - 6, hb - 37, 5.5, 0, Math.PI * 2); x.arc(px, hb - 40, 6.5, 0, Math.PI * 2); x.arc(px + 6, hb - 37, 5.5, 0, Math.PI * 2); x.fill(); x.stroke();
    rr(px - 8.5, hb - 35, 17, 8, '#fff', 3); rrStroke(px - 8.5, hb - 35, 17, 8, OL, 1.9, 3);
  }else if(hatType === 'bellboy'){
    rr(px - 8, hb - 35, 16, 8, '#dc2626', 3); rrStroke(px - 8, hb - 35, 16, 8, OL, 1.9, 3);
    rr(px - 8, hb - 29.5, 16, 2.4, '#fde047', 1);
  }else if(hatType === 'cap'){
    rr(px - 9, hb - 34, 18, 7, '#dc2626', 4); rrStroke(px - 9, hb - 34, 18, 7, OL, 1.8, 4);
    rr(px - 1, hb - 29, 14, 3.4, '#b91c1c', 1.7); rrStroke(px - 1, hb - 29, 14, 3.4, OL, 1.4, 1.7);
  }else if(hatType === 'beanie'){
    rr(px - 9.5, hb - 35, 19, 8, '#f59e0b', 5); rrStroke(px - 9.5, hb - 35, 19, 8, OL, 1.8, 5);
    x.fillStyle = '#fff'; x.strokeStyle = OL; x.lineWidth = 1.4; x.beginPath(); x.arc(px, hb - 36.5, 3, 0, Math.PI * 2); x.fill(); x.stroke();
  }else if(hatType === 'hero'){
    rr(px - 11, by - 27, 22, 6, '#1e293b', 3);
    x.fillStyle = '#fff'; [-4.2, 4.2].forEach(ox => { x.beginPath(); x.ellipse(hx + ox, by - 24, 2.6, 1.6, 0, 0, Math.PI * 2); x.fill(); });
  }else if(hatType === 'crown' || hatType === 'vip'){
    x.fillStyle = '#ffd23f'; x.strokeStyle = OL; x.lineWidth = 1.8;
    x.beginPath(); x.moveTo(px - 8, hb - 31); x.lineTo(px - 6.5, hb - 40); x.lineTo(px - 2.5, hb - 35); x.lineTo(px, hb - 42); x.lineTo(px + 2.5, hb - 35); x.lineTo(px + 6.5, hb - 40); x.lineTo(px + 8, hb - 31); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#ef4444'; x.beginPath(); x.arc(px, hb - 34, 1.4, 0, Math.PI * 2); x.fill();
  }else if(hatType === 'maid'){
    rr(px - 8, hb - 35, 16, 5, '#fff', 2.5); rrStroke(px - 8, hb - 35, 16, 5, OL, 1.6, 2.5);
  }else if(hatType === 'thief'){
    rr(px - 11, by - 27, 22, 6, '#0f172a', 3);
    x.fillStyle = '#fff'; [-4.2, 4.2].forEach(ox => { x.beginPath(); x.ellipse(hx + ox, by - 24, 2.4, 1.4, 0, 0, Math.PI * 2); x.fill(); });
  }
  if(isStaff){
    if(hatType === 'chef'){
      x.strokeStyle = OL; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px + 11, by - 6); x.lineTo(px + 18, by - 2); x.stroke();
      x.fillStyle = '#475569'; x.strokeStyle = OL; x.lineWidth = 1.3;
      x.beginPath(); x.ellipse(px + 21, by - 1, 6, 3.2, .2, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(px + 19, by - 6, 2, 0, Math.PI * 2); x.arc(px + 23, by - 7, 2.3, 0, Math.PI * 2); x.fill();
    }else if(hatType === 'maid'){
      x.strokeStyle = OL; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px - 12, by - 3); x.lineTo(px - 17, by + 8); x.stroke();
      x.strokeStyle = '#d9f3ff'; x.lineWidth = 2.3; x.beginPath(); x.moveTo(px - 21, by + 7); x.lineTo(px - 13, by + 10); x.stroke();
      x.strokeStyle = '#f8fafc'; x.lineWidth = 1;
      for(let i=0;i<4;i++){x.beginPath();x.moveTo(px-20+i*2,by+7);x.lineTo(px-22+i*2,by+4);x.stroke();}
    }else if(hatType === 'bellboy'){
      rr(px - 21, by - 6, 8, 10, '#9a6639', 2); rrStroke(px - 21, by - 6, 8, 10, OL, 1.2, 2);
      rr(px - 19, by - 9, 4, 3, '#d9ad67', 1);
    }
  }
  if(isPlayer){
    if(world === 1){
      x.fillStyle = 'rgba(15,23,42,.82)'; x.strokeStyle = OL; x.lineWidth = 1.1;
      [-4.2,4.2].forEach(ox=>{rr(px+ox-3,hy,6,3,'#163044',1.2);rrStroke(px+ox-3,hy,6,3,OL,1.1,1.2);});
      x.beginPath();x.moveTo(hx-1,hy+1);x.lineTo(hx+1,hy+1);x.stroke();
    }else if(world === 2){
      rr(px-9,hy-12,18,8,'#1e4f8a',5);rrStroke(px-9,hy-12,18,8,OL,1.5,5);
      x.fillStyle='#f8fafc';x.beginPath();x.arc(px,hy-12,2.2,0,Math.PI*2);x.fill();
    }else if(world === 3){
      x.strokeStyle='#ffd700';x.lineWidth=1.7;x.beginPath();x.moveTo(px-8,hy-10);x.lineTo(px-6,hy-14);x.lineTo(px-2,hy-11);x.lineTo(px,hy-16);x.lineTo(px+3,hy-11);x.lineTo(px+7,hy-14);x.lineTo(px+8,hy-10);x.stroke();
      x.fillStyle='#e85d75';x.beginPath();x.arc(px,hy-12,1.2,0,Math.PI*2);x.fill();
    }else if(world === 4){
      rr(px-10,hy-1,20,5,'#22d3ee',2.5);rrStroke(px-10,hy-1,20,5,OL,1.3,2.5);
      x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(0,240,255,.28)';x.beginPath();x.ellipse(px,hy+1,14,7,0,0,Math.PI*2);x.fill();x.restore();
    }else if(world === 5){
      x.fillStyle='#d6aa62';x.strokeStyle=OL;x.lineWidth=1.5;x.beginPath();x.ellipse(px,hy-8,11,3,0,0,Math.PI*2);x.fill();x.stroke();
      rr(px-6,hy-14,12,7,'#a96d35',3);rrStroke(px-6,hy-14,12,7,OL,1.2,3);
    }
    // Host carries a clipboard; the co-op partner carries a keycard and travel case.
    if(characterKind === 'player1'){
      rr(px+11,by-14,8,12,world===4?'#083344':'#ad763e',1.8);rrStroke(px+11,by-14,8,12,OL,1.1,1.8);
      rr(px+13,by-17,4,3,worldAccent,1);rr(px+13,by-11,4,1,'#f8fafc',.5);rr(px+13,by-8,4,1,'#f8fafc',.5);
    }else{
      rr(px+11,by-10,9,10,world===4?'#22202d':'#9a6639',2.5);rrStroke(px+11,by-10,9,10,OL,1.2,2.5);
      rr(px+13,by-7,5,3,world===4?'#f0abfc':'#fde68a',1);
      rr(px+10,by-16,8,5,worldAccent,1);rrStroke(px+10,by-16,8,5,OL,.8,1);
    }
  }else if(characterKind === 'guest'){
    if(world === 1){
      [-4.2,4.2].forEach(ox=>{rr(px+ox-3,hy,6,3,'#163044',1.2);rrStroke(px+ox-3,hy,6,3,OL,1.1,1.2);});
      x.strokeStyle=OL;x.lineWidth=1;x.beginPath();x.moveTo(hx-1,hy+1);x.lineTo(hx+1,hy+1);x.stroke();
      rr(px+12,by-7,5,8,'#fb7185',2);rrStroke(px+12,by-7,5,8,OL,1,2);
      x.fillStyle='#facc15';x.beginPath();x.arc(px+14.5,by-9,2,0,Math.PI*2);x.fill();
    }else if(world === 2){
      rr(px-9,hy-12,18,8,'#1e4f8a',5);rrStroke(px-9,hy-12,18,8,OL,1.5,5);
      x.fillStyle='#f8fafc';x.beginPath();x.arc(px,hy-12,2.2,0,Math.PI*2);x.fill();
      x.strokeStyle='#ef6a3c';x.lineWidth=2;x.beginPath();x.moveTo(px-14,by-4);x.lineTo(px-18,by+9);x.moveTo(px+14,by-4);x.lineTo(px+18,by+9);x.stroke();
      x.fillStyle='#f1f5f9';x.beginPath();x.arc(px-18,by+9,2,0,Math.PI*2);x.arc(px+18,by+9,2,0,Math.PI*2);x.fill();
    }else if(world === 3){
      x.strokeStyle='#ffd700';x.lineWidth=1.6;x.beginPath();x.moveTo(px-7,hy-10);x.lineTo(px-4,hy-13);x.lineTo(px,hy-10);x.lineTo(px+4,hy-13);x.lineTo(px+7,hy-10);x.stroke();
      x.fillStyle='#e85d75';x.beginPath();x.arc(px,hy-11,1.2,0,Math.PI*2);x.fill();
    }else if(world === 4){
      rr(px-10,hy-1,20,5,'#22d3ee',2.5);rrStroke(px-10,hy-1,20,5,OL,1.3,2.5);
      x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(0,240,255,.25)';x.beginPath();x.ellipse(px,hy+1,14,7,0,0,Math.PI*2);x.fill();x.restore();
    }else if(world === 5){
      x.fillStyle='#d6aa62';x.strokeStyle=OL;x.lineWidth=1.5;x.beginPath();x.ellipse(px,hy-8,11,3,0,0,Math.PI*2);x.fill();x.stroke();
      rr(px-6,hy-14,12,7,'#a96d35',3);rrStroke(px-6,hy-14,12,7,OL,1.2,3);
      rr(px+12,by-8,8,7,'#5a4633',2);rrStroke(px+12,by-8,8,7,OL,1,2);
      rr(px+13,by-6,6,2,'#f59e0b',1);
    }
  }

  let stackY = by - 38;
  if(actIcon){
    x.font = '14px serif'; x.textAlign = 'center'; x.fillText(actIcon, px, stackY - 4); stackY -= 16;
  }
  for(let k = 0; k < Math.min(4, carry.st || 0); k++){
    rr(px - 6, stackY - 6, 12, 6, '#fff', 2); rrStroke(px - 6, stackY - 6, 12, 6, OL, 1.6, 2); stackY -= 6;
  }
  for(let k = 0; k < Math.min(4, carry.towels || 0); k++){
    rr(px - 7, stackY - 6, 14, 6, '#38bdf8', 2); rrStroke(px - 7, stackY - 6, 14, 6, '#0369a1', 1.6, 2); stackY -= 6;
  }
  for(let k = 0; k < Math.min(3, carry.food || 0); k++){
    rr(px - 7, stackY - 5, 14, 5, '#fde047', 2.5); rrStroke(px - 7, stackY - 5, 14, 5, OL, 1.6, 2.5); stackY -= 5;
  }
  for(let k = 0; k < Math.min(3, carry.trash || 0); k++){
    rr(px - 6, stackY - 6, 12, 6, '#16a34a', 3); rrStroke(px - 6, stackY - 6, 12, 6, OL, 1.6, 3); stackY -= 6;
  }
  if(carry.bagRoom !== undefined && carry.bagRoom >= 0){
    box25D(px + 11, by - 12, 12, 14, '#e08a2b', '#92400e', 3, 3, OL);
    x.fillStyle = '#fde047'; x.font = '900 8px "Nunito",sans-serif'; x.textAlign = 'center';
    x.fillText('#' + (carry.bagRoom + 1), px + 17, by - 3);
  }
  if(label){
    x.font = '800 9.5px "Nunito",sans-serif'; x.textAlign = 'center';
    x.lineJoin = 'round'; x.lineWidth = 3.2; x.strokeStyle = 'rgba(15,23,42,0.85)'; x.strokeText(label, px, stackY - 4);
    x.fillStyle = '#fff'; x.fillText(label, px, stackY - 4);
  }
  x.restore();
}

function drawVehicle(vx, vy, bodyColor, isBus, label){
  const vw = isBus ? 170 : 96, vh = isBus ? 54 : 42;
  const roadColor = (WORLD_THEMES[curWorldId()] || WORLD_THEMES[0]).road;
  x.save();
  x.globalAlpha = 1;
  // Soft contact shadow and tires sit below the chassis, never under the asphalt.
  x.fillStyle = 'rgba(20,10,0,0.38)';
  x.beginPath(); x.ellipse(vx + 3, vy + vh * .47, vw * .48, 9, 0, 0, Math.PI * 2); x.fill();
  const wheels = isBus ? [-62, -20, 40, 66] : [-31, 31];
  wheels.forEach(wx => {
    x.fillStyle = '#111827'; x.beginPath(); x.ellipse(vx + wx, vy + vh * .34, 9, 11, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#94a3b8'; x.beginPath(); x.arc(vx + wx, vy + vh * .34, 3.6, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.38)'; x.beginPath(); x.arc(vx + wx - 1, vy + vh * .34 - 1, 1.3, 0, Math.PI * 2); x.fill();
  });
  const bodyY = vy - vh / 2;
  rr(vx - vw / 2, bodyY, vw, vh * .72, bodyColor, isBus ? 12 : 14);
  rrStroke(vx - vw / 2, bodyY, vw, vh * .72, '#182338', 2.6, isBus ? 12 : 14);
  // Hood and rear deck highlights give the body a 2.5D silhouette.
  rr(vx - vw * .43, bodyY + vh * .44, vw * .86, vh * .16, 'rgba(255,255,255,.2)', 6);
  if(isBus){
    rr(vx - vw * .39, bodyY + 5, vw * .78, vh * .3, '#153248', 7);
    for(let i = 0; i < 5; i++){
      rr(vx - vw * .34 + i * 25, bodyY + 8, 18, 11, i % 2 ? '#a8d9ec' : '#c4edfb', 3);
    }
    rr(vx - 28, bodyY + 25, 52, 5, '#facc15', 2);
  }else{
    const glass = x.createLinearGradient(vx, bodyY + 3, vx, bodyY + 19);
    glass.addColorStop(0, '#d9f5ff'); glass.addColorStop(1, '#51829d');
    rr(vx - 24, bodyY + 5, 48, 15, glass, 7);
    rr(vx - 20, bodyY + 7, 16, 11, '#c5eafa', 4);
    rr(vx + 4, bodyY + 7, 16, 11, '#8fc4dc', 4);
    rr(vx - 2, bodyY + 6, 4, 14, '#18314a', 2);
    if(bodyColor.toLowerCase() === '#facc15' || label === 'TAXI'){
      for(let i = 0; i < 9; i++){
        x.fillStyle = i % 2 ? '#fff' : '#111827';
        x.fillRect(vx - 39 + i * 9, bodyY + vh * .47, 9, 5);
      }
      x.save(); x.globalCompositeOperation = 'lighter';
      const glow = x.createRadialGradient(vx, bodyY - 2, 1, vx, bodyY - 2, 17);
      glow.addColorStop(0, 'rgba(255,230,80,.9)'); glow.addColorStop(1, 'rgba(255,190,30,0)');
      x.fillStyle = glow; x.beginPath(); x.arc(vx, bodyY - 2, 17, 0, Math.PI * 2); x.fill(); x.restore();
      rr(vx - 12, bodyY - 5, 24, 7, '#fde047', 3);
      rrStroke(vx - 12, bodyY - 5, 24, 7, '#714b0b', 1.3, 3);
      x.fillStyle = '#714b0b'; x.font = '900 5.5px "Nunito",sans-serif'; x.textAlign = 'center'; x.fillText('TAXI', vx, bodyY);
    }
  }
  // Headlights and rear lamps are distinct from the road even at mobile zoom.
  [-1, 1].forEach(side => {
    const hx = vx + side * (vw / 2 - 5), hy = bodyY + vh * .25;
    x.save(); x.globalCompositeOperation = 'lighter';
    const light = x.createRadialGradient(hx, hy, 1, hx, hy, 13);
    light.addColorStop(0, 'rgba(255,250,190,.95)'); light.addColorStop(1, 'rgba(255,220,100,0)');
    x.fillStyle = light; x.beginPath(); x.arc(hx, hy, 13, 0, Math.PI * 2); x.fill(); x.restore();
    rr(hx - 3, hy - 3, 6, 6, side > 0 ? '#fff5b0' : '#ff665e', 2);
  });
  if(label && label !== 'TAXI'){
    x.font = '900 8px "Nunito",sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round';
    x.lineWidth = 2.5; x.strokeStyle = 'rgba(15,23,42,.9)'; x.strokeText(label, vx, bodyY + vh * .58);
    x.fillStyle = '#fff'; x.fillText(label, vx, bodyY + vh * .58);
  }
  x.restore();
  const metrics = { x: vx, y: vy, width: vw, height: vh, alpha: 1, roadColor, bodyColor: String(bodyColor), contrast: String(bodyColor).toLowerCase() !== roadColor.toLowerCase() };
  vehicleVisualAudit.push(metrics);
  if(typeof window !== 'undefined') window.__hotelVisualAudit = { vehicles: vehicleVisualAudit.slice(-8), world: WORLD_THEMES[curWorldId()].id };
  return metrics;
}

function drawEdgeArrows(now){
  if(!G || inMenu() || isModalOpen()) return;
  const targets = [];
  if(G.dynEv && G.dynEv.active && ['blackout','water','fire','medical'].includes(G.dynEv.active.type)){
    const ev = G.dynEv.active;
    const spot = typeof getEventTargetSpot === 'function' ? getEventTargetSpot(ev) : [ev.x, ev.y];
    if(spot){
      const ic = ev.type === 'blackout' ? '⚡' : ev.type === 'water' ? '🚰' : ev.type === 'fire' ? '🔥' : '🩺';
      const lb = ev.type === 'blackout' ? 'ELEKTRINA' : ev.type === 'water' ? 'VODA' : ev.type === 'fire' ? 'POŽIAR' : 'POMOC';
      targets.push({ x: spot[0], y: spot[1], icon: ic, col: '#ea580c', lbl: lb });
    }
  }
  if(G.th) targets.push({ x: G.th.x, y: G.th.y, icon: '🚨', col: '#ef4444', lbl: 'ZLODEJ' });
  if((G.S.wp || 0) <= 1 || G.wcStalls.some(s => s.dirty)) targets.push({ x: WC_PAPER_RACK[0], y: WC_PAPER_RACK[1], icon: '🧻', col: '#f97316', lbl: 'WC' });
  if(hasT('shw') && (G.S.towels || 0) <= 1) targets.push({ x: SHOWER_ZONE[0], y: SHOWER_ZONE[1], icon: '🧺', col: '#38bdf8', lbl: 'UTERÁKY' });
  if(G.q.length >= 3) targets.push({ x: DESK[0], y: DESK[1], icon: '🛎️', col: '#eab308', lbl: G.q.length + '×' });

  let bestCash = 120, bestSpot = null;
  if(G.desk >= bestCash){ bestCash = G.desk; bestSpot = [655, 855]; }
  G.rooms.forEach((r, i) => { if(i < nrooms() && r.cash >= bestCash){ bestCash = r.cash; bestSpot = PILE(i); } });
  if(hasT('casino')) G.casino.forEach(c => { if(c.cash >= bestCash){ bestCash = c.cash; bestSpot = [c.x, c.y + 42]; } });
  if(hasT('skybar')) G.skybar.forEach(b => { if(b.cash >= bestCash){ bestCash = b.cash; bestSpot = [b.x, b.y + 40]; } });
  if(hasT('heli')) G.heli.forEach(h => { if(h.cash >= bestCash){ bestCash = h.cash; bestSpot = [h.x, h.y + 42]; } });
  if(hasT('pool')) G.pool.forEach(p => { if(p.cash >= bestCash){ bestCash = p.cash; bestSpot = [p.x, p.y + 15]; } });
  if(hasT('sauna')) G.sauna.forEach(s => { if(s.cash >= bestCash){ bestCash = s.cash; bestSpot = [s.x, s.y + 15]; } });

  const checkSpots = arr => { if(Array.isArray(arr)) arr.forEach(sp => { if(sp.cash >= bestCash){ bestCash = sp.cash; bestSpot = [sp.x, sp.y + 15]; } }); };
  if(hasT('aquapark')) checkSpots(G.aquapark);
  if(hasT('massage')) checkSpots(G.massage);
  if(hasT('kids')) checkSpots(G.kids);
  if(hasT('garden')) checkSpots(G.garden);
  if(hasT('bowling')) checkSpots(G.bowling);
  if(hasT('congress')) checkSpots(G.congress);
  if(hasT('boutique')) checkSpots(G.boutique);
  if(hasT('nightclub')) checkSpots(G.nightclub);
  if(hasT('rooftop')) checkSpots(G.rooftop);
  if(hasT('vipwing')) checkSpots(G.vipwing);
  if(hasT('parking')) checkSpots(G.parking);

  if(bestSpot) targets.push({ x: bestSpot[0], y: bestSpot[1], icon: '💵', col: '#22c55e', lbl: '$' + Math.floor(bestCash) });

  let shown = 0;
  for(let i = 0; i < targets.length && shown < 3; i++){
    const tg = targets[i];
    const sx = (tg.x - camX) * camZoom + W / 2;
    const sy = (tg.y - camY) * camZoom + H / 2;
    if(sx >= 16 && sx <= W - 16 && sy >= 84 && sy <= H - 24) continue;

    const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy;
    const padL = 28, padR = W - 28, padT = 112, padB = H - 84;
    let tMax = 1;
    if(dx > 0.1) tMax = Math.min(tMax, (padR - cx) / dx);
    else if(dx < -0.1) tMax = Math.min(tMax, (padL - cx) / dx);
    if(dy > 0.1) tMax = Math.min(tMax, (padB - cy) / dy);
    else if(dy < -0.1) tMax = Math.min(tMax, (padT - cy) / dy);

    const ax = cx + dx * tMax, ay = cy + dy * tMax;
    const ang = Math.atan2(dy, dx), pulse = 1 + Math.sin(now * 7) * 0.08;

    x.save();
    x.translate(ax, ay);
    x.scale(pulse, pulse);
    x.fillStyle = tg.col; x.strokeStyle = '#0f172a'; x.lineWidth = 2.5;
    x.beginPath(); x.arc(0, 0, 17, 0, Math.PI * 2); x.fill(); x.stroke();

    x.save();
    x.rotate(ang);
    x.fillStyle = '#fff'; x.strokeStyle = '#0f172a'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(24, 0); x.lineTo(15, -6); x.lineTo(15, 6); x.closePath(); x.fill(); x.stroke();
    x.restore();

    x.font = '14px serif'; x.textAlign = 'center'; x.fillText(tg.icon, 0, 5);
    rr(-18, 17, 36, 12, 'rgba(15,23,42,0.9)', 5);
    x.fillStyle = '#fff'; x.font = '900 8px "Nunito",sans-serif'; x.fillText(tg.lbl, 0, 26);
    x.restore();
    shown++;
  }
}

function drawCoopPartnerArrow(){
  if(!G || inMenu() || isModalOpen()) return;
  if(net && G.p[1]){
    const otherId = 1 - myId;
    const partner = G.p[otherId];
    if(partner){
      const psx = (partner.x - camX) * camZoom + W / 2;
      const psy = (partner.y - camY) * camZoom + H / 2;
      if(psx < 12 || psx > W - 12 || psy < 80 || psy > H - 12){
        const cx = W / 2, cy = H / 2, dx = psx - cx, dy = psy - cy;
        const ang = Math.atan2(dy, dx);
        const ax = cl(cx + Math.cos(ang) * (W / 2 - 32), 32, W - 32);
        const ay = cl(cy + Math.sin(ang) * (H / 2 - 64), 84, H - 48);

        x.save(); x.setTransform(DPR, 0, 0, DPR, 0, 0);
        x.translate(ax, ay); x.rotate(ang);
        x.fillStyle = '#f472b6'; x.strokeStyle = '#0f172a'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(14, 0); x.lineTo(-8, -8); x.lineTo(-8, 8); x.closePath(); x.fill(); x.stroke();
        x.restore();
      }
    }
  }
}

function draw(dt = 0.016){
  vehicleVisualAudit = [];
  if(!G){
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.fillStyle = '#0f172a';
    x.fillRect(0, 0, W, H);
    return;
  }
  const S = G.S, now = REDUCED_MOTION ? 0 : nowt() / 1000;

  const playerTarget = (role === 'guest' && VM['p' + myId]) ? VM['p' + myId] : G.p[myId];
  const targetP = typeof getTutorialCameraTarget === 'function'
    ? getTutorialCameraTarget(playerTarget) : playerTarget;
  if(targetP && !inMenu()){
    const smooth = 1 - Math.exp(-9 * dt);
    camX += (targetP.x - camX) * smooth;
    camY += (targetP.y - camY) * smooth;
  }
  camZoom += (targetZoom - camZoom) * (1 - Math.exp(-10 * dt));

  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.fillStyle = '#0f172a'; x.fillRect(0, 0, W, H);

  if(REDUCED_MOTION)shake=0;
  if(shake > 0){
    x.translate((Math.random() - .5) * 14 * shake, (Math.random() - .5) * 14 * shake);
    shake = Math.max(0, shake - dt);
  }

  x.save();
  x.translate(W / 2, H / 2);
  x.scale(camZoom, camZoom);
  x.translate(-camX, -camY);

  const wId = curWorldId();
  detectBuildingJuice(dt,wId);
  if(G.S.settings) heatmapEnabled=G.S.settings.heatmap===true;
  const bgSig = `${wId}_${curBuilt()}_${curRl().join(',')}_${(G.S && G.S.theme) || 'default'}`;
  if(!bgCanvas || bgDirty || bgSig !== lastBgSig){
    lastBgSig = bgSig;
    rebuildStaticBg();
  }
  x.drawImage(bgCanvas, 0, 0);
  if(!REDUCED_MOTION)juiceBursts.forEach(burst=>{
    if(!burst.w)return;
    const progress=cl(burst.t/burst.life,0,1);
    const squash=Math.sin(progress*Math.PI*3)*.07*(1-progress);
    x.save();x.translate(burst.x,burst.y+burst.h/2);x.scale(1+squash,1-squash);
    x.drawImage(bgCanvas,burst.x-burst.w/2,burst.y-burst.h/2,burst.w,burst.h,-burst.w/2,-burst.h,burst.w,burst.h);x.restore();
  });

  /* Svet 1: Príliv vody na pláži */
  const ws = getWorldState();
  if(wId === 1 && ws.env){
    const tideH = Math.sin(now * 0.8) * 18 + (ws.env.tide || 0) * 45;
    x.fillStyle = 'rgba(28,197,220,0.32)';
    x.beginPath();
    x.moveTo(0, 1220 - tideH);
    for(let wx = 0; wx <= WORLD_W; wx += 60){
      x.lineTo(wx, 1220 - tideH + Math.sin(now * 2.5 + wx * 0.02) * 6);
    }
    x.lineTo(WORLD_W, 1245);
    x.lineTo(0, 1245);
    x.closePath();
    x.fill();
  }

  /* Svet 2: Mráz a para zo zrubov */
  if(wId === 2 && ws.env && ws.env.frozenPipes){
    x.strokeStyle = 'rgba(186,230,253,0.55)'; x.lineWidth = 3;
    x.strokeRect(WATER_VALVE[0] - 18, WATER_VALVE[1] - 18, 36, 36);
    drawRoomBadge(WATER_VALVE[0], WATER_VALVE[1] - 26, '❄️ ZAMRZNUTÉ POTRUBIE', '#0369a1', '#e0f2fe', '#38bdf8');
  }

  drawRoomBadge(SUP_ROOM.x + 88, SUP_ROOM.y + 84, '🧻 ZÁSOBY: ∞', 'rgba(15,23,42,0.92)', '#fde047', '#f59e0b');

  const evAct = G.dynEv && G.dynEv.active;
  box25D(ELEC_BOX[0] - 12, ELEC_BOX[1] - 10, 24, 20, (evAct && evAct.type === 'blackout') ? '#ef4444' : '#475569', '#1e293b', 4, 4, '#0f172a');
  x.font = '12px serif'; x.textAlign = 'center'; x.fillText('⚡', ELEC_BOX[0], ELEC_BOX[1] + 4);

  WC_STALLS.forEach((st, idx) => {
    const curSt = (G.wcStalls && G.wcStalls[idx]) ? G.wcStalls[idx] : st;
    box25D(curSt.x - 16, curSt.y - 14, 32, 28, curSt.dirty ? '#a16207' : '#fff', curSt.dirty ? '#713f12' : '#cbd5e1', 5, 5, '#1e293b');
    x.font = '15px serif'; x.textAlign = 'center'; x.fillText(curSt.dirty ? '💩' : '🚽', curSt.x, curSt.y + 5);
  });
  drawRoomBadge(WC_PAPER_RACK[0], WC_PAPER_RACK[1] - 24, `🧻 ${S.wp}/15`, S.wp <= 3 ? '#991b1b' : 'rgba(15,23,42,0.94)', S.wp <= 3 ? '#fecaca' : '#86efac', S.wp <= 3 ? '#ef4444' : '#22c55e');

  const laun = G.laundry ? G.laundry : { dirty: 0, timer: 0, clean: 4 };
  LAUNDRY_WASHERS.forEach(([wx, wy], wi) => {
    const activeWash = laun.dirty > 0 && wi === 0;
    box25D(wx - 28, wy - 18, 56, 40, activeWash ? '#38bdf8' : '#e2e8f0', '#64748b', 6, 6, '#1e293b');
    x.fillStyle = activeWash ? '#0284c7' : '#334155'; x.beginPath(); x.arc(wx, wy + 2, 11, 0, Math.PI * 2); x.fill();
    if(activeWash){
      x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(wx, wy + 2, 7, now * 6, now * 6 + 3.2); x.stroke();
    }
  });
  drawRoomBadge(LAUNDRY_BASKET[0], LAUNDRY_BASKET[1] - 24, `🧺 Špinavé: ${laun.dirty}`, 'rgba(15,23,42,0.94)', '#fca5a5', '#ef4444');
  box25D(LAUNDRY_SHELF[0] - 18, LAUNDRY_SHELF[1] - 12, 36, 24, '#38bdf8', '#0284c7', 5, 5, '#1e293b');
  drawRoomBadge(LAUNDRY_SHELF[0], LAUNDRY_SHELF[1] - 24, `✨ Čisté: ${laun.clean}`, 'rgba(15,23,42,0.94)', '#7dd3fc', '#38bdf8');

  const vibOff = (G.recycler && G.recycler.vib > 0) ? Math.sin(now * 60) * 3.5 : 0;
  box25D(RECYCLER_COMPACTOR[0] - 35 + vibOff, RECYCLER_COMPACTOR[1] - 30, 70, 56, '#22c55e', '#15803d', 8, 8, '#1e293b');
  x.font = '22px serif'; x.textAlign = 'center'; x.fillText('⚙️', RECYCLER_COMPACTOR[0] + vibOff, RECYCLER_COMPACTOR[1] + 5);
  box25D(RECYCLER_BINS[0] - 28, RECYCLER_BINS[1] - 18, 56, 36, '#38bdf8', '#0284c7', 6, 6, '#1e293b');
  x.font = '18px serif'; x.fillText('♻️', RECYCLER_BINS[0], RECYCLER_BINS[1] + 5);
  if(G.recycler && G.recycler.cash > 0) drawCashPile(RECYCLER_CASH[0], RECYCLER_CASH[1], G.recycler.cash);

  if(Array.isArray(G.luggage)) G.luggage.forEach(lg => {
    box25D(lg.x - 10, lg.y - 8, 20, 16, '#d97706', '#92400e', 4, 4, '#1e293b');
    drawRoomBadge(lg.x, lg.y - 18, `Izba ${lg.room + 1}`, 'rgba(15,23,42,0.92)', '#fde047', '#d97706');
  });

  if(G.S && G.S.rate >= 4.8){
    box25D(695, 1110, 32, 24, '#facc15', '#ca8a04', 6, 6, '#1e293b');
    x.font = '22px serif'; x.fillText('🏆', 711, 1114);
  }

  if(hasT('shw')){
    G.showers.forEach(sh => {
      if(sh.st === 2){ rr(sh.x - 16, sh.y + 8, 32, 22, 'rgba(161,98,7,0.75)', 8); x.font = '14px serif'; x.fillText('💦', sh.x, sh.y + 23); }
      if(sh.cash > 0) drawCashPile(sh.x, sh.y + 42, sh.cash);
    });
    drawRoomBadge(SHW_ROOM.x + 95, SHW_ROOM.y - 2, `🚿 SPRCHY · 🧺 ${S.towels || 0}/10`, (S.towels || 0) <= 3 ? '#991b1b' : '#1e293b', '#bae6fd', '#0284c7');
  }
  if(hasT('gym')){
    G.gym.forEach(gm => { if(gm.cash > 0) drawCashPile(gm.x, gm.y + 42, gm.cash); });
  }
  if(hasT('rest')){
    cKitchenDraw();
    (G.tables || []).forEach(tbl => {
      if(tbl.dish){ x.fillStyle = '#fff'; x.beginPath(); x.arc(tbl.x, tbl.y - 2, 7, 0, Math.PI * 2); x.fill(); x.font = '12px serif'; x.fillText('🍸', tbl.x, tbl.y + 2); }
      else if(tbl.dirty){ x.font = '13px serif'; x.fillText('🧽', tbl.x, tbl.y + 2); }
      if(tbl.cash > 0) drawCashPile(tbl.x + 18, tbl.y - 16, tbl.cash);
    });
  }
  if(hasT('pool')){
    box25D(145, 55, 360, 110, '#0284c7', '#0369a1', 8, 14, '#1e293b');
    rr(155, 63, 340, 94, '#38bdf8', 10);
    x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 2;
    for(let wy = 82; wy <= 138; wy += 24){ x.beginPath(); x.moveTo(175 + Math.sin(now * 2 + wy) * 8, wy); x.lineTo(475 + Math.sin(now * 2 + wy) * 8, wy); x.stroke(); }
    x.font = '20px serif'; x.fillStyle = '#fff'; x.fillText(wId === 1 ? '🏖️ LAGÚNA & KORAL' : '🏊 BAZÉN & PLÁŽ', 325, 115);
    G.pool.forEach(pl => { if(pl.cash > 0) drawCashPile(pl.x, pl.y + 15, pl.cash); });
  }
  if(hasT('sauna')){
    G.sauna.forEach(sn => { if(sn.cash > 0) drawCashPile(sn.x, sn.y + 15, sn.cash); });
  }
  if(hasT('cinema')){
    if(G.cinema.some(c => c.st === 1) && !(evAct && evAct.type === 'blackout')){
      rr(1192, 238, 176, 13, Math.sin(now * 8) > 0 ? '#7dd3fc' : '#f472b6', 3);
    }
    G.cinema.forEach(cn => { if(cn.cash > 0) drawCashPile(cn.x, cn.y + 38, cn.cash); });
  }
  if(hasT('casino')){
    G.casino.forEach(cs => { if(cs.cash > 0) drawCashPile(cs.x, cs.y + 42, cs.cash); });
  }
  if(hasT('skybar')){
    G.skybar.forEach(sb => { if(sb.cash > 0) drawCashPile(sb.x, sb.y + 40, sb.cash); });
  }
  if(hasT('heli')){
    G.heli.forEach(hl => {
      const hy = hl.st === 1 ? (hl.y - 24 + Math.sin(now * 6) * 4) : (hl.y - 16);
      box25D(hl.x - 24, hy - 14, 48, 22, '#0284c7', '#1e293b', 6, 8, '#fde047');
      x.save(); x.translate(hl.x, hy - 4);
      if(hl.st === 1) x.rotate(now * 16);
      x.strokeStyle = '#e2e8f0'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(-36, 0); x.lineTo(36, 0); x.moveTo(0, -36); x.lineTo(0, 36); x.stroke();
      x.restore();
      if(hl.cash > 0) drawCashPile(hl.x, hl.y + 42, hl.cash);
    });
  }

  if(hasT('parking') && Array.isArray(G.parking)){
    G.parking.forEach(sp => {
      if(sp.st === 1) drawVehicle(sp.x, sp.y - 4, sp.color || '#a855f7', false, 'VIP');
    });
  }

  const drawAttractionCash = (arr, oy = 25) => { if(Array.isArray(arr)) arr.forEach(sp => { if(sp.cash > 0) drawCashPile(sp.x, sp.y + oy, sp.cash); }); };
  if(hasT('aquapark')) drawAttractionCash(G.aquapark, 20);
  if(hasT('massage')) drawAttractionCash(G.massage, 30);
  if(hasT('kids')) drawAttractionCash(G.kids, 30);
  if(hasT('bowling')) drawAttractionCash(G.bowling, 30);
  if(hasT('garden')) drawAttractionCash(G.garden, 25);
  if(hasT('congress')) drawAttractionCash(G.congress, 35);
  if(hasT('boutique')) drawAttractionCash(G.boutique, 28);
  if(hasT('nightclub')) drawAttractionCash(G.nightclub, 32);
  if(hasT('rooftop')) drawAttractionCash(G.rooftop, 30);
  if(hasT('vipwing')) drawAttractionCash(G.vipwing, 45);
  if(hasT('parking')) drawAttractionCash(G.parking, -22);

  const rl = ws.rl || [1,1,1,1,1,1,1,1];
  for(let r = 0; r < nrooms(); r++){
    const [rx, ry] = getRoomPos(r), lvl = rl[r] || 1, rm = G.rooms[r];
    if(rm.st === 2){
      rr(rx - 30, ry - 12, 62, 34, 'rgba(161,98,7,0.75)', 10);
      x.font = '18px serif'; x.textAlign = 'center'; x.fillText('🧹🧺', rx, ry + 11);
    }else if(rm.st === 1 && rm.t > 0){
      rr(rx - 32, ry - 20, 64, 9, '#0f172a', 4);
      rr(rx - 30, ry - 18, Math.max(4, 60 * (1 - rm.t / rm.m)), 5, '#4ade80', 3);
    }
    if(rm.cash > 0) drawCashPile(PILE(r)[0], PILE(r)[1], rm.cash);

    if(lvl < 3){
      const [px, py] = PAD(r), uc = ucost(r), paid = (ws.rp && ws.rp[r]) || 0;
      rr(px - 28, py - 14, 56, 28, 'rgba(168,85,247,0.25)', 8);
      rrStroke(px - 28, py - 14, 56, 28, '#a855f7', 2, 8);
      x.fillStyle = '#581c87'; x.font = '900 8.5px "Nunito",sans-serif'; x.textAlign = 'center';
      const waitingForReentry = G.p && G.p.some(p => p.upLock && p.z === ('u' + r));
      x.fillText(waitingForReentry ? t('⏸️ VSTÚP ZNOVU') : '⬆️ $' + Math.max(0, Math.ceil(uc - paid)), px, py + 3);
    }
  }

  ATTR_TYPES.forEach(typeKey => {
    if(!hasT(typeKey)) return;
    const lv = attrLvl(typeKey), pd = attrPad(typeKey); if(!pd) return;
    if(lv > 1){
      x.fillStyle = '#fde047'; x.font = '900 11px "Nunito",sans-serif'; x.textAlign = 'center';
      x.fillText('⭐'.repeat(lv), pd[0], pd[1] - 18);
    }
    if(typeKey === 'cinema' && G.film){ x.fillStyle = '#e0e7ff'; x.font = '900 9px "Nunito",sans-serif'; x.textAlign = 'center'; x.fillText('🎬 ' + G.film.icon + ' ' + t(G.film.name), pd[0], pd[1] - 36); }
    if(typeKey === 'nightclub' && G.club){ x.fillStyle = '#f0abfc'; x.font = '900 9px "Nunito",sans-serif'; x.textAlign = 'center'; x.fillText(G.club.party > 0 ? '🪩 PARTY ×2 ' + Math.ceil(G.club.party) + 's' : '🪩 ' + Math.floor(G.club.e) + '/4', pd[0], pd[1] - 36); }
    if(G.hot && G.hot.type === typeKey){ x.fillStyle = '#fb923c'; x.font = '900 10px "Nunito",sans-serif'; x.textAlign = 'center'; x.fillText('🔥 ×2 ' + Math.ceil(G.hot.t) + 's', pd[0], pd[1] - 20); }
    if(lv >= 3) return;
    const paid = (ws.ap && ws.ap[typeKey]) || 0, uc = attrCost(typeKey);
    rr(pd[0] - 34, pd[1] - 14, 68, 28, 'rgba(168,85,247,0.28)', 8);
    rrStroke(pd[0] - 34, pd[1] - 14, 68, 28, '#a855f7', 2, 8);
    x.fillStyle = '#f5d0fe'; x.font = '900 8.5px "Nunito",sans-serif'; x.textAlign = 'center';
    const waitingForReentry = G.p && G.p.some(p => p.upLock && p.z === ('at:' + typeKey));
    x.fillText(waitingForReentry ? t('⏸️ VSTÚP ZNOVU') : '⬆️ ' + '⭐'.repeat(lv) + ' $' + Math.max(0, Math.ceil(uc - paid)), pd[0], pd[1] + 3);
  });
  if(G.season){ x.fillStyle = '#fde68a'; x.font = '900 11px "Nunito",sans-serif'; x.textAlign = 'center'; x.fillText(G.season.icon + ' ' + t(G.season.name) + ' ×1,5 ' + Math.ceil(G.season.t) + 's', OFF_ZONE[0], OFF_ZONE[1] - 70); }

  if(ws.built < bl().length){
    const b = bl()[ws.built], [bx, by, bw, bh] = buildSpot(), rem = Math.max(0, Math.ceil(bcost(b) - (ws.paid || 0)));
    const pulseA = 0.14 + Math.sin(now * 4.5) * 0.06;
    rr(bx - bw / 2, by - bh / 2, bw, bh, `rgba(250,204,21,${pulseA.toFixed(3)})`, 14);
    x.save(); x.setLineDash([7, 5]); rrStroke(bx - bw / 2, by - bh / 2, bw, bh, '#facc15', 3, 14); x.restore();
    drawRoomBadge(bx, by - 8, '🏗️ ' + t(b[0]), 'rgba(15,23,42,0.95)', '#fde047', '#facc15');
    drawRoomBadge(bx, by + 12, '💵 $' + rem, 'rgba(15,23,42,0.95)', '#86efac', '#22c55e');
  }

  if(G.desk > 0) drawCashPile(655, 855, G.desk);
  if((G.tipsJar || 0) > 0) drawCashPile(TIPS_JAR[0], TIPS_JAR[1] + 14, G.tipsJar);

  if(G.suitcase && G.suitcase.active){
    const sy = G.suitcase.y + Math.sin(now * 5) * 4;
    box25D(G.suitcase.x - 14, sy - 10, 28, 20, '#f59e0b', '#b45309', 5, 5, '#1e293b');
    x.font = '15px serif'; x.textAlign = 'center'; x.fillText('🧳', G.suitcase.x, sy + 5);
  }
  if(Array.isArray(G.trash)) G.trash.forEach(tr => {
    x.font = '16px serif'; x.textAlign = 'center';
    x.fillText(tr.k === 'can' ? '🥫' : tr.k === 'cup' ? '🥤' : '📦', tr.x, tr.y + 5);
  });

  if(evAct && ['blackout', 'water', 'fire', 'medical'].includes(evAct.type)){
    const spot = typeof getEventTargetSpot === 'function' ? getEventTargetSpot(evAct) : [evAct.x, evAct.y];
    if(spot){
      const pulse = 18 + Math.sin(now * 8) * 5;
      x.strokeStyle = evAct.type === 'water' ? '#38bdf8' : '#ef4444';
      x.lineWidth = 3;
      x.beginPath(); x.arc(spot[0], spot[1], pulse, 0, Math.PI * 2); x.stroke();
      const badgeTxt = evAct.type === 'blackout' ? '⚡ OPRAVIŤ' : evAct.type === 'water' ? '🚰 VODA!' : evAct.type === 'fire' ? '🔥 POŽIAR!' : '🩺 POMOC!';
      drawRoomBadge(spot[0], spot[1] - 32, badgeTxt, '#991b1b', '#fef08a', '#facc15');
      if((evAct.prog || 0) > 0){
        rr(spot[0] - 24, spot[1] - 21, 48, 7, '#0f172a', 3);
        rr(spot[0] - 22, spot[1] - 19, Math.max(4, 44 * cl(evAct.prog, 0, 1)), 3, '#22c55e', 2);
      }
    }
  }

  const ents = [];
  if(Array.isArray(G.cars)) G.cars.forEach(car => ents.push({ y: car.y, fn: () => drawVehicle(car.x, car.y, car.color, false, car.isTaxi ? 'TAXI' : '') }));
  if(G.bus && G.bus.active) ents.push({ y: G.bus.y, fn: () => drawVehicle(G.bus.x, G.bus.y, '#0284c7', true, 'TOUR BUS') });
  G.gs.forEach(g => ents.push({ y: g.y, fn: () => {
    const vg = V('g' + g.id, g);
    const activeSit = !['sleep','eat','wc','cinema','skybar','heli','massage','kids','bowling','congress','boutique','nightclub','rooftop','vipwing'].includes(g.mode) && !g.medLock;
    const def = (typeof GUEST_TYPES !== 'undefined' && g.prof && GUEST_TYPES[g.prof.t]) ? GUEST_TYPES[g.prof.t] : null;
    const appearance = g.prof && g.prof.appearance ? g.prof.appearance : null;
    const gCol = g.celeb ? '#facc15' : g.vip ? '#9333ea' : g.bus ? '#0284c7' : appearance ? appearance.palette : def ? def.color : (g.rich ? '#eab308' : '#64748b');
    const gHat = (g.celeb || g.vip) ? 'vip' : (def ? def.hat : '');
    const gHair = appearance ? appearance.hair : '#1e293b';
    const gSkin = appearance ? appearance.skin : '#fed7aa';
    const gLbl = g.medLock ? '🩺' : g.celeb ? '🌟 CELEB' : g.vip ? '👑 VIP' : (def ? (def.icon + (g.prof && g.prof.ret ? '🔄' : '')) : '');
    drawPerson(vg.x, vg.y, gCol, vg.w || 0, activeSit, gLbl, gSkin, gHair, gHat, {}, '', appearance ? appearance.style : 0, 'guest');

    let urgentLevel = 0;
    let wishIcon = g.wantIcon;
    if(g.mode === 'q' && !g.vip && g.wt > 6 && typeof getGuestPatienceLimit === 'function'){
      const lim = getGuestPatienceLimit(g);
      const ratio = cl(1 - (g.wt / Math.max(1, lim)), 0, 1);
      if(ratio < 0.28){ urgentLevel = 2; wishIcon = '😡'; }
      else if(ratio < 0.55){ urgentLevel = 1; wishIcon = '⏰'; }
      const colBar = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
      rr(vg.x - 12, vg.y - 47, 24, 4, 'rgba(15,23,42,0.85)', 2);
      rr(vg.x - 11, vg.y - 46, Math.max(2, 22 * ratio), 2, colBar, 1);
    }

    if(wishIcon && g.mode !== 'leave'){
      drawWishBubble(vg.x, vg.y, wishIcon, urgentLevel);
    }
  }}));

  const NPC_META = {
    rec: { col: '#0284c7', hat: 'tie', lbl: 'Recepcia' },
    mai: { col: '#ec4899', hat: 'maid', lbl: 'Upratovačka' },
    bel: { col: '#dc2626', hat: 'bellboy', lbl: 'Poslíček' },
    lif: { col: '#f97316', hat: 'cap', lbl: 'Plavčík' },
    wai: { col: '#f59e0b', hat: 'chef', lbl: 'Čašník' },
    cin: { col: '#7c3aed', hat: 'tie', lbl: 'Kino' },
    lou: { col: '#0ea5e9', hat: 'chef', lbl: 'Lounge' },
    hel: { col: '#0f766e', hat: 'cap', lbl: 'Heliport' },
    tec: { col: '#2563eb', hat: 'cap', lbl: 'Technik' },
    chf: { col: '#f8fafc', hat: 'chef', lbl: 'Šéfkuchár' },
    mgr: { col: '#334155', hat: 'tie', lbl: 'Vedúci' },
    med: { col: '#e11d48', hat: 'cap', lbl: 'Zdravotník' },
    sec: { col: '#1e293b', hat: 'sec', lbl: 'SBS' },
    atr: { col: '#f97316', hat: 'tie', lbl: 'Východné krídlo' }
  };

  G.npc.forEach(n => ents.push({ y: n.y, fn: () => {
    const vn = V('n' + n.k + (n.i || 0), n);
    const nm = NPC_META[n.k] || NPC_META.sec;
    const meta = (typeof getStaffMeta === 'function') ? getStaffMeta(n.k, n.i || 0) : null;
    const lbl = meta && meta.rest ? '💤 Oddych' : (nm.lbl + (meta && meta.lvl > 1 ? ` ★${meta.lvl}` : ''));
    drawPerson(vn.x, vn.y, nm.col, vn.w || 0, !(meta && meta.rest), lbl, '#fcd34d', '#0f172a', nm.hat, { st: n.carry, towels: n.towels, trash: n.trash, bagRoom: n.bagRoom }, n.actIcon || '', n.appearance ? n.appearance.style : 0, 'staff');
  }}));
  if(G.th) ents.push({ y: G.th.y, fn: () => {
    const vt = V('th', G.th);
    drawPerson(vt.x, vt.y, '#18181b', vt.w || 0, true, '🚨 ZLODEJ', '#fed7aa', '#09090b', 'thief', {}, '', 0, 'thief');
  }});
  G.p.forEach((p, idx) => {
    if(idx === 1 && role === 'solo') return;
    ents.push({ y: p.y, fn: () => {
      const vp = V('p' + idx, p), out = getOutfit(idx);
      const remoteOffline=!!net && idx!==myId && !connected();
      const roleTag = (net && connected() && G.S && Array.isArray(G.S.coopRoles))
        ? (G.S.coopRoles[idx] === 'front' ? ' [🛎️]' : G.S.coopRoles[idx] === 'service' ? ' [🧹]' : '') : '';
      x.globalAlpha=remoteOffline ? 0.55 : 1;
      drawPerson(vp.x, vp.y, out.color, vp.ph || 0, vp.mv, PLAYER_META[idx].name + roleTag + (remoteOffline ? ' · ' + t('Odpojený') : ''), '#fcd34d', '#1e293b', out.hat, { st: p.st, towels: p.towels, food: p.food, trash: p.trash, bagRoom: p.bagRoom }, '', 0, idx === 0 ? 'player1' : 'player2');
      if(p.pr > 0){
        x.strokeStyle = '#fde047'; x.lineWidth = 4;
        x.beginPath(); x.arc(vp.x, vp.y - 44, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.pr)); x.stroke();
      }
      x.globalAlpha=1;
    }});
  });

  ents.sort((a, b) => a.y - b.y);
  for(let i = 0; i < ents.length; i++) ents[i].fn();
  if(typeof window !== 'undefined') window.__hotelVisualAudit = { vehicles: vehicleVisualAudit.slice(-8), world: (WORLD_THEMES[wId] || WORLD_THEMES[0]).id };

  drawAmbientWorld(now,dt,wId);
  drawBuildingDetails(now);
  drawHeatmap();
  const nightLv = getNightLevel(now), dayTint = getDayTint(nightLv);
  if(dayTint){
    x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = dayTint; x.fillRect(0, 0, WORLD_W, WORLD_H); x.restore();
    if(nightLv > 0.3){
      const gl = getGlowSprite(), ga = Math.min(1, (nightLv - 0.3) / 0.5);
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = ga * 0.55;
      LAMP_SPOTS.forEach(([lx, ly]) => x.drawImage(gl, lx - 62, ly - 62, 124, 124));
      x.drawImage(gl, 580 - 80, 1140 - 80, 160, 160);
      G.p.forEach((p, idx) => { if(idx === 1 && role === 'solo') return; const vp = V('p' + idx, p); x.globalAlpha = ga * 0.25; x.drawImage(gl, vp.x - 34, vp.y - 44, 68, 68); x.globalAlpha = ga * 0.55; });
      x.restore();
    }
  }

  G.it.forEach(it => {
    const k = cl(it.t / .45, 0, 1);
    const ix = it.x + (it.tx - it.x) * k, iy = it.y + (it.ty - it.y) * k - Math.sin(k * Math.PI) * 24;
    x.font = '14px serif'; x.textAlign = 'center'; x.fillText(it.kind === 'recycle' ? '♻️' : '✨', ix, iy);
  });
  G.fx.forEach(f => drawFloatText(x, f));
  juiceBursts.forEach(burst=>{
    const progress=cl(burst.t/burst.life,0,1),fade=1-progress;
    x.save();x.globalAlpha=fade;x.translate(burst.x,burst.y);
    x.scale(burst.scale+progress*.35,burst.scale+progress*.35);
    x.strokeStyle='#fde047';x.lineWidth=4;x.beginPath();x.arc(0,0,16+progress*30,0,Math.PI*2);x.stroke();
    x.fillStyle='rgba(250,204,21,.25)';x.beginPath();x.arc(0,0,10+progress*17,0,Math.PI*2);x.fill();x.restore();
  });

  const particleCap=REDUCED_MOTION?0:110;
  for(let i = parts.length - 1; i >= 0; i--){
    const pt = parts[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (pt.kind === 'dust' ? -8 : 220) * dt; pt.t -= dt;
    if(pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
    if(pt.t <= 0){ parts.splice(i, 1); continue; }
    if(parts.length>particleCap){parts.splice(i,1);continue;}
    drawParticle(x, pt);
  }
  x.globalAlpha = 1;

  mapPins.forEach(pn => {
    const pulse = 14 + Math.sin(pn.t * 10) * 5;
    x.strokeStyle = pn.pid === 0 ? '#38bdf8' : '#f472b6'; x.lineWidth = 3;
    x.beginPath(); x.arc(pn.x, pn.y, pulse, 0, Math.PI * 2); x.stroke();
    x.font = '20px serif'; x.textAlign = 'center'; x.fillText('📍', pn.x, pn.y - 8);
  });

  chatBubbles.forEach(b => {
    const tp = V('p' + b.pid, G.p[b.pid]);
    if(!tp) return;
    drawRoomBadge(tp.x, tp.y - 54, b.text, 'rgba(15,23,42,0.95)', '#fff', '#38bdf8');
  });

  x.save();
  x.globalCompositeOperation = 'overlay';
  x.globalAlpha = .12;
  x.fillStyle = (WORLD_THEMES[wId] || WORLD_THEMES[0]).grade;
  x.fillRect(0, 0, WORLD_W, WORLD_H);
  x.restore();
  x.restore();
  drawMoneyFlights(x);

  if(evAct && evAct.type === 'blackout'){
    x.fillStyle = 'rgba(2,6,23,0.22)';
    x.fillRect(0, 0, W, H);
  }else if((G.dynEv && G.dynEv.weather > 0) || (wId === 1 && ws.env && ws.env.rain)){
    x.strokeStyle = 'rgba(186,230,253,0.32)';
    x.lineWidth = 1.5;
    for(let r = 0; r < 16; r++){
      const rx = ((r * 97 + now * 280) % (W + 80)) - 40;
      const ry = ((r * 131 + now * 520) % (H + 80)) - 40;
      x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 10, ry + 22); x.stroke();
    }
  }else if(wId === 2 && ws.env && ws.env.blizzard){
    x.fillStyle = 'rgba(255,255,255,0.75)';
    for(let s = 0; s < 24; s++){
      const sx = ((s * 83 + now * 180) % (W + 60)) - 30;
      const sy = ((s * 117 + now * 260) % (H + 60)) - 30;
      x.beginPath(); x.arc(sx, sy, 2 + (s % 3), 0, Math.PI * 2); x.fill();
    }
  }

  if(!postcardExporting){drawEdgeArrows(now);drawCoopPartnerArrow();}

  if(joy && !inMenu() && !isModalOpen()&&!postcardExporting){
    x.save();
    x.strokeStyle = 'rgba(255,255,255,0.38)';
    x.fillStyle = 'rgba(15,23,42,0.28)';
    x.lineWidth = 3;
    x.beginPath(); x.arc(joy.sx, joy.sy, 50, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = 'rgba(253,224,71,0.88)';
    x.strokeStyle = '#0f172a';
    x.lineWidth = 2;
    x.beginPath(); x.arc(joy.cx, joy.cy, 20, 0, Math.PI * 2); x.fill(); x.stroke();
    x.restore();
  }

  const mStr = '💵 $' + Math.floor(S.money);
  if(mStr !== lastHudMoney){
    const moneyHud = $('hudMoney');
    if(lastHudMoney && moneyHud){
      moneyHud.classList.remove('money-pop');
      void moneyHud.offsetWidth;
      moneyHud.classList.add('money-pop');
    }
    lastHudMoney = mStr;
    if(moneyHud) moneyHud.textContent = mStr;
  }
  const rStr = '⭐ ' + S.rate.toFixed(1);
  if(rStr !== lastHudRate){ lastHudRate = rStr; $('hudRate').textContent = rStr; }
  const resDef = getWorld().resource || { icon: '📦' };
  const resAmount = Math.floor(ws.resource || 0);
  const wStr = `${getWorld().icon} ${resDef.icon}${resAmount}`;
  if(wStr !== lastHudWorld){ lastHudWorld = wStr; $('hudWorld').textContent = wStr; }
  updateQuestUI();
}

function cKitchenDraw(){
  const stk = G && G.kitchen ? G.kitchen.stock : 4;
  const maxK = (G && G.S && G.S.staff && G.S.staff.chf > 0) ? 10 : 6;
  drawRoomBadge(960, 694, `🍸 BAR & KUCHYŇA: ${stk}/${maxK}`, 'rgba(15,23,42,0.94)', '#fde047', '#f59e0b');
}

function drawWishBubble(px, py, icon, urgentLevel = 0){
  if(!icon) return;
  const t = nowt();
  const bob = Math.sin(t / (urgentLevel === 2 ? 120 : 250)) * (urgentLevel === 2 ? 3.5 : 2);
  const bx = px, by = py - 56 + bob;
  const bg = urgentLevel === 2 ? '#fee2e2' : urgentLevel === 1 ? '#fef3c7' : 'rgba(255,255,255,0.95)';
  const brd = urgentLevel === 2 ? '#ef4444' : urgentLevel === 1 ? '#f59e0b' : '#1e293b';

  x.fillStyle = bg;
  x.strokeStyle = brd;
  x.lineWidth = urgentLevel > 0 ? 2.6 : 2;
  x.beginPath();
  x.roundRect(bx - 16, by - 16, 32, 32, 10);
  x.fill();
  x.stroke();

  x.beginPath();
  x.moveTo(bx - 4, by + 16);
  x.lineTo(bx, by + 22);
  x.lineTo(bx + 4, by + 16);
  x.fillStyle = bg;
  x.fill();

  x.font = '16px serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(icon, bx, by + 2);
}