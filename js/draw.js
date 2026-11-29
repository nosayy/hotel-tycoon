'use strict';

/* ============================================================
   2.5D DOLLHOUSE ISOMETRIC RENDERER — draw.js (Complete Edition)
   ============================================================ */

const LAMP_SPOTS = [
  [280,415],[580,415],[880,415],[1125,415],
  [280,640],[580,640],[880,640],[1125,640],
  [450,955],[710,955],[1445,415],[1445,640],[1850,415],[1850,640]
];
const DAY_CYCLE_SEC = 300;
const CONFETTI_COLS = ['#ff4d6d', '#ffd23f', '#4ade80', '#38bdf8', '#c084fc', '#ff9f43'];
let glowSprite = null;

function getNightLevel(now){
  const ph = (now % DAY_CYCLE_SEC) / DAY_CYCLE_SEC;
  const d = 0.5 + 0.5 * Math.cos(ph * Math.PI * 2);
  return Math.max(0, Math.min(1, (0.5 - d) / 0.4));
}
function mixRgb(a, b, t){
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}
function getDayTint(n){
  if(n <= 0.01) return null;
  const white = [255, 255, 255], dusk = [255, 206, 165], night = [135, 152, 224];
  const c = n < 0.5 ? mixRgb(white, dusk, n / 0.5) : mixRgb(dusk, night, (n - 0.5) / 0.5);
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
}
function getGlowSprite(){
  if(glowSprite) return glowSprite;
  glowSprite = document.createElement('canvas');
  glowSprite.width = glowSprite.height = 128;
  const g = glowSprite.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,236,150,0.95)');
  gr.addColorStop(0.35, 'rgba(255,205,90,0.38)');
  gr.addColorStop(1, 'rgba(255,190,70,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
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
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.32, cy - r * 0.34, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
}
function drawParticle(ctx, pt){
  const a = Math.min(1, pt.t * 2), sz = pt.size;
  ctx.globalAlpha = a;
  if(pt.kind === 'star'){
    ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.2;
    drawStarShape(ctx, pt.x, pt.y, sz * 0.95, pt.rot || 0); ctx.fill(); ctx.stroke();
  }else if(pt.kind === 'confetti'){
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot || 0);
    ctx.fillStyle = CONFETTI_COLS[Math.abs(Math.floor((pt.rot || 0) * 7.3)) % 6];
    ctx.fillRect(-sz * 0.6, -sz * 0.3, sz * 1.2, sz * 0.6); ctx.restore();
  }else if(pt.kind === 'cash'){
    drawCoin(ctx, pt.x, pt.y, sz * 0.7);
  }else if(pt.kind === 'recycle'){
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot || 0); ctx.fillStyle = pt.c;
    ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.8, sz * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }else if(pt.kind === 'steam'){
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(pt.x, pt.y, sz * (0.9 + (1 - Math.min(1, pt.t)) * 1.3), 0, Math.PI * 2); ctx.fill();
  }else if(pt.kind === 'water' || pt.kind === 'bubble'){
    ctx.fillStyle = pt.kind === 'water' ? '#38bdf8' : 'rgba(186,230,253,0.85)';
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, sz * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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
  ctx.font = '800 15px "Nunito",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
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
  rrC(ctx, bx, by, bw, bh, topCol, r);
  if(outline) rrStrokeC(ctx, bx, by, bw, bh + depth, outline, 2.0, r);
}

const rrPath = (a, b, w, h, r = 6) => rrPathC(x, a, b, w, h, r);
const rr = (a, b, w, h, c, r = 6) => rrC(x, a, b, w, h, c, r);
const rrStroke = (a, b, w, h, stroke = '#1e293b', lw = 2, r = 6) => rrStrokeC(x, a, b, w, h, stroke, lw, r);
const box25D = (bx, by, bw, bh, topCol, frontCol, depth = 8, r = 7, outline = '#1e293b') => box25DC(x, bx, by, bw, bh, topCol, frontCol, depth, r, outline);

/* ============================================================
   2.5D DOLLHOUSE GEOMETRY HELPERS (BEZ ZATVORENÝCH STRIECH)
   ============================================================ */
