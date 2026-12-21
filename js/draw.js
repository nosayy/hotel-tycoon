/* ===== Fáza 4: deň/noc, efekty, častice, prostredia svetov 1–6 (Opravené G.st + bez stmavovania) ===== */
const LAMP_SPOTS = [[280,415],[580,415],[880,415],[1125,415],[280,640],[580,640],[880,640],[1125,640],[450,955],[710,955],[1445,415],[1445,640],[1850,415],[1850,640]];
const DAY_CYCLE_SEC = 300;
const CONFETTI_COLS = ['#ff4d6d', '#ffd23f', '#4ade80', '#38bdf8', '#c084fc', '#ff9f43'];
let glowSprite = null;
let heatmapEnabled = false, postcardExporting = false, lastJuiceBuild = -1;
let vehicleVisualAudit = [];
// Small transparent sprites rebuilt with the static background, not every frame.
const depthSprites = [];
const depthSpriteCache = new Map();
let depthSpriteSig = '';
function cacheDepthSprite(kind, left, top, width, height, y, paint, bounds = [left, left + width]){
  const key = [kind,left,top,width,height,y].join(':');
  let sprite = depthSpriteCache.get(key);
  if(!sprite){
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width); canvas.height = Math.ceil(height);
    const ctx = canvas.getContext('2d');
    ctx.translate(-left, -top);
    paint(ctx);
    sprite={kind,left:bounds[0],right:bounds[1],y,fn:()=>x.drawImage(canvas,left,top)};
    depthSpriteCache.set(key,sprite);
  }
  depthSprites.push(sprite);
}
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
    // Upgrade levels are already shown by room badges and furniture. Never paint across the cutaway interior.

  });
}

function drawHeatmap(){
  if(!heatmapEnabled||!G||!G.S||postcardExporting)return;
  done().forEach((building)=>{
    const [, ,kind,bx,by,bw,bh,roomIndex]=building;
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
  for(let i=0;i<3;i++){
    const bx=((now*(28+i*9)+i*640)%(WORLD_W+100))-50,by=130+i*28+Math.sin(now*2+i)*10;
    x.fillStyle='rgba(15,23,42,.14)';x.beginPath();x.ellipse(bx,1210+i*8,7,2,0,0,Math.PI*2);x.fill();
    x.strokeStyle='rgba(15,23,42,.52)';x.lineWidth=2;x.beginPath();x.moveTo(bx-5,by);x.quadraticCurveTo(bx,by-5-Math.sin(now*8+i)*3,bx+5,by);x.stroke();
  }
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
  if(worldId===1){
    x.strokeStyle='rgba(255,255,255,.42)';x.lineWidth=2;
    for(let wave=0;wave<6;wave++){
      const waveX = (now * 36 + wave * 340) % WORLD_W;
      const waveY = 1282 + (wave % 3) * 48;
      x.beginPath();x.ellipse(waveX,waveY,14+wave*2,2.5+Math.sin(now*2+wave),0,0,Math.PI);x.stroke();
    }
  }
  if(worldId===2){
    for(let i=0;i<5;i++){
      const tx=(i*263+Math.floor(now*10))%WORLD_W,ty=1214+(i%2)*10;
      x.save();
      x.globalAlpha=Math.max(0,.28-((now*0.2+i*.13)%0.28));x.fillStyle='#fff';
      x.beginPath();x.ellipse(tx,ty,11,3,0,0,Math.PI*2);x.fill();
      x.restore();
    }
  }
  done().forEach(b=>{
    if(['rest','congress','casino'].includes(b[2])&&Math.sin(now*1.7+b[3])>.3){
      x.save();
      x.globalAlpha=.25;x.fillStyle='#e2e8f0';x.beginPath();x.arc(b[3]+b[5]*.28,b[4]-b[6]*.5-Math.sin(now*2+b[4])*7,4,0,Math.PI*2);x.fill();
      x.restore();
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
  ctx.save();
  ctx.globalAlpha = a;
  if(pt.kind === 'dust'){
    ctx.fillStyle = pt.c || 'rgba(126,91,55,.48)';
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y, sz * 1.15, sz * .6, pt.rot || 0, 0, Math.PI * 2); ctx.fill();
  }else if(pt.kind === 'star'){
    ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.2;
    drawStarShape(ctx, pt.x, pt.y, sz * 0.95, pt.rot || 0); ctx.fill(); ctx.stroke();
  }else if(pt.kind === 'confetti'){
    ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot || 0);
    ctx.fillStyle = CONFETTI_COLS[Math.floor((pt.rot || 0) * 7.3) % 6 < 0 ? 0 : Math.floor((pt.rot || 0) * 7.3) % 6];
    ctx.fillRect(-sz * 0.6, -sz * 0.3, sz * 1.2, sz * 0.6);
  }else if(pt.kind === 'cash'){
    drawCoin(ctx, pt.x, pt.y, sz * 0.7);
  }else if(pt.kind === 'recycle'){
    ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot || 0); ctx.fillStyle = pt.c;
    ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.8, sz * 0.4, 0, 0, Math.PI * 2); ctx.fill();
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
  ctx.restore();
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
  ctx.restore();
}

function drawWishBubble(bx, by, icon, urgentLevel = 0){
  const bob = Math.sin(nowt() / 220 + bx * 0.05) * 2;
  const wy = by - 58 + bob;
  const bg = urgentLevel === 2 ? '#fee2e2' : urgentLevel === 1 ? '#fef3c7' : '#ffffff';
  const border = urgentLevel === 2 ? '#ef4444' : urgentLevel === 1 ? '#f59e0b' : '#1e293b';
  x.save();
  x.fillStyle = bg; x.strokeStyle = border; x.lineWidth = 2;
  x.beginPath(); x.arc(bx, wy, 13, 0, Math.PI * 2); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(bx - 4, wy + 11); x.lineTo(bx, wy + 17); x.lineTo(bx + 4, wy + 11); x.closePath(); x.fill(); x.stroke();
  x.font = '13px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(icon), bx, wy + 1);
  x.restore();
}

// Only render-owned cache entries are pruned; p0/p1 belong to network prediction.
const frameVisualKeys = new Set();
function V(k, e){
  frameVisualKeys.add(k);
  if(!e || typeof e !== 'object') return { x: 580, y: 1020, ph: 0, mv: 0 };
  if(!isFinite(e.x)) e.x = 580;
  if(!isFinite(e.y)) e.y = 1020;
  let v = VM[k];
  const dtSafe = Math.max(0.008, Math.min(0.05, frameDt || 0.016));
  if(!v || !isFinite(v.x) || !isFinite(v.y) || Math.hypot(e.x - v.x, e.y - v.y) > 220){
    v = VM[k] = { x: e.x, y: e.y, ph: e.ph || e.w || 0, mv: e.mv ?? (e.w ? 1 : 0) };
    return v;
  }
  const dx = e.x - v.x, dy = e.y - v.y;
  const alpha = 1 - Math.exp(-22 * dtSafe);
  v.x += dx * alpha; v.y += dy * alpha;
  if(Math.hypot(dx,dy)>.8){v.facing=Math.abs(dx)>Math.abs(dy)*1.15?(dx>0?'right':'left'):(dy<0?'back':'front');}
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
  const beach = curWorldId() === 1;
  if(beach){
    rrC(ctx,bx+2,by+depth+4,bw,bh,'rgba(65,49,35,.07)',r+2);
    rrC(ctx,bx+1,by+depth+2,bw,bh,'rgba(65,49,35,.12)',r+1);
  }else rrC(ctx, bx + 3, by + depth + 5, bw, bh, 'rgba(30,20,60,0.26)', r + 1);
  rrC(ctx, bx, by + depth, bw, bh, frontCol, r);
  if(bw > 6 && depth > 2){
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    rrPathC(ctx, bx + 1, by + bh + depth - Math.min(4, depth * .5), bw - 2, Math.min(4, depth * .5), 2); ctx.fill();
  }
  rrC(ctx, bx, by, bw, bh, topCol, r);
  if(bw > 4 && bh > 2){
    ctx.fillStyle = beach ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,0.34)';
    rrPathC(ctx, bx + 2, by + 1.5, bw - 4, Math.min(5, bh * .26), Math.max(2, r - 2)); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    rrPathC(ctx, bx + 2, by + bh - Math.min(4, bh * .2), bw - 4, Math.min(3.5, bh * .18), 2); ctx.fill();
  }
  if(outline) rrStrokeC(ctx, bx, by, bw, bh + depth, beach && outline === '#1e293b' ? '#827566' : outline, beach ? 1 : 2.2, r);
}

const rrPath = (a, b, w, h, r = 6) => rrPathC(x, a, b, w, h, r);
const rr = (a, b, w, h, c, r = 6) => rrC(x, a, b, w, h, c, r);
const rrStroke = (a, b, w, h, stroke = '#1e293b', lw = 2, r = 6) => rrStrokeC(x, a, b, w, h, stroke, lw, r);
const box25D = (bx, by, bw, bh, topCol, frontCol, depth = 8, r = 7, outline = '#1e293b') => box25DC(x, bx, by, bw, bh, topCol, frontCol, depth, r, outline);

/* ===== Vrstva 1: Podlahy, koberce, múry a architektúra budov ===== */
function getWorldArchPalette(worldId, activeTheme){
  const pal = (typeof WORLD_PALETTES !== 'undefined' && WORLD_PALETTES[worldId]) || {
    floor: '#fdf6e3', carpet: '#dc2626', wallTop: '#f1dfbd', wallFront: '#b5834f'
  };
  const arch = [
    { top: '#e8d4b2', front: '#8b5b39', trim: '#f5b942', baseboard: '#5c3a21' },
    { top: '#f5f1e8', front: '#b78b62', trim: '#8daaa4', baseboard: '#80654f' },
    { top: '#dce8f0', front: '#634a34', trim: '#a3e4ff', baseboard: '#3f2e20' },
    { top: '#f4e7c5', front: '#74428a', trim: '#ffd700', baseboard: '#4b1f63' },
    { top: '#315062', front: '#142536', trim: '#00f0ff', baseboard: '#0a1622' },
    { top: '#e7b66c', front: '#77401f', trim: '#f59e0b', baseboard: '#4a2511' }
  ][worldId] || { top: pal.wallTop, front: pal.wallFront, trim: '#f5b942', baseboard: '#4b3626' };

  return {
    top: (activeTheme && activeTheme.wallTop) || arch.top || pal.wallTop,
    front: (activeTheme && activeTheme.wallFront) || arch.front || pal.wallFront,
    trim: arch.trim,
    baseboard: arch.baseboard,
    floor: (activeTheme && activeTheme.floor) || (worldId === 1 ? '#e5d4b5' : pal.floor),
    carpet: (activeTheme && activeTheme.carpet) || (worldId === 1 ? '#398f91' : pal.carpet)
  };
}

function drawCorridorCarpetC(ctx, cx, cy, cw, ch, carpetCol, trimCol, radius = 10){
  if(cw <= 0 || ch <= 0) return;
  rrC(ctx, cx + 2, cy + 3, cw, ch, 'rgba(15,23,42,0.16)', radius);
  rrC(ctx, cx, cy, cw, ch, carpetCol, radius);
  rrStrokeC(ctx, cx, cy, cw, ch, trimCol, 2, radius);
  if(cw > 24 && ch > 16){
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 1;
    rrPathC(ctx, cx + 4, cy + 4, cw - 8, ch - 8, Math.max(4, radius - 3));
    ctx.stroke();
    ctx.restore();
  }
}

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
  }else{
    for(let gx = fx; gx <= fx + fw; gx += step){
      ctx.beginPath(); ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); ctx.stroke();
    }
    for(let gy = fy; gy <= fy + fh; gy += step){
      ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRoomShellC(ctx, rx, ry, rw, rh, wallTop, wallFront, doorSide, doorPos, doorWidth = 54, style = 'standard'){
  const worldId = curWorldId();
  const activeTheme = (G && G.S && typeof HOTEL_THEMES !== 'undefined' && HOTEL_THEMES.find(t => t.id === G.S.theme)) || null;
  const arch = getWorldArchPalette(worldId, activeTheme);
  const isCustomVip = wallTop === '#7e22ce';
  const topCol = isCustomVip ? wallTop : arch.top;
  const frontCol = isCustomVip ? wallFront : arch.front;
  const trimCol = isCustomVip ? '#fde047' : arch.trim;

  if(worldId === 1){
    // Cutaway architecture: tall rear wall, low foreground, open doorways.
    const t=12, hd=doorWidth/2;
    ctx.save();
    const wall=(x,y,len,horizontal,high,ctx)=>{
      if(len<=0)return;
      const w=horizontal?len:t,h=horizontal?t:len;
      const rise=high?(style==='gym'?18:style==='storage'?16:style==='restaurant'?9:12):3;
      ctx.fillStyle='rgba(65,49,35,.12)';
      ctx.fillRect(x+2,y+2,w,h);
      const g=ctx.createLinearGradient(x,y-rise,x,y+h);
      g.addColorStop(0,isCustomVip?'#b49bc7':'#fffaf0');
      g.addColorStop(1,isCustomVip?'#80659a':'#d7c6ac');
      ctx.fillStyle=g;ctx.fillRect(x,y-rise,w,h+rise);
      ctx.fillStyle=isCustomVip?'#685078':'#9d8264';
      ctx.fillRect(x,y+h-3,w,3);
      ctx.fillStyle='#f9f2e5';ctx.fillRect(x,y-rise,w,3);
      ctx.strokeStyle='rgba(95,76,58,.38)';ctx.lineWidth=.8;
      ctx.strokeRect(x+.4,y-rise+.4,w-.8,h+rise-.8);
      if(horizontal&&high&&style==='storage'){
        for(let p=5;p<len-4;p+=9){ctx.fillStyle='rgba(86,91,85,.28)';ctx.fillRect(x+p,y-rise+4,2,rise+t-8);}
        return;
      }
      if(horizontal&&high&&style==='restaurant'){
        ctx.fillStyle='#967351';ctx.fillRect(x,y-rise,len,5);
        for(let p=4;p<len-4;p+=42){ctx.fillRect(x+p,y-rise,6,rise+t);ctx.fillStyle='#c8a47a';ctx.fillRect(x+p+1,y-rise,2,rise+t);ctx.fillStyle='#967351';}
        return;
      }
      if(horizontal&&high&&style==='bungalow'){
        ctx.fillStyle='rgba(143,105,72,.25)';
        for(let p=5;p<rise+t-3;p+=5)ctx.fillRect(x,y-rise+p,len,1);
      }
      if(horizontal&&high&&style==='spa'){
        ctx.strokeStyle='rgba(120,113,99,.28)';ctx.lineWidth=1;
        for(let p=0;p<len;p+=17){ctx.strokeRect(x+p,y-rise+3,Math.min(17,len-p),8);}
      }
      if(horizontal&&high&&len>=58){
        const count=Math.max(1,Math.floor(len/85));
        for(let i=0;i<count;i++){
          const ww=Math.min(style==='gym'?64:style==='spa'?25:36,len/count-16),wx=x+(i+.5)*len/count-ww/2;
          ctx.fillStyle='#8c7358';ctx.fillRect(wx-2,y-rise+4,ww+4,15);
          const glass=ctx.createLinearGradient(wx,y-rise+4,wx+ww,y+7);
          glass.addColorStop(0,'#d7eeea');glass.addColorStop(1,style==='spa'?'#c3d6cf':'#79a8a9');
          ctx.fillStyle=glass;ctx.fillRect(wx,y-rise+6,ww,11);
          ctx.fillStyle='#f7f1e4';ctx.fillRect(wx+ww/2-1,y-rise+6,2,11);
          ctx.fillRect(wx-3,y-rise+17,ww+6,2);
        }
      }
    };
    const side=(name,x,y,len,horizontal,high)=>{
      const start=horizontal?x:y;
      const segment=(sx,sy,length)=>{
        if(length<=0)return;
        if(name==='bottom'&&ctx===bgCtx){
          cacheDepthSprite('wall',sx-4,sy-5,length+8,t+12,sy+t,
            target=>wall(sx,sy,length,horizontal,high,target),[sx,sx+length]);
        }else wall(sx,sy,length,horizontal,high,ctx);
      };
      if(doorSide!==name){segment(x,y,len);return;}
      const a=Math.max(0,Math.min(len,doorPos-hd-start));
      const b=Math.max(a,Math.min(len,doorPos+hd-start));
      segment(x,y,a);
      segment(horizontal?x+b:x,horizontal?y:y+b,len-b);
      ctx.fillStyle='#c2a582';
      ctx.fillRect(horizontal?x+a:x,horizontal?y:y+a,horizontal?b-a:t,horizontal?t:b-a);
      ctx.fillStyle='#80654f';
      for(const p of [a,b-3]){
        if(p<0||p>=len)continue;
        ctx.fillRect(horizontal?x+p:x,horizontal?y:y+p,horizontal?3:t,horizontal?t:3);
      }
    };
    side('top',rx,ry,rw,true,true);
    side('left',rx,ry+t,rh-2*t,false,false);
    side('right',rx+rw-t,ry+t,rh-2*t,false,false);
    side('bottom',rx,ry+rh-t,rw,true,false);
    ctx.restore();return;
  }

  const t = 12, hd = doorWidth / 2;
  const wallDepth = worldId === 1 ? 3 : 7, sideDepth = worldId === 1 ? 3 : 6;
  const doorThreshold = worldId === 1 ? 'rgba(128,101,79,.16)' : worldId === 4 ? 'rgba(0,240,255,0.24)' : 'rgba(217,119,6,0.32)';

  if(doorSide !== 'top') box25DC(ctx, rx, ry, rw, t, topCol, frontCol, wallDepth, 4, '#1e293b');
  else {
    if(doorPos - hd > rx) box25DC(ctx, rx, ry, (doorPos - hd) - rx, t, topCol, frontCol, wallDepth, 4, '#1e293b');
    if(rx + rw > doorPos + hd) box25DC(ctx, doorPos + hd, ry, (rx + rw) - (doorPos + hd), t, topCol, frontCol, wallDepth, 4, '#1e293b');
    rrC(ctx, doorPos - hd, ry + 2, doorWidth, t, doorThreshold, 3);
  }
  const bottomWall = (left, width) => {
    if(width<=0)return;
    const top=ry+rh-t;
    const paint=target=>box25DC(target,left,top,width,t,topCol,frontCol,wallDepth,4,'#1e293b');
    if(ctx===bgCtx)cacheDepthSprite('wall',left-4,top-4,width+12,t+wallDepth+12,ry+rh,paint,[left,left+width]);
    else paint(ctx);
  };
  if(doorSide !== 'bottom') bottomWall(rx,rw);
  else {
    bottomWall(rx,doorPos-hd-rx);
    bottomWall(doorPos+hd,rx+rw-doorPos-hd);
    rrC(ctx, doorPos - hd, ry + rh - t + 2, doorWidth, t, doorThreshold, 3);
  }
  if(doorSide !== 'left') box25DC(ctx, rx, ry, t, rh, topCol, frontCol, sideDepth, 4, '#1e293b');
  else {
    if(doorPos - hd > ry) box25DC(ctx, rx, ry, t, (doorPos - hd) - ry, topCol, frontCol, sideDepth, 4, '#1e293b');
    if(ry + rh > doorPos + hd) box25DC(ctx, rx, doorPos + hd, t, (ry + rh) - (doorPos + hd), topCol, frontCol, sideDepth, 4, '#1e293b');
    rrC(ctx, rx, doorPos - hd, t, doorWidth, doorThreshold, 3);
  }
  if(doorSide !== 'right') box25DC(ctx, rx + rw - t, ry, t, rh, topCol, frontCol, sideDepth, 4, '#1e293b');
  else {
    if(doorPos - hd > ry) box25DC(ctx, rx + rw - t, ry, t, (doorPos - hd) - ry, topCol, frontCol, sideDepth, 4, '#1e293b');
    if(ry + rh > doorPos + hd) box25DC(ctx, rx + rw - t, doorPos + hd, t, (ry + rh) - (doorPos + hd), topCol, frontCol, sideDepth, 4, '#1e293b');
    rrC(ctx, rx + rw - t, doorPos - hd, t, doorWidth, doorThreshold, 3);
  }

  ctx.save();
  ctx.strokeStyle = trimCol;
  ctx.globalAlpha = worldId === 1 ? .20 : worldId === 4 ? .82 : .68;
  ctx.lineWidth = (worldId === 3 || worldId === 4 || isCustomVip) ? 2 : 1.5;
  ctx.strokeRect(rx + 1.5, ry + 1.5, rw - 3, rh - 3);
  ctx.restore();
}

/* ===== Vrstva 2: 2.5D Zariadenie miestností, izieb a atrakcií ===== */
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
  const colors = worldId === 3 ? ['#70319a','#4b1768','#bc87d1'] : worldId === 4 ? ['#127a90','#0c4a6e','#67e8f9'] : worldId === 2 ? ['#743f2b','#4a2a20','#c69a74'] : worldId === 1 ? ['#a9b9ac','#718b80','#d5ddd1'] : worldId === 5 ? ['#986136','#633b25','#dfaa5f'] : ['#0284c7','#0369a1','#7dd3fc'];
  const trim = worldId === 3 ? '#ffd700' : worldId === 4 ? '#00f0ff' : worldId === 2 ? '#a3e4ff' : worldId === 1 ? '#8daaa4' : '#f5b942';
  ctx.fillStyle = 'rgba(20,10,0,.2)'; ctx.beginPath(); ctx.ellipse(sx, sy + 13, 35, 8, 0, 0, Math.PI * 2); ctx.fill();
  box25DC(ctx, sx - 28, sy - 14, 56, 26, colors[0], colors[1], 6, 7, (worldId === 1 ? '#71847a' : '#4b3626'));
  box25DC(ctx, sx - 28, sy - 18, 56, 8, colors[2], colors[0], 4, 4, (worldId === 1 ? '#71847a' : '#4b3626'));
  rrC(ctx, sx - 22, sy - 8, 20, 14, colors[2], 4); rrStrokeC(ctx, sx - 22, sy - 8, 20, 14, (worldId === 1 ? '#71847a' : '#4b3626'), 1.3, 4);
  rrC(ctx, sx + 2, sy - 8, 20, 14, colors[2], 4); rrStrokeC(ctx, sx + 2, sy - 8, 20, 14, (worldId === 1 ? '#71847a' : '#4b3626'), 1.3, 4);
  ctx.strokeStyle = trim; ctx.lineWidth = worldId === 4 ? 2 : 1.25;
  ctx.beginPath(); ctx.moveTo(sx - 23, sy + 7); ctx.lineTo(sx + 23, sy + 7); ctx.stroke();
}

