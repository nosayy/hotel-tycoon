/* ===== Fáza 4: deň/noc, efekty, častice ===== */
const LAMP_SPOTS = [[280,415],[580,415],[880,415],[1125,415],[280,640],[580,640],[880,640],[1125,640],[450,955],[710,955],[1445,415],[1445,640],[1850,415],[1850,640]];
const DAY_CYCLE_SEC = 300;
const CONFETTI_COLS = ['#ff4d6d', '#ffd23f', '#4ade80', '#38bdf8', '#c084fc', '#ff9f43'];
let glowSprite = null;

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
function drawParticle(ctx, pt){
  const a = Math.min(1, pt.t * 2), sz = pt.size;
  ctx.globalAlpha = a;
  if(pt.kind === 'star'){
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

/* ============================================================
   IZOMETRICKÉ POMOCNÉ FUNKCIE
   ============================================================ */
function isoDiamond(sx, sy, wW, wH, fill, stroke, lw = 2){
  const p1 = wtoi(sx, sy);
  const p2 = wtoi(sx + wW, sy);
  const p3 = wtoi(sx + wW, sy + wH);
  const p4 = wtoi(sx, sy + wH);
  x.beginPath();
  x.moveTo(p1.x, p1.y);
  x.lineTo(p2.x, p2.y);
  x.lineTo(p3.x, p3.y);
  x.lineTo(p4.x, p4.y);
  x.closePath();
  x.fillStyle = fill;
  x.fill();
  if(stroke){ x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); }
}

function isoDiamondPath(sx, sy, wW, wH){
  const p1 = wtoi(sx, sy);
  const p2 = wtoi(sx + wW, sy);
  const p3 = wtoi(sx + wW, sy + wH);
  const p4 = wtoi(sx, sy + wH);
  x.beginPath();
  x.moveTo(p1.x, p1.y);
  x.lineTo(p2.x, p2.y);
  x.lineTo(p3.x, p3.y);
  x.lineTo(p4.x, p4.y);
  x.closePath();
}

/* 3D kváder v izometrii: podstava (sx, sy, wW, wH), výška h */
function isoBox3D(sx, sy, wW, wH, h, topCol, frontCol, sideCol){
  const p1 = wtoi(sx, sy);
  const p2 = wtoi(sx + wW, sy);
  const p3 = wtoi(sx + wW, sy + wH);
  const p4 = wtoi(sx, sy + wH);

  // Zadná stena (ľavá-horná): p1-p2 + hore
  // Pravá bočná stena: p2-p3
  // Predná (dolná): p3-p4
  // Ľavá bočná: p4-p1
  // Steny kreslíme v poradí od zadnej k prednej, aby sa prekryli.

  // zadná stena (neviditeľná, ale kreslíme pre istotu)
  x.beginPath();
  x.moveTo(p1.x, p1.y);
  x.lineTo(p2.x, p2.y);
  x.lineTo(p2.x, p2.y - h);
  x.lineTo(p1.x, p1.y - h);
  x.closePath();
  x.fillStyle = frontCol;
  x.fill();

  // pravá bočná stena
  x.beginPath();
  x.moveTo(p2.x, p2.y);
  x.lineTo(p3.x, p3.y);
  x.lineTo(p3.x, p3.y - h);
  x.lineTo(p2.x, p2.y - h);
  x.closePath();
  x.fillStyle = sideCol || frontCol;
  x.fill();
  x.strokeStyle = '#0f172a';
  x.lineWidth = 1.5;
  x.stroke();

  // ľavá bočná stena (viditeľná vzadu vľavo)
  x.beginPath();
  x.moveTo(p4.x, p4.y);
  x.lineTo(p1.x, p1.y);
  x.lineTo(p1.x, p1.y - h);
  x.lineTo(p4.x, p4.y - h);
  x.closePath();
  x.fillStyle = frontCol;
  x.fill();
  x.strokeStyle = '#0f172a';
  x.lineWidth = 1.5;
  x.stroke();

  // predná stena (dolná-hranatá)
  x.beginPath();
  x.moveTo(p3.x, p3.y);
  x.lineTo(p4.x, p4.y);
  x.lineTo(p4.x, p4.y - h);
  x.lineTo(p3.x, p3.y - h);
  x.closePath();
  x.fillStyle = frontCol;
  x.fill();
  x.strokeStyle = '#0f172a';
  x.lineWidth = 1.5;
  x.stroke();

  // vrch
  x.beginPath();
  x.moveTo(p1.x, p1.y - h);
  x.lineTo(p2.x, p2.y - h);
  x.lineTo(p3.x, p3.y - h);
  x.lineTo(p4.x, p4.y - h);
  x.closePath();
  x.fillStyle = topCol;
  x.fill();
  x.strokeStyle = '#0f172a';
  x.lineWidth = 1.8;
  x.stroke();

  // jemný highlight na vrchu
  x.fillStyle = 'rgba(255,255,255,0.22)';
  x.beginPath();
  x.moveTo(p1.x + 4, p1.y - h + 2);
  x.lineTo(p2.x - 6, p2.y - h + 2);
  x.lineTo(p2.x - 6, p2.y - h + 6);
  x.lineTo(p1.x + 4, p1.y - h + 6);
  x.closePath();
  x.fill();
}

/* Kreslenie "obsahovej" kocky - rovnaký tvar ako isoDiamond, ale vnútorná plocha */
function isoFloor(sx, sy, wW, wH, fill){
  isoDiamond(sx, sy, wW, wH, fill, 'rgba(0,0,0,0.12)', 1.5);
}

/* ============================================================
   STATICKÉ POZADIE – kompletne izometrické
   ============================================================ */
let bgCanvas = null, bgCtx = null, bgDirty = true, lastBgSig = '';
function markBgDirty(){ bgDirty = true; }

function rebuildStaticBg(){
  if(!bgCanvas){
    bgCanvas = document.createElement('canvas');
    // izometrický svet je väčší ako world (pretože sa rozťahuje diagonálne)
    bgCanvas.width = Math.round((WORLD_W + WORLD_H) * ISO_SX) + 200;
    bgCanvas.height = Math.round((WORLD_W + WORLD_H) * ISO_SY) + 400;
    bgCtx = bgCanvas.getContext('2d', { alpha: false });
  }
  const c = bgCtx;
  const wId = curWorldId();
  const extThemes = [
    { out: '#58bd4f', turfAlt: '#66cb5c', path: '#6b7a92', mat: '#dc2626', carpet: '#b91c1c', carpetTrim: '#fde047', sign: 'GRAND HOTEL' },
    { out: '#f9de85', turfAlt: '#f3d676', path: '#0284c7', mat: '#f97316', carpet: '#0ea5e9', carpetTrim: '#fef08a', sign: 'BEACH RESORT' },
    { out: '#dbeafe', turfAlt: '#cbd5e1', path: '#64748b', mat: '#15803d', carpet: '#1d4ed8', carpetTrim: '#bae6fd', sign: 'ALPINE LODGE' },
    { out: '#2f9a63', turfAlt: '#39ad71', path: '#5b4388', mat: '#eab308', carpet: '#7e22ce', carpetTrim: '#fde047', sign: 'ROYAL PALACE' },
    { out: '#1fa6dc', turfAlt: '#35bdee', path: '#1f4670', mat: '#06b6d4', carpet: '#0891b2', carpetTrim: '#38bdf8', sign: 'CYBER ISLAND' },
    { out: '#dba94a', turfAlt: '#e6b85a', path: '#a9794a', mat: '#eab308', carpet: '#ca8a04', carpetTrim: '#fef08a', sign: 'SAFARI RESORT' }
  ];
  const thm = extThemes[wId] || extThemes[0];
  const activeTheme = (G && G.S && HOTEL_THEMES.find(t => t.id === G.S.theme)) || HOTEL_THEMES[0];

  // Pozadie oblohy
  c.fillStyle = '#bae6fd'; c.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

  // Zelený trávnik (celý svet ako kosoštvorec)
  c.save();
  c.translate(bgCanvas.width / 2, 100);
  isoDiamondPath(0, 0, WORLD_W, WORLD_H);
  c.fillStyle = thm.out;
  c.fill();
  c.restore();

  // jemná textúra trávnika - kreslíme štvorce v izo priestore
  c.save();
  c.translate(bgCanvas.width / 2, 100);
  for(let gx = 0; gx < WORLD_W; gx += 60){
    for(let gy = 0; gy < WORLD_H; gy += 60){
      const pt = wtoi(gx, gy);
      const alt = ((gx / 60) + (gy / 60)) % 2 === 0;
      c.fillStyle = alt ? thm.turfAlt : 'rgba(255,255,255,0.06)';
      const p1 = wtoi(gx, gy);
      const p2 = wtoi(gx + 60, gy);
      const p3 = wtoi(gx + 60, gy + 60);
      const p4 = wtoi(gx, gy + 60);
      c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(p3.x, p3.y); c.lineTo(p4.x, p4.y); c.closePath(); c.fill();
    }
  }
  c.restore();

  // cesta okolo hotela (spodná časť)
  c.save();
  c.translate(bgCanvas.width / 2, 100);
  isoDiamond(0, 1245, WORLD_W, 195, thm.path, null, 0);
  // biele čiary
  c.strokeStyle = 'rgba(255,255,255,0.4)';
  c.lineWidth = 2;
  for(let lx = 40; lx < WORLD_W; lx += 80){
    const p1 = wtoi(lx, 1345);
    const p2 = wtoi(lx + 40, 1345);
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
  }
  c.restore();

  // vnútorná podlaha hotela (izometrický kosoštvorec)
  c.save();
  c.translate(bgCanvas.width / 2, 100);
  const baseFloor = activeTheme.floor || (wId === 0 ? '#f3ecde' : (wId === 3 ? '#4b2a8e' : wId === 4 ? '#0d5d86' : wId === 5 ? '#fbe7b0' : (floorPatterns[wId] || '#e6ecf2')));
  isoDiamond(20, 35, WORLD_W - 40, 1135, baseFloor, 'rgba(0,0,0,0.18)', 2);

  // dlaždice
  const tileCol = wId === 3 ? 'rgba(255,214,64,0.18)' : wId === 4 ? 'rgba(80,235,255,0.18)' : 'rgba(150,110,60,0.10)';
  c.strokeStyle = tileCol;
  c.lineWidth = 1;
  for(let gx = 20; gx <= WORLD_W - 20; gx += 64){
    const p1 = wtoi(gx, 35);
    const p2 = wtoi(gx, 35 + 1135);
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
  }
  for(let gy = 35; gy <= 35 + 1135; gy += 64){
    const p1 = wtoi(20, gy);
    const p2 = wtoi(20 + (WORLD_W - 40), gy);
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
  }

  // koberec v lobby
  const carpetCol = activeTheme.carpet || thm.carpet;
  isoDiamond(528, 895, 104, 245, carpetCol, thm.carpetTrim, 2);

  c.restore();

  // Dekorácie (kreslíme v izometrickom priestore)
  c.save();
  c.translate(bgCanvas.width / 2, 100);

  // Stromy okolo hotela
  [[1040, 1195], [1440, 1195], [1860, 1195], [2180, 1195], [140, 1195]].forEach(([tx, ty]) => {
    isoTree(c, tx, ty, wId);
  });

  // Kríky
  [[445, 1185], [715, 1185], [375, 1195], [785, 1195], [270, 1200], [900, 1200], [1240, 1200], [1650, 1200], [2030, 1200]].forEach(([bx, by]) => {
    isoBush(c, bx, by, wId);
  });

  c.restore();

  bgDirty = false;
}

/* Izometrický strom */
function isoTree(c, tx, ty, wId){
  const p = wtoi(tx, ty);
  // tieň
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.ellipse(p.x, p.y + 4, 22, 8, 0, 0, Math.PI * 2); c.fill();
  // kmeň
  c.fillStyle = '#7a4a2a'; c.fillRect(p.x - 3, p.y - 30, 6, 30);
  // koruna
  const dark = wId === 1 ? '#1f9d55' : wId === 2 ? '#2f7d6e' : wId === 3 ? '#7e2fc4' : wId === 5 ? '#b3871a' : '#1fa14a';
  const light = wId === 1 ? '#4be08a' : wId === 2 ? '#6fc9b5' : wId === 3 ? '#b36cf2' : wId === 5 ? '#e8c04a' : '#58d36e';
  c.fillStyle = dark;
  c.beginPath(); c.arc(p.x - 10, p.y - 40, 16, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(p.x + 10, p.y - 40, 16, 0, Math.PI * 2); c.fill();
  c.fillStyle = light;
  c.beginPath(); c.arc(p.x, p.y - 52, 18, 0, Math.PI * 2); c.fill();
  // highlight
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath(); c.ellipse(p.x - 4, p.y - 56, 6, 3, -0.5, 0, Math.PI * 2); c.fill();
}

/* Izometrický krík */
function isoBush(c, bx, by, wId){
  const p = wtoi(bx, by);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.beginPath(); c.ellipse(p.x, p.y + 3, 14, 5, 0, 0, Math.PI * 2); c.fill();
  const c1 = wId === 1 ? '#1f9d55' : wId === 2 ? '#5f7a94' : wId === 3 ? '#7e2fc4' : wId === 4 ? '#0c9fc4' : wId === 5 ? '#d9a10a' : '#1fa14a';
  const c2 = wId === 1 ? '#4be08a' : wId === 2 ? '#a9bdd0' : wId === 3 ? '#b36cf2' : wId === 4 ? '#3fdcf0' : wId === 5 ? '#f5cf3a' : '#58d36e';
  c.fillStyle = c1;
  c.beginPath(); c.arc(p.x - 7, p.y - 2, 8, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(p.x + 7, p.y - 2, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = c2;
  c.beginPath(); c.arc(p.x, p.y - 8, 9, 0, Math.PI * 2); c.fill();
}

/* ============================================================
   KRESLENIE BUDOV V IZOMETRII
   ============================================================ */
function isoBuilding(label, sx, sy, wW, wH, topCol, frontCol, sideCol, height = 40, doorSide, doorPos){
  // Podlaha
  isoFloor(sx, sy, wW, wH, frontCol);
  // Steny - kreslíme 3 steny (prednú, ľavú, pravú) s dierou pre dvere
  const p1 = wtoi(sx, sy);
  const p2 = wtoi(sx + wW, sy);
  const p3 = wtoi(sx + wW, sy + wH);
  const p4 = wtoi(sx, sy + wH);

  // zadná stena (najvyššia)
  x.beginPath();
  x.moveTo(p1.x, p1.y); x.lineTo(p2.x, p2.y);
  x.lineTo(p2.x, p2.y - height); x.lineTo(p1.x, p1.y - height);
  x.closePath();
  x.fillStyle = topCol;
  x.fill();
  x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.stroke();

  // pravá bočná stena
  x.beginPath();
  x.moveTo(p2.x, p2.y); x.lineTo(p3.x, p3.y);
  x.lineTo(p3.x, p3.y - height); x.lineTo(p2.x, p2.y - height);
  x.closePath();
  x.fillStyle = sideCol || frontCol;
  x.fill();
  x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.stroke();

  // ľavá bočná stena (viditeľná vľavo)
  x.beginPath();
  x.moveTo(p4.x, p4.y); x.lineTo(p1.x, p1.y);
  x.lineTo(p1.x, p1.y - height); x.lineTo(p4.x, p4.y - height);
  x.closePath();
  x.fillStyle = frontCol;
  x.fill();
  x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.stroke();

  // predná stena (s dierou pre dvere)
  if(doorSide === 'bottom' && doorPos !== undefined){
    // výrez pre dvere
    const dx1 = doorPos - 27, dx2 = doorPos + 27;
    // ľavý kus
    const dl1 = wtoi(sx, sy + wH);
    const dl2 = wtoi(dx1, sy + wH);
    x.beginPath();
    x.moveTo(dl1.x, dl1.y); x.lineTo(dl2.x, dl2.y);
    x.lineTo(dl2.x, dl2.y - height); x.lineTo(dl1.x, dl1.y - height);
    x.closePath();
    x.fillStyle = frontCol; x.fill(); x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.stroke();
    // pravý kus
    const dr1 = wtoi(dx2, sy + wH);
    const dr2 = wtoi(sx + wW, sy + wH);
    x.beginPath();
    x.moveTo(dr1.x, dr1.y); x.lineTo(dr2.x, dr2.y);
    x.lineTo(dr2.x, dr2.y - height); x.lineTo(dr1.x, dr1.y - height);
    x.closePath();
    x.fillStyle = frontCol; x.fill(); x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.stroke();
    // nad dverami (preklad)
    const d1 = wtoi(dx1, sy + wH), d2 = wtoi(dx2, sy + wH);
    x.beginPath();
    x.moveTo(d1.x, d1.y - height + 15); x.lineTo(d2.x, d2.y - height + 15);
    x.lineTo(d2.x, d2.y - height); x.lineTo(d1.x, d1.y - height);
    x.closePath();
    x.fillStyle = frontCol; x.fill(); x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.stroke();
  }else{
    x.beginPath();
    x.moveTo(p3.x, p3.y); x.lineTo(p4.x, p4.y);
    x.lineTo(p4.x, p4.y - height); x.lineTo(p3.x, p3.y - height);
    x.closePath();
    x.fillStyle = frontCol; x.fill(); x.strokeStyle = '#0f172a'; x.lineWidth = 1.5; x.stroke();
  }

  // Strecha (top diamond)
  x.beginPath();
  x.moveTo(p1.x, p1.y - height); x.lineTo(p2.x, p2.y - height);
  x.lineTo(p3.x, p3.y - height); x.lineTo(p4.x, p4.y - height);
  x.closePath();
  x.fillStyle = sideCol || frontCol;
  x.fill();
  x.strokeStyle = '#0f172a'; x.lineWidth = 2; x.stroke();

  // jemný highlight na streche
  x.fillStyle = 'rgba(255,255,255,0.2)';
  const m1 = wtoi(sx + wW * 0.2, sy + wH * 0.2);
  const m2 = wtoi(sx + wW * 0.8, sy + wH * 0.2);
  const m3 = wtoi(sx + wW * 0.8, sy + wH * 0.4);
  const m4 = wtoi(sx + wW * 0.2, sy + wH * 0.4);
  x.beginPath();
  x.moveTo(m1.x, m1.y - height); x.lineTo(m2.x, m2.y - height);
  x.lineTo(m3.x, m3.y - height); x.lineTo(m4.x, m4.y - height);
  x.closePath(); x.fill();

  // Label na streche
  if(label){
    const center = wtoi(sx + wW / 2, sy + wH / 2);
    x.font = '900 9.5px "Nunito",sans-serif';
    x.textAlign = 'center';
    x.fillStyle = '#fff';
    x.strokeStyle = '#0f172a';
    x.lineWidth = 3;
    x.strokeText(label, center.x, center.y - height + 3);
    x.fillText(label, center.x, center.y - height + 3);
  }
}

/* Kreslenie atrakcie (bazén, sauna) */
function isoAttraction(sx, sy, wW, wH, fill, label, icon){
  isoFloor(sx, sy, wW, wH, fill);
  const center = wtoi(sx + wW / 2, sy + wH / 2);
  if(icon){
    x.font = '20px serif'; x.textAlign = 'center';
    x.fillText(icon, center.x, center.y + 4);
  }
  if(label){
    x.font = '900 9px "Nunito",sans-serif'; x.textAlign = 'center';
    x.fillStyle = '#fff'; x.strokeStyle = '#0f172a'; x.lineWidth = 2.5;
    x.strokeText(label, center.x, center.y - 14);
    x.fillText(label, center.x, center.y - 14);
  }
}

/* ============================================================
   HLAVNÉ VYKRESLENIE
   ============================================================ */
function draw(dt = 0.016){
  if(!G){
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.fillStyle = '#0f172a';
    x.fillRect(0, 0, W, H);
    return;
  }
  const S = G.S, now = nowt() / 1000;

  const targetP = (role === 'guest' && VM['p' + myId]) ? VM['p' + myId] : G.p[myId];
  if(targetP && !inMenu()){
    const smooth = 1 - Math.exp(-9 * dt);
    camX += (targetP.x - camX) * smooth;
    camY += (targetP.y - camY) * smooth;
  }
  camZoom += (targetZoom - camZoom) * (1 - Math.exp(-10 * dt));

  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.fillStyle = '#87ceeb'; x.fillRect(0, 0, W, H);

  if(shake > 0){
    x.translate((Math.random() - .5) * 14 * shake, (Math.random() - .5) * 14 * shake);
    shake = Math.max(0, shake - dt);
  }

  // prevedieme kameru do izopriestoru
  const wId = curWorldId();
  const bgSig = `${wId}_${curBuilt()}_${curRl().join(',')}_${(G.S && G.S.theme) || 'default'}`;
  if(!bgCanvas || bgDirty || bgSig !== lastBgSig){
    lastBgSig = bgSig;
    rebuildStaticBg();
  }

  // stred obrazovky ukazuje na camX, camY (world) -> izo
  const camIso = wtoi(camX, camY);
  x.save();
  x.translate(W / 2, H / 2);
  x.scale(camZoom, camZoom);
  x.translate(-camIso.x, -camIso.y);

  // pozadie (izo)
  x.drawImage(bgCanvas, -bgCanvas.width / 2, -100);

  // ========== STAVBY ==============================================

  // Recepcia (pevná)
  isoBuilding('🛎️ RECEPCIA', 515, 865, 130, 34, '#38bdf8', '#0284c7', '#0369a1', 30, 'bottom', 580);

  // Sklad
  isoBuilding('📦 SKLAD', SUP_ROOM.x, SUP_ROOM.y, SUP_ROOM.w, SUP_ROOM.h, '#f59e0b', '#b45309', '#92400e', 35, 'right');

  // WC
  isoBuilding('🚻 WC', WC_ROOM.x, WC_ROOM.y, WC_ROOM.w, WC_ROOM.h, '#7dd3fc', '#0284c7', '#0369a1', 35, 'right');
  // WC kabínky
  WC_STALLS.forEach((st, idx) => {
    const curSt = (G.wcStalls && G.wcStalls[idx]) ? G.wcStalls[idx] : st;
    isoFloor(curSt.x - 16, curSt.y - 14, 32, 28, curSt.dirty ? '#a16207' : '#f8fafc');
    const cc = wtoi(curSt.x, curSt.y);
    x.font = '14px serif'; x.textAlign = 'center';
    x.fillText(curSt.dirty ? '💩' : '🚽', cc.x, cc.y + 4);
  });

  // Práčovňa
  isoBuilding('🧺 PRÁČOVŇA', LAUN_ROOM.x, LAUN_ROOM.y, LAUN_ROOM.w, LAUN_ROOM.h, '#38bdf8', '#0284c7', '#0369a1', 35, 'right');
  LAUNDRY_WASHERS.forEach(([wx, wy], wi) => {
    const activeWash = G.laundry && G.laundry.dirty > 0 && wi === 0;
    isoBox3D(wx - 28, wy - 18, 56, 40, 25, activeWash ? '#7dd3fc' : '#e2e8f0', activeWash ? '#0284c7' : '#64748b', activeWash ? '#0ea5e9' : '#475569');
    const cc = wtoi(wx, wy + 5);
    x.font = '16px serif'; x.textAlign = 'center'; x.fillText(activeWash ? '🔄' : '🧺', cc.x, cc.y);
  });
  drawRoomBadge((wtoi(LAUNDRY_BASKET[0], LAUNDRY_BASKET[1]).x), (wtoi(LAUNDRY_BASKET[0], LAUNDRY_BASKET[1]).y - 40), `🧺 ${G.laundry ? G.laundry.dirty : 0}`, 'rgba(15,23,42,0.94)', '#fca5a5', '#ef4444');
  drawRoomBadge((wtoi(LAUNDRY_SHELF[0], LAUNDRY_SHELF[1]).x), (wtoi(LAUNDRY_SHELF[0], LAUNDRY_SHELF[1]).y - 40), `✨ ${G.laundry ? G.laundry.clean : 4}`, 'rgba(15,23,42,0.94)', '#7dd3fc', '#38bdf8');

  // Recyklovňa
  isoBuilding('♻️ RECYKLOVŇA', RECYC_ROOM.x, RECYC_ROOM.y, RECYC_ROOM.w, RECYC_ROOM.h, '#22c55e', '#15803d', '#065f46', 35, 'left', RECYC_ROOM.doorY);
  const cp = wtoi(RECYCLER_COMPACTOR[0], RECYCLER_COMPACTOR[1]);
  x.font = '22px serif'; x.textAlign = 'center'; x.fillText('⚙️', cp.x, cp.y);
  if(G.recycler && G.recycler.cash > 0){
    const cc = wtoi(RECYCLER_CASH[0], RECYCLER_CASH[1]);
    drawCashPileIso(RECYCLER_CASH[0], RECYCLER_CASH[1], G.recycler.cash);
  }

  // Kancelária
  isoBuilding('🏢 KANCELÁRIA', OFF_ZONE[0] - 45, OFF_ZONE[1] - 17, 90, 34, '#c084fc', '#7e22ce', '#6b21a8', 30, 'bottom');

  // Sprchy
  if(hasT('shw')){
    isoBuilding('🚿 SPRCHY', SHW_ROOM.x, SHW_ROOM.y, SHW_ROOM.w, SHW_ROOM.h, '#7dd3fc', '#38bdf8', '#0284c7', 35, 'bottom', SHW_ROOM.doorX);
    G.showers.forEach(sh => {
      if(sh.st === 2){ const cc = wtoi(sh.x, sh.y + 10); x.font = '14px serif'; x.textAlign = 'center'; x.fillText('💦', cc.x, cc.y); }
      if(sh.cash > 0) drawCashPileIso(sh.x, sh.y + 42, sh.cash);
    });
  }

  // Gym
  if(hasT('gym')){
    isoBuilding('💪 FITNESS', GYM_ROOM.x, GYM_ROOM.y, GYM_ROOM.w, GYM_ROOM.h, '#fb923c', '#c2410c', '#9a3412', 35, 'top', GYM_ROOM.doorX);
    G.gym.forEach(gm => {
      if(gm.cash > 0) drawCashPileIso(gm.x, gm.y + 42, gm.cash);
    });
  }

  // Reštaurácia
  if(hasT('rest')){
    isoBuilding('🍽️ REŠTAURÁCIA', REST_ROOM.x, REST_ROOM.y, REST_ROOM.w, REST_ROOM.h, '#f59e0b', '#b45309', '#92400e', 40, 'left', REST_ROOM.doorY);
    (G.tables || []).forEach(tbl => {
      isoFloor(tbl.x - 22, tbl.y - 14, 44, 28, '#f59e0b');
      const cc = wtoi(tbl.x, tbl.y);
      if(tbl.dish){ x.font = '14px serif'; x.textAlign = 'center'; x.fillText('🍸', cc.x, cc.y); }
      else if(tbl.dirty){ x.font = '13px serif'; x.textAlign = 'center'; x.fillText('🧽', cc.x, cc.y); }
      if(tbl.cash > 0) drawCashPileIso(tbl.x + 18, tbl.y - 16, tbl.cash);
    });
    cKitchenDraw();
  }

  // Bazén
  if(hasT('pool')){
    isoAttraction(145, 55, 360, 110, '#38bdf8', 'BAZÉN', '🏊');
    G.pool.forEach(pl => { if(pl.cash > 0) drawCashPileIso(pl.x, pl.y + 15, pl.cash); });
  }

  // Sauna
  if(hasT('sauna')){
    isoBuilding('🧖 SAUNA', 655, 55, 360, 110, '#d97706', '#9a3412', '#7c2d12', 40, 'bottom');
    G.sauna.forEach(sn => { if(sn.cash > 0) drawCashPileIso(sn.x, sn.y + 15, sn.cash); });
  }

  // Kino
  if(hasT('cinema')){
    isoBuilding('🎬 VIP KINO', CINEMA_ROOM.x, CINEMA_ROOM.y, CINEMA_ROOM.w, CINEMA_ROOM.h, '#a855f7', '#6b21a8', '#581c87', 40, 'left', CINEMA_ROOM.doorY);
    G.cinema.forEach(cn => { if(cn.cash > 0) drawCashPileIso(cn.x, cn.y + 38, cn.cash); });
  }

  // Kasíno
  if(hasT('casino')){
    isoBuilding('🎰 KASÍNO', CASINO_ROOM.x, CASINO_ROOM.y, CASINO_ROOM.w, CASINO_ROOM.h, '#eab308', '#a16207', '#854d0e', 40, 'left', CASINO_ROOM.doorY);
    G.casino.forEach(cs => { if(cs.cash > 0) drawCashPileIso(cs.x, cs.y + 42, cs.cash); });
  }

  // Skybar
  if(hasT('skybar')){
    isoBuilding('🍹 SKY BAR', SKYBAR_ROOM.x, SKYBAR_ROOM.y, SKYBAR_ROOM.w, SKYBAR_ROOM.h, '#ec4899', '#9d174d', '#831843', 40, 'left', SKYBAR_ROOM.doorY);
    G.skybar.forEach(sb => { if(sb.cash > 0) drawCashPileIso(sb.x, sb.y + 40, sb.cash); });
  }

  // Heliport
  if(hasT('heli')){
    isoBuilding('🚁 HELIPORT', HELI_ROOM.x, HELI_ROOM.y, HELI_ROOM.w, HELI_ROOM.h, '#facc15', '#a16207', '#854d0e', 30, 'left', HELI_ROOM.doorY);
    G.heli.forEach(hl => {
      const hp = wtoi(hl.x, hl.y - 20);
      x.font = '24px serif'; x.textAlign = 'center'; x.fillText('🚁', hp.x, hp.y);
      if(hl.cash > 0) drawCashPileIso(hl.x, hl.y + 42, hl.cash);
    });
  }

  // ===== Východné krídlo =====
  if(hasT('garden')) isoAttraction(GARDEN_ROOM.x, GARDEN_ROOM.y, GARDEN_ROOM.w, GARDEN_ROOM.h, '#064e3b', '🌿 ZÁHRADA', '🌿');
  if(hasT('parking')){
    isoAttraction(PARK_ZONE.x, PARK_ZONE.y, PARK_ZONE.w, PARK_ZONE.h, '#334155', '🅿️ PARKOVISKO', '🚗');
    if(Array.isArray(G.parking)) G.parking.forEach(p => {
      if(p.st === 1){
        const pp = wtoi(p.x, p.y);
        x.font = '18px serif'; x.textAlign = 'center'; x.fillText('🚗', pp.x, pp.y);
      }
      if(p.cash > 0) drawCashPileIso(p.x, p.y + 25, p.cash);
    });
  }
  if(hasT('aquapark')) isoBuilding('🌊 AQUAPARK', AQUA_ROOM.x, AQUA_ROOM.y, AQUA_ROOM.w, AQUA_ROOM.h, '#38bdf8', '#0284c7', '#0369a1', 40, 'left', AQUA_ROOM.doorY);
  if(hasT('massage')) isoBuilding('💆 MASÁŽE', MASSAGE_ROOM.x, MASSAGE_ROOM.y, MASSAGE_ROOM.w, MASSAGE_ROOM.h, '#d97706', '#92400e', '#78350f', 35, 'left', MASSAGE_ROOM.doorY);
  if(hasT('kids')) isoBuilding('🎈 DETSKÝ KLUB', KIDS_ROOM.x, KIDS_ROOM.y, KIDS_ROOM.w, KIDS_ROOM.h, '#10b981', '#065f46', '#022c22', 35, 'left', KIDS_ROOM.doorY);
  if(hasT('bowling')) isoBuilding('🎳 BOWLING', BOWL_ROOM.x, BOWL_ROOM.y, BOWL_ROOM.w, BOWL_ROOM.h, '#4f46e5', '#312e81', '#1e1b4b', 35, 'left', BOWL_ROOM.doorY);
  if(hasT('congress')) isoBuilding('🏛️ KONGRES', CONG_ROOM.x, CONG_ROOM.y, CONG_ROOM.w, CONG_ROOM.h, '#94a3b8', '#475569', '#334155', 40, 'left', CONG_ROOM.doorY);
  if(hasT('boutique')) isoBuilding('🛍️ BUTIK', BOUTIQUE_ROOM.x, BOUTIQUE_ROOM.y, BOUTIQUE_ROOM.w, BOUTIQUE_ROOM.h, '#ec4899', '#9d174d', '#831843', 35, 'left', BOUTIQUE_ROOM.doorY);
  if(hasT('nightclub')) isoBuilding('🪩 NOČNÝ KLUB', CLUB_ROOM.x, CLUB_ROOM.y, CLUB_ROOM.w, CLUB_ROOM.h, '#a21caf', '#701a75', '#4a044e', 40, 'left', CLUB_ROOM.doorY);
  if(hasT('rooftop')) isoBuilding('🍷 STREŠNÁ REŠT.', ROOF_ROOM.x, ROOF_ROOM.y, ROOF_ROOM.w, ROOF_ROOM.h, '#d97706', '#b45309', '#92400e', 40, 'left', ROOF_ROOM.doorY);
  if(hasT('vipwing')) isoBuilding('👑 VIP KRÍDLO', VIPW_ROOM.x, VIPW_ROOM.y, VIPW_ROOM.w, VIPW_ROOM.h, '#c084fc', '#7e22ce', '#581c87', 50, 'left', VIPW_ROOM.doorY);

  // atrakcie východného krídla - hotovosť
  const drawAttractionCash = (arr, oy = 25) => { if(Array.isArray(arr)) arr.forEach(sp => { if(sp.cash > 0) drawCashPileIso(sp.x, sp.y + oy, sp.cash); }); };
  if(hasT('aquapark')) drawAttractionCash(G.aquapark, 20);
  if(hasT('massage')) drawAttractionCash(G.massage, 30);
  if(hasT('kids')) drawAttractionCash(G.kids, 30);
  if(hasT('bowling')) drawAttractionCash(G.bowling, 30);
  if(hasT('congress')) drawAttractionCash(G.congress, 35);
  if(hasT('boutique')) drawAttractionCash(G.boutique, 28);
  if(hasT('nightclub')) drawAttractionCash(G.nightclub, 32);
  if(hasT('rooftop')) drawAttractionCash(G.rooftop, 30);
  if(hasT('vipwing')) drawAttractionCash(G.vipwing, 45);

  // ===== IZBY =====
  const ws = getWorldState(), rl = ws.rl || [1,1,1,1,1,1,1,1];
  for(let r = 0; r < nrooms(); r++){
    const [rx, ry] = ROOMX[r], lvl = rl[r] || 1, rm = G.rooms[r];
    const isVip = (r === 3 || r === 7);
    isoBuilding((isVip ? '👑 VIP IZBA ' : 'IZBA ') + (r + 1) + ' ' + '★'.repeat(lvl),
      rx - ROOM_W / 2, ry - ROOM_H / 2, ROOM_W, ROOM_H,
      isVip ? '#a855f7' : '#0284c7',
      isVip ? '#7e22ce' : '#0369a1',
      isVip ? '#581c87' : '#0c4a6e',
      38, 'bottom', rx);

    if(rm.st === 2){
      const cc = wtoi(rx, ry);
      x.font = '18px serif'; x.textAlign = 'center'; x.fillText('🧹', cc.x, cc.y);
    }else if(rm.st === 1 && rm.t > 0){
      const cc = wtoi(rx, ry);
      x.fillStyle = '#0f172a'; x.fillRect(cc.x - 30, cc.y - 50, 60, 6);
      x.fillStyle = '#4ade80'; x.fillRect(cc.x - 28, cc.y - 49, Math.max(2, 56 * (1 - rm.t / rm.m)), 4);
    }
    if(rm.cash > 0) drawCashPileIso(rx + 60, ry + 46, rm.cash);

    if(lvl < 3){
      const [px, py] = PAD(r), uc = ucost(r), paid = (ws.rp && ws.rp[r]) || 0;
      const cc = wtoi(px, py);
      rr(cc.x - 28, cc.y - 14, 56, 26, 'rgba(168,85,247,0.85)', 8);
      rrStroke(cc.x - 28, cc.y - 14, 56, 26, '#a855f7', 2, 8);
      x.fillStyle = '#fff'; x.font = '900 8.5px "Nunito",sans-serif'; x.textAlign = 'center';
      x.fillText('⬆️ $' + Math.max(0, Math.ceil(uc - paid)), cc.x, cc.y + 2);
    }
  }

  // ===== stavba v procese =====
  if(ws.built < bl().length){
    const b = bl()[ws.built], [bx, by, bw, bh] = buildSpot();
    const rem = Math.max(0, Math.ceil(bcost(b) - (ws.paid || 0)));
    const cc = wtoi(bx, by);
    const pulseA = 0.25 + Math.sin(now * 4.5) * 0.10;
    isoFloor(bx - bw / 2, by - bh / 2, bw, bh, `rgba(250,204,21,${pulseA.toFixed(3)})`);
    drawRoomBadge(cc.x, cc.y - 6, '🏗️ ' + b[0], 'rgba(15,23,42,0.95)', '#fde047', '#facc15');
    drawRoomBadge(cc.x, cc.y + 14, '💵 $' + rem, 'rgba(15,23,42,0.95)', '#86efac', '#22c55e');
  }

  // ===== peniaze na zemi =====
  if(G.desk > 0) drawCashPileIso(655, 855, G.desk);
  if((G.tipsJar || 0) > 0) drawCashPileIso(TIPS_JAR[0], TIPS_JAR[1] + 14, G.tipsJar);

  // ===== kufor (suitcase) =====
  if(G.suitcase && G.suitcase.active){
    const sp = wtoi(G.suitcase.x, G.suitcase.y);
    const sy = sp.y + Math.sin(now * 5) * 4;
    x.font = '22px serif'; x.textAlign = 'center'; x.fillText('🧳', sp.x, sy);
  }

  // ===== odpadky =====
  if(Array.isArray(G.trash)) G.trash.forEach(tr => {
    const tp = wtoi(tr.x, tr.y);
    x.font = '14px serif'; x.textAlign = 'center';
    x.fillText(tr.k === 'can' ? '🥫' : tr.k === 'cup' ? '🥤' : '📦', tp.x, tp.y);
  });

  // ===== autá =====
  if(Array.isArray(G.cars)) G.cars.forEach(c => {
    const cp = wtoi(c.x, c.y);
    x.font = '20px serif'; x.textAlign = 'center'; x.fillText('🚗', cp.x, cp.y);
  });
  if(G.bus && G.bus.active){
    const bp = wtoi(G.bus.x, G.bus.y);
    x.font = '28px serif'; x.textAlign = 'center'; x.fillText('🚌', bp.x, bp.y);
  }

  // ===== krízové udalosti =====
  const evAct = G.dynEv && G.dynEv.active;
  if(evAct && ['blackout', 'water', 'fire', 'medical'].includes(evAct.type)){
    const spot = typeof getEventTargetSpot === 'function' ? getEventTargetSpot(evAct) : [evAct.x, evAct.y];
    if(spot){
      const sp = wtoi(spot[0], spot[1]);
      const pulse = 18 + Math.sin(now * 8) * 5;
      x.strokeStyle = evAct.type === 'water' ? '#38bdf8' : '#ef4444';
      x.lineWidth = 3;
      x.beginPath(); x.arc(sp.x, sp.y, pulse, 0, Math.PI * 2); x.stroke();
      const badgeTxt = evAct.type === 'blackout' ? '⚡ OPRAVIŤ' : evAct.type === 'water' ? '🚰 VODA!' : evAct.type === 'fire' ? '🔥 POŽIAR!' : '🩺 POMOC!';
      drawRoomBadge(sp.x, sp.y - 32, badgeTxt, '#991b1b', '#fef08a', '#facc15');
      if((evAct.prog || 0) > 0){
        rr(sp.x - 24, sp.y - 21, 48, 7, '#0f172a', 3);
        rr(sp.x - 22, sp.y - 19, Math.max(4, 44 * cl(evAct.prog, 0, 1)), 3, '#22c55e', 2);
      }
    }
  }

  // ============ POSTAVY a NPC - Y SORT ============
  const ents = [];

  // Hostia
  G.gs.forEach(g => {
    const vg = V('g' + g.id, g);
    ents.push({ y: vg.x + vg.y, fn: () => {
      const sp = wtoi(vg.x, vg.y);
      const activeSit = !['sleep','eat','wc','cinema','skybar','heli','massage','kids','bowling','congress','boutique','nightclub','rooftop','vipwing'].includes(g.mode) && !g.medLock;
      const def = (typeof GUEST_TYPES !== 'undefined' && g.prof && GUEST_TYPES[g.prof.t]) ? GUEST_TYPES[g.prof.t] : null;
      const gCol = g.celeb ? '#facc15' : g.vip ? '#9333ea' : g.bus ? '#0284c7' : def ? def.color : (g.rich ? '#eab308' : '#64748b');
      const gHat = (g.celeb || g.vip) ? 'vip' : (def ? def.hat : '');
      const gLbl = g.medLock ? '🩺' : g.celeb ? '🌟' : g.vip ? '👑' : (def ? (def.icon + (g.prof && g.prof.ret ? '🔄' : '')) : '');
      drawPersonIso(sp.x, sp.y, gCol, vg.w || 0, activeSit, gLbl, '#fed7aa', '#1e293b', gHat);
      if(g.wantIcon && g.mode !== 'leave') drawWishBubbleIso(sp.x, sp.y, g.wantIcon);

      if(g.mode === 'q' && !g.vip && g.wt > 6 && typeof getGuestPatienceLimit === 'function'){
        const lim = getGuestPatienceLimit(g);
        const ratio = cl(1 - (g.wt / Math.max(1, lim)), 0, 1);
        const colBar = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
        rr(sp.x - 12, sp.y - 62, 24, 4, 'rgba(15,23,42,0.85)', 2);
        rr(sp.x - 11, sp.y - 61, Math.max(2, 22 * ratio), 2, colBar, 1);
      }
    }});
  });

  // NPC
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
    sec: { col: '#1e293b', hat: 'sec', lbl: 'SBS' }
  };
  G.npc.forEach(n => {
    const vn = V('n' + n.k + (n.i || 0), n);
    ents.push({ y: vn.x + vn.y, fn: () => {
      const sp = wtoi(vn.x, vn.y);
      const nm = NPC_META[n.k] || NPC_META.sec;
      const meta = (typeof getStaffMeta === 'function') ? getStaffMeta(n.k, n.i || 0) : null;
      const lbl = meta && meta.rest ? '💤' : (nm.lbl + (meta && meta.lvl > 1 ? ` ★${meta.lvl}` : ''));
      drawPersonIso(sp.x, sp.y, nm.col, vn.w || 0, !(meta && meta.rest), lbl, '#fcd34d', '#0f172a', nm.hat, { st: n.carry, towels: n.towels, trash: n.trash, bagRoom: n.bagRoom });
    }});
  });

  // Zlodej
  if(G.th){
    const vt = V('th', G.th);
    ents.push({ y: vt.x + vt.y, fn: () => {
      const sp = wtoi(vt.x, vt.y);
      drawPersonIso(sp.x, sp.y, '#18181b', vt.w || 0, true, '🚨', '#fed7aa', '#09090b', 'thief');
    }});
  }

  // Hráči
  G.p.forEach((p, idx) => {
    if(idx === 1 && (!net || !connected())) return;
    const vp = V('p' + idx, p);
    ents.push({ y: vp.x + vp.y, fn: () => {
      const sp = wtoi(vp.x, vp.y);
      const out = getOutfit(idx);
      const roleTag = (net && connected() && G.S && Array.isArray(G.S.coopRoles))
        ? (G.S.coopRoles[idx] === 'front' ? ' 🛎️' : G.S.coopRoles[idx] === 'service' ? ' 🧹' : '') : '';
      drawPersonIso(sp.x, sp.y, out.color, vp.ph || 0, vp.mv, PLAYER_META[idx].name + roleTag, '#fcd34d', '#1e293b', out.hat, { st: p.st, towels: p.towels, food: p.food, trash: p.trash, bagRoom: p.bagRoom });
      if(p.pr > 0){
        x.strokeStyle = '#fde047'; x.lineWidth = 4;
        x.beginPath(); x.arc(sp.x, sp.y - 55, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.pr)); x.stroke();
      }
    }});
  });

  // Y sort
  ents.sort((a, b) => a.y - b.y);
  for(let i = 0; i < ents.length; i++) ents[i].fn();

  // ===== EFEKTY =====
  // peniaze lietajúce
  G.bl.forEach(b => {
    if(b.t < 0) return;
    const k = cl(b.t / b.d, 0, 1), tp = V('p' + b.p, G.p[b.p]);
    const bp = wtoi(b.x, b.y);
    const tpp = wtoi(tp.x, tp.y);
    const bx = bp.x + (tpp.x - bp.x) * k;
    const by = bp.y + (tpp.y - bp.y - 16) * k - Math.sin(k * Math.PI) * 28;
    rr(bx - 8, by - 4, 16, 8, '#4ade80', 2);
  });
  G.it.forEach(it => {
    const k = cl(it.t / .45, 0, 1);
    const ip = wtoi(it.x, it.y);
    const tp = wtoi(it.tx, it.ty);
    const ix = ip.x + (tp.x - ip.x) * k;
    const iy = ip.y + (tp.y - ip.y) * k - Math.sin(k * Math.PI) * 24;
    x.font = '14px serif'; x.textAlign = 'center'; x.fillText(it.kind === 'recycle' ? '♻️' : '✨', ix, iy);
  });
  G.fx.forEach(f => {
    const fp = wtoi(f.x, f.y);
    drawFloatText(x, { ...f, x: fp.x, y: fp.y });
  });

  // častice (v screen priestore, kreslíme po transformácii)
  x.restore(); // koniec izo transformácie

  for(let i = parts.length - 1; i >= 0; i--){
    const pt = parts[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 220 * dt; pt.t -= dt;
    if(pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
    if(pt.t <= 0){ parts.splice(i, 1); continue; }
    drawParticle(x, pt);
  }
  x.globalAlpha = 1;

  // PINY na mape (screen)
  mapPins.forEach(pn => {
    const pp = wtoi(pn.x, pn.y);
    const camIso2 = wtoi(camX, camY);
    const sx = (pp.x - camIso2.x) * camZoom + W / 2;
    const sy = (pp.y - camIso2.y) * camZoom + H / 2;
    const pulse = 14 + Math.sin(pn.t * 10) * 5;
    x.strokeStyle = pn.pid === 0 ? '#38bdf8' : '#f472b6'; x.lineWidth = 3;
    x.beginPath(); x.arc(sx, sy, pulse, 0, Math.PI * 2); x.stroke();
    x.font = '20px serif'; x.textAlign = 'center'; x.fillText('📍', sx, sy - 8);
  });

  // Chat bubliny (screen)
  chatBubbles.forEach(b => {
    const tp = V('p' + b.pid, G.p[b.pid]);
    if(!tp) return;
    const tpp = wtoi(tp.x, tp.y);
    const camIso2 = wtoi(camX, camY);
    const sx = (tpp.x - camIso2.x) * camZoom + W / 2;
    const sy = (tpp.y - camIso2.y) * camZoom + H / 2 - 60;
    drawRoomBadge(sx, sy, b.text, 'rgba(15,23,42,0.95)', '#fff', '#38bdf8');
  });

  // ===== DEŇ / NOC =====
  const nightLv = getNightLevel(now), dayTint = getDayTint(nightLv);
  if(dayTint && nightLv > 0.05){
    x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = dayTint; x.fillRect(0, 0, W, H); x.restore();
  }

  // ===== blackout overlay =====
  if(evAct && evAct.type === 'blackout'){
    x.fillStyle = 'rgba(2,6,23,0.30)';
    x.fillRect(0, 0, W, H);
  }else if(G.dynEv && G.dynEv.weather > 0){
    x.strokeStyle = 'rgba(186,230,253,0.32)';
    x.lineWidth = 1.5;
    for(let r = 0; r < 16; r++){
      const rx = ((r * 97 + now * 280) % (W + 80)) - 40;
      const ry = ((r * 131 + now * 520) % (H + 80)) - 40;
      x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 10, ry + 22); x.stroke();
    }
  }

  // ===== edge arrows =====
  drawEdgeArrows(now);

  // ===== joystick =====
  if(joy && !inMenu() && !isModalOpen()){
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

  // HUD text
  const mStr = '💵 $' + Math.floor(S.money);
  if(mStr !== lastHudMoney){ lastHudMoney = mStr; $('hudMoney').textContent = mStr; }
  const rStr = '⭐ ' + S.rate.toFixed(1);
  if(rStr !== lastHudRate){ lastHudRate = rStr; $('hudRate').textContent = rStr; }
  const wStr = getWorld().icon;
  if(wStr !== lastHudWorld){ lastHudWorld = wStr; $('hudWorld').textContent = wStr; }
  updateQuestUI();
}

/* ============================================================
   POMOCNÉ KRESLIACE FUNKCIE (IZO)
   ============================================================ */

function drawPersonIso(px, py, shirtColor, walkPhase, moving, label, skinColor = '#fcd34d', pantsColor = '#1e293b', hatType = '', carry = {}){
  // px, py sú už izo screen súradnice
  const OL = '#0f172a';
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3.5 : 0;
  const swing = moving ? Math.sin(walkPhase) * 4.5 : 0;

  const hs = String(shirtColor) + String(skinColor);
  let hh = 0; for(let i = 0; i < hs.length; i++) hh = (hh * 31 + hs.charCodeAt(i)) >>> 0;
  const hairCols = ['#3b2314', '#1f1a17', '#c98a2b', '#8a4b1f', '#d9631e', '#6b2d1a'];
  const hairCol = hairCols[hh % hairCols.length];

  // Tieň
  x.fillStyle = 'rgba(30,20,60,0.30)'; x.beginPath(); x.ellipse(px, py + 14, 14, 5.5, 0, 0, Math.PI * 2); x.fill();

  // Nohy
  const l1 = py + 3 - swing * .45, l2 = py + 3 + swing * .45;
  rr(px - 7, l1, 6, 9, pantsColor, 2.5); rr(px + 1, l2, 6, 9, pantsColor, 2.5);
  rrStroke(px - 7, l1, 6, 9, OL, 1.9, 2.5); rrStroke(px + 1, l2, 6, 9, OL, 1.9, 2.5);
  rr(px - 8, l1 + 7, 8, 4.5, '#6b3a1d', 2); rr(px, l2 + 7, 8, 4.5, '#6b3a1d', 2);
  rrStroke(px - 8, l1 + 7, 8, 4.5, OL, 1.6, 2); rrStroke(px, l2 + 7, 8, 4.5, OL, 1.6, 2);

  const by = py - bob;

  // Ruky
  rr(px - 14, by - 11 + swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px - 14, by - 11 + swing * .35, 5, 10.5, OL, 1.8, 2.5);
  rr(px + 9, by - 11 - swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px + 9, by - 11 - swing * .35, 5, 10.5, OL, 1.8, 2.5);
  rr(px - 14, by - 11 + swing * .35, 5, 4.5, shirtColor, 2.5);
  rr(px + 9, by - 11 - swing * .35, 5, 4.5, shirtColor, 2.5);

  // Telo
  rr(px - 10, by - 13, 20, 16, shirtColor, 7);
  x.fillStyle = 'rgba(255,255,255,0.28)'; rrPath(px - 8, by - 12, 8, 13, 4); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.12)'; rrPath(px - 9, by - 1.5, 18, 4, 3); x.fill();
  rrStroke(px - 10, by - 13, 20, 16, OL, 2.2, 7);

  if(hatType === 'tie'){
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - 4.5, by - 13); x.lineTo(px + 4.5, by - 13); x.lineTo(px, by - 6.5); x.closePath(); x.fill();
    x.fillStyle = '#ef4444'; x.strokeStyle = OL; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px - 1.6, by - 12); x.lineTo(px + 1.6, by - 12); x.lineTo(px + 2.2, by - 4); x.lineTo(px, by - 2.5); x.lineTo(px - 2.2, by - 4); x.closePath(); x.fill(); x.stroke();
  }

  // Hlava
  const hx = px, hy = by - 23, hr = 11.5;
  x.fillStyle = skinColor; x.strokeStyle = OL; x.lineWidth = 2.2;
  x.beginPath(); x.arc(hx, hy, hr, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = skinColor;
  x.beginPath(); x.arc(hx - hr + 0.5, hy + 1.5, 2.6, 0, Math.PI * 2); x.fill(); x.stroke();
  x.beginPath(); x.arc(hx + hr - 0.5, hy + 1.5, 2.6, 0, Math.PI * 2); x.fill(); x.stroke();

  // Vlasy
  x.save(); x.beginPath(); x.arc(hx, hy, hr + 0.4, 0, Math.PI * 2); x.clip();
  x.fillStyle = hairCol; x.beginPath();
  x.moveTo(hx - hr - 2, hy - 1); x.quadraticCurveTo(hx - 6, hy - 6.5, hx + 1, hy - 5); x.quadraticCurveTo(hx + 7, hy - 7, hx + hr + 2, hy - 1);
  x.lineTo(hx + hr + 2, hy - hr - 3); x.lineTo(hx - hr - 2, hy - hr - 3); x.closePath(); x.fill();
  x.restore();

  // Oči
  [-4.2, 4.2].forEach(ox => {
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(hx + ox, hy + 1.2, 2.7, 3.2, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = OL; x.beginPath(); x.arc(hx + ox + 0.3, hy + 1.7, 1.7, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(hx + ox + 0.9, hy + 0.9, 0.7, 0, Math.PI * 2); x.fill();
  });

  // Úsmev
  x.strokeStyle = '#7c2d12'; x.lineWidth = 1.4; x.lineCap = 'round';
  x.beginPath(); x.arc(hx, hy + 5.2, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  x.lineCap = 'butt';

  // Čiapky
  const hb = by - 3;
  if(hatType === 'chef'){
    x.fillStyle = '#fff'; x.strokeStyle = OL; x.lineWidth = 1.9;
    x.beginPath(); x.arc(px - 6, hb - 37, 5.5, 0, Math.PI * 2); x.arc(px, hb - 40, 6.5, 0, Math.PI * 2); x.arc(px + 6, hb - 37, 5.5, 0, Math.PI * 2); x.fill(); x.stroke();
    rr(px - 8.5, hb - 35, 17, 8, '#fff', 3); rrStroke(px - 8.5, hb - 35, 17, 8, OL, 1.9, 3);
  }else if(hatType === 'cap'){
    rr(px - 9, hb - 34, 18, 7, '#dc2626', 4); rrStroke(px - 9, hb - 34, 18, 7, OL, 1.8, 4);
  }else if(hatType === 'beanie'){
    rr(px - 9.5, hb - 35, 19, 8, '#f59e0b', 5); rrStroke(px - 9.5, hb - 35, 19, 8, OL, 1.8, 5);
  }else if(hatType === 'crown' || hatType === 'vip'){
    x.fillStyle = '#ffd23f'; x.strokeStyle = OL; x.lineWidth = 1.8;
    x.beginPath(); x.moveTo(px - 8, hb - 31); x.lineTo(px - 6.5, hb - 40); x.lineTo(px - 2.5, hb - 35); x.lineTo(px, hb - 42); x.lineTo(px + 2.5, hb - 35); x.lineTo(px + 6.5, hb - 40); x.lineTo(px + 8, hb - 31); x.closePath(); x.fill(); x.stroke();
  }else if(hatType === 'maid'){
    rr(px - 8, hb - 35, 16, 5, '#fff', 2.5); rrStroke(px - 8, hb - 35, 16, 5, OL, 1.6, 2.5);
  }else if(hatType === 'thief'){
    rr(px - 11, by - 27, 22, 6, '#0f172a', 3);
    x.fillStyle = '#fff'; [-4.2, 4.2].forEach(ox => { x.beginPath(); x.ellipse(hx + ox, by - 24, 2.4, 1.4, 0, 0, Math.PI * 2); x.fill(); });
  }else if(hatType === 'bellboy'){
    rr(px - 8, hb - 35, 16, 8, '#dc2626', 3); rrStroke(px - 8, hb - 35, 16, 8, OL, 1.9, 3);
  }else if(hatType === 'sec'){
    x.fillStyle = '#fde047'; x.strokeStyle = OL; x.lineWidth = 1.1; x.beginPath(); x.arc(px + 4.5, by - 8, 2.6, 0, Math.PI * 2); x.fill(); x.stroke();
  }

  // Náklad
  let stackY = by - 38;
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

  // Menovka
  if(label){
    x.font = '800 9.5px "Nunito",sans-serif'; x.textAlign = 'center';
    x.lineJoin = 'round'; x.lineWidth = 3.2; x.strokeStyle = 'rgba(15,23,42,0.85)'; x.strokeText(label, px, stackY - 4);
    x.fillStyle = '#fff'; x.fillText(label, px, stackY - 4);
  }
}

function drawCashPileIso(wx, wy, amt){
  if(amt <= 0) return;
  const p = wtoi(wx, wy);
  const count = Math.min(5, 1 + Math.floor(amt / 45));
  const bob = Math.sin(nowt() / 260 + wx) * 1.2;
  for(let i = 0; i < count; i++){
    const oy = p.y - i * 3.5;
    rr(p.x - 11, oy - 5, 22, 10, '#1c7a12', 2);
    rr(p.x - 9, oy - 4, 18, 8, '#58d36e', 2);
    x.fillStyle = '#ffe14d'; x.font = '900 7px "Nunito",sans-serif'; x.textAlign = 'center';
    x.fillText('$', p.x, oy + 2);
  }
  if(amt >= 90) drawCoin(x, p.x + 11, p.y - count * 3.5 - 6 + bob, 5.5);
  rr(p.x - 20, p.y - count * 3.5 - 21 + bob, 40, 14, 'rgba(15,23,42,0.92)', 7);
  rrStroke(p.x - 20, p.y - count * 3.5 - 21 + bob, 40, 14, '#ffd23f', 1.4, 7);
  x.fillStyle = '#ffe14d'; x.font = '900 9.5px "Nunito",sans-serif'; x.textAlign = 'center';
  x.fillText('$' + Math.floor(amt), p.x, p.y - count * 3.5 - 11 + bob);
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

function drawWishBubbleIso(px, py, icon){
  if(!icon) return;
  const bob = Math.sin(nowt() / 250) * 2;
  const bx = px, by = py - 70 + bob;

  x.fillStyle = 'rgba(255, 255, 255, 0.95)';
  x.strokeStyle = '#1e293b';
  x.lineWidth = 2;
  x.beginPath();
  x.roundRect(bx - 16, by - 16, 32, 32, 10);
  x.fill();
  x.stroke();

  x.beginPath();
  x.moveTo(bx - 4, by + 16);
  x.lineTo(bx, by + 22);
  x.lineTo(bx + 4, by + 16);
  x.fillStyle = 'rgba(255, 255, 255, 0.95)';
  x.fill();

  x.font = '16px serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(icon, bx, by + 2);
  x.textBaseline = 'alphabetic';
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
  if(hasT('bowling')) checkSpots(G.bowling);
  if(hasT('congress')) checkSpots(G.congress);
  if(hasT('boutique')) checkSpots(G.boutique);
  if(hasT('nightclub')) checkSpots(G.nightclub);
  if(hasT('rooftop')) checkSpots(G.rooftop);
  if(hasT('vipwing')) checkSpots(G.vipwing);
  if(hasT('parking')) checkSpots(G.parking);

  if(bestSpot) targets.push({ x: bestSpot[0], y: bestSpot[1], icon: '💵', col: '#22c55e', lbl: '$' + Math.floor(bestCash) });

  const camIso = wtoi(camX, camY);

  let shown = 0;
  for(let i = 0; i < targets.length && shown < 3; i++){
    const tg = targets[i];
    const tiso = wtoi(tg.x, tg.y);
    const sx = (tiso.x - camIso.x) * camZoom + W / 2;
    const sy = (tiso.y - camIso.y) * camZoom + H / 2;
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

function cKitchenDraw(){
  const stk = G && G.kitchen ? G.kitchen.stock : 4;
  const maxK = (G && G.S && G.S.staff && G.S.staff.chf > 0) ? 10 : 6;
  const cc = wtoi(960, 694);
  drawRoomBadge(cc.x, cc.y, `🍸 KUCHYŇA: ${stk}/${maxK}`, 'rgba(15,23,42,0.94)', '#fde047', '#f59e0b');
}