function isoPoly(ctx, pts, fill, stroke, lw = 1.5){
  if(!pts || pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for(let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if(fill){ ctx.fillStyle = fill; ctx.fill(); }
  if(stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function isoFloorC(ctx, sx, sy, wW, wH, fill, stroke = 'rgba(15,23,42,0.14)', lw = 1.2){
  const p1 = wtoi(sx, sy);
  const p2 = wtoi(sx + wW, sy);
  const p3 = wtoi(sx + wW, sy + wH);
  const p4 = wtoi(sx, sy + wH);
  isoPoly(ctx, [p1, p2, p3, p4], fill, stroke, lw);
}
const isoFloor = (sx, sy, wW, wH, fill, stroke = 'rgba(15,23,42,0.14)', lw = 1.2) => isoFloorC(x, sx, sy, wW, wH, fill, stroke, lw);

/* Kváder s 3D tieňovaním pre nábytok (postele, pulty, stoly, stroje) */
function isoFurniture(sx, sy, wW, wH, h, topCol, leftCol, rightCol, outline = 'rgba(15,23,42,0.55)'){
  const p1 = wtoi(sx, sy);
  const p2 = wtoi(sx + wW, sy);
  const p3 = wtoi(sx + wW, sy + wH);
  const p4 = wtoi(sx, sy + wH);

  // Jemný kontaktný tieň na podlahe
  isoPoly(x, [
    { x: p1.x, y: p1.y + 3 },
    { x: p2.x + 3, y: p2.y + 3 },
    { x: p3.x + 3, y: p3.y + 5 },
    { x: p4.x, y: p4.y + 5 }
  ], 'rgba(15,23,42,0.18)', null, 0);

  // Predná-ľavá stena (p4 - p3)
  isoPoly(x, [
    p4, p3,
    { x: p3.x, y: p3.y - h },
    { x: p4.x, y: p4.y - h }
  ], leftCol, outline, 1.1);

  // Predná-pravá stena (p3 - p2)
  isoPoly(x, [
    p3, p2,
    { x: p2.x, y: p2.y - h },
    { x: p3.x, y: p3.y - h }
  ], rightCol, outline, 1.1);

  // Vrchná plocha
  isoPoly(x, [
    { x: p1.x, y: p1.y - h },
    { x: p2.x, y: p2.y - h },
    { x: p3.x, y: p3.y - h },
    { x: p4.x, y: p4.y - h }
  ], topCol, outline, 1.2);
}

/* Otvorená miestnosť v Dollhouse štýle: podlaha + 2 zadné steny (sever + západ) + nízky obrubník */
function isoDollhouseRoom(label, sx, sy, wW, wH, floorCol, wallLeftCol, wallRightCol, trimCol, wallH = 34, opts = {}){
  const p1 = wtoi(sx, sy);             // horný roh (zadný)
  const p2 = wtoi(sx + wW, sy);        // pravý roh
  const p3 = wtoi(sx + wW, sy + wH);   // spodný roh (predný)
  const p4 = wtoi(sx, sy + wH);        // ľavý roh

  // 1. Podlaha miestnosti
  isoPoly(x, [p1, p2, p3, p4], floorCol, 'rgba(15,23,42,0.18)', 1.2);

  // Voliteľná textúra dosiek/dlažby v miestnosti
  if(opts.wood){
    x.strokeStyle = 'rgba(120, 65, 20, 0.14)';
    x.lineWidth = 1;
    for(let gy = sy + 24; gy < sy + wH; gy += 24){
      const a = wtoi(sx, gy), b = wtoi(sx + wW, gy);
      x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke();
    }
  }

  // 2. Zadná ľavá stena (p4 -> p1)
  isoPoly(x, [
    p4, p1,
    { x: p1.x, y: p1.y - wallH },
    { x: p4.x, y: p4.y - wallH }
  ], wallLeftCol, 'rgba(15,23,42,0.45)', 1.3);

  // Soklová lišta na ľavej stene
  isoPoly(x, [
    p4, p1,
    { x: p1.x, y: p1.y - 5 },
    { x: p4.x, y: p4.y - 5 }
  ], trimCol, null, 0);

  // 3. Zadná pravá stena (p1 -> p2)
  isoPoly(x, [
    p1, p2,
    { x: p2.x, y: p2.y - wallH },
    { x: p1.x, y: p1.y - wallH }
  ], wallRightCol, 'rgba(15,23,42,0.45)', 1.3);

  // Soklová lišta na pravej stene
  isoPoly(x, [
    p1, p2,
    { x: p2.x, y: p2.y - 5 },
    { x: p1.x, y: p1.y - 5 }
  ], trimCol, null, 0);

  // Okno alebo obraz na zadnej stene pre realistický vzhľad
  if(opts.window && wW >= 160){
    const wa = wtoi(sx + wW * 0.28, sy);
    const wb = wtoi(sx + wW * 0.56, sy);
    isoPoly(x, [
      { x: wa.x, y: wa.y - 11 },
      { x: wb.x, y: wb.y - 11 },
      { x: wb.x, y: wb.y - wallH + 6 },
      { x: wa.x, y: wa.y - wallH + 6 }
    ], '#bae6fd', '#fef08a', 1.6);
  }

  // 4. Nízky predný prah (6 px) namiesto vysokej steny, aby bolo vidieť dnu
  const curbH = 5;
  isoPoly(x, [
    p4, p3,
    { x: p3.x, y: p3.y - curbH },
    { x: p4.x, y: p4.y - curbH }
  ], trimCol, 'rgba(15,23,42,0.35)', 1);

  isoPoly(x, [
    p3, p2,
    { x: p2.x, y: p2.y - curbH },
    { x: p3.x, y: p3.y - curbH }
  ], trimCol, 'rgba(15,23,42,0.35)', 1);

  // 5. Elegantný štítok miestnosti nad zadným rohom (nezakrýva interiér!)
  if(label){
    drawRoomBadge(p1.x, p1.y - wallH - 6, label, 'rgba(15,23,42,0.88)', '#fff', trimCol);
  }
}

/* Detailná izometrická posteľ */
function drawIsoBed(wx, wy, isVip){
  // Koberec pod posteľou
  isoFloor(wx - 46, wy - 36, 92, 76, isVip ? 'rgba(168,85,247,0.28)' : 'rgba(14,165,233,0.24)', isVip ? '#c084fc' : '#38bdf8', 1.2);
  // Rám postele
  isoFurniture(wx - 34, wy - 26, 68, 52, 9, '#92400e', '#78350f', '#451a03');
  // Matrac + prikrývka
  isoFurniture(wx - 31, wy - 23, 62, 46, 12, isVip ? '#a855f7' : '#38bdf8', isVip ? '#7e22ce' : '#0284c7', isVip ? '#6b21a8' : '#0369a1');
  // Prehoz cez nohy
  isoFurniture(wx + 4, wy - 23, 27, 46, 13, isVip ? '#fde047' : '#f8fafc', isVip ? '#eab308' : '#cbd5e1', isVip ? '#ca8a04' : '#94a3b8');
  // Vankúše
  isoFurniture(wx - 28, wy - 19, 14, 17, 15, '#ffffff', '#e2e8f0', '#cbd5e1');
  isoFurniture(wx - 28, wy + 2, 14, 17, 15, '#ffffff', '#e2e8f0', '#cbd5e1');
  // Nočný stolík s lampičkou
  isoFurniture(wx - 32, wy - 44, 16, 14, 11, '#b45309', '#92400e', '#78350f');
  const lp = wtoi(wx - 24, wy - 37);
  x.fillStyle = '#fef08a';
  x.beginPath(); x.arc(lp.x, lp.y - 14, 4, 0, Math.PI * 2); x.fill();
}

/* Izometrický jedálenský stôl so stoličkami */
function drawIsoTableSet(tbl){
  // Stoličky
  isoFurniture(tbl.x - 24, tbl.y - 6, 10, 12, 8, '#b45309', '#78350f', '#451a03');
  isoFurniture(tbl.x + 14, tbl.y - 6, 10, 12, 8, '#b45309', '#78350f', '#451a03');
  // Stôl
  isoFurniture(tbl.x - 14, tbl.y - 12, 28, 24, 12, '#fffbeb', '#fde68a', '#f59e0b');
  const cc = wtoi(tbl.x, tbl.y);
  if(tbl.dish){
    x.font = '14px serif'; x.textAlign = 'center';
    x.fillText('🍽️', cc.x, cc.y - 12);
  }else if(tbl.dirty){
    x.font = '13px serif'; x.textAlign = 'center';
    x.fillText('🧽', cc.x, cc.y - 12);
  }
}

/* Izometrická palma / listnatý strom */
function isoTreeC(c, tx, ty, wId){
  const p = wtoi(tx, ty);
  c.fillStyle = 'rgba(15,23,42,0.22)';
  c.beginPath(); c.ellipse(p.x + 3, p.y + 4, 20, 8, 0, 0, Math.PI * 2); c.fill();

  if(wId === 1 || wId === 5){
    // Palma
    c.strokeStyle = '#78350f'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x + 5, p.y - 24, p.x + 2, p.y - 44); c.stroke();
    c.lineCap = 'butt';
    const leaves = [[-18, -40], [18, -40], [-14, -52], [14, -52], [0, -56]];
    leaves.forEach(([lx, ly]) => {
      c.fillStyle = '#16a34a';
      c.beginPath(); c.ellipse(p.x + 2 + lx * 0.6, p.y + ly, 12, 4.5, lx * 0.04, 0, Math.PI * 2); c.fill();
    });
  }else{
    // Listnatý strom
    c.fillStyle = '#78350f'; c.fillRect(p.x - 3, p.y - 28, 6, 28);
    const dark = wId === 2 ? '#1e6b5c' : wId === 3 ? '#6d28d9' : '#15803d';
    const mid  = wId === 2 ? '#349985' : wId === 3 ? '#8b5cf6' : '#22c55e';
    const top  = wId === 2 ? '#a7f3d0' : wId === 3 ? '#c4b5fd' : '#86efac';
    c.fillStyle = dark; c.beginPath(); c.arc(p.x - 9, p.y - 36, 14, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(p.x + 9, p.y - 36, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = mid; c.beginPath(); c.arc(p.x, p.y - 46, 16, 0, Math.PI * 2); c.fill();
    c.fillStyle = top; c.beginPath(); c.ellipse(p.x - 4, p.y - 50, 7, 4, -0.4, 0, Math.PI * 2); c.fill();
  }
}

function isoBushC(c, bx, by, wId){
  const p = wtoi(bx, by);
  c.fillStyle = 'rgba(15,23,42,0.16)';
  c.beginPath(); c.ellipse(p.x + 2, p.y + 3, 12, 4.5, 0, 0, Math.PI * 2); c.fill();
  const c1 = wId === 2 ? '#475569' : wId === 3 ? '#6d28d9' : '#15803d';
  const c2 = wId === 2 ? '#94a3b8' : wId === 3 ? '#a78bfa' : '#4ade80';
  c.fillStyle = c1; c.beginPath(); c.arc(p.x - 5, p.y - 2, 7, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(p.x + 5, p.y - 2, 7, 0, Math.PI * 2); c.fill();
  c.fillStyle = c2; c.beginPath(); c.arc(p.x, p.y - 6, 7.5, 0, Math.PI * 2); c.fill();
}

/* ============================================================
   STATICKÉ POZADIE (ČISTÝ TRÁVNIK, CESTA, PODLAHA HOTELA)
   ============================================================ */
function rebuildStaticBg(){
  if(!bgCanvas){
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.round((WORLD_W + WORLD_H) * ISO_SX) + 260;
    bgCanvas.height = Math.round((WORLD_W + WORLD_H) * ISO_SY) + 460;
    bgCtx = bgCanvas.getContext('2d', { alpha: false });
  }
  const c = bgCtx;
  const wId = curWorldId();
  const extThemes = [
    { sky: '#bae6fd', grass: '#65c454', grassEdge: '#3f9132', road: '#475569', curb: '#cbd5e1', carpet: '#b91c1c', carpetTrim: '#fde047' },
    { sky: '#bae6fd', grass: '#fde68a', grassEdge: '#eab308', road: '#0284c7', curb: '#fef08a', carpet: '#0ea5e9', carpetTrim: '#fef08a' },
    { sky: '#e0f2fe', grass: '#e2e8f0', grassEdge: '#94a3b8', road: '#475569', curb: '#cbd5e1', carpet: '#1d4ed8', carpetTrim: '#bae6fd' },
    { sky: '#ddd6fe', grass: '#34a868', grassEdge: '#166534', road: '#4c1d95', curb: '#fde047', carpet: '#7e22ce', carpetTrim: '#fde047' },
    { sky: '#0f172a', grass: '#0ea5e9', grassEdge: '#0369a1', road: '#1e293b', curb: '#38bdf8', carpet: '#0891b2', carpetTrim: '#38bdf8' },
    { sky: '#fef3c7', grass: '#eab308', grassEdge: '#a16207', road: '#78350f', curb: '#fde68a', carpet: '#ca8a04', carpetTrim: '#fef08a' }
  ];
  const thm = extThemes[wId] || extThemes[0];
  const activeTheme = (G && G.S && HOTEL_THEMES.find(t => t.id === G.S.theme)) || HOTEL_THEMES[0];

  c.fillStyle = thm.sky;
  c.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

  c.save();
  c.translate(bgCanvas.width / 2, 120);

  // 1. Základný pozemok (jednoliaty trávnik / piesok / sneh s jemným okrajom)
  isoFloorC(c, -30, -20, WORLD_W + 60, WORLD_H + 50, thm.grass, thm.grassEdge, 3);

  // Jemné organické trávnaté ostrovčeky namiesto rušivej šachovnice
  c.fillStyle = 'rgba(255,255,255,0.08)';
  for(let gx = 60; gx < WORLD_W - 60; gx += 220){
    for(let gy = 60; gy < WORLD_H - 260; gy += 220){
      const p = wtoi(gx, gy);
      c.beginPath(); c.ellipse(p.x, p.y, 44, 18, 0, 0, Math.PI * 2); c.fill();
    }
  }

  // 2. Príjazdová cesta s obrubníkom vpredu
  isoFloorC(c, -30, 1235, WORLD_W + 60, 15, thm.curb, 'rgba(15,23,42,0.2)', 1);
  isoFloorC(c, -30, 1250, WORLD_W + 60, 185, thm.road, null, 0);
  c.strokeStyle = 'rgba(255,255,255,0.45)';
  c.lineWidth = 2.5;
  for(let lx = 30; lx < WORLD_W; lx += 95){
    const p1 = wtoi(lx, 1342), p2 = wtoi(lx + 48, 1342);
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
  }

  // 3. Hlavná vnútorná podlaha hotela (teplý mramor / dlažba oddelená soklom)
  const baseFloor = activeTheme.floor || (
    wId === 0 ? '#f7f1e3' :
    wId === 3 ? '#f3e8ff' :
    wId === 4 ? '#1e293b' :
    wId === 5 ? '#fef3c7' :
    (floorPatterns[wId] || '#f1f5f9')
  );
  // Tieň pod budovou hotela
  isoFloorC(c, 26, 42, WORLD_W - 36, 1138, 'rgba(15,23,42,0.22)', null, 0);
  // Základová doska hotela
  isoFloorC(c, 20, 35, WORLD_W - 40, 1135, baseFloor, '#334155', 2.5);

  // Jemná mramorová dlažba v interiéri
  c.strokeStyle = wId === 4 ? 'rgba(56,189,248,0.14)' : 'rgba(148,118,82,0.12)';
  c.lineWidth = 1;
  for(let gx = 20; gx <= WORLD_W - 20; gx += 80){
    const p1 = wtoi(gx, 35), p2 = wtoi(gx, 1170);
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
  }
  for(let gy = 35; gy <= 1170; gy += 80){
    const p1 = wtoi(20, gy), p2 = wtoi(WORLD_W - 20, gy);
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
  }

  // Vstupný chodník + červený koberec v lobby so zlatým lemovaním
  isoFloorC(c, 535, 1170, 90, 65, '#cbd5e1', '#64748b', 1.5);
  const carpetCol = activeTheme.carpet || thm.carpet;
  isoFloorC(c, 532, 900, 96, 270, carpetCol, thm.carpetTrim, 2.2);

  // 4. Stromy a kríky okolo hotela
  [[140, 1198], [1040, 1198], [1440, 1198], [1860, 1198], [2180, 1198]].forEach(([tx, ty]) => {
    isoTreeC(c, tx, ty, wId);
  });
  [[270, 1202], [375, 1200], [445, 1192], [715, 1192], [785, 1200], [900, 1202], [1240, 1202], [1650, 1202], [2030, 1202]].forEach(([bx, by]) => {
    isoBushC(c, bx, by, wId);
  });

  c.restore();
  bgDirty = false;
}

/* ============================================================
   HLAVNÉ VYKRESLENIE SCÉNY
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
  x.fillStyle = '#bae6fd';
  x.fillRect(0, 0, W, H);

  if(shake > 0){
    x.translate((Math.random() - .5) * 14 * shake, (Math.random() - .5) * 14 * shake);
    shake = Math.max(0, shake - dt);
  }

  const wId = curWorldId();
  const bgSig = `${wId}_${curBuilt()}_${curRl().join(',')}_${(G.S && G.S.theme) || 'default'}`;
  if(!bgCanvas || bgDirty || bgSig !== lastBgSig){
    lastBgSig = bgSig;
    rebuildStaticBg();
  }

  const camIso = wtoi(camX, camY);
  x.save();
  x.translate(W / 2, H / 2);
  x.scale(camZoom, camZoom);
  x.translate(-camIso.x, -camIso.y);

  // Statická podlaha & okolie
  x.drawImage(bgCanvas, -bgCanvas.width / 2, -120);

  // ========== 1. MIESTNOSTI A ZARIADENIE (OTVORENÉ ZHORA) ==========

  // Sklad
  isoDollhouseRoom('📦 SKLAD', SUP_ROOM.x, SUP_ROOM.y, SUP_ROOM.w, SUP_ROOM.h, '#fef3c7', '#d97706', '#b45309', '#f59e0b', 30);
  isoFurniture(SUP[0] - 28, SUP[1] - 22, 56, 20, 18, '#fde68a', '#d97706', '#92400e');
  isoFurniture(SUP[0] - 28, SUP[1] + 6, 56, 20, 16, '#ffffff', '#cbd5e1', '#94a3b8');

  // WC
  isoDollhouseRoom('🚻 WC', WC_ROOM.x, WC_ROOM.y, WC_ROOM.w, WC_ROOM.h, '#e0f2fe', '#38bdf8', '#0284c7', '#7dd3fc', 30);
  WC_STALLS.forEach((st, idx) => {
    const curSt = (G.wcStalls && G.wcStalls[idx]) ? G.wcStalls[idx] : st;
    isoFurniture(curSt.x - 16, curSt.y - 16, 32, 32, 16, curSt.dirty ? '#ca8a04' : '#ffffff', '#cbd5e1', '#94a3b8');
    const cc = wtoi(curSt.x, curSt.y);
    x.font = '14px serif'; x.textAlign = 'center';
    x.fillText(curSt.dirty ? '💩' : '🚽', cc.x, cc.y - 10);
  });
  isoFurniture(WC_PAPER_RACK[0] - 12, WC_PAPER_RACK[1] - 12, 24, 24, 14, '#ffffff', '#e2e8f0', '#94a3b8');

  // Práčovňa
  isoDollhouseRoom('🧺 PRÁČOVŇA', LAUN_ROOM.x, LAUN_ROOM.y, LAUN_ROOM.w, LAUN_ROOM.h, '#e0f2fe', '#0ea5e9', '#0369a1', '#38bdf8', 30);
  LAUNDRY_WASHERS.forEach(([wx, wy], wi) => {
    const activeWash = G.laundry && G.laundry.dirty > 0 && wi === 0;
    isoFurniture(wx - 22, wy - 16, 44, 34, 20, activeWash ? '#bae6fd' : '#f8fafc', activeWash ? '#0284c7' : '#94a3b8', activeWash ? '#0369a1' : '#64748b');
    const cc = wtoi(wx, wy);
    x.font = '14px serif'; x.textAlign = 'center';
    x.fillText(activeWash ? '🔄' : '🧺', cc.x, cc.y - 14);
  });
  const lbIso = wtoi(LAUNDRY_BASKET[0], LAUNDRY_BASKET[1]);
  const lsIso = wtoi(LAUNDRY_SHELF[0], LAUNDRY_SHELF[1]);
  drawRoomBadge(lbIso.x, lbIso.y - 18, `🧺 ${G.laundry ? G.laundry.dirty : 0}`, 'rgba(15,23,42,0.9)', '#fca5a5', '#ef4444');
  drawRoomBadge(lsIso.x, lsIso.y - 18, `✨ ${G.laundry ? G.laundry.clean : 4}`, 'rgba(15,23,42,0.9)', '#7dd3fc', '#38bdf8');

  // Recepcia (nízky 3D pult namiesto vysokej steny!)
  isoFurniture(515, 868, 130, 30, 18, '#38bdf8', '#0284c7', '#0369a1');
  isoFurniture(530, 872, 100, 22, 21, '#fef08a', '#f59e0b', '#b45309');
  const recP = wtoi(580, 882);
  drawRoomBadge(recP.x, recP.y - 32, '🛎️ RECEPCIA', 'rgba(15,23,42,0.9)', '#fde047', '#38bdf8');

  // Kancelária (nízky stôl s notebookom)
  isoFurniture(OFF_ZONE[0] - 38, OFF_ZONE[1] - 16, 76, 32, 16, '#e9d5ff', '#9333ea', '#6b21a8');
  const offP = wtoi(OFF_ZONE[0], OFF_ZONE[1]);
  drawRoomBadge(offP.x, offP.y - 28, '🏢 KANCELÁRIA', 'rgba(15,23,42,0.9)', '#e9d5ff', '#a855f7');

  // Recyklovňa
  isoDollhouseRoom('♻️ RECYKLOVŇA', RECYC_ROOM.x, RECYC_ROOM.y, RECYC_ROOM.w, RECYC_ROOM.h, '#dcfce7', '#22c55e', '#15803d', '#4ade80', 30);
  isoFurniture(RECYCLER_COMPACTOR[0] - 26, RECYCLER_COMPACTOR[1] - 22, 52, 44, 22, '#4ade80', '#16a34a', '#14532d');
  const cp = wtoi(RECYCLER_COMPACTOR[0], RECYCLER_COMPACTOR[1]);
  x.font = '18px serif'; x.textAlign = 'center'; x.fillText('⚙️', cp.x, cp.y - 16);
  if(G.recycler && G.recycler.cash > 0) drawCashPileIso(RECYCLER_CASH[0], RECYCLER_CASH[1], G.recycler.cash);

  // Sprchy
  if(hasT('shw')){
    isoDollhouseRoom('🚿 SPRCHY', SHW_ROOM.x, SHW_ROOM.y, SHW_ROOM.w, SHW_ROOM.h, '#e0f2fe', '#38bdf8', '#0284c7', '#7dd3fc', 30);
    G.showers.forEach(sh => {
      isoFurniture(sh.x - 16, sh.y - 14, 32, 28, 14, '#bae6fd', '#0284c7', '#0369a1');
      if(sh.st === 2){ const cc = wtoi(sh.x, sh.y); x.font = '14px serif'; x.textAlign = 'center'; x.fillText('💦', cc.x, cc.y - 10); }
      if(sh.cash > 0) drawCashPileIso(sh.x, sh.y + 42, sh.cash);
    });
  }

  // Fitness
  if(hasT('gym')){
    isoDollhouseRoom('💪 FITNESS', GYM_ROOM.x, GYM_ROOM.y, GYM_ROOM.w, GYM_ROOM.h, '#ffedd5', '#fb923c', '#c2410c', '#fdba74', 30);
    G.gym.forEach(gm => {
      isoFurniture(gm.x - 18, gm.y - 14, 36, 28, 13, '#475569', '#334155', '#1e293b');
      if(gm.cash > 0) drawCashPileIso(gm.x, gm.y + 42, gm.cash);
    });
  }

  // Reštaurácia (otvorená s 3D stolmi a kuchynským pultom!)
  if(hasT('rest')){
    isoDollhouseRoom('🍽️ REŠTAURÁCIA', REST_ROOM.x, REST_ROOM.y, REST_ROOM.w, REST_ROOM.h, '#fef3c7', '#f59e0b', '#b45309', '#fbbf24', 32, { wood: true, window: true });
    // Kuchynský pult
    isoFurniture(KITCHEN[0] - 55, KITCHEN[1] - 14, 110, 26, 17, '#f8fafc', '#cbd5e1', '#94a3b8');
    (G.tables || []).forEach(tbl => {
      drawIsoTableSet(tbl);
      if(tbl.cash > 0) drawCashPileIso(tbl.x + 18, tbl.y - 16, tbl.cash);
    });
    cKitchenDraw();
  }

  // Bazén (otvorená modrá hladina s okrajom a lehátkami)
  if(hasT('pool')){
    isoFloor(145, 55, 360, 110, '#f8fafc', '#94a3b8', 2);
    isoFloor(165, 70, 320, 80, '#38bdf8', '#0284c7', 2);
    isoFloor(175, 78, 300, 64, '#7dd3fc', null, 0);
    const pc = wtoi(325, 110);
    drawRoomBadge(pc.x, pc.y - 26, '🏊 BAZÉN & PLÁŽ', 'rgba(15,23,42,0.88)', '#7dd3fc', '#38bdf8');
    G.pool.forEach(pl => { if(pl.cash > 0) drawCashPileIso(pl.x, pl.y + 15, pl.cash); });
  }

  // Sauna
  if(hasT('sauna')){
    isoDollhouseRoom('🧖 SAUNA', 655, 55, 360, 110, '#fde68a', '#d97706', '#92400e', '#f59e0b', 30, { wood: true });
    isoFurniture(710, 82, 250, 22, 10, '#b45309', '#78350f', '#451a03');
    G.sauna.forEach(sn => { if(sn.cash > 0) drawCashPileIso(sn.x, sn.y + 15, sn.cash); });
  }

  // VIP Kino
  if(hasT('cinema')){
    isoDollhouseRoom('🎬 VIP KINO', CINEMA_ROOM.x, CINEMA_ROOM.y, CINEMA_ROOM.w, CINEMA_ROOM.h, '#3b0764', '#7e22ce', '#581c87', '#c084fc', 32);
    isoFurniture(CINEMA_ROOM.x + 40, CINEMA_ROOM.y + 70, 180, 28, 12, '#dc2626', '#991b1b', '#7f1d1d');
    G.cinema.forEach(cn => { if(cn.cash > 0) drawCashPileIso(cn.x, cn.y + 38, cn.cash); });
  }

  // Kasíno
  if(hasT('casino')){
    isoDollhouseRoom('🎰 KASÍNO', CASINO_ROOM.x, CASINO_ROOM.y, CASINO_ROOM.w, CASINO_ROOM.h, '#422006', '#eab308', '#a16207', '#fde047', 32);
    isoFurniture(CASINO_ROOM.x + 55, CASINO_ROOM.y + 65, 160, 60, 13, '#16a34a', '#15803d', '#14532d');
    G.casino.forEach(cs => { if(cs.cash > 0) drawCashPileIso(cs.x, cs.y + 42, cs.cash); });
  }

  // Sky Bar
  if(hasT('skybar')){
    isoDollhouseRoom('🍹 SKY BAR', SKYBAR_ROOM.x, SKYBAR_ROOM.y, SKYBAR_ROOM.w, SKYBAR_ROOM.h, '#500724', '#ec4899', '#9d174d', '#f472b6', 32);
    isoFurniture(SKYBAR_ROOM.x + 55, SKYBAR_ROOM.y + 65, 160, 30, 16, '#f472b6', '#be185d', '#831843');
    G.skybar.forEach(sb => { if(sb.cash > 0) drawCashPileIso(sb.x, sb.y + 40, sb.cash); });
  }

  // Heliport
  if(hasT('heli')){
    isoFloor(HELI_ROOM.x, HELI_ROOM.y, HELI_ROOM.w, HELI_ROOM.h, '#334155', '#facc15', 2.5);
    const hc = wtoi(HELI_ROOM.x + HELI_ROOM.w / 2, HELI_ROOM.y + HELI_ROOM.h / 2);
    x.strokeStyle = '#facc15'; x.lineWidth = 3;
    x.beginPath(); x.ellipse(hc.x, hc.y, 46, 23, 0, 0, Math.PI * 2); x.stroke();
    drawRoomBadge(hc.x, hc.y - 34, '🚁 HELIPORT', 'rgba(15,23,42,0.9)', '#fde047', '#facc15');
    G.heli.forEach(hl => {
      const hp = wtoi(hl.x, hl.y - 12);
      x.font = '24px serif'; x.textAlign = 'center'; x.fillText('🚁', hp.x, hp.y);
      if(hl.cash > 0) drawCashPileIso(hl.x, hl.y + 42, hl.cash);
    });
  }

  // ===== Východné krídlo (otvorené miestnosti) =====
  if(hasT('garden')){
    isoFloor(GARDEN_ROOM.x, GARDEN_ROOM.y, GARDEN_ROOM.w, GARDEN_ROOM.h, '#86efac', '#16a34a', 2);
    const gc = wtoi(GARDEN_ROOM.x + GARDEN_ROOM.w / 2, GARDEN_ROOM.y + GARDEN_ROOM.h / 2);
    drawRoomBadge(gc.x, gc.y - 24, '🌿 ZIMNÁ ZÁHRADA', 'rgba(15,23,42,0.88)', '#86efac', '#22c55e');
  }
  if(hasT('parking')){
    isoFloor(PARK_ZONE.x, PARK_ZONE.y, PARK_ZONE.w, PARK_ZONE.h, '#334155', '#cbd5e1', 2);
    const pkc = wtoi(PARK_ZONE.x + PARK_ZONE.w / 2, PARK_ZONE.y + PARK_ZONE.h / 2);
    drawRoomBadge(pkc.x, pkc.y - 24, '🅿️ VIP PARKOVISKO', 'rgba(15,23,42,0.88)', '#e2e8f0', '#94a3b8');
    if(Array.isArray(G.parking)) G.parking.forEach(p => {
      if(p.st === 1){
        const pp = wtoi(p.x, p.y);
        x.font = '18px serif'; x.textAlign = 'center'; x.fillText('🚗', pp.x, pp.y);
      }
      if(p.cash > 0) drawCashPileIso(p.x, p.y + 25, p.cash);
    });
  }
  if(hasT('aquapark')) isoDollhouseRoom('🌊 AQUAPARK', AQUA_ROOM.x, AQUA_ROOM.y, AQUA_ROOM.w, AQUA_ROOM.h, '#7dd3fc', '#0ea5e9', '#0284c7', '#bae6fd', 30);
  if(hasT('massage')) isoDollhouseRoom('💆 MASÁŽE', MASSAGE_ROOM.x, MASSAGE_ROOM.y, MASSAGE_ROOM.w, MASSAGE_ROOM.h, '#fef3c7', '#d97706', '#92400e', '#fbbf24', 30, { wood: true });
  if(hasT('kids')) isoDollhouseRoom('🎈 DETSKÝ KLUB', KIDS_ROOM.x, KIDS_ROOM.y, KIDS_ROOM.w, KIDS_ROOM.h, '#d1fae5', '#10b981', '#059669', '#34d399', 30);
  if(hasT('bowling')) isoDollhouseRoom('🎳 BOWLING', BOWL_ROOM.x, BOWL_ROOM.y, BOWL_ROOM.w, BOWL_ROOM.h, '#e0e7ff', '#6366f1', '#4338ca', '#818cf8', 30, { wood: true });
  if(hasT('congress')) isoDollhouseRoom('🏛️ KONGRES', CONG_ROOM.x, CONG_ROOM.y, CONG_ROOM.w, CONG_ROOM.h, '#f1f5f9', '#64748b', '#475569', '#cbd5e1', 32);
  if(hasT('boutique')) isoDollhouseRoom('🛍️ BUTIK', BOUTIQUE_ROOM.x, BOUTIQUE_ROOM.y, BOUTIQUE_ROOM.w, BOUTIQUE_ROOM.h, '#fce7f3', '#ec4899', '#be185d', '#f472b6', 30);
  if(hasT('nightclub')) isoDollhouseRoom('🪩 NOČNÝ KLUB', CLUB_ROOM.x, CLUB_ROOM.y, CLUB_ROOM.w, CLUB_ROOM.h, '#3b0764', '#a21caf', '#701a75', '#e879f9', 32);
  if(hasT('rooftop')) isoDollhouseRoom('🍷 STREŠNÁ REŠT.', ROOF_ROOM.x, ROOF_ROOM.y, ROOF_ROOM.w, ROOF_ROOM.h, '#fef3c7', '#d97706', '#b45309', '#fbbf24', 32, { wood: true });
  if(hasT('vipwing')) isoDollhouseRoom('👑 VIP KRÍDLO', VIPW_ROOM.x, VIPW_ROOM.y, VIPW_ROOM.w, VIPW_ROOM.h, '#f3e8ff', '#a855f7', '#7e22ce', '#d8b4fe', 36, { wood: true, window: true });

  const drawAttractionCash = (arr, oy = 25) => {
    if(Array.isArray(arr)) arr.forEach(sp => { if(sp.cash > 0) drawCashPileIso(sp.x, sp.y + oy, sp.cash); });
  };
  if(hasT('aquapark')) drawAttractionCash(G.aquapark, 20);
  if(hasT('massage')) drawAttractionCash(G.massage, 30);
  if(hasT('kids')) drawAttractionCash(G.kids, 30);
  if(hasT('bowling')) drawAttractionCash(G.bowling, 30);
  if(hasT('congress')) drawAttractionCash(G.congress, 35);
  if(hasT('boutique')) drawAttractionCash(G.boutique, 28);
  if(hasT('nightclub')) drawAttractionCash(G.nightclub, 32);
  if(hasT('rooftop')) drawAttractionCash(G.rooftop, 30);
  if(hasT('vipwing')) drawAttractionCash(G.vipwing, 45);

  // ========== 2. HOTELOVÉ IZBY (OTVORENÉ S 3D POSTEĽAMI) ==========
  const ws = getWorldState(), rl = ws.rl || [1,1,1,1,1,1,1,1];
  for(let r = 0; r < nrooms(); r++){
    const [rx, ry] = ROOMX[r], lvl = rl[r] || 1, rm = G.rooms[r];
    const isVip = (r === 3 || r === 7);

    isoDollhouseRoom(
      (isVip ? '👑 VIP ' : '🛏️ IZBA ') + (r + 1) + ' ' + '★'.repeat(lvl),
      rx - ROOM_W / 2, ry - ROOM_H / 2, ROOM_W, ROOM_H,
      isVip ? '#faf5ff' : '#fffbeb',
      isVip ? '#9333ea' : '#0284c7',
      isVip ? '#6b21a8' : '#0369a1',
      isVip ? '#d8b4fe' : '#7dd3fc',
      32,
      { wood: true, window: true }
    );

    // 3D posteľ v ľavej časti izby
    drawIsoBed(rx - 42, ry - 12, isVip);

    if(rm.st === 2){
      const cc = wtoi(rx + 10, ry + 10);
      x.font = '18px serif'; x.textAlign = 'center';
      x.fillText('🧹', cc.x, cc.y);
    }else if(rm.st === 1 && rm.t > 0){
      const cc = wtoi(rx - 30, ry - 48);
      rr(cc.x - 28, cc.y - 4, 56, 7, '#0f172a', 3);
      rr(cc.x - 26, cc.y - 2, Math.max(4, 52 * (1 - rm.t / rm.m)), 3, '#4ade80', 2);
    }
    if(rm.cash > 0) drawCashPileIso(rx + 60, ry + 46, rm.cash);

    if(lvl < 3){
      const [px, py] = PAD(r), uc = ucost(r), paid = (ws.rp && ws.rp[r]) || 0;
      const cc = wtoi(px, py);
      rr(cc.x - 26, cc.y - 11, 52, 21, 'rgba(126,34,206,0.9)', 7);
      rrStroke(cc.x - 26, cc.y - 11, 52, 21, '#e9d5ff', 1.6, 7);
      x.fillStyle = '#fff'; x.font = '900 8.5px "Nunito",sans-serif'; x.textAlign = 'center';
      x.fillText('⬆️ $' + Math.max(0, Math.ceil(uc - paid)), cc.x, cc.y + 3);
    }
  }

  // ========== 3. STAVBA V PROCESE ==========
  if(ws.built < bl().length){
    const b = bl()[ws.built], [bx, by, bw, bh] = buildSpot();
    const rem = Math.max(0, Math.ceil(bcost(b) - (ws.paid || 0)));
    const cc = wtoi(bx, by);
    const pulseA = 0.22 + Math.sin(now * 4.5) * 0.08;
    isoFloor(bx - bw / 2, by - bh / 2, bw, bh, `rgba(250,204,21,${pulseA.toFixed(3)})`, '#eab308', 2.2);
    drawRoomBadge(cc.x, cc.y - 8, '🏗️ ' + b[0], 'rgba(15,23,42,0.94)', '#fde047', '#facc15');
    drawRoomBadge(cc.x, cc.y + 12, '💵 $' + rem, 'rgba(15,23,42,0.94)', '#86efac', '#22c55e');
  }

  // ========== 4. PENIAZE, KUFOR, ODPADKY, AUTÁ ==========
  if(G.desk > 0) drawCashPileIso(655, 855, G.desk);
  if((G.tipsJar || 0) > 0) drawCashPileIso(TIPS_JAR[0], TIPS_JAR[1] + 14, G.tipsJar);

  if(G.suitcase && G.suitcase.active){
    const sp = wtoi(G.suitcase.x, G.suitcase.y);
    const sy = sp.y + Math.sin(now * 5) * 4;
    x.font = '22px serif'; x.textAlign = 'center'; x.fillText('🧳', sp.x, sy);
  }

  if(Array.isArray(G.trash)) G.trash.forEach(tr => {
    const tp = wtoi(tr.x, tr.y);
    x.font = '14px serif'; x.textAlign = 'center';
    x.fillText(tr.k === 'can' ? '🥫' : tr.k === 'cup' ? '🥤' : '📦', tp.x, tp.y);
  });

  if(Array.isArray(G.cars)) G.cars.forEach(c => {
    const cp = wtoi(c.x, c.y);
    x.font = '20px serif'; x.textAlign = 'center'; x.fillText('🚗', cp.x, cp.y);
  });
  if(G.bus && G.bus.active){
    const bp = wtoi(G.bus.x, G.bus.y);
    x.font = '28px serif'; x.textAlign = 'center'; x.fillText('🚌', bp.x, bp.y);
  }

  // Krízové udalosti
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

  // ========== 5. POSTAVY A NPC (DEPTH SORT) ==========
  const ents = [];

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

  if(G.th){
    const vt = V('th', G.th);
    ents.push({ y: vt.x + vt.y, fn: () => {
      const sp = wtoi(vt.x, vt.y);
      drawPersonIso(sp.x, sp.y, '#18181b', vt.w || 0, true, '🚨', '#fed7aa', '#09090b', 'thief');
    }});
  }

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

  ents.sort((a, b) => a.y - b.y);
  for(let i = 0; i < ents.length; i++) ents[i].fn();

  // ========== 6. LIETAJÚCE EFEKTY ==========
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

  x.restore(); // Koniec izometrickej transformácie

  // Častice v screen priestore
  for(let i = parts.length - 1; i >= 0; i--){
    const pt = parts[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 220 * dt; pt.t -= dt;
    if(pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
    if(pt.t <= 0){ parts.splice(i, 1); continue; }
    drawParticle(x, pt);
  }
  x.globalAlpha = 1;

  // Mapové piny a chat bubliny
  mapPins.forEach(pn => {
    const pp = wtoi(pn.x, pn.y);
    const sx = (pp.x - camIso.x) * camZoom + W / 2;
    const sy = (pp.y - camIso.y) * camZoom + H / 2;
    const pulse = 14 + Math.sin(pn.t * 10) * 5;
    x.strokeStyle = pn.pid === 0 ? '#38bdf8' : '#f472b6'; x.lineWidth = 3;
    x.beginPath(); x.arc(sx, sy, pulse, 0, Math.PI * 2); x.stroke();
    x.font = '20px serif'; x.textAlign = 'center'; x.fillText('📍', sx, sy - 8);
  });

  chatBubbles.forEach(b => {
    const tp = V('p' + b.pid, G.p[b.pid]);
    if(!tp) return;
    const tpp = wtoi(tp.x, tp.y);
    const sx = (tpp.x - camIso.x) * camZoom + W / 2;
    const sy = (tpp.y - camIso.y) * camZoom + H / 2 - 60;
    drawRoomBadge(sx, sy, b.text, 'rgba(15,23,42,0.95)', '#fff', '#38bdf8');
  });

  // Deň / Noc & Počasie
  const nightLv = getNightLevel(now), dayTint = getDayTint(nightLv);
  if(dayTint && nightLv > 0.05){
    x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = dayTint; x.fillRect(0, 0, W, H); x.restore();
  }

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

  drawEdgeArrows(now);

  // Virtuálny joystick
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

  // Horný HUD
  const mStr = '💵 $' + Math.floor(S.money);
  if(mStr !== lastHudMoney){ lastHudMoney = mStr; $('hudMoney').textContent = mStr; }
  const rStr = '⭐ ' + S.rate.toFixed(1);
  if(rStr !== lastHudRate){ lastHudRate = rStr; $('hudRate').textContent = rStr; }
  const wStr = getWorld().icon;
  if(wStr !== lastHudWorld){ lastHudWorld = wStr; $('hudWorld').textContent = wStr; }
  updateQuestUI();
}

/* ============================================================
   POSTAVY, PENIAZE, BUBLINY, ŠÍPKY
   ============================================================ */
function drawPersonIso(px, py, shirtColor, walkPhase, moving, label, skinColor = '#fcd34d', pantsColor = '#1e293b', hatType = '', carry = {}){
  const OL = '#0f172a';
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3.5 : 0;
  const swing = moving ? Math.sin(walkPhase) * 4.5 : 0;

  const hs = String(shirtColor) + String(skinColor);
  let hh = 0; for(let i = 0; i < hs.length; i++) hh = (hh * 31 + hs.charCodeAt(i)) >>> 0;
  const hairCols = ['#3b2314', '#1f1a17', '#c98a2b', '#8a4b1f', '#d9631e', '#6b2d1a'];
  const hairCol = hairCols[hh % hairCols.length];

  x.fillStyle = 'rgba(15,23,42,0.28)';
  x.beginPath(); x.ellipse(px, py + 13, 13, 5, 0, 0, Math.PI * 2); x.fill();

  const l1 = py + 3 - swing * .45, l2 = py + 3 + swing * .45;
  rr(px - 7, l1, 6, 9, pantsColor, 2.5); rr(px + 1, l2, 6, 9, pantsColor, 2.5);
  rrStroke(px - 7, l1, 6, 9, OL, 1.8, 2.5); rrStroke(px + 1, l2, 6, 9, OL, 1.8, 2.5);
  rr(px - 8, l1 + 7, 8, 4.5, '#6b3a1d', 2); rr(px, l2 + 7, 8, 4.5, '#6b3a1d', 2);

  const by = py - bob;
  rr(px - 14, by - 11 + swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px - 14, by - 11 + swing * .35, 5, 10.5, OL, 1.6, 2.5);
  rr(px + 9, by - 11 - swing * .35, 5, 10.5, skinColor, 2.5); rrStroke(px + 9, by - 11 - swing * .35, 5, 10.5, OL, 1.6, 2.5);
  rr(px - 14, by - 11 + swing * .35, 5, 4.5, shirtColor, 2.5);
  rr(px + 9, by - 11 - swing * .35, 5, 4.5, shirtColor, 2.5);

  rr(px - 10, by - 13, 20, 16, shirtColor, 7);
  x.fillStyle = 'rgba(255,255,255,0.26)'; rrPath(px - 8, by - 12, 8, 13, 4); x.fill();
  rrStroke(px - 10, by - 13, 20, 16, OL, 2.0, 7);

  if(hatType === 'tie'){
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - 4.5, by - 13); x.lineTo(px + 4.5, by - 13); x.lineTo(px, by - 6.5); x.closePath(); x.fill();
    x.fillStyle = '#ef4444'; x.beginPath(); x.moveTo(px - 1.6, by - 12); x.lineTo(px + 1.6, by - 12); x.lineTo(px + 2.2, by - 4); x.lineTo(px, by - 2.5); x.lineTo(px - 2.2, by - 4); x.closePath(); x.fill();
  }

  const hx = px, hy = by - 23, hr = 11.5;
  x.fillStyle = skinColor; x.strokeStyle = OL; x.lineWidth = 2.0;
  x.beginPath(); x.arc(hx, hy, hr, 0, Math.PI * 2); x.fill(); x.stroke();

  x.save(); x.beginPath(); x.arc(hx, hy, hr + 0.4, 0, Math.PI * 2); x.clip();
  x.fillStyle = hairCol; x.beginPath();
  x.moveTo(hx - hr - 2, hy - 1); x.quadraticCurveTo(hx - 6, hy - 6.5, hx + 1, hy - 5); x.quadraticCurveTo(hx + 7, hy - 7, hx + hr + 2, hy - 1);
  x.lineTo(hx + hr + 2, hy - hr - 3); x.lineTo(hx - hr - 2, hy - hr - 3); x.closePath(); x.fill();
  x.restore();

  [-4.2, 4.2].forEach(ox => {
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(hx + ox, hy + 1.2, 2.6, 3.1, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = OL; x.beginPath(); x.arc(hx + ox + 0.3, hy + 1.7, 1.6, 0, Math.PI * 2); x.fill();
  });

  x.strokeStyle = '#7c2d12'; x.lineWidth = 1.4; x.lineCap = 'round';
  x.beginPath(); x.arc(hx, hy + 5.2, 2.5, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  x.lineCap = 'butt';

  const hb = by - 3;
  if(hatType === 'chef'){
    x.fillStyle = '#fff'; x.strokeStyle = OL; x.lineWidth = 1.8;
    x.beginPath(); x.arc(px - 6, hb - 37, 5.5, 0, Math.PI * 2); x.arc(px, hb - 40, 6.5, 0, Math.PI * 2); x.arc(px + 6, hb - 37, 5.5, 0, Math.PI * 2); x.fill(); x.stroke();
    rr(px - 8.5, hb - 35, 17, 8, '#fff', 3); rrStroke(px - 8.5, hb - 35, 17, 8, OL, 1.8, 3);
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
    rr(px - 8, hb - 35, 16, 8, '#dc2626', 3); rrStroke(px - 8, hb - 35, 16, 8, OL, 1.8, 3);
  }else if(hatType === 'sec'){
    x.fillStyle = '#fde047'; x.strokeStyle = OL; x.lineWidth = 1.1; x.beginPath(); x.arc(px + 4.5, by - 8, 2.6, 0, Math.PI * 2); x.fill(); x.stroke();
  }

  let stackY = by - 38;
  for(let k = 0; k < Math.min(4, carry.st || 0); k++){
    rr(px - 6, stackY - 6, 12, 6, '#fff', 2); rrStroke(px - 6, stackY - 6, 12, 6, OL, 1.5, 2); stackY -= 6;
  }
  for(let k = 0; k < Math.min(4, carry.towels || 0); k++){
    rr(px - 7, stackY - 6, 14, 6, '#38bdf8', 2); rrStroke(px - 7, stackY - 6, 14, 6, '#0369a1', 1.5, 2); stackY -= 6;
  }
  for(let k = 0; k < Math.min(3, carry.food || 0); k++){
    rr(px - 7, stackY - 5, 14, 5, '#fde047', 2.5); rrStroke(px - 7, stackY - 5, 14, 5, OL, 1.5, 2.5); stackY -= 5;
  }
  for(let k = 0; k < Math.min(3, carry.trash || 0); k++){
    rr(px - 6, stackY - 6, 12, 6, '#16a34a', 3); rrStroke(px - 6, stackY - 6, 12, 6, OL, 1.5, 3); stackY -= 6;
  }
  if(carry.bagRoom !== undefined && carry.bagRoom >= 0){
    box25D(px + 11, by - 12, 12, 14, '#e08a2b', '#92400e', 3, 3, OL);
    x.fillStyle = '#fde047'; x.font = '900 8px "Nunito",sans-serif'; x.textAlign = 'center';
    x.fillText('#' + (carry.bagRoom + 1), px + 17, by - 3);
  }

  if(label){
    x.font = '800 9.5px "Nunito",sans-serif'; x.textAlign = 'center';
    x.lineJoin = 'round'; x.lineWidth = 3.0; x.strokeStyle = 'rgba(15,23,42,0.85)'; x.strokeText(label, px, stackY - 4);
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

function drawRoomBadge(bx, by, text, bg = 'rgba(15,23,42,0.92)', fg = '#fde047', border = '#475569'){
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
  const bx = px, by = py - 68 + bob;

  x.fillStyle = 'rgba(255, 255, 255, 0.96)';
  x.strokeStyle = '#1e293b';
  x.lineWidth = 1.8;
  x.beginPath();
  x.roundRect(bx - 15, by - 15, 30, 30, 9);
  x.fill();
  x.stroke();

  x.beginPath();
  x.moveTo(bx - 4, by + 15);
  x.lineTo(bx, by + 20);
  x.lineTo(bx + 4, by + 15);
  x.fillStyle = 'rgba(255, 255, 255, 0.96)';
  x.fill();

  x.font = '15px serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(icon, bx, by + 1);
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
  drawRoomBadge(cc.x, cc.y - 16, `🍸 KUCHYŇA: ${stk}/${maxK}`, 'rgba(15,23,42,0.92)', '#fde047', '#f59e0b');
}