function drawWardrobeC(ctx, wx, wy, worldId, level = 1){
  const wood = worldId === 4 ? ['#1e3a4c', '#0c1d2a', '#00f0ff'] : worldId === 2 ? ['#6b4c35', '#3b281c', '#a3e4ff'] : worldId === 3 ? ['#7e22ce', '#4c1d95', '#ffd700'] : worldId === 1 ? ['#bd9671','#947253','#d9c5a9'] : ['#9a5b32', '#5c341b', '#f5b942'];
  box25DC(ctx, wx - 16, wy - 22, 32, 30, wood[0], wood[1], 8, 5, worldId === 1 ? '#80654f' : '#1e293b');
  rrStrokeC(ctx, wx - 13, wy - 19, 12, 23, wood[2], 1.2, 2);
  rrStrokeC(ctx, wx + 1, wy - 19, 12, 23, wood[2], 1.2, 2);
  if(worldId === 1){rrC(ctx,wx-12,wy-18,2,21,'rgba(255,255,255,.18)',1);rrC(ctx,wx+2,wy-18,2,21,'rgba(255,255,255,.18)',1);}
  ctx.fillStyle = wood[2];
  ctx.beginPath(); ctx.arc(wx - 2.5, wy - 7, 1.5, 0, Math.PI * 2); ctx.arc(wx + 2.5, wy - 7, 1.5, 0, Math.PI * 2); ctx.fill();
  if(level >= 2){
    box25DC(ctx, wx + 18, wy - 6, 14, 14, '#d97706', '#92400e', 4, 3, '#1e293b');
  }
}

function drawRoomBathroomC(ctx, bx, by, bw, bh, worldId, isVip){
  if(worldId === 1 && bw >= 32 && bh >= 48){
    rrC(ctx,bx,by,bw,bh,'#e7e9e3',4);
    ctx.save(); rrPathC(ctx,bx,by,bw,bh,4); ctx.clip();
    ctx.strokeStyle='rgba(104,120,115,.16)'; ctx.lineWidth=.65;
    for(let i=12;i<bw;i+=12){ctx.beginPath();ctx.moveTo(bx+i,by);ctx.lineTo(bx+i,by+bh);ctx.stroke();}
    for(let i=12;i<bh;i+=12){ctx.beginPath();ctx.moveTo(bx,by+i);ctx.lineTo(bx+bw,by+i);ctx.stroke();}
    ctx.restore();
    const sinkW=Math.min(22,bw*.42);
    box25DC(ctx,bx+4,by+5,sinkW,14,'#faf9f4','#c5c8c0',3,4,'#89948d');
    rrC(ctx,bx+7,by+8,sinkW-6,8,'#c7dedb',3);
    rrC(ctx,bx+sinkW/2+3,by+5,3,5,'#788d8b',1);
    const tx=bx+bw-19;
    rrC(ctx,tx,by+5,14,7,'#f8f7f2',2);
    rrC(ctx,tx,by+11,14,15,'#faf9f4',6);
    rrC(ctx,tx+3,by+14,8,8,'#d4e4e0',4);
    const sw=isVip?bw-10:Math.min(24,bw-10);
    rrC(ctx,bx+5,by+29,sw,20,'#c8dcd8',4);
    rrStrokeC(ctx,bx+5,by+29,sw,20,'#829f9a',.9,4);
    rrC(ctx,bx+7,by+31,sw-4,3,'rgba(255,255,255,.55)',1);
    ctx.fillStyle='#849b97';ctx.beginPath();ctx.arc(bx+5+sw/2,by+42,1.8,0,Math.PI*2);ctx.fill();
    return;
  }
  rrC(ctx, bx, by, bw, bh, bathPattern, 4);
  rrStrokeC(ctx, bx, by, bw, bh, 'rgba(15,23,42,0.22)', 1.5, 4);
  box25DC(ctx, bx + 8, by + 6, 22, 14, '#f8fafc', '#94a3b8', 4, 4, '#1e293b');
  rrC(ctx, bx + 12, by + 9, 14, 6, '#38bdf8', 2);
  box25DC(ctx, bx + bw - 22, by + 8, 16, 18, '#ffffff', '#cbd5e1', 5, 6, '#1e293b');
  rrC(ctx, bx + bw - 20, by + 6, 12, 6, '#e2e8f0', 3);
  if(isVip){
    box25DC(ctx, bx + 8, by + 26, bw - 16, 22, '#38bdf8', '#0284c7', 5, 7, '#1e293b');
    rrC(ctx, bx + 12, by + 29, bw - 24, 14, '#bae6fd', 5);
  }else{
    rrC(ctx, bx + 8, by + 28, 22, 20, '#e0f2fe', 4);
    rrStrokeC(ctx, bx + 8, by + 28, 22, 20, '#0284c7', 1.5, 4);
    ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.arc(bx + 19, by + 38, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRoomTvStandC(ctx, tx, ty, worldId, level = 1){
  const frame = worldId === 4 ? '#00f0ff' : worldId === 3 ? '#ffd700' : '#475569';
  box25DC(ctx, tx - 20, ty - 6, 40, 12, worldId === 4 ? '#1e3a4c' : worldId === 1 ? '#b78b62' : '#78350f', worldId === 1 ? '#80654f' : '#451a03', 4, 4, worldId === 1 ? '#80654f' : '#1e293b');
  if(level >= 2){
    box25DC(ctx, tx - 16, ty - 14, 32, 8, '#0f172a', '#020617', 3, 3, frame);
    rrC(ctx, tx - 13, ty - 12, 26, 4, worldId === 4 ? '#22d3ee' : worldId === 1 ? '#587a80' : '#38bdf8', 1.5);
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
    { wood: '#b78b62', edge: '#80654f', sheet: '#faf7ef', blanket: '#398f91', trim: '#d8c6a9', rug: '#d8c5aa' },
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
  rrStrokeC(ctx, cx - 50, cy - 42, 100, 88, palette.trim, worldId === 1 ? .7 : 2, 10);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, pulse); ctx.translate(-cx, -cy);
  if(worldId !== 4){
    rrC(ctx, cx - 42, cy - 43, 84, 17, palette.wood, 7);
    rrStrokeC(ctx, cx - 42, cy - 43, 84, 17, palette.edge, 2, 7);
    rrC(ctx, cx - 34, cy - 40, 68, 8, palette.trim, 4);
  }
  if(worldId === 4){
    box25DC(ctx, cx - 42, cy - 32, 84, 64, '#123244', '#09141e', 13, 9, '#07111b');
    rrStrokeC(ctx, cx - 42, cy - 32, 84, 64, '#00f0ff', 2.4, 13);
  }else{
    box25DC(ctx, cx - 40, cy - 34, 80, 65, palette.wood, palette.edge, 8, 7, worldId === 1 ? palette.edge : '#2b211b');
  }
  rrC(ctx, cx - 34, cy - 30, 68, 54, palette.sheet, 7);
  rrStrokeC(ctx, cx - 34, cy - 30, 68, 54, palette.edge, 1.3, 7);
  rrC(ctx, cx - 12, cy - 28, 24, 16, '#fffdf7', 5); rrStrokeC(ctx, cx - 12, cy - 28, 24, 16, palette.edge, 1.3, 5);
  const blanketY = cy - 9 + clothLift, blanketH = 33 + clothLift;
  if(worldId === 1){
    const fabric = ctx.createLinearGradient(cx - 34, blanketY, cx + 34, blanketY + blanketH);
    fabric.addColorStop(0, isVip ? '#e5d4b5' : '#72b1ab');
    fabric.addColorStop(.55, accent);
    fabric.addColorStop(1, isVip ? '#b9a17c' : '#286c70');
    rrC(ctx, cx - 34, blanketY, 68, blanketH, fabric, 6);
    rrC(ctx, cx - 32, blanketY + 2, 64, 5, 'rgba(255,255,255,.25)', 3);
    rrC(ctx, cx - 30, blanketY + blanketH - 5, 60, 2, 'rgba(30,60,60,.15)', 1);
  }else rrC(ctx, cx - 34, blanketY, 68, blanketH, accent, 6);
  rrStrokeC(ctx, cx - 34, cy - 9 + clothLift, 68, 33 + clothLift, palette.trim, worldId === 1 ? .7 : 1.6, 6);
  ctx.restore();
}

function drawBedsideLampC(ctx, cx, cy, worldId){
  const glow = worldId === 4 ? 'rgba(0,240,255,.26)' : worldId === 1 ? 'rgba(255,228,137,.3)' : 'rgba(255,204,98,.32)';
  const light = worldId === 4 ? '#67e8f9' : worldId === 3 ? '#ffe58a' : worldId === 1 ? '#f5e8ce' : '#ffd166';
  const glowPulse = REDUCED_MOTION ? 1 : .88 + (Math.sin(nowt() / 420 + cx) + 1) * .06;
  ctx.fillStyle = 'rgba(20,10,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy + 4, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  box25DC(ctx, cx - 10, cy - 5, 20, 10, worldId === 4 ? '#233f50' : worldId === 3 ? '#aa7c32' : worldId === 1 ? '#b78b62' : '#7c4d2b', '#36251b', 3, 3, '#2b211b');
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
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.quadraticCurveTo(cx - 11, cy - 2, cx - 4, cy - 11); ctx.quadraticCurveTo(cx, cy - 4, cx + 3, cy - 12); ctx.quadraticCurveTo(cx + 13, cy - 1, cx, cy + 6); ctx.fill();
}

function drawSkiRackC(ctx, cx, cy){
  ctx.fillStyle = 'rgba(20,10,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy + 7, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3f2a1d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 20, cy + 5); ctx.lineTo(cx - 20, cy - 24); ctx.moveTo(cx + 20, cy + 5); ctx.lineTo(cx + 20, cy - 24); ctx.moveTo(cx - 21, cy - 1); ctx.lineTo(cx + 21, cy - 1); ctx.stroke();
  [-14, -5, 5, 14].forEach((dx, i) => {
    ctx.strokeStyle = i % 2 ? '#ef6a3c' : '#43a8d9'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + dx, cy - 27); ctx.lineTo(cx + dx + 5, cy + 4); ctx.stroke();
  });
  ctx.lineCap = 'butt';
}

function drawReceptionDeskC(ctx, x, y, worldId, part = 'all'){
  if(worldId===1){
    ctx.save();
    // Open resort reception, with timber slats and a stone counter.
    if(part!=='front'){
    rrC(ctx,x-67,y-49,134,30,'#e9dfcc',4);
    rrC(ctx,x-58,y-43,116,18,'#a78b6e',3);
    for(let k=0;k<8;k++){
      const kx=x-42+k*12;
      rrC(ctx,kx-4,y-40,8,12,'#665747',2);
      if(!G||!G.rooms||!G.rooms[k]||G.rooms[k].st===0)rrC(ctx,kx-1,y-36,2,6,'#e7d4a3',1);
    }
    }
    if(part==='back'){ctx.restore();return;}
    ctx.fillStyle='rgba(65,49,35,.18)';ctx.beginPath();ctx.ellipse(x,y+30,70,10,0,0,Math.PI*2);ctx.fill();
    rrC(ctx,x-65,y,130,34,'#987456',7);
    const timber=ctx.createLinearGradient(x,y,x,y+34);
    timber.addColorStop(0,'#d0ac83');timber.addColorStop(1,'#a47c57');
    rrC(ctx,x-61,y+3,122,26,timber,5);
    ctx.save();rrPathC(ctx,x-61,y+3,122,26,5);ctx.clip();
    for(let i=-58;i<61;i+=7){ctx.fillStyle='rgba(82,58,39,.24)';ctx.fillRect(x+i,y+3,1,26);}
    ctx.restore();
    rrC(ctx,x-67,y-8,134,13,'#f4eee2',5);
    rrC(ctx,x-65,y+2,130,4,'#c7b9a4',2);
    rrC(ctx,x-40,y-19,28,13,'#35494a',3);
    rrC(ctx,x-37,y-17,22,8,'#a6c8c3',2);
    rrC(ctx,x-29,y-6,7,5,'#667572',1);
    rrC(ctx,x+35,y-12,16,6,'#bba477',2);
    ctx.restore();return;
  }

  const palettes = [
    { body: '#7c3f2b', front: '#9d5637', top: '#bd8252', trim: '#f5b942', edge: '#4b281d' },
    { body: '#95602f', front: '#bb8045', top: '#e3bd72', trim: '#39d8cf', edge: '#59381d' },
    { body: '#4a3222', front: '#755037', top: '#a87b54', trim: '#a3e4ff', edge: '#281d17' },
    { body: '#6e1d3b', front: '#87244a', top: '#f3e6be', trim: '#ffd700', edge: '#431225' },
    { body: '#162635', front: '#1e3b4d', top: '#416879', trim: '#00f0ff', edge: '#08131e' },
    { body: '#754522', front: '#9c6234', top: '#c28a4e', trim: '#f5b942', edge: '#482b19' }
  ][worldId] || { body: '#7c3f2b', front: '#9d5637', top: '#bd8252', trim: '#f5b942', edge: '#4b281d' };

  if(part!=='front'){
  box25DC(ctx, x - 54, y - 48, 108, 28, palettes.body, palettes.edge, 5, 5, '#1e293b');
  rrStrokeC(ctx, x - 50, y - 44, 100, 20, palettes.trim, 1.4, 3);
  for(let k = 0; k < 8; k++){
    const kx = x - 42 + k * 12, ky = y - 34;
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(kx, ky - 3, 1.5, 0, Math.PI * 2); ctx.fill();
    const freeRoom = !G || !G.rooms || !G.rooms[k] || G.rooms[k].st === 0;
    if(freeRoom){
      rrC(ctx, kx - 1.5, ky - 1, 3, 7, '#facc15', 1);
    }
  }

  }
  if(part==='back')return;
  ctx.fillStyle = 'rgba(20,10,0,.24)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 27, 72, 11, 0, 0, Math.PI * 2); ctx.fill();
  box25DC(ctx, x - 65, y, 130, 34, palettes.body, palettes.edge, 9, 8, '#211916');
  rrC(ctx, x - 58, y + 6, 116, 21, palettes.front, 5);
  rrStrokeC(ctx, x - 58, y + 6, 116, 21, palettes.trim, 1.6, 5);
  rrC(ctx, x - 67, y - 7, 134, 10, palettes.top, 4);
  rrStrokeC(ctx, x - 67, y - 7, 134, 10, palettes.edge, 1.8, 4);
  rrC(ctx, x - 40, y - 20, 28, 13, worldId === 4 ? '#071923' : '#26394a', 3);
  rrStrokeC(ctx, x - 40, y - 20, 28, 13, palettes.trim, 1.2, 3);
  rrC(ctx, x - 36, y - 17, 20, 7, worldId === 4 ? '#20cdd5' : '#83c5cc', 1.5);
  rrC(ctx, x + 37, y - 12, 14, 5, '#e4b94e', 2);
}

function drawWallLampC(ctx, lx, ly, rad = 28){
  const worldId = curWorldId();
  const light = worldId === 4 ? ['rgba(103,232,249,.8)','rgba(34,211,238,.22)','rgba(103,232,249,0)']
    : ['rgba(254,240,138,0.75)','rgba(253,224,71,0.22)','rgba(254,240,138,0)'];
  const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
  grad.addColorStop(0, light[0]); grad.addColorStop(0.5, light[1]); grad.addColorStop(1, light[2]);
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(lx, ly, rad, 0, Math.PI * 2); ctx.fill();
  rrC(ctx, lx - 5, ly - 6, 10, 10, worldId === 4 ? '#67e8f9' : '#fde047', 4);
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
}

function drawSceneryBushC(ctx, bx, by, wId){
  ctx.fillStyle = 'rgba(30,20,60,0.24)';
  ctx.beginPath(); ctx.ellipse(bx, by + 11, 21, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  const base = WORLD_THEMES[wId] && WORLD_THEMES[wId].foliage;
  const c1 = wId === 1 ? '#527d50' : base || (wId === 2 ? '#5f7a94' : wId === 3 ? '#2f9a63' : '#1fa14a');
  const c2 = wId === 1 ? '#83a36e' : wId === 4 ? '#D946EF' : wId === 2 ? '#b9d0de' : wId === 5 ? '#a9c66b' : '#7bd66b';
  ctx.fillStyle = c1; ctx.strokeStyle = wId === 1 ? '#486c48' : '#1e293b'; ctx.lineWidth = wId === 1 ? .8 : 2.2;
  ctx.beginPath(); ctx.arc(bx - 9, by - 1, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(bx + 9, by - 1, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.arc(bx, by - 8, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function drawTreeC(ctx, tx, ty, wId, sc = 1){
  ctx.save(); ctx.translate(tx, ty); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(30,20,12,.28)'; ctx.beginPath(); ctx.ellipse(5, 13, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#3c2b23';
  const foliage = (WORLD_THEMES[wId] && WORLD_THEMES[wId].foliage) || '#4C9A2A';
  ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if(wId === 1){
    const trunk=ctx.createLinearGradient(-5,0,15,0);
    trunk.addColorStop(0,'#c7a17b');trunk.addColorStop(1,'#856348');
    ctx.fillStyle=trunk;ctx.strokeStyle='#80654f';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-5,12);ctx.quadraticCurveTo(3,-20,8,-53);ctx.lineTo(16,-54);ctx.quadraticCurveTo(13,-17,5,12);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(99,73,49,.24)';
    for(let i=0;i<8;i++){const y=7-i*7,xx=1+i*1.35;ctx.beginPath();ctx.moveTo(xx-4,y);ctx.lineTo(xx+4,y-2);ctx.stroke();}
    for(let i=0;i<10;i++){
      const angle=Math.PI*2*i/10,dx=Math.cos(angle),dy=Math.sin(angle),len=32+(i%3)*5;
      const ex=11+dx*len,ey=-54+dy*len*.62+5;
      const mx=11+dx*len*.58,my=-54+dy*len*.42-9;
      const leaf=ctx.createLinearGradient(11,-54,ex,ey);
      leaf.addColorStop(0,'#8ba76a');leaf.addColorStop(1,i%2?'#38684a':'#527d50');
      ctx.fillStyle=leaf;ctx.beginPath();ctx.moveTo(11,-54);ctx.quadraticCurveTo(mx-dy*7,my+dx*7,ex,ey);ctx.quadraticCurveTo(mx+dy*7,my-dx*7,11,-54);ctx.fill();
      ctx.strokeStyle='rgba(42,82,48,.42)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(11,-54);ctx.quadraticCurveTo(mx,my,ex,ey);ctx.stroke();
    }
    for(let i=0;i<3;i++){ctx.fillStyle='#94704e';ctx.beginPath();ctx.arc(7+i*4,-50+(i%2)*3,3,0,Math.PI*2);ctx.fill();}
  }else if(wId === 2){
    rrC(ctx, -7, -5, 14, 20, '#795438', 3); rrStrokeC(ctx, -7, -5, 14, 20, outline, 2, 3);
    for(let tier = 0; tier < 4; tier++){
      const top = -75 + tier * 17, half = 8 + tier * 7;
      ctx.fillStyle = tier % 2 ? foliage : '#2e8068'; ctx.strokeStyle = outline; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(half, top + 25); ctx.lineTo(half * .64, top + 22); ctx.lineTo(half + 8, top + 38); ctx.lineTo(-half - 8, top + 38); ctx.lineTo(-half * .64, top + 22); ctx.lineTo(-half, top + 25); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(half, top + 25); ctx.lineTo(half * .64, top + 22); ctx.lineTo(0, top + 28); ctx.lineTo(-half * .64, top + 22); ctx.closePath(); ctx.fill();
    }
  }else if(wId === 4){
    box25DC(ctx, -7, -22, 14, 38, '#476477', '#1c3448', 5, 4, '#0b1727');
    ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2;
    [-20,-38,-56].forEach((y,i)=>{ctx.beginPath();ctx.ellipse(0,y,27-i*4,11-i,0,0,Math.PI*2);ctx.stroke();});
  }else{
    ctx.fillStyle = '#9b6740'; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    ctx.beginPath();ctx.moveTo(-6,13);ctx.quadraticCurveTo(-2,-20,5,-42);ctx.lineTo(12,-40);ctx.quadraticCurveTo(9,-16,7,13);ctx.closePath();ctx.fill();ctx.stroke();
    const leaves = [foliage,'#2f7740','#45a04b','#68b85d','#245e36'];
    [[-20,-45,19], [1,-55,23], [22,-44,19], [-8,-31,18], [14,-30,17], [-2,-41,21]].forEach(([cx,cy,r],i)=>{
      ctx.fillStyle=leaves[i%leaves.length];ctx.strokeStyle=outline;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.stroke();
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
  done().forEach((building)=>{
    const [, , kind, bx, by, bw, bh] = building;
    if(!bw || !bh || bw < 48 || bh < 42) return;
    const left = bx - bw / 2, top = by - bh / 2, right = bx + bw / 2, bottom = by + bh / 2;
    const room = kind === 'r';
    if(worldId===1){
      // Low stone plinth and timber corner posts; keep entrance center clear.
      ctx.save();
      rrC(ctx,left+2,bottom-5,bw-4,9,'#b5a38a',3);
      rrC(ctx,left+4,bottom-5,bw-8,3,'#e4d8c3',1);
      for(const px of [left+3,right-10]){
        rrC(ctx,px,top+1,7,18,'#9b7958',2);
        rrC(ctx,px+1,top+1,2,15,'#d7b78d',1);
        rrC(ctx,px,bottom-17,7,14,'#9b7958',2);
        rrC(ctx,px+1,bottom-17,2,11,'#d7b78d',1);
      }
      ctx.restore();return;
    }

    const trim = theme.uiBorder, frame = theme.uiCard, depth = worldId === 4 ? 8 : 6;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    ctx.fillStyle = 'rgba(25,15,8,.18)';
    ctx.beginPath(); ctx.ellipse(bx + 3, bottom + 2, bw * .46, Math.max(6, depth), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = worldId === 4 ? '#0b1727' : worldId === 2 ? '#392a20' : '#4b3626';
    ctx.beginPath();
    ctx.moveTo(left + 4, bottom - 6); ctx.lineTo(right - 4, bottom - 6);
    ctx.lineTo(right + 2, bottom + 1); ctx.lineTo(right - 2, bottom + 5);
    ctx.lineTo(left + 6, bottom + 5); ctx.lineTo(left - 2, bottom + 1); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#25190f'; ctx.lineWidth = 2; ctx.stroke();

    const postW = room ? 7 : 9;
    [[left + 2, top + 10], [right - postW - 2, top + 10],
      [left + 2, bottom - 22], [right - postW - 2, bottom - 22]].forEach(([px,py],postIndex)=>{
      box25DC(ctx, px, py, postW, 18, frame, worldId === 4 ? '#0a1722' : '#4b3626', 4, 3, '#24170f');
      ctx.fillStyle = postIndex < 2 ? trim : 'rgba(255,255,255,.45)';
      ctx.fillRect(px + 2, py + 2, 2, 13);
    });
    ctx.restore();
  });
}

function rebuildStaticBg(){
  depthSprites.length=0;
  if(!bgCanvas){
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = WORLD_W;
    bgCanvas.height = WORLD_H;
    bgCtx = bgCanvas.getContext('2d', { alpha: false });
  }
  const c = bgCtx;
  const wId = curWorldId(), rl = curRl();
  const spriteSig=`${wId}:${curBuilt()}:${G.S.theme||'default'}`;
  if(spriteSig!==depthSpriteSig){depthSpriteCache.clear();depthSpriteSig=spriteSig;}
  const palette = WORLD_THEMES[wId] || WORLD_THEMES[0];
  const signNames = ['METROPOLITAN GRAND HOTEL', 'SUNSET BEACH RESORT', 'ALPINE SKI RESORT', 'ROYAL PALACE', 'CYBER ISLAND', 'SAFARI RESORT'];
  const thm = {
    out: palette.outdoor, turfAlt: palette.outdoorAlt, path: palette.road, mat: palette.carpet,
    carpet: palette.carpet, carpetTrim: wId === 1 ? '#8daaa4' : palette.carpetTrim, floor: palette.floor,
    floorLine: wId === 1 ? 'rgba(110,91,69,.13)' : palette.floorLine, sign: signNames[wId] || signNames[0]
  };
  const activeTheme = (G && G.S && typeof HOTEL_THEMES !== 'undefined' && HOTEL_THEMES.find(t => t.id === G.S.theme)) || HOTEL_THEMES[0];
  // The default theme must not override the beach world's native materials.
  const arch = getWorldArchPalette(wId, activeTheme);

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
  }

  if(wId === 1){
    c.fillStyle = '#c28b4e'; c.fillRect(0, 1236, WORLD_W, 24);
    c.fillStyle = 'rgba(92,51,23,0.32)';
    for(let sx = 0; sx < WORLD_W; sx += 28) c.fillRect(sx, 1236, 2, 24);
    c.fillStyle = '#e5d4b5'; c.fillRect(0, 1260, WORLD_W, 12);
    const sea=c.createLinearGradient(0,1272,0,1460);
    sea.addColorStop(0,'#9cd4ca');sea.addColorStop(.35,'#58aaa9');sea.addColorStop(1,'#347e95');
    c.fillStyle=sea;c.fillRect(0,1272,WORLD_W,188);
    c.fillStyle = 'rgba(224,242,254,0.65)'; c.fillRect(0, 1272, WORLD_W, 5);
  }else{
    c.fillStyle = thm.path; c.fillRect(0, 1245, WORLD_W, 215);
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, 1260, WORLD_W, 90);
    c.fillStyle = '#e9dfc9'; c.fillRect(0, 1238, WORLD_W, 20);
    c.fillStyle = 'rgba(120,90,50,0.25)';
    for(let sx = 0; sx < WORLD_W; sx += 60) c.fillRect(sx, 1238, 2, 20);
    c.fillStyle = wId === 2 ? '#d7e3ed' : wId === 4 ? '#00d9e8' : '#2f3b52'; c.fillRect(0, 1258, WORLD_W, 5);
    c.fillStyle = '#b7c3d6'; c.fillRect(0, 1446, WORLD_W, 14);
    c.fillStyle = wId === 2 ? '#fff' : wId === 4 ? '#00f0ff' : '#fcd34d';
    for(let lx = 24; lx < WORLD_W; lx += 76) c.fillRect(lx, 1349, 42, 6);
    if(wId === 0){
      c.fillStyle = 'rgba(248,250,252,.92)';
      for(let lx = 72; lx < WORLD_W; lx += 220) for(let stripe = 0; stripe < 5; stripe++) c.fillRect(lx + stripe * 18, 1266, 10, 38);
    }
  }

  rrC(c, 486, 1155, 188, 92, wId === 4 ? '#263b4c' : wId === 3 ? '#FAF8F5' : '#e9dfc9', 8);
  rrStrokeC(c, 486, 1155, 188, 92, palette.carpetTrim, 2.2, 8);
  drawCorridorCarpetC(c, 525, 1155, 110, 92, arch.carpet, thm.carpetTrim, 5);

  [[1040, 1195], [1440, 1195], [1860, 1195], [2180, 1195], [140, 1195]].forEach(([tx, ty]) => drawTreeC(c, tx, ty, wId, 1));
  [[445, 1185], [715, 1185], [375, 1195], [785, 1195], [270, 1200], [900, 1200], [1240, 1200], [1650, 1200], [2030, 1200]].forEach(([bx, by]) => drawSceneryBushC(c, bx, by, wId));
  [[330, 1215], [840, 1215], [1140, 1215], [1540, 1215], [1950, 1215]].forEach(([fx, fy]) => drawFlowerBedC(c, fx, fy, 5));

  const floorW = WORLD_W - 44;
  rrC(c, 26, 44, floorW, 1138, 'rgba(15,23,42,0.28)', 20);
  rrC(c, 20, 35, floorW, 1135, arch.floor, 18);
  drawFloorTilesC(c, 20, 35, floorW, 1135, thm.floorLine, 64, wId);

  const carpetCol = arch.carpet;
  drawCorridorCarpetC(c, 528, 895, 104, 245, carpetCol, thm.carpetTrim, 10);
  drawCorridorCarpetC(c, 120, 405, 920, 22, carpetCol, thm.carpetTrim, 8);
  drawCorridorCarpetC(c, 120, 630, 920, 22, carpetCol, thm.carpetTrim, 8);
  drawCorridorCarpetC(c, 1110, 630, 740, 22, carpetCol, thm.carpetTrim, 8);

  drawFloorArrowC(c, 1270, 640, 'VÝCHODNÉ KRÍDLO ➔');
  drawFloorArrowC(c, 1270, 1130, 'VÝCHODNÉ KRÍDLO ➔');
  drawFloorArrowC(c, 1650, 682, 'VIP ZÓNA ➔');

  LAMP_SPOTS.forEach(([lx, ly]) => drawWallLampC(c, lx, ly, 36));

  const wallTop = arch.top;
  const wallFront = arch.front;
  box25DC(c, 20, 26, floorW, 16, wallTop, wallFront, 9, 6, '#0f172a');
  box25DC(c, 20, 26, 16, 1144, wallTop, wallFront, 8, 6, '#0f172a');
  box25DC(c, WORLD_W - 36, 26, 16, 1144, wallTop, wallFront, 8, 6, '#0f172a');
  box25DC(c, 20, 1148, 505, 18, wallTop, wallFront, 9, 6, '#0f172a');
  box25DC(c, 635, 1148, WORLD_W - 655, 18, wallTop, wallFront, 9, 6, '#0f172a');

  rrC(c, SUP_ROOM.x, SUP_ROOM.y, SUP_ROOM.w, SUP_ROOM.h, wId===1?'#c2c7bd':techPattern, 8);
  if(wId===1)drawFloorTilesC(c,SUP_ROOM.x,SUP_ROOM.y,SUP_ROOM.w,SUP_ROOM.h,'rgba(75,90,82,.12)',32,1);
  drawRoomShellC(c, SUP_ROOM.x, SUP_ROOM.y, SUP_ROOM.w, SUP_ROOM.h, wallTop, wallFront, 'right', SUP_ROOM.doorY, 54, 'storage');
  if(wId===1){
    const x=SUP_ROOM.x,y=SUP_ROOM.y;
    box25DC(c,x+14,y+16,44,78,'#9ba59c','#66756e',5,3,'#63736b');
    for(let j=0;j<3;j++){
      const yy=y+22+j*24;
      rrC(c,x+17,yy+17,38,3,'#53665d',1);
      box25DC(c,x+20,yy,15,15,'#c7ab80','#a08561',2,2,'#9d876a');
      box25DC(c,x+38,yy+2,14,13,'#e1ded1','#a8ada2',2,2,'#a1a99e');
      rrC(c,x+24,yy+2,7,3,'#eee0c7',1);
    }
    box25DC(c,x+68,y+16,66,22,'#b99b76','#8d7355',4,3,'#8e795e');
    for(let j=0;j<2;j++){rrC(c,x+74+j*30,y+20,24,12,'#e2d5ba',2);rrC(c,x+84+j*30,y+20,3,12,'#bca98a',0);}
  }else{
  box25DC(c, SUP_ROOM.x + 14, SUP_ROOM.y + 16, 44, 78, '#f59e0b', '#b45309', 6, 5, '#1e293b');
  for(let sy = SUP_ROOM.y + 24; sy <= SUP_ROOM.y + 78; sy += 24){
    rrC(c, SUP_ROOM.x + 19, sy, 14, 10, '#fff', 2); rrStrokeC(c, SUP_ROOM.x + 19, sy, 14, 10, '#1e293b', 1.4, 2);
    rrC(c, SUP_ROOM.x + 36, sy, 16, 10, '#bae6fd', 2); rrStrokeC(c, SUP_ROOM.x + 36, sy, 16, 10, '#0284c7', 1.4, 2);
  }
  box25DC(c, SUP_ROOM.x + 68, SUP_ROOM.y + 16, 66, 22, '#d97706', '#92400e', 5, 4, '#1e293b');
  rrC(c, SUP_ROOM.x + 74, SUP_ROOM.y + 20, 24, 12, '#fef08a', 2);
  rrC(c, SUP_ROOM.x + 104, SUP_ROOM.y + 20, 24, 12, '#e0f2fe', 2);
  }
  rrC(c, SUP_ROOM.x + 18, SUP_ROOM.y - 8, 132, 16, '#1e293b', 6);
  c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText(has('Sklad 2 (Rozšírenie)') || has('Sklad 2 (Plážový Sklad)') || has('Zásobovací Sklad 2') ? '📦 SKLAD I & II (+3)' : '📦 SKLAD ZÁSOB', SUP_ROOM.x + 84, SUP_ROOM.y + 3);

  rrC(c, WC_ROOM.x, WC_ROOM.y, WC_ROOM.w, WC_ROOM.h, bathPattern, 8);
  drawRoomShellC(c, WC_ROOM.x, WC_ROOM.y, WC_ROOM.w, WC_ROOM.h, wallTop, wallFront, 'right', WC_ROOM.doorY, 54, 'spa');
  box25DC(c, WC_ROOM.x + 12, WC_ROOM.y + 75, 62, 10, '#0284c7', '#0369a1', 5, 3, '#1e293b');
  box25DC(c, WC_PAPER_RACK[0] - 18, WC_PAPER_RACK[1] - 14, 36, 26, '#22c55e', '#15803d', 5, 6, '#1e293b');
  rrC(c, WC_PAPER_RACK[0] - 11, WC_PAPER_RACK[1] - 9, 9, 12, '#ffffff', 3);
  rrC(c, WC_PAPER_RACK[0] + 2, WC_PAPER_RACK[1] - 9, 9, 12, '#ffffff', 3);
  box25DC(c, WC_SINKS[0] - 20, WC_SINKS[1] - 12, 40, 24, '#f8fafc', '#94a3b8', 5, 5, '#1e293b');
  rrC(c, WC_SINKS[0] - 14, WC_SINKS[1] - 8, 12, 8, '#38bdf8', 2);
  rrC(c, WC_SINKS[0] + 2, WC_SINKS[1] - 8, 12, 8, '#38bdf8', 2);
  rrC(c, WC_ROOM.x + 25, WC_ROOM.y - 8, 115, 16, '#1e293b', 6);
  c.fillStyle = '#bae6fd'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText('🚻 TOALETY (WC)', WC_ROOM.x + 82, WC_ROOM.y + 3);

  rrC(c, LAUN_ROOM.x, LAUN_ROOM.y, LAUN_ROOM.w, LAUN_ROOM.h, wId===1?'#c2c7bd':techPattern, 8);
  if(wId===1)drawFloorTilesC(c,LAUN_ROOM.x,LAUN_ROOM.y,LAUN_ROOM.w,LAUN_ROOM.h,'rgba(75,90,82,.12)',32,1);
  drawRoomShellC(c, LAUN_ROOM.x, LAUN_ROOM.y, LAUN_ROOM.w, LAUN_ROOM.h, wallTop, wallFront, 'right', LAUN_ROOM.doorY, 54, 'storage');
  if(wId===1){
    const x=LAUNDRY_BASKET[0],y=LAUNDRY_BASKET[1];
    box25DC(c,x-18,y-14,36,26,'#c4aa85','#947957',4,4,'#937b60');
    for(let j=0;j<4;j++)rrC(c,x-14+j*8,y-10,2,18,'#a78b66',1);
    rrC(c,x-12,y-8,24,12,'#eae5da',4);
    for(let j=0;j<2;j++){
      const xx=LAUN_ROOM.x+14+j*27,yy=LAUN_ROOM.y+88;
      box25DC(c,xx,yy,25,20,'#e8e9e2','#a3ada8',4,3,'#89968f');
      c.beginPath();c.arc(xx+12.5,yy+10,7,0,Math.PI*2);c.fillStyle='#748b8b';c.fill();
      c.beginPath();c.arc(xx+12.5,yy+10,4.5,0,Math.PI*2);c.fillStyle='#b9d0ce';c.fill();
      rrC(c,xx+3,yy+2,6,2,'#657c77',1);
    }
  }else{
  box25DC(c, LAUNDRY_BASKET[0] - 18, LAUNDRY_BASKET[1] - 14, 36, 26, '#d97706', '#92400e', 5, 5, '#1e293b');
  box25DC(c, LAUN_ROOM.x + 14, LAUN_ROOM.y + 88, 52, 20, '#e2e8f0', '#64748b', 4, 5, '#1e293b');
  }
  rrC(c, LAUN_ROOM.x + 25, LAUN_ROOM.y - 8, 115, 16, '#1e293b', 6);
  c.fillStyle = '#7dd3fc'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText('🧺 PRÁČOVŇA', LAUN_ROOM.x + 82, LAUN_ROOM.y + 3);

  rrC(c, RECYC_ROOM.x, RECYC_ROOM.y, RECYC_ROOM.w, RECYC_ROOM.h, wId===1?'#c2c7bd':techPattern, 8);
  if(wId===1)drawFloorTilesC(c,RECYC_ROOM.x,RECYC_ROOM.y,RECYC_ROOM.w,RECYC_ROOM.h,'rgba(75,90,82,.12)',32,1);
  drawRoomShellC(c, RECYC_ROOM.x, RECYC_ROOM.y, RECYC_ROOM.w, RECYC_ROOM.h, wallTop, wallFront, 'left', RECYC_ROOM.doorY, 56, 'storage');
  [['#38bdf8', '#0284c7'], ['#facc15', '#ca8a04'], ['#22c55e', '#15803d']].forEach(([tc, fc], ci) => {
    box25DC(c, RECYC_ROOM.x + 155 + ci * 28, RECYC_ROOM.y + 20, 22, 26, tc, fc, 5, 4, '#1e293b');
  });
  rrC(c, RECYC_ROOM.x + 65, RECYC_ROOM.y - 8, 160, 16, '#1e293b', 6);
  c.fillStyle = '#86efac'; c.font = '900 9.5px "Nunito",sans-serif';
  c.fillText('♻️ RECYKLOVŇA & TRIEDIAREŇ', RECYC_ROOM.x + 145, RECYC_ROOM.y + 3);

  if(wId === 2){
    drawFireplaceC(c, 455, 1070);
    drawSkiRackC(c, 845, 1110);
  }else{
    drawLobbySofaC(c, 455, 1070);
    box25DC(c, 437, 1094, 36, 16, '#d7a65d', '#8b5e34', 4, 4, '#1e293b');
    rrC(c, 444, 1098, 10, 7, '#ffffff', 1.5);
    rrC(c, 457, 1098, 10, 7, '#38bdf8', 1.5);
    drawLobbySofaC(c, 845, 1110);
  }
  drawPlantC(c, 498, 882); drawPlantC(c, 662, 882);
  drawPlantC(c, 505, 1135); drawPlantC(c, 655, 1135);

  drawReceptionDeskC(c, 580, 865, wId, 'back');
  const deskTheme = WORLD_THEMES[wId] || WORLD_THEMES[0];
  cacheDepthSprite('counter',500,840,160,80,899,ctx=>{
    drawReceptionDeskC(ctx,580,865,wId,'front');
    rrC(ctx,542,884,76,9,deskTheme.uiFrame,3);
    ctx.fillStyle=deskTheme.uiAccent;ctx.font='900 7px "Nunito",sans-serif';ctx.textAlign='center';
    ctx.fillText('🛎️ RECEPCIA',580,891);
  });

  box25DC(c, TIPS_JAR[0] - 12, TIPS_JAR[1] - 10, 24, 20, '#fde047', '#ca8a04', 5, 6, '#1e293b');
  c.font = '13px serif'; c.fillText('🫙', TIPS_JAR[0], TIPS_JAR[1] + 4);

  rrC(c, LUGGAGE_PAD[0] - 32, LUGGAGE_PAD[1] - 18, 72, 36, 'rgba(217,119,6,0.22)', 8);
  rrStrokeC(c, LUGGAGE_PAD[0] - 32, LUGGAGE_PAD[1] - 18, 72, 36, '#d97706', 2, 8);
  box25DC(c, LUGGAGE_PAD[0] - 18, LUGGAGE_PAD[1] - 8, 22, 16, '#facc15', '#b45309', 4, 3, '#1e293b');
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
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'bottom', doorX, 56, 'spa');
    G.showers.forEach((sh, idx) => {
      if(idx > 0) box25DC(c, sh.x - 31, ry + 12, 6, 75, '#7dd3fc', '#0284c7', 5, 2, '#1e293b');
      rrC(c, sh.x - 18, sh.y - 4, 36, 32, '#d97706', 4);
      rrStrokeC(c, sh.x - 18, sh.y - 4, 36, 32, '#78350f', 1.5, 4);
      c.fillStyle = '#475569'; c.beginPath(); c.arc(sh.x, sh.y - 10, 6.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(sh.x, sh.y - 10, 3, 0, Math.PI * 2); c.fill();
    });
  }
  if(hasT('gym')){
    const { x: rx, y: ry, w: rw, h: rh, doorX } = GYM_ROOM;
    rrC(c, rx, ry, rw, rh, wId===1?'#a8b3ae':gymPattern, 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'top', doorX, 56, 'gym');
    G.gym.forEach(gm => {
      if(wId===1){
        const x=gm.x,y=gm.y;
        if(gm.type==='treadmill'){
          box25DC(c,x-18,y-26,36,46,'#687779','#354447',4,5,'#465457');
          rrC(c,x-12,y-13,24,29,'#303c3e',3);
          for(let j=0;j<25;j+=5)rrC(c,x-10,y-11+j,20,1,'#465457',0);
          rrC(c,x-15,y-25,30,9,'#b9c9c4',2);
          rrC(c,x-7,y-23,14,5,'#477b79',1);
          rrC(c,x-17,y-15,4,20,'#aab8b4',2);rrC(c,x+13,y-15,4,20,'#aab8b4',2);
        }else{
          box25DC(c,x-22,y-16,44,24,'#8e9b97','#53635e',4,4,'#52635f');
          rrC(c,x-15,y-10,30,12,'#405c59',3);
          for(const dx of [-19,19]){rrC(c,x+dx-3,y-17,6,25,'#344442',2);}
        }
        return;
      }
      if(gm.type === 'treadmill'){
        box25DC(c, gm.x - 18, gm.y - 26, 36, 46, '#334155', '#0f172a', 6, 5, '#1e293b');
        rrC(c, gm.x - 12, gm.y - 14, 24, 28, '#1e293b', 3);
        rrC(c, gm.x - 14, gm.y - 24, 28, 8, '#38bdf8', 2);
      }else{
        box25DC(c, gm.x - 22, gm.y - 16, 44, 24, '#dc2626', '#7f1d1d', 6, 5, '#1e293b');
        rrC(c, gm.x - 16, gm.y - 10, 32, 12, '#1e293b', 3);
      }
    });
    rrC(c, rx + 35, ry + rh - 10, 120, 16, '#1e293b', 6);
    c.fillStyle = '#fed7aa'; c.font = '900 9px "Nunito",sans-serif';
    c.fillText('💪 FITNESS KLUB', rx + 95, ry + rh + 1);
  }
  if(hasT('rest')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = REST_ROOM;
    rrC(c, rx, ry, rw, rh, wId===1?'#d2b798':woodPattern, 8);
    if(wId===1)drawFloorTilesC(c,rx,ry,rw,rh,'rgba(110,91,69,.15)',42,1);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 58, 'restaurant');
    box25DC(c, 895, 705, 130, 34, wId===1?'#eee5d6':'#f8fafc', wId===1?'#a68564':'#94a3b8', 7, 7, wId===1?'#9b8064':'#1e293b');
    if(wId===1){for(let j=0;j<4;j++){rrC(c,903+j*29,711,23,19,'#b8c2bb',3);rrC(c,906+j*29,714,17,13,['#b7a16e','#83966b','#c4a17d','#d5c9ad'][j],2);}}
    (G.tables || []).forEach(tbl => {
      if(wId===1){
        const x=tbl.x,y=tbl.y;
        box25DC(c,x-24,y-16,48,32,'#bc9872','#86664b',5,7,'#8c7157');
        rrC(c,x-20,y-12,40,24,'#eee4d3',5);
        for(const dx of [-10,10]){
          c.fillStyle='#faf8f1';c.beginPath();c.arc(x+dx,y,6,0,Math.PI*2);c.fill();
          c.strokeStyle='#c3c6b9';c.lineWidth=.8;c.stroke();
          rrC(c,x+dx+7,y-5,1.5,10,'#8b9691',1);
        }
        rrC(c,x-2,y-5,4,9,'#72927b',2);
        return;
      }
      box25DC(c, tbl.x - 24, tbl.y - 16, 48, 32, '#ffffff', '#cbd5e1', 6, 8, '#1e293b');
      rrC(c, tbl.x - 20, tbl.y - 12, 40, 24, '#fef3c7', 6);
    });
    rrC(c, rx + 65, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif';
    c.fillText('🍽️ REŠTAURÁCIA & KAVIAREŇ', rx + 145, ry + 3);
  }
  if(hasT('sauna')){
    if(wId===1){
      rrC(c,655,55,360,110,'#d7c6ad',8);
      drawFloorTilesC(c,655,55,360,110,'rgba(100,75,49,.16)',42,1);
      drawRoomShellC(c,655,55,360,110,wallTop,wallFront,'bottom',835,56,'spa');
      (G.sauna||[]).forEach(sn=>{
        box25DC(c,sn.x-24,sn.y-13,48,26,'#c7a47c','#92704e',4,4,'#96795b');
        for(let j=0;j<23;j+=5)rrC(c,sn.x-21,sn.y-11+j,42,1,'#a5815c',0);
        rrC(c,sn.x-17,sn.y-10,15,8,'#eee8db',2);
      });
      c.font='900 10px "Nunito",sans-serif';c.fillStyle='#665746';c.fillText('SAUNA & WELLNESS',835,72);
    }else{
    box25DC(c, 655, 55, 360, 110, '#9a3412', '#7c2d12', 8, 14, '#1e293b');
    rrC(c, 665, 63, 340, 94, '#d97706', 10);
    c.font = '16px serif'; c.fillStyle = '#fff'; c.fillText('🧖 SAUNA & WELLNESS', 835, 86);
    }
  }
  if(hasT('cinema')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CINEMA_ROOM;
    rrC(c, rx, ry, rw, rh, '#2e1065', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56);
    box25DC(c, 1185, 234, 190, 22, '#e2e8f0', '#475569', 5, 4, '#0f172a');
    (G.cinema || []).forEach(cn => {
      box25DC(c,cn.x-24,cn.y-18,48,24,wId===1?'#8b6259':'#e11d48',wId===1?'#60443f':'#881337',6,6,'#1e293b');
      if(wId===1){rrC(c,cn.x-19,cn.y-14,38,12,'#b38b7e',4);rrC(c,cn.x-22,cn.y-15,5,20,'#60443f',2);rrC(c,cn.x+17,cn.y-15,5,20,'#60443f',2);}
    });
    rrC(c, rx + 70, ry - 8, 130, 16, '#1e293b', 6);
    c.fillStyle = '#e9d5ff'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🎬 VIP KINO', rx + 135, ry + 3);
  }
  if(hasT('casino')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CASINO_ROOM;
    rrC(c, rx, ry, rw, rh, '#064e3b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56);
    (G.casino || []).forEach((cs, idx) => {
      box25DC(c, cs.x - 26, cs.y - 20, 52, 34, '#16a34a', '#14532d', 6, 12, '#fde047');
      if(wId===1){
        rrC(c,cs.x-21,cs.y-15,42,24,'#477466',9);
        for(let j=0;j<3;j++){rrC(c,cs.x-12+j*9,cs.y-7,6,9,'#eee8d8',1);rrC(c,cs.x-10+j*9,cs.y-5,2,3,'#a85e54',1);}
        c.fillStyle='#d5b67e';c.beginPath();c.arc(cs.x+15,cs.y+3,3,0,Math.PI*2);c.fill();
      }else{c.font = '14px serif'; c.fillText(idx === 0 ? '🎰' : '🃏', cs.x, cs.y + 2);}
    });
    rrC(c, rx + 65, ry - 8, 140, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🎰 KASÍNO & RULETA', rx + 135, ry + 3);
  }
  if(hasT('skybar')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = SKYBAR_ROOM;
    rrC(c, rx, ry, rw, rh, '#1e293b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 58);
    box25DC(c, 1205, 688, 150, 34, '#f472b6', '#be185d', 7, 8, '#fde047');
    (G.skybar || []).forEach(sb => box25DC(c, sb.x - 20, sb.y - 17, 40, 26, '#38bdf8', '#0284c7', 5, 10, '#1e293b'));
    rrC(c, rx + 55, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fbcfe8'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🍹 SKY LOUNGE BAR', rx + 135, ry + 3);
  }
  if(hasT('heli')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = HELI_ROOM;
    rrC(c, rx, ry, rw, rh, '#334155', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 62);
    rrC(c, rx + 45, ry - 8, 180, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🚁 STREŠNÝ HELIPORT', rx + 135, ry + 3);
  }
  if(hasT('garden')){
    const { x: rx, y: ry, w: rw, h: rh } = GARDEN_ROOM;
    rrC(c, rx, ry, rw, rh, '#064e3b', 12);
    rrStrokeC(c, rx, ry, rw, rh, '#22c55e', 2, 12);
    drawPlantC(c, rx + 50, ry + 60); drawPlantC(c, rx + 170, ry + 60); drawPlantC(c, rx + 290, ry + 60);
    c.fillStyle = '#86efac'; c.font = '900 11px "Nunito",sans-serif'; c.textAlign = 'center';
    c.fillText('🌿 ZIMNÁ ZÁHRADA & RELAX', rx + 170, ry + 24);
  }
  if(hasT('parking')){
    const { x: px, y: py, w: pw, h: ph } = PARK_ZONE;
    rrC(c, px, py, pw, ph, wId === 1 ? '#0284c7' : '#1e293b', 8);
    rrStrokeC(c, px, py, pw, ph, '#fde047', 2, 8);
    c.fillStyle = '#fde047'; c.font = '900 10px "Nunito",sans-serif'; c.textAlign = 'center';
    c.fillText(wId === 1 ? '⚓ PRÍSTAV PRE JACHTY' : (wId === 2 ? '🚠 LANOVKA & PARKOVISKO' : '🅿️ VIP PARKOVISKO'), px + pw / 2, py + 22);
  }
  if(hasT('aquapark')){
    const { x: rx, y: ry, w: rw, h: rh } = AQUA_ROOM;
    box25DC(c, rx, ry, rw, rh, '#0284c7', '#0369a1', 8, 12, '#1e293b');
    rrC(c, rx + 10, ry + 10, rw - 20, rh - 20, '#38bdf8', 10);
    c.fillStyle = '#fff'; c.font = '900 14px "Nunito",sans-serif'; c.textAlign = 'center';
    c.fillText(wId === 1 ? '🛟 ZÁCHRANNÁ VEŽA & SURF 🏄' : (wId === 2 ? '⛷️ LANOVKA & SKI VLEK 🎿' : '🌊 AQUAPARK & TOBOGANY 🏄'), rx + rw / 2, ry + rh / 2 + 12);
  }
  if(hasT('massage')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = MASSAGE_ROOM;
    rrC(c, rx, ry, rw, rh, wId===1?'#d8d3c4':'#78350f', 8);
    if(wId===1)drawFloorTilesC(c,rx,ry,rw,rh,'rgba(95,102,88,.13)',42,1);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56, 'spa');
    if(wId===1){
      (G.massage||[]).forEach(m=>{
        box25DC(c,m.x-17,m.y-26,34,52,'#b49a7b','#826b51',5,5,'#8e7962');
        rrC(c,m.x-14,m.y-23,28,46,'#f3eee4',5);
        rrC(c,m.x-12,m.y-21,24,12,'#e1d8c8',4);
        rrC(c,m.x-13,m.y+2,26,17,'#91aaa0',3);
        rrC(c,m.x-12,m.y+4,24,2,'#b5c7be',1);
      });
    }
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('💆 MASÁŽE & SPA', rx + 125, ry + 3);
  }
  if(hasT('kids')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = KIDS_ROOM;
    rrC(c, rx, ry, rw, rh, wId===1?'#c8d6b7':'#047857', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56);
    if(wId===1){(G.kids||[]).forEach(k=>{rrC(c,k.x-20,k.y-17,40,34,'#e7d6a8',7);for(let j=0;j<4;j++)box25DC(c,k.x-15+j*8,k.y-8+(j%2)*8,7,7,['#b77c65','#6e9990','#d3ac65','#879a69'][j],'#88765c',2,2,'#88765c');});}
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🎈 DETSKÝ KLUB', rx + 125, ry + 3);
  }
  if(hasT('bowling')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = BOWL_ROOM;
    rrC(c, rx, ry, rw, rh, wId===1?'#b9a58b':'#1e1b4b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56);
    if(wId===1){(G.bowling||[]).forEach(b=>{rrC(c,b.x-17,b.y-22,34,44,'#d7b78a',3);for(let j=0;j<3;j++){rrC(c,b.x-10+j*9,b.y-17,4,9,'#f5f0e5',2);}c.fillStyle='#546e70';c.beginPath();c.arc(b.x,b.y+12,5,0,Math.PI*2);c.fill();});}
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#c7d2fe'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🎳 BOWLING & HERŇA', rx + 125, ry + 3);
  }
  if(hasT('congress')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CONG_ROOM;
    rrC(c, rx, ry, rw, rh, '#1e293b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 58);
    rrC(c, rx + 45, ry - 8, 190, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText(wId === 2 ? '⚡ GEOTERMÁLNA ELEKTRÁREŇ' : '🏛️ KONGRES & SVADBY', rx + 140, ry + 3);
  }
  if(hasT('boutique')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = BOUTIQUE_ROOM;
    rrC(c, rx, ry, rw, rh, '#831843', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56);
    rrC(c, rx + 45, ry - 8, 180, 16, '#1e293b', 6);
    c.fillStyle = '#fbcfe8'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🛍️ BUTIK & KADERNÍCTVO', rx + 135, ry + 3);
  }
  if(hasT('nightclub')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = CLUB_ROOM;
    rrC(c, rx, ry, rw, rh, '#09090b', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56);
    rrC(c, rx + 45, ry - 8, 160, 16, '#1e293b', 6);
    c.fillStyle = '#f472b6'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🪩 NOČNÝ KLUB', rx + 125, ry + 3);
  }
  if(hasT('rooftop')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = ROOF_ROOM;
    rrC(c, rx, ry, rw, rh, '#1c1917', 8);
    drawRoomShellC(c, rx, ry, rw, rh, wallTop, wallFront, 'left', doorY, 56);
    rrC(c, rx + 45, ry - 8, 190, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('🍷 STREŠNÁ REŠTAURÁCIA', rx + 140, ry + 3);
  }
  if(hasT('vipwing')){
    const { x: rx, y: ry, w: rw, h: rh, doorY } = VIPW_ROOM;
    rrC(c, rx, ry, rw, rh, '#4c1d95', 10);
    drawRoomShellC(c, rx, ry, rw, rh, '#7e22ce', '#581c87', 'left', doorY, 62);
    rrC(c, rx + 45, ry - 8, 190, 16, '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.fillText('👑 SÚKROMNÉ VIP KRÍDLO', rx + 140, ry + 3);
  }

  const rw = getRoomW(), rh = getRoomH(), hw = rw / 2, hh = rh / 2;
  for(let r = 0; r < nrooms(); r++){
    const [rx, ry] = getRoomPos(r), lvl = rl[r] || 1;
    const isVipSuite = (r === 3 || r === 7);

    const roomFloor = isVipSuite ? (wId === 4 ? '#263b4c' : wId === 3 ? '#fbf5e7' : '#f4e6c7') : (wId === 1 ? '#c9a580' : (thm.roomFloor || woodPattern));
    rrC(c, rx - hw, ry - hh, rw, rh, roomFloor, 8);
    drawFloorTilesC(c, rx - hw, ry - hh, rw, rh, thm.floorLine, 54, wId);

    const roomRugCol = isVipSuite ? '#7e22ce' : (lvl >= 3 ? carpetCol : lvl === 2 ? '#0369a1' : 'rgba(148,163,184,0.35)');
    const roomRugTrim = isVipSuite ? '#fde047' : thm.carpetTrim;
    drawCorridorCarpetC(c, rx - 36, ry - 26, 86, 62, wId === 1 && !isVipSuite ? '#83aaa2' : roomRugCol, roomRugTrim, 8);

    drawRoomShellC(c, rx - hw, ry - hh, rw, rh, isVipSuite ? '#7e22ce' : wallTop, isVipSuite ? '#581c87' : wallFront, 'bottom', rx, 56, 'bungalow');

    drawRoomBathroomC(c, rx + 36, ry - hh + 12, hw - 48, 56, wId, isVipSuite);
    box25DC(c, rx + 28, ry - hh + 12, 10, 56, wallTop, wallFront, 5, 2, '#1e293b');

    const roomOccupants=G.rooms[r]&&Array.isArray(G.rooms[r].occupants)?G.rooms[r].occupants:[];
    const firstBedOccupied=roomOccupants.some(item=>item&&item.bedIndex===0&&G.gs.some(guest=>guest.id===item.guestId&&guest.mode==='sleep'));
    drawHotelBedC(c,rx-46,ry-12,wId,lvl,isVipSuite,firstBedOccupied,r*2);
    if(getRoomBedCapacity(r)>=2){
      const secondBedOccupied=roomOccupants.some(item=>item&&item.bedIndex===1&&G.gs.some(guest=>guest.id===item.guestId&&guest.mode==='sleep'));
      c.save();c.translate(rx+55,ry+20);c.scale(.76,.76);
      drawHotelBedC(c,0,0,wId,lvl,isVipSuite,secondBedOccupied,r*2+1);c.restore();
    }
    drawBedsideLampC(c,rx-88,ry-25,wId);
    drawWallArtC(c, rx - 46, ry - hh + 6, lvl >= 3 || isVipSuite);
    drawWardrobeC(c, rx - hw + 34, ry + hh - 34, wId, lvl);
    drawRoomTvStandC(c, rx - 44, ry + hh - 20, wId, lvl);
    drawPlantC(c, rx + hw - 24, ry + hh - 24);
    if(lvl >= 2 && getRoomBedCapacity(r) < 2) drawLobbySofaC(c, rx + 50, ry - 4);

    rrC(c, rx - 48, ry - hh - 8, 96, 16, isVipSuite ? '#7e22ce' : '#1e293b', 6);
    c.fillStyle = '#fde047'; c.font = '900 9.5px "Nunito",sans-serif'; c.textAlign = 'center';
    const rName = wId === 1 ? 'BUNGALOV ' : (wId === 2 ? 'CHATA ' : 'IZBA ');
    c.fillText((isVipSuite ? '👑 VIP ' : rName) + (r + 1) + ' ' + '★'.repeat(lvl), rx, ry - hh + 3);
  }

  drawWorldBuildingFrameC(c, wId);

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

/* ===== Vrstva 3: Postavičky hráčov, hostí, personálu a vozidlá ===== */
// Frame-local label layout; never changes simulation positions.
const personLabels=[];
function flushPersonLabels(){
  const occupied=[];
  personLabels.sort((a,b)=>b.priority-a.priority||a.y-b.y);
  x.save();x.font='800 11px "Nunito",sans-serif';x.textAlign='center';
  for(const p of personLabels){
    const w=x.measureText(p.label).width+10,h=16;
    const offsets=p.priority>=3?[0,-17,-34]:[0,-17];
    let rect=null;
    for(const dy of offsets){
      const q={x:p.x-w/2,y:p.y+dy-h,w,h};
      if(!occupied.some(o=>q.x<o.x+o.w+3&&q.x+q.w+3>o.x&&q.y<o.y+o.h+2&&q.y+q.h+2>o.y)){rect=q;break;}
    }
    if(!rect)continue;
    occupied.push(rect);
    rr(rect.x,rect.y,w,h,curWorldId()===1?'rgba(39,53,52,.88)':'rgba(15,23,42,.88)',5);
    x.fillStyle='#fff';x.fillText(p.label,p.x,rect.y+11.5);
  }
  x.restore();
}

function drawPerson(px, py, shirtColor, walkPhase, moving, label, skinColor = '#fcd34d', pantsColor = '#1e293b', hatType = '', carry = {}, actIcon = '', outfitStyle = 0, characterKind = '', facing = 'front'){
  if(px == null || py == null || !Number.isFinite(Number(px)) || !Number.isFinite(Number(py))) return;
  px = Number(px); py = Number(py);
  const OL = curWorldId() === 1 ? '#51483e' : '#1E140A';
  const motionTime = REDUCED_MOTION ? 0 : nowt() / 1000 + px * .013;
  const idleBob = !moving && !REDUCED_MOTION ? Math.sin(motionTime * 2.15) * (curWorldId() === 1 ? .8 : 2.25) : 0;
  const bob = moving ? (REDUCED_MOTION ? 0 : Math.abs(Math.sin(walkPhase)) * (curWorldId()===1?1.5:3.5)) : idleBob;
  const swing = moving && !REDUCED_MOTION ? Math.sin(walkPhase) * 4.5 : 0;
  const stretch = moving && !REDUCED_MOTION ? Math.sin(walkPhase * 2) * .075 : !REDUCED_MOTION ? Math.sin(motionTime * 2.15) * .02 : 0;
  const lean = REDUCED_MOTION ? 0 : moving ? Math.sin(walkPhase) * .045 : Math.sin(motionTime * 1.1) * .02;
  const world = curWorldId();
  const isPlayer = characterKind === 'player1' || characterKind === 'player2';
  const isStaff = characterKind === 'staff';
  const isGuest = characterKind === 'guest';
  const spriteScale = isPlayer ? 1.38 : isStaff ? 1.24 : 1.16;
  const worldAccent = ['#f5b942', '#38e8d8', '#a3e4ff', '#ffd700', '#00f0ff', '#f59e0b'][world] || '#f5b942';

  // Preserve the biome's default manager outfit; an equipped costume takes precedence.
  const equipped = isPlayer ? getOutfit(characterKind === 'player1' ? 0 : 1) : null;
  const customOutfit = equipped && equipped.id !== 'manager';
  if(isPlayer){
    const looks = [
      [['#1e3a8a','#1e293b'],['#047857','#7f1d1d']],
      [['#0284c7','#1e293b'],['#f97316','#78350f']],
      [['#1e4f8a','#334155'],['#d97706','#1f2937']],
      [['#7c3aed','#4a194c'],['#6e1d3b','#4a194c']],
      [['#0f172a','#020617'],['#1e1b4b','#0f172a']],
      [['#4f772d','#6b4226'],['#9c4c22','#60452b']]
    ][world] || [['#1e3a8a','#1e293b'],['#047857','#7f1d1d']];
    const look = looks[characterKind === 'player1' ? 0 : 1];
    shirtColor = customOutfit ? equipped.color : look[0]; pantsColor = look[1];
    if(customOutfit) hatType = equipped.hat;
  }

  x.save();
  try{
    x.translate(px, py);
    x.rotate(lean);
    x.scale((1 + stretch) * spriteScale * (world === 1 ? .91 : 1), (1 - stretch) * spriteScale);
    x.translate(-px, -py);

    const hs = String(shirtColor) + String(skinColor);
    let hh = 0; for(let i = 0; i < hs.length; i++) hh = (hh * 31 + hs.charCodeAt(i)) >>> 0;
    const hairCols = ['#3b2314', '#1f1a17', '#c98a2b', '#8a4b1f', '#d9631e', '#6b2d1a'];
    const hairCol = hairCols[hh % hairCols.length];

    const shadowPulse = REDUCED_MOTION ? 1 : 1 + Math.sin(motionTime * 2.15) * .055;
    x.fillStyle = `rgba(20,10,0,${moving ? .27 : .3})`;
    x.beginPath(); x.ellipse(px, py + 12, 13.5 * shadowPulse, 5.6 / shadowPulse, 0, 0, Math.PI * 2); x.fill();

    if(isPlayer){
      const ring = characterKind === 'player1' ? ['#00A8FF','#005A8D'] : ['#22C55E','#14532D'];
      x.strokeStyle = ring[0]; x.lineWidth = 3.2;
      x.beginPath(); x.ellipse(px, py + 12, 13, 5.8, 0, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = ring[1]; x.lineWidth = 1.4;
      x.beginPath(); x.ellipse(px, py + 12, 13, 5.8, 0, 0, Math.PI * 2); x.stroke();
    }

    if(world===1){
      for(const side of [-1,1]){
        const stride=swing*side;
        x.save();x.translate(px+side*4.5,py-2);x.rotate(stride*.045);
        rr(-3,0,6,9,pantsColor,2.5);
        rr(-2,7,5,7,pantsColor,2);
        rr(-3,12,8,4,'#655347',2);
        rr(-2,1,1.5,8,'rgba(255,255,255,.16)',1);
        x.restore();
      }
    }else{
    const l1 = py + 1 - swing * .45, l2 = py + 1 + swing * .45;
    rr(px - 7, l1, 6, 9, pantsColor, 2.5); rr(px + 1, l2, 6, 9, pantsColor, 2.5);
    rrStroke(px - 7, l1, 6, 9, OL, world === 1 ? 1.1 : 1.9, 2.5); rrStroke(px + 1, l2, 6, 9, OL, world === 1 ? 1.1 : 1.9, 2.5);
    const shoeCol = world === 4 ? '#0284c7' : world === 2 ? '#1e293b' : '#6b3a1d';
    rr(px - 8, l1 + 7, 8, 4.5, shoeCol, 2); rr(px, l2 + 7, 8, 4.5, shoeCol, 2);
    rrStroke(px - 8, l1 + 7, 8, 4.5, OL, world === 1 ? 1.1 : 1.6, 2); rrStroke(px, l2 + 7, 8, 4.5, OL, world === 1 ? 1.1 : 1.6, 2);

    }
    const by = py - bob;

    if(world===1){
      for(const side of [-1,1]){
        x.save();x.translate(px+side*10,by-11);x.rotate(side*.12+swing*side*.075);
        rr(-3,0,6,8,shirtColor,3);
        rr(-2.5,6,5,9,skinColor,2.5);
        rr(-1.5,7,1.5,5,'rgba(255,255,255,.18)',1);
        x.restore();
      }
    }else{
    rr(px - 14, by - 11 + swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px - 14, by - 11 + swing * .35, 5, 10.5, OL, world === 1 ? 1.1 : 1.8, 2.5);
    rr(px + 9, by - 11 - swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px + 9, by - 11 - swing * .35, 5, 10.5, OL, world === 1 ? 1.1 : 1.8, 2.5);
    rr(px - 14, by - 11 + swing * .35, 5, 4.5, shirtColor, 2.5);
    rr(px + 9, by - 11 - swing * .35, 5, 4.5, shirtColor, 2.5);

    }
    const torsoWidth = world===1 ? (isPlayer?20:18) : (isPlayer ? 22 : 20);
    const torsoTop = by - 14, torsoHeight = 19;
    const jacket = x.createLinearGradient(px - torsoWidth / 2, torsoTop, px + torsoWidth / 2, by + 4);
    jacket.addColorStop(0, 'rgba(255,255,255,.2)');
    jacket.addColorStop(.42, shirtColor);
    jacket.addColorStop(1, 'rgba(15,23,42,.28)');
    rr(px - torsoWidth / 2, torsoTop, torsoWidth, torsoHeight, jacket, 7);
    rrStroke(px - torsoWidth / 2, torsoTop, torsoWidth, torsoHeight, OL, world === 1 ? 1.1 : 1.8, 7);
    x.fillStyle = 'rgba(255,255,255,0.32)'; rrPath(px - 8, by - 12, 7, 13, 4); x.fill();

    if(isPlayer){
      if(customOutfit && hatType === 'chef'){
        rr(px - 7, by - 7, 14, 11, '#ffffff', 2);
        rrStroke(px - 7, by - 7, 14, 11, OL, 1, 2);
        rr(px - 4, by - 2, 8, 3, '#cbd5e1', 1);
      }else if(world === 1){
        x.strokeStyle = '#fef08a'; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(px - 4, by - 13); x.lineTo(px, by - 6); x.lineTo(px + 4, by - 13); x.stroke();
      }else if(world === 2){
        rr(px - 9, by - 14, 18, 4.5, '#f8fafc', 2.5);
        rrStroke(px - 9, by - 14, 18, 4.5, OL, 1.1, 2.5);
      }else if(world === 3){
        x.strokeStyle = '#ffd700'; x.lineWidth = 2.6;
        x.beginPath(); x.moveTo(px - 8, by - 12); x.lineTo(px + 8, by + 2); x.stroke();
        rr(px - 11, by - 14, 5, 3, '#ffd700', 1.5); rr(px + 6, by - 14, 5, 3, '#ffd700', 1.5);
      }else if(world === 4){
        x.strokeStyle = characterKind === 'player1' ? '#00f0ff' : '#f472b6'; x.lineWidth = 1.8;
        x.beginPath(); x.moveTo(px - 6, by - 12); x.lineTo(px - 6, by + 2); x.moveTo(px + 6, by - 12); x.lineTo(px + 6, by + 2); x.stroke();
      }else if(world === 5){
        rr(px - 8, by - 7, 6, 6, '#a16207', 1.5); rr(px + 2, by - 7, 6, 6, '#a16207', 1.5);
      }else if(characterKind === 'player1'){
        x.fillStyle = '#f8fafc'; x.strokeStyle = OL; x.lineWidth = .9;
        x.beginPath(); x.moveTo(px - 4, by - 13); x.lineTo(px, by - 8); x.lineTo(px - 3, by + 1); x.lineTo(px - 9, by - 4); x.closePath(); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(px + 4, by - 13); x.lineTo(px, by - 8); x.lineTo(px + 3, by + 1); x.lineTo(px + 9, by - 4); x.closePath(); x.fill(); x.stroke();
        x.fillStyle = '#eab308'; x.strokeStyle = OL; x.lineWidth = .8;
        x.beginPath(); x.moveTo(px, by - 8); x.lineTo(px + 2, by - 4); x.lineTo(px, by + 1); x.lineTo(px - 2, by - 4); x.closePath(); x.fill(); x.stroke();
      }else{
        x.fillStyle = '#fee2d2';
        x.beginPath(); x.moveTo(px - 4, by - 13); x.lineTo(px, by - 8); x.lineTo(px + 4, by - 13); x.lineTo(px + 2, by + 1); x.lineTo(px - 2, by + 1); x.closePath(); x.fill();
        x.strokeStyle = OL; x.lineWidth = .9; x.stroke();
      }
    }else if(isStaff){
      if(world===1){
        const role=String(label||'');
        const badge=(col)=>{rr(px+3,by-10,5,3,col,1);rr(px+4,by-9,3,1,'#eee8d8',0);};
        if(role==='Upratovačka'||role==='Čašník'||role==='Lounge'||role==='Šéfkuchár'){
          const apron=role==='Upratovačka'?'#d7e5df':role==='Šéfkuchár'?'#eeeae1':'#685e50';
          rr(px-6,by-7,12,11,apron,2);rr(px-4,by-2,8,4,'rgba(100,100,90,.18)',1);
          x.strokeStyle=apron;x.lineWidth=1.5;x.beginPath();x.moveTo(px-5,by-7);x.lineTo(px-3,by-13);x.moveTo(px+5,by-7);x.lineTo(px+3,by-13);x.stroke();
        }else if(role==='Zdravotník'){
          rr(px-7,by-10,14,13,'#e7e5dc',2);rr(px-1,by-8,2,7,'#b65550',0);rr(px-3.5,by-5.5,7,2,'#b65550',0);
        }else if(role==='Technik'||role==='Inštalatér'||role==='Heliport'){
          rr(px-7,by-7,14,11,'#52696a',2);rr(px-6,by-12,2,8,'#52696a',1);rr(px+4,by-12,2,8,'#52696a',1);rr(px-4,by-4,8,4,'#a4aaa0',1);
        }else if(role==='Plavčík'){
          rr(px-7,by-5,14,3,'#f1e4ce',1);rr(px-1,by-12,2,5,'#e9dfc9',1);rr(px-3,by-8,6,3,'#a64f42',1);
        }else if(hatType==='sec'){
          rr(px-7,by-11,14,13,'#35444a',2);badge('#c4ab70');rr(px-8,by-1,16,2,'#292f31',1);
        }else if(hatType==='bellboy'){
          for(let j=0;j<3;j++)rr(px-1,by-9+j*4,2,2,'#d9b77d',1);
          rr(px-8,by-12,5,2,'#d9b77d',1);rr(px+3,by-12,5,2,'#d9b77d',1);
        }else{
          x.fillStyle='#eeeae1';x.beginPath();x.moveTo(px-4,by-13);x.lineTo(px,by-7);x.lineTo(px+4,by-13);x.closePath();x.fill();
          rr(px-1,by-10,2,8,'#9b6752',1);badge('#b4a07c');
        }
      }else if(hatType === 'maid' || hatType === 'chef'){
        x.fillStyle = world === 1 && hatType === 'maid' ? '#0e7490' : '#f8fafc'; x.strokeStyle = OL; x.lineWidth = 1.1;
        x.beginPath(); x.moveTo(px - 7, by - 6); x.lineTo(px + 7, by - 6); x.lineTo(px + 9, by + 4); x.lineTo(px - 9, by + 4); x.closePath(); x.fill(); x.stroke();
      }else if(hatType === 'tie'){
        x.fillStyle = '#ffffff';
        x.beginPath(); x.moveTo(px - 4, by - 13); x.lineTo(px + 4, by - 13); x.lineTo(px, by - 5); x.closePath(); x.fill();
        x.fillStyle = '#dc2626'; x.fillRect(px - 1, by - 11, 2, 7);
      }else if(hatType === 'sec'){
        rr(px - 8, by - 12, 16, 12, '#0f172a', 3);
        rr(px - 6, by - 9, 5, 2.5, '#facc15', 1);
      }else if(hatType === 'bellboy'){
        x.fillStyle = '#fde047';
        x.beginPath(); x.arc(px, by - 8, 1.4, 0, Math.PI * 2); x.arc(px, by - 3, 1.4, 0, Math.PI * 2); x.fill();
      }
    }else if(isGuest){
      if(world===1){
        if(outfitStyle===1){
          rr(px-7,by-11,14,13,'#eee7d8',3);
          x.strokeStyle=shirtColor;x.lineWidth=1.5;x.beginPath();x.moveTo(px,by-11);x.lineTo(px,by+2);x.stroke();
        }else if(outfitStyle===2){
          for(let j=0;j<3;j++)rr(px-7,by-10+j*4,14,2,'rgba(255,255,255,.55)',1);
        }else if(outfitStyle===3){
          x.strokeStyle='#bba17b';x.lineWidth=2;x.beginPath();x.moveTo(px-7,by-12);x.lineTo(px+6,by+2);x.stroke();
          rr(px+4,by-1,7,6,'#a98c65',2);
        }else{
          rr(px+3,by-8,4,4,'rgba(255,255,255,.4)',1);
        }
      }else if(outfitStyle === 1){
        x.fillStyle = '#f8fafc';
        x.beginPath(); x.moveTo(px - 3, by - 13); x.lineTo(px + 3, by - 13); x.lineTo(px, by - 6); x.closePath(); x.fill();
      }else if(outfitStyle === 2){
        rr(px - 9, by - 3, 18, 3, worldAccent, 1.5);
      }else if(outfitStyle === 3){
        rr(px - 9, by - 9, 18, 3.5, '#ffffff', 1.5);
      }
    }

    x.fillStyle = 'rgba(0,0,0,0.12)'; rrPath(px - 9, by - 1.5, 18, 4, 3); x.fill();
    rrStroke(px - 10, by - 13, 20, 16, OL, world === 1 ? 1.1 : 2.2, 7);

    const view=world===1?facing:'front';
    const sideView=view==='left'||view==='right', faceDir=view==='left'?-1:1;
    const hx = px, hy = by - 23, hr = world===1?10:11.5;
    x.fillStyle = hairCol; x.strokeStyle = OL; x.lineWidth = 1.6;
    if(characterKind === 'player2' || (isStaff && hatType === 'maid') || (isGuest && outfitStyle === 2)){
      x.beginPath(); x.ellipse(hx + 8, hy - 5, 5.2, 7, .35, 0, Math.PI * 2); x.fill(); x.stroke();
      x.beginPath(); x.arc(hx - 7, hy - 9, 5.4, 0, Math.PI * 2); x.fill(); x.stroke();
    }
    const faceLight=x.createRadialGradient(hx-3,hy-4,1,hx,hy,hr);
    faceLight.addColorStop(0,skinColor);faceLight.addColorStop(1,skinColor);
    x.fillStyle = world===1?faceLight:skinColor; x.strokeStyle = OL; x.lineWidth = world === 1 ? 1.2 : 2.2;
    x.beginPath(); x.arc(hx, hy, hr, 0, Math.PI * 2); x.fill(); x.stroke();

    x.save(); x.beginPath(); x.arc(hx, hy, hr + 0.4, 0, Math.PI * 2); x.clip();
    x.fillStyle = hairCol; x.beginPath();
    x.moveTo(hx - hr - 2, hy - 1); x.quadraticCurveTo(hx - 6, hy - 6.5, hx + 1, hy - 5); x.quadraticCurveTo(hx + 7, hy - 7, hx + hr + 2, hy - 1);
    x.lineTo(hx + hr + 2, hy - hr - 3); x.lineTo(hx - hr - 2, hy - hr - 3); x.closePath(); x.fill();
    x.restore();
    if(world===1&&isGuest){
      x.save();x.beginPath();x.arc(hx,hy,hr,0,Math.PI*2);x.clip();
      x.fillStyle=hairCol;
      if(outfitStyle===1){x.beginPath();x.ellipse(hx-5,hy-5,5,7,-.5,0,Math.PI*2);x.fill();}
      if(outfitStyle===3){for(let j=0;j<4;j++){x.beginPath();x.arc(hx-6+j*4,hy-7,3.5,0,Math.PI*2);x.fill();}}
      x.strokeStyle='rgba(255,255,255,.19)';x.lineWidth=1;x.beginPath();x.moveTo(hx-6,hy-6);x.quadraticCurveTo(hx,hy-10,hx+5,hy-7);x.stroke();x.restore();
    }
    x.strokeStyle = OL; x.lineWidth = world === 1 ? 1.2 : 2.2; x.beginPath(); x.arc(hx, hy, hr, 0, Math.PI * 2); x.stroke();

    if(view==='back'){
      x.fillStyle=hairCol;x.beginPath();x.arc(hx,hy,hr-.6,0,Math.PI*2);x.fill();
      rr(hx-3,hy+hr-2,6,4,skinColor,2);
    }
    (view==='back'?[]:sideView?[faceDir*4.2]:[-4.2, 4.2]).forEach(ox => {
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(hx + ox, hy + 1.2, world === 1 ? 2 : 2.7, world === 1 ? 2.4 : 3.2, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = OL; x.beginPath(); x.arc(hx + ox + 0.3, hy + 1.7, world === 1 ? 1.2 : 1.7, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(hx + ox + 0.9, hy + 0.9, 0.7, 0, Math.PI * 2); x.fill();
    });

    if(view==='front'&&((isPlayer && !customOutfit && (world === 1 || world === 4)) || (isStaff && hatType === 'sec'))){
      const visorCol = (isPlayer && world === 4) ? '#00f0ff' : '#0f172a';
      rr(hx - 8, hy - 1.5, 7, 4.5, visorCol, 1.5);
      rr(hx + 1, hy - 1.5, 7, 4.5, visorCol, 1.5);
      x.strokeStyle = visorCol; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(hx - 1, hy + 0.5); x.lineTo(hx + 1, hy + 0.5); x.stroke();
    }

    if(view==='front'){
    x.fillStyle = world===1?'rgba(181,92,76,.17)':'rgba(255,100,120,0.42)';
    x.beginPath(); x.ellipse(hx - 7, hy + 5.5, 2.4, 1.5, 0, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.ellipse(hx + 7, hy + 5.5, 2.4, 1.5, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#7c2d12'; x.lineWidth = 1.4; x.lineCap = 'round';
    x.beginPath(); x.arc(hx, hy + 5.2, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    x.lineCap = 'butt';

    }else if(sideView){
      x.fillStyle=skinColor;x.beginPath();x.ellipse(hx+faceDir*9,hy+3,2.4,2,0,0,Math.PI*2);x.fill();
      x.strokeStyle='#86604b';x.lineWidth=.9;x.beginPath();x.moveTo(hx+faceDir*5,hy+6);x.lineTo(hx+faceDir*8,hy+6);x.stroke();
    }
    const hb = by - 3;
    const effectiveHat = customOutfit ? hatType : (isPlayer && world === 1) ? 'sunhat' : (isPlayer && world === 3) ? 'crown' : (isPlayer && world === 5) ? 'safari' : hatType;

    if(effectiveHat === 'chef'){
      x.fillStyle = '#fff'; x.strokeStyle = OL; x.lineWidth = 1.9;
      x.beginPath(); x.arc(px - 6, hb - 37, 5.5, 0, Math.PI * 2); x.arc(px, hb - 40, 6.5, 0, Math.PI * 2); x.arc(px + 6, hb - 37, 5.5, 0, Math.PI * 2); x.fill(); x.stroke();
      rr(px - 8.5, hb - 35, 17, 8, '#fff', 3); rrStroke(px - 8.5, hb - 35, 17, 8, OL, world === 1 ? 1.1 : 1.9, 3);
    }else if(effectiveHat === 'bellboy'){
      rr(px - 8, hb - 35, 16, 8, '#dc2626', 3); rrStroke(px - 8, hb - 35, 16, 8, OL, world === 1 ? 1.1 : 1.9, 3);
      rr(px - 8, hb - 29.5, 16, 2.4, '#fde047', 1);
    }else if(effectiveHat === 'cap' || effectiveHat === 'sec'){
      const capCol = effectiveHat === 'sec' ? '#0f172a' : '#dc2626';
      const brimCol = effectiveHat === 'sec' ? '#1e293b' : '#b91c1c';
      rr(px - 9, hb - 34, 18, 7, capCol, 4); rrStroke(px - 9, hb - 34, 18, 7, OL, world === 1 ? 1.1 : 1.8, 4);
      rr(px - 1, hb - 29, 14, 3.4, brimCol, 1.7); rrStroke(px - 1, hb - 29, 14, 3.4, OL, 1.4, 1.7);
    }else if(effectiveHat === 'beanie'){
      rr(px - 9.5, hb - 35, 19, 8, '#f59e0b', 5); rrStroke(px - 9.5, hb - 35, 19, 8, OL, world === 1 ? 1.1 : 1.8, 5);
      x.fillStyle = '#fff'; x.strokeStyle = OL; x.lineWidth = 1.4; x.beginPath(); x.arc(px, hb - 36.5, 3, 0, Math.PI * 2); x.fill(); x.stroke();
    }else if(effectiveHat === 'sunhat' || effectiveHat === 'safari'){
      const hatCol = effectiveHat === 'sunhat' ? '#fde047' : '#a16207';
      rr(px - 14, hb - 30, 28, 3.5, hatCol, 2); rrStroke(px - 14, hb - 30, 28, 3.5, OL, 1.5, 2);
      rr(px - 8, hb - 35, 16, 6, hatCol, 3); rrStroke(px - 8, hb - 35, 16, 6, OL, world === 1 ? 1.1 : 1.6, 3);
    }else if(effectiveHat === 'crown' || effectiveHat === 'vip'){
      x.fillStyle = '#ffd23f'; x.strokeStyle = OL; x.lineWidth = 1.8;
      x.beginPath(); x.moveTo(px - 8, hb - 31); x.lineTo(px - 6.5, hb - 40); x.lineTo(px - 2.5, hb - 35); x.lineTo(px, hb - 42); x.lineTo(px + 2.5, hb - 35); x.lineTo(px + 6.5, hb - 40); x.lineTo(px + 8, hb - 31); x.closePath(); x.fill(); x.stroke();
    }else if(effectiveHat === 'maid'){
      rr(px - 8, hb - 35, 16, 5, '#fff', 2.5); rrStroke(px - 8, hb - 35, 16, 5, OL, world === 1 ? 1.1 : 1.6, 2.5);
    }else if(effectiveHat === 'hero'){
      // A superhero/cyber outfit has its own mask, including in themed worlds.
      if(view !== 'back'){
        rr(hx - 9, hy - 4, 18, 7, '#1e293b', 3);
        rr(hx - 7, hy - 2, 5, 2.5, worldAccent, 1);
        rr(hx + 2, hy - 2, 5, 2.5, worldAccent, 1);
      }
    }else if(effectiveHat === 'thief'){
      rr(px - 11, by - 27, 22, 6, '#0f172a', 3);
      x.fillStyle = '#fff'; [-4.2, 4.2].forEach(ox => { x.beginPath(); x.ellipse(hx + ox, by - 24, 2.4, 1.4, 0, 0, Math.PI * 2); x.fill(); });
    }

    // Beach staff carry visible equipment at hand height, not above their heads.
    if(world===1&&(isStaff||isPlayer)){
      const wave=REDUCED_MOTION?0:Math.sin(motionTime*7);
      const handY=by-1+(moving?Math.abs(swing)*.2:wave*.8);
      const handX=px+12;
      if(carry.food>0){
        rr(handX-8,handY,20,3,'#82766a',1);
        for(let j=0;j<Math.min(3,carry.food);j++){
          rr(handX-6+j*6,handY-5,6,5,'#eee8d8',2);
          rr(handX-5+j*6,handY-4,4,2,'#b67e50',1);
        }
      }else if(carry.towels>0||carry.st>0){
        for(let j=0;j<Math.min(4,(carry.towels||0)+(carry.st||0));j++){
          rr(handX-6,handY-j*3,13,4,carry.towels?'#a4c4bf':'#eee9df',1);
          rr(handX-4,handY-j*3+1,9,1,'rgba(255,255,255,.55)',0);
        }
      }else if(carry.trash>0){
        rr(handX-4,handY,11,13,'#52695b',4);rr(handX-1,handY-2,5,3,'#374c40',1);
      }else if(!moving&&actIcon&&isStaff){
        if(label==='Upratovačka'){
          x.save();x.translate(handX,handY);x.rotate(wave*.22);
          rr(-1,-10,2,24,'#927a5e',1);rr(-6,12,12,5,'#b9b5a0',2);x.restore();
        }else if(label==='Technik'||label==='Inštalatér'){
          x.save();x.translate(handX,handY);x.rotate(wave*.3);
          rr(-1,-7,3,13,'#82918e',1);rr(-4,-9,9,4,'#a8b2ad',1);x.restore();
        }
      }
      carry={...carry,st:0,towels:0,food:0,trash:0};
    }
    let stackY = by - 38;
    if(actIcon){
      x.font = '14px serif'; x.textAlign = 'center'; x.fillText(actIcon, px, stackY - 4); stackY -= 16;
    }
    for(let k = 0; k < Math.min(4, carry.st || 0); k++){
      rr(px - 6, stackY - 6, 12, 6, '#fff', 2); rrStroke(px - 6, stackY - 6, 12, 6, OL, world === 1 ? 1.1 : 1.6, 2); stackY -= 6;
    }
    for(let k = 0; k < Math.min(4, carry.towels || 0); k++){
      rr(px - 7, stackY - 6, 14, 6, '#38bdf8', 2); rrStroke(px - 7, stackY - 6, 14, 6, '#0369a1', 1.6, 2); stackY -= 6;
    }
    for(let k = 0; k < Math.min(3, carry.food || 0); k++){
      rr(px - 7, stackY - 5, 14, 5, '#fde047', 2.5); rrStroke(px - 7, stackY - 5, 14, 5, OL, world === 1 ? 1.1 : 1.6, 2.5); stackY -= 5;
    }
    for(let k = 0; k < Math.min(3, carry.trash || 0); k++){
      rr(px - 6, stackY - 6, 12, 6, '#16a34a', 3); rrStroke(px - 6, stackY - 6, 12, 6, OL, world === 1 ? 1.1 : 1.6, 3); stackY -= 6;
    }
    if(carry.bagRoom != null && carry.bagRoom >= 0){
      box25D(px + 11, by - 12, 12, 14, '#e08a2b', '#92400e', 3, 3, OL);
      x.fillStyle = '#fde047'; x.font = '900 8px "Nunito",sans-serif'; x.textAlign = 'center';
      x.fillText('#' + (carry.bagRoom + 1), px + 17, by - 3);
    }
    if(label){
      personLabels.push({label:String(label),x:px,y:py+(stackY-4-py)*spriteScale,priority:isPlayer?4:(!isStaff||actIcon)?3:1});
    }
  }finally{
    x.restore();
  }
}

function drawVehicle(vx, vy, bodyColor, isBus, label){
  const worldId = curWorldId();
  const vw = isBus ? 170 : 96, vh = isBus ? 54 : 42;
  const roadColor = (WORLD_THEMES[worldId] || WORLD_THEMES[0]).road;
  const worldBadge = WORLD_VEHICLES[worldId] || WORLD_VEHICLES[0];
  x.save();
  x.globalAlpha = 1;
  x.fillStyle = 'rgba(20,10,0,0.38)';
  x.beginPath(); x.ellipse(vx + 3, vy + vh * .47, vw * .48, 9, 0, 0, Math.PI * 2); x.fill();

  if(worldId === 4 && !isBus){
    x.fillStyle = 'rgba(0,240,255,0.45)';
    x.beginPath(); x.ellipse(vx, vy + vh * .32, vw * .42, 7, 0, 0, Math.PI * 2); x.fill();
  }else if(worldId === 1){
    rr(vx - vw / 2, vy - vh / 2 + 8, vw, vh * .58, '#f8fafc', 16);
    rrStroke(vx - vw / 2, vy - vh / 2 + 8, vw, vh * .58, '#0284c7', 2.6, 16);
    rr(vx - vw * .32, vy - vh / 2 + 2, vw * .52, vh * .34, '#38bdf8', 8);
  }else{
    const wheels = isBus ? [-62, -20, 40, 66] : [-31, 31];
    wheels.forEach(wx => {
      x.fillStyle = '#111827'; x.beginPath(); x.ellipse(vx + wx, vy + vh * .34, 9, 11, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#94a3b8'; x.beginPath(); x.arc(vx + wx, vy + vh * .34, 3.6, 0, Math.PI * 2); x.fill();
    });
  }

  const bodyY = vy - vh / 2;
  if(worldId !== 1){
    rr(vx - vw / 2, bodyY, vw, vh * .72, bodyColor, isBus ? 12 : 14);
    rrStroke(vx - vw / 2, bodyY, vw, vh * .72, '#182338', 2.6, isBus ? 12 : 14);
    if(isBus){
      rr(vx - vw * .39, bodyY + 5, vw * .78, vh * .3, '#153248', 7);
      for(let i = 0; i < 5; i++){
        rr(vx - vw * .34 + i * 25, bodyY + 8, 18, 11, i % 2 ? '#a8d9ec' : '#c4edfb', 3);
      }
      rr(vx - 28, bodyY + 25, 52, 5, '#facc15', 2);
    }else{
      rr(vx - 24, bodyY + 5, 48, 15, worldId === 4 ? '#00f0ff' : '#8fc4dc', 7);
      if(String(bodyColor).toLowerCase() === '#facc15' || label === 'TAXI'){
        rr(vx - 14, bodyY - 5, 28, 7, '#fde047', 3);
        rrStroke(vx - 14, bodyY - 5, 28, 7, '#714b0b', 1.3, 3);
        x.fillStyle = '#714b0b'; x.font = '900 5.5px "Nunito",sans-serif'; x.textAlign = 'center';
        x.fillText(worldBadge[1], vx, bodyY);
      }
    }
  }
  if(label && label !== 'TAXI'){
    x.font = '900 8px "Nunito",sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round';
    x.lineWidth = 2.5; x.strokeStyle = 'rgba(15,23,42,.9)'; x.strokeText(worldId === 1 && isBus ? 'CRUISE BOAT' : label, vx, bodyY + vh * .58);
    x.fillStyle = '#fff'; x.fillText(worldId === 1 && isBus ? 'CRUISE BOAT' : label, vx, bodyY + vh * .58);
  }
  x.restore();
  const metrics = { x: vx, y: vy, width: vw, height: vh, alpha: 1, roadColor, bodyColor: String(bodyColor), contrast: String(bodyColor).toLowerCase() !== roadColor.toLowerCase() };
  vehicleVisualAudit.push(metrics);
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
    x.save(); x.rotate(ang);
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
  frameVisualKeys.clear();
  vehicleVisualAudit = [];
  const parts = (G && G.parts) || [];
  const floats = (G && G.floats) || [];
  if(!G){
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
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
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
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
  const occSig=(G.rooms||[]).slice(0,nrooms()).map((room,index)=>{
    const occupants=Array.isArray(room.occupants)?room.occupants:[];
    const beds=Array.from({length:getRoomBedCapacity(index)},(_,bedIndex)=>{
      const occupant=occupants.find(item=>item&&item.bedIndex===bedIndex);
      const guest=occupant&&(G.gs||[]).find(item=>item.id===occupant.guestId);
      return guest&&guest.mode==='sleep'?'s':occupant?'r':'f';
    }).join('');
    return String(room.st)+':'+beds;
  }).join('|');
  const bgSig = `${wId}_${curBuilt()}_${curRl().join(',')}_${(G.S && G.S.theme) || 'default'}_${occSig}`;
  if(!bgCanvas || bgDirty || bgSig !== lastBgSig){
    lastBgSig = bgSig;
    rebuildStaticBg();
  }
  x.drawImage(bgCanvas, 0, 0);

  const ws = getWorldState();
  if(wId === 1 && ws.env){
    const tideH = Math.sin(now * 0.8) * 8 + (ws.env.tide || 0) * 14;
    x.fillStyle = 'rgba(56,189,248,0.28)';
    x.beginPath();
    x.moveTo(0, 1272 - tideH);
    for(let wx = 0; wx <= WORLD_W; wx += 60){
      x.lineTo(wx, 1272 - tideH + Math.sin(now * 2.5 + wx * 0.02) * 4);
    }
    x.lineTo(WORLD_W, 1460);
    x.lineTo(0, 1460);
    x.closePath();
    x.fill();
  }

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
      if(sh.st === 1){
        x.strokeStyle = 'rgba(125,211,252,0.75)'; x.lineWidth = 2;
        for(let d = -8; d <= 8; d += 8){
          x.beginPath(); x.moveTo(sh.x + d, sh.y - 6); x.lineTo(sh.x + d, sh.y + 18); x.stroke();
        }
      }
      if(sh.st === 2){ rr(sh.x - 16, sh.y + 8, 32, 22, 'rgba(161,98,7,0.75)', 8); x.font = '14px serif'; x.fillText('💦', sh.x, sh.y + 23); }
      if(sh.cash > 0) drawCashPile(sh.x, sh.y + 42, sh.cash);
    });
    drawRoomBadge(SHW_ROOM.x + 95, SHW_ROOM.y - 2, `🚿 SPRCHY · 🧺 ${S.towels || 0}/10`, (S.towels || 0) <= 3 ? '#991b1b' : '#1e293b', '#bae6fd', '#0284c7');
  }
  if(hasT('gym')){
    G.gym.forEach(gm => { if(gm.cash > 0) drawCashPile(gm.x, gm.y + 42, gm.cash); });
  }
  if(hasT('rest')){
    if(typeof cKitchenDraw === 'function') cKitchenDraw();
    (G.tables || []).forEach(tbl => {
      if(tbl.dish){ x.fillStyle = '#fff'; x.beginPath(); x.arc(tbl.x, tbl.y - 2, 7, 0, Math.PI * 2); x.fill(); x.font = '12px serif'; x.fillText('🍸', tbl.x, tbl.y + 2); }
      else if(tbl.dirty){ x.font = '13px serif'; x.fillText('🧽', tbl.x, tbl.y + 2); }
      if(tbl.cash > 0) drawCashPile(tbl.x + 18, tbl.y - 16, tbl.cash);
    });
  }
  if(hasT('pool')){
    box25D(145, 55, 360, 110, '#0284c7', '#0369a1', 8, 14, '#1e293b');
    rr(155, 63, 340, 94, '#38bdf8', 10);
    x.font = '18px serif'; x.fillStyle = '#fff'; x.fillText(wId === 1 ? '🏖️ LAGÚNA & KORAL' : '🏊 BAZÉN & PLÁŽ', 335, 115);
    G.pool.forEach(pl => { if(pl.cash > 0) drawCashPile(pl.x, pl.y + 15, pl.cash); });
  }
  if(hasT('sauna')) G.sauna.forEach(sn => { if(sn.cash > 0) drawCashPile(sn.x, sn.y + 15, sn.cash); });
  if(hasT('cinema')) G.cinema.forEach(cn => { if(cn.cash > 0) drawCashPile(cn.x, cn.y + 38, cn.cash); });
  if(hasT('casino')) G.casino.forEach(cs => { if(cs.cash > 0) drawCashPile(cs.x, cs.y + 42, cs.cash); });
  if(hasT('skybar')) G.skybar.forEach(sb => { if(sb.cash > 0) drawCashPile(sb.x, sb.y + 40, sb.cash); });
  if(hasT('heli')){
    G.heli.forEach(hl => {
      const hy = hl.st === 1 ? (hl.y - 24 + Math.sin(now * 6) * 4) : (hl.y - 16);
      box25D(hl.x - 24, hy - 14, 48, 22, '#0284c7', '#1e293b', 6, 8, '#fde047');
      if(hl.cash > 0) drawCashPile(hl.x, hl.y + 42, hl.cash);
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
    if(lv >= 3) return;
    const paid = (ws.ap && ws.ap[typeKey]) || 0, uc = attrCost(typeKey);
    rr(pd[0] - 34, pd[1] - 14, 68, 28, 'rgba(168,85,247,0.28)', 8);
    rrStroke(pd[0] - 34, pd[1] - 14, 68, 28, '#a855f7', 2, 8);
    x.fillStyle = '#f5d0fe'; x.font = '900 8.5px "Nunito",sans-serif'; x.textAlign = 'center';
    const waitingForReentry = G.p && G.p.some(p => p.upLock && p.z === ('at:' + typeKey));
    x.fillText(waitingForReentry ? t('⏸️ VSTÚP ZNOVU') : '⬆️ ' + '⭐'.repeat(lv) + ' $' + Math.max(0, Math.ceil(uc - paid)), pd[0], pd[1] + 3);
  });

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
    }
  }

  const ents = depthSprites.slice();
  if(hasT('parking') && Array.isArray(G.parking)){
    G.parking.forEach(sp=>{
      if(sp.st===1)ents.push({y:sp.y-4+19,fn:()=>drawVehicle(sp.x,sp.y-4,sp.color||'#a855f7',false,'VIP')});
    });
  }
  if(Array.isArray(G.cars)) G.cars.forEach(car => ents.push({ y: car.y + 19, fn: () => drawVehicle(car.x, car.y, car.color, false, car.isTaxi ? 'TAXI' : '') }));
  if(G.bus && G.bus.active) ents.push({ y: G.bus.y + 24, fn: () => drawVehicle(G.bus.x, G.bus.y, '#0284c7', true, 'TOUR BUS') });
  (G.gs || []).forEach(g => {
    const vg = V('g' + g.id, g);
    ents.push({y:vg.y,fn:()=>{
    const def = (typeof GUEST_TYPES !== 'undefined' && g.prof && GUEST_TYPES[g.prof.t]) ? GUEST_TYPES[g.prof.t] : null;
    const appearance = g.prof && g.prof.appearance ? g.prof.appearance : null;
    const gCol = g.celeb ? '#facc15' : g.vip ? '#9333ea' : g.bus ? '#0284c7' : appearance ? appearance.palette : def ? def.color : (g.rich ? '#eab308' : '#64748b');
    const gHat = (g.celeb || g.vip) ? 'vip' : (def ? def.hat : '');
    const gHair = appearance ? appearance.hair : '#1e293b';
    const gSkin = appearance ? appearance.skin : '#fed7aa';
    const gLbl = g.medLock ? '🩺' : g.celeb ? '🌟 CELEB' : g.vip ? '👑 VIP' : (def ? (def.icon + (g.prof && g.prof.ret ? '🔄' : '')) : '');
    drawPerson(vg.x, vg.y, gCol, vg.ph || 0, !!vg.mv && !g.medLock, gLbl, gSkin, gHair, gHat, {}, '', appearance ? appearance.style : (g.id % 4), 'guest', vg.facing);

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
  }});
  });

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
    atr: { col: '#f97316', hat: 'tie', lbl: 'Východné krídlo' },
    plm: { col: '#0284c7', hat: 'cap', lbl: 'Inštalatér' }
  };
  if(curWorldId()===1){
    const uniforms={rec:'#477c80',mai:'#789d91',bel:'#a15e50',lif:'#c47b54',wai:'#a28a69',cin:'#786b83',lou:'#658d88',hel:'#607c73',tec:'#647f8d',chf:'#e8e4da',mgr:'#4e6067',med:'#a96a68',sec:'#35444a',atr:'#a38b69',plm:'#64818a'};
    for(const k of Object.keys(uniforms))NPC_META[k].col=uniforms[k];
    NPC_META.wai.hat='';NPC_META.lou.hat='';
  }
  if(Array.isArray(G.npc)){
    G.npc.forEach((n, idx) => {
      if(!n) return;
      const vn = V('npc_' + (n.k || 'st') + (n.i !== undefined ? n.i : idx), n);
      const m = NPC_META[n.k] || { col: '#0284c7', hat: 'tie', lbl: 'Personál' };
      const carry = { st: n.carry || 0, towels: n.towels || 0, food: n.food || 0, trash: n.trash || 0, bagRoom: n.bagRoom };
      ents.push({ y: vn.y, fn: () => drawPerson(vn.x, vn.y, m.col, vn.ph || 0, !!vn.mv, m.lbl, '#fed7aa', '#1e293b', m.hat, carry, n.actIcon ?? n.act ?? '', 0, 'staff', vn.facing) });
    });
  }
  Object.keys(NPC_META).forEach(k => {
    const arr = G[k]; if(!Array.isArray(arr)) return;
    arr.forEach((n, idx) => {
      if(!n) return;
      const vn = V('n_' + k + idx, n), m = NPC_META[k];
      const carry = { st: n.st || 0, towels: n.towels || 0, food: n.food || 0, trash: n.trash || 0, bagRoom: n.bagRoom };
      ents.push({ y: vn.y, fn: () => drawPerson(vn.x, vn.y, m.col, vn.ph || 0, !!vn.mv, m.lbl, '#fed7aa', '#1e293b', m.hat, carry, n.actIcon ?? n.act ?? '', 0, 'staff', vn.facing) });
    });
  });

  if(G.th){
    const vt = V('thief', G.th);
    ents.push({y:vt.y,fn:()=>{
    drawPerson(vt.x, vt.y, '#0f172a', vt.ph || 0, !!vt.mv, '🚨 ZLODEJ', '#fecaca', '#09090b', 'thief', {}, '💰', 0, 'thief', vt.facing);
  }});
  }
  if(G.hero && G.hero.t > 0) ents.push({ y: G.hero.y, fn: () => drawPerson(G.hero.x, G.hero.y, '#dc2626', now * 14, true, '🦸 HRDINA', '#fde68a', '#1d4ed8', 'hero', {}, '⚡', 0, 'hero') });
  if(G.patrol && G.patrol.t > 0) ents.push({ y: G.patrol.y, fn: () => drawPerson(G.patrol.x, G.patrol.y, '#1e3a8a', now * 12, true, '🚓 HLIADKA', '#fed7aa', '#0f172a', 'sec', {}, '🛡️', 0, 'staff') });
  if(G.insp && G.insp.active) ents.push({ y: G.insp.y, fn: () => drawPerson(G.insp.x, G.insp.y, '#1e293b', now * 10, true, '🕵️ INŠPEKTOR', '#fde68a', '#0f172a', 'tie', {}, '📋', 0, 'inspector') });

  (G.p || []).forEach((pl, idx) => {
    if(!pl) return;
    if(idx === 1 && role === 'solo') return;
    const remoteOffline=!!net && idx!==myId && !connected();
    if(remoteOffline) return;
    const vp = (role === 'guest' && idx !== myId && VM['p' + idx]) ? VM['p' + idx] : pl;
    const pCol = idx === 0 ? '#2563eb' : '#ec4899';
    const pHat = idx === 0 ? 'cap' : 'beanie';
    const pLbl = idx === 0 ? '👔 Ty' : '🎀 Partner';
    const carry = { st: pl.st || 0, towels: pl.towels || 0, food: pl.food || 0, trash: pl.trash || 0, bagRoom: pl.bagRoom };
    const vpPlus = V('p_' + idx, vp);
    ents.push({ y: vpPlus.y, fn: () => drawPerson(vpPlus.x, vpPlus.y, pCol, vpPlus.ph || 0, !!pl.mv, pLbl, '#fed7aa', '#1e293b', pHat, carry, pl.act || '', 0, idx === 0 ? 'player1' : 'player2', vpPlus.facing) });
  });

  personLabels.length=0;
  ents.sort((a, b) => a.y - b.y);
  drawBuildingDetails(now);
  drawHeatmap();
  ents.forEach(e => {
    x.save();
    try{ e.fn(); }catch(_){}
    x.restore();
  });

  for(const key of Object.keys(VM)){
    if(key !== 'p0' && key !== 'p1' && !frameVisualKeys.has(key)) delete VM[key];
  }

  const night = getNightLevel(now);
  const tint = getDayTint(night);
  if(tint){
    x.save();
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = tint;
    x.fillRect(0, 0, WORLD_W, WORLD_H);
    x.restore();
  }
  if(night > 0.08){
    const gl = getGlowSprite();
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = night * 0.85;
    LAMP_SPOTS.forEach(([lx, ly]) => x.drawImage(gl, lx - 64, ly - 64, 128, 128));
    for(let r = 0; r < nrooms(); r++){
      const [rx, ry] = getRoomPos(r);
      x.drawImage(gl, rx - 46 - 48, ry - 12 - 48, 96, 96);
    }
    x.restore();
  }

  drawAmbientWorld(now,dt,wId);
  flushPersonLabels();

  if(Array.isArray(parts)) parts.forEach(pt => drawParticle(x, pt));
  if(Array.isArray(floats)) floats.forEach(fl => drawFloatText(x, fl));
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';

  x.restore();

  drawMoneyFlights(x);
  drawEdgeArrows(now);
  drawCoopPartnerArrow();
  if(!inMenu()&&!isModalOpen()&&!postcardExporting&&typeof drawMiniMap==='function')drawMiniMap();

  if(G.tutorial){
    x.save();
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    if(typeof drawTutorialOverlay === 'function') drawTutorialOverlay(x, now);
    x.restore();
  }
}
