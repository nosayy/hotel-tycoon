// ===== 2.5D ISOMETRIC RENDERER (LAYER 1 UPGRADED) =====
const ISO = true;
const TILE_W = 56;
const TILE_H = 28;
const WALL_H = 34;
const SLAB_H = 14;

function toIso(gx, gy) {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2)
  };
}

function toGrid(sx, sy) {
  const hw = TILE_W / 2, hh = TILE_H / 2;
  return {
    x: (sx / hw + sy / hh) / 2,
    y: (sy / hh - sx / hw) / 2
  };
}

function drawPoly(pts, fill, stroke, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function shade(hex, amt) {
  let c = parseInt(hex.replace('#', ''), 16);
  let r = Math.min(255, Math.max(0, (c >> 16) + amt));
  let g = Math.min(255, Math.max(0, ((c >> 8) & 0xff) + amt));
  let b = Math.min(255, Math.max(0, (c & 0xff) + amt));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const w = WORLDS[G.world] || WORLDS.classic;
  drawBg(w);

  ctx.save();
  ctx.translate(canvas.width / 2 + cam.x, canvas.height / 2 + cam.y);
  ctx.scale(cam.zoom, cam.zoom);

  const unlocked = G.rooms.filter(r => r.unlocked);
  const locked = G.rooms.filter(r => !r.unlocked);

  // 1. Vrstva: 3D základňa (hrúbka ostrova) + dlaždice podláh
  unlocked.forEach(r => {
    for (let x = r.x; x < r.x + r.w; x++) {
      for (let y = r.y; y < r.y + r.h; y++) {
        drawTileSlab(x, y, w, unlocked);
      }
    }
  });

  unlocked.forEach(r => {
    for (let x = r.x; x < r.x + r.w; x++) {
      for (let y = r.y; y < r.y + r.h; y++) {
        drawTile(x, y, r, w, unlocked);
      }
    }
  });

  // 2. Vrstva: Zamknuté parcely (náhľad rozšírenia)
  locked.forEach(r => drawLockedRoom(r, w));

  // 3. Vrstva: 3D izometrické steny miestností
  const sortedWalls = [...unlocked].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  sortedWalls.forEach(r => drawWall(r, w, unlocked));

  // 4. Vrstva: Nábytok a vybavenie izieb
  unlocked.forEach(r => drawRoomProps(r));

  // 5. Vrstva: Zberateľné peniaze na zemi
  G.moneyDrops.forEach(m => {
    const p = toIso(m.x, m.y);
    const bob = Math.sin(Date.now() * 0.006 + m.id) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.roundRect(p.x - 9, p.y - 8 + bob, 18, 11, 3);
    ctx.fill();
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', p.x, p.y + bob);
  });

  // 6. Vrstva: Všetky postavy zoradené podľa hĺbky (y + x)
  const entities = [];
  G.guests.forEach(g => entities.push({ type: 'guest', obj: g, depth: g.x + g.y }));
  G.staff.forEach(s => entities.push({ type: 'staff', obj: s, depth: s.x + s.y }));
  entities.push({ type: 'player', obj: G.player, depth: G.player.x + G.player.y });
  if (MP.connected && MP.peerPlayer) {
    entities.push({ type: 'peer', obj: MP.peerPlayer, depth: MP.peerPlayer.x + MP.peerPlayer.y });
  }
  entities.sort((a, b) => a.depth - b.depth);

  entities.forEach(e => {
    if (e.type === 'guest') drawGuest(e.obj);
    else if (e.type === 'staff') drawStaff(e.obj);
    else if (e.type === 'player') drawPlayer(e.obj, false);
    else if (e.type === 'peer') drawPlayer(e.obj, true);
  });

  // 7. Vrstva: Plávajúce texty a častice
  drawFx();

  ctx.restore();
}

// ===== POZADIA PRE 6 SVETOV =====
function drawBg(w) {
  const cw = canvas.width, ch = canvas.height;
  const t = Date.now() * 0.001;

  const grad = ctx.createLinearGradient(0, 0, 0, ch);
  grad.addColorStop(0, w.bgTop || shade(w.bg, -18));
  grad.addColorStop(0.55, w.bg);
  grad.addColorStop(1, w.bgBot || shade(w.bg, 18));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  ctx.save();
  if (G.world === 'classic') {
    const glow = ctx.createRadialGradient(cw * 0.8, ch * 0.2, 10, cw * 0.8, ch * 0.2, 220);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, cw, ch);

    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
    ctx.beginPath();
    ctx.arc(cw * 0.8, ch * 0.18, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 12, 26, 0.55)';
    const bldgs = [
      [0, 110, 55], [50, 145, 45], [90, 95, 65], [150, 160, 50],
      [cw - 210, 140, 55], [cw - 160, 105, 60], [cw - 105, 155, 50], [cw - 60, 115, 65]
    ];
    bldgs.forEach(([bx, bh, bw]) => {
      ctx.fillRect(bx, ch - bh, bw, bh);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      for (let wy = ch - bh + 12; wy < ch - 18; wy += 16) {
        for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
          if ((wx + wy) % 3 === 0) ctx.fillRect(wx, wy, 6, 8);
        }
      }
      ctx.fillStyle = 'rgba(15, 12, 26, 0.55)';
    });
  } else if (G.world === 'tropical') {
    const sunGrad = ctx.createRadialGradient(cw * 0.5, ch * 0.62, 12, cw * 0.5, ch * 0.62, 260);
    sunGrad.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
    sunGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.14)');
    sunGrad.addColorStop(1, 'rgba(14, 116, 144, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.fillStyle = 'rgba(6, 78, 99, 0.45)';
    ctx.fillRect(0, ch * 0.72, cw, ch * 0.28);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const wy = ch * 0.75 + i * 24;
      const shift = Math.sin(t + i) * 18;
      ctx.beginPath();
      ctx.moveTo(cw * 0.1 + shift, wy);
      ctx.lineTo(cw * 0.35 + shift, wy);
      ctx.moveTo(cw * 0.65 - shift, wy + 8);
      ctx.lineTo(cw * 0.9 - shift, wy + 8);
      ctx.stroke();
    }
  } else if (G.world === 'ski') {
    const aurora = ctx.createLinearGradient(0, ch * 0.08, cw, ch * 0.32);
    aurora.addColorStop(0, 'rgba(52, 211, 153, 0)');
    aurora.addColorStop(0.35, 'rgba(52, 211, 153, 0.16)');
    aurora.addColorStop(0.65, 'rgba(56, 189, 248, 0.18)');
    aurora.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, ch * 0.25);
    ctx.quadraticCurveTo(cw * 0.3, ch * 0.08 + Math.sin(t) * 15, cw * 0.6, ch * 0.22);
    ctx.quadraticCurveTo(cw * 0.85, ch * 0.32 - Math.cos(t) * 15, cw, ch * 0.15);
    ctx.lineTo(cw, ch * 0.38);
    ctx.lineTo(0, ch * 0.38);
    ctx.closePath();
    ctx.fill();

    const peaks = [[0, 140], [cw * 0.18, 230], [cw * 0.36, 160], [cw * 0.68, 220], [cw * 0.86, 175], [cw, 130]];
    ctx.fillStyle = 'rgba(30, 58, 95, 0.5)';
    ctx.beginPath();
    ctx.moveTo(0, ch);
    peaks.forEach(([px, ph]) => ctx.lineTo(px, ch - ph));
    ctx.lineTo(cw, ch);
    ctx.closePath();
    ctx.fill();
  } else if (G.world === 'cyber') {
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.18)';
    ctx.lineWidth = 1;
    for (let gy = ch * 0.72; gy < ch; gy += 22) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(cw, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(10, 10, 26, 0.75)';
    const towers = [[20, 190, 48], [75, 135, 38], [cw - 130, 210, 52], [cw - 70, 150, 44]];
    towers.forEach(([tx, th, tw]) => {
      ctx.fillRect(tx, ch - th, tw, th);
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.45)';
      ctx.strokeRect(tx, ch - th, tw, th);
    });
  } else if (G.world === 'egypt') {
    const desertSun = ctx.createRadialGradient(cw * 0.25, ch * 0.28, 10, cw * 0.25, ch * 0.28, 180);
    desertSun.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
    desertSun.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = desertSun;
    ctx.fillRect(0, 0, cw, ch);

    ctx.fillStyle = 'rgba(69, 26, 3, 0.48)';
    ctx.beginPath();
    ctx.moveTo(cw * 0.05, ch);
    ctx.lineTo(cw * 0.22, ch - 170);
    ctx.lineTo(cw * 0.39, ch);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cw * 0.65, ch);
    ctx.lineTo(cw * 0.78, ch - 130);
    ctx.lineTo(cw * 0.91, ch);
    ctx.closePath();
    ctx.fill();
  } else if (G.world === 'space') {
    const neb = ctx.createRadialGradient(cw * 0.22, ch * 0.24, 15, cw * 0.22, ch * 0.24, 240);
    neb.addColorStop(0, 'rgba(168, 85, 247, 0.24)');
    neb.addColorStop(0.5, 'rgba(59, 130, 246, 0.12)');
    neb.addColorStop(1, 'rgba(5, 6, 15, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, cw, ch);

    const px = cw * 0.82, py = ch * 0.22;
    ctx.fillStyle = 'rgba(99, 102, 241, 0.35)';
    ctx.beginPath();
    ctx.arc(px, py, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py, 52, 12, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  const count = G.world === 'space' ? 28 : 18;
  for (let i = 0; i < count; i++) {
    const px = ((i * 197 + t * (10 + (i % 4) * 4)) % (cw + 40)) - 20;
    const py = ((i * 131 + Math.sin(t * 1.4 + i) * 24 + (G.world === 'ski' ? t * 28 : 0)) % (ch + 40)) - 20;
    if (G.world === 'tropical') {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.18)';
      ctx.beginPath();
      ctx.arc(px, py, 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    } else if (G.world === 'ski') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(px, py, 2 + (i % 2.5), 0, Math.PI * 2);
      ctx.fill();
    } else if (G.world === 'cyber') {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(6, 182, 212, 0.35)' : 'rgba(236, 72, 153, 0.35)';
      ctx.fillRect(px, py, 3, 9);
    } else if (G.world === 'egypt') {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.fillRect(px, py, 3, 3);
    } else if (G.world === 'space') {
      const twinkle = 0.2 + 0.5 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255, 255, 255, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, (i % 3 === 0) ? 2.2 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.15)';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ===== 3D HRÚBKA PODLAHOVEJ DOSKY (SOKEL OSTROVA) =====
function drawTileSlab(gx, gy, w, unlocked) {
  const hasSouth = unlocked.some(r => gx >= r.x && gx < r.x + r.w && (gy + 1) >= r.y && (gy + 1) < r.y + r.h);
  const hasEast = unlocked.some(r => (gx + 1) >= r.x && (gx + 1) < r.x + r.w && gy >= r.y && gy < r.y + r.h);
  if (hasSouth && hasEast) return;

  const p2 = toIso(gx + 1, gy + 1);
  const p3 = toIso(gx, gy + 1);
  const p1 = toIso(gx + 1, gy);

  if (!hasSouth) {
    drawPoly([
      p3,
      p2,
      { x: p2.x, y: p2.y + SLAB_H },
      { x: p3.x, y: p3.y + SLAB_H }
    ], w.slabLeft || shade(w.wall, -25), 'rgba(0,0,0,0.35)', 1);

    ctx.strokeStyle = w.accent || 'rgba(255,255,255,0.15)';
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p3.x, p3.y + 3);
    ctx.lineTo(p2.x, p2.y + 3);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (!hasEast) {
    drawPoly([
      p2,
      p1,
      { x: p1.x, y: p1.y + SLAB_H },
      { x: p2.x, y: p2.y + SLAB_H }
    ], w.slabRight || shade(w.wall, -40), 'rgba(0,0,0,0.4)', 1);
  }
}

// ===== PODLAHOVÉ DLAŽDICE A TEXTÚRY SVETOV =====
function drawTile(gx, gy, room, w, unlocked) {
  const p0 = toIso(gx, gy);
  const p1 = toIso(gx + 1, gy);
  const p2 = toIso(gx + 1, gy + 1);
  const p3 = toIso(gx, gy + 1);

  const isAlt = (gx + gy) % 2 === 0;
  let col = isAlt ? w.floorA : w.floorB;

  if (room.type === 'lobby') col = shade(col, 6);
  else if (room.type === 'vip') col = shade(col, -4);
  else if (room.type === 'pool' || room.type === 'spa') col = isAlt ? '#bae6fd' : '#7dd3fc';

  drawPoly([p0, p1, p2, p3], col, 'rgba(0,0,0,0.07)', 0.8);

  ctx.save();
  if (G.world === 'cyber') {
    ctx.strokeStyle = isAlt ? 'rgba(6, 182, 212, 0.22)' : 'rgba(168, 85, 247, 0.18)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
    ctx.lineTo((p3.x + p2.x) / 2, (p3.y + p2.y) / 2);
    ctx.stroke();
  } else if (G.world === 'space') {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.arc(p0.x, p0.y + 4, 1.1, 0, Math.PI * 2);
    ctx.arc(p2.x, p2.y - 4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (G.world === 'tropical' || G.world === 'ski') {
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.12)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo((p0.x + p3.x) / 2, (p0.y + p3.y) / 2);
    ctx.lineTo((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
    ctx.stroke();
  }

  if (gy === room.y) {
    drawPoly([
      p0,
      p1,
      { x: p1.x - 4, y: p1.y + 4 },
      { x: p0.x - 4, y: p0.y + 4 }
    ], 'rgba(0,0,0,0.12)', null);
  }
  if (gx === room.x) {
    drawPoly([
      p0,
      p3,
      { x: p3.x + 4, y: p3.y + 4 },
      { x: p0.x + 4, y: p0.y + 4 }
    ], 'rgba(0,0,0,0.09)', null);
  }
  ctx.restore();
}

// ===== 3D IZOMETRICKÉ STENY MIESTNOSTÍ =====
function drawWall(r, w, unlocked) {
  const wallLeftCol = w.wallLeft || shade(w.wall, 12);
  const wallRightCol = w.wallRight || shade(w.wall, -10);
  const wallTopCol = w.wallTop || shade(w.wall, 28);
  const thickness = 5;

  const hasWestRoom = unlocked.some(o => o.id !== r.id && o.x + o.w === r.x && o.y < r.y + r.h && o.y + o.h > r.y);
  const hWest = hasWestRoom ? 12 : WALL_H;

  const nwStart = toIso(r.x, r.y);
  const nwEnd = toIso(r.x, r.y + r.h);

  drawPoly([
    nwStart,
    nwEnd,
    { x: nwEnd.x, y: nwEnd.y - hWest },
    { x: nwStart.x, y: nwStart.y - hWest }
  ], wallLeftCol, 'rgba(0,0,0,0.28)', 1);

  drawPoly([
    { x: nwStart.x, y: nwStart.y - hWest },
    { x: nwEnd.x, y: nwEnd.y - hWest },
    { x: nwEnd.x - thickness, y: nwEnd.y - hWest - thickness * 0.5 },
    { x: nwStart.x - thickness, y: nwStart.y - hWest - thickness * 0.5 }
  ], wallTopCol, 'rgba(0,0,0,0.25)', 0.8);

  ctx.strokeStyle = w.accent || 'rgba(255,255,255,0.2)';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nwStart.x, nwStart.y - 2);
  ctx.lineTo(nwEnd.x, nwEnd.y - 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (!hasWestRoom && r.h >= 2) {
    drawWallWindows(r.x, r.y, r.h, 'west', hWest, w);
  }

  const hasNorthRoom = unlocked.some(o => o.id !== r.id && o.y + o.h === r.y && o.x < r.x + r.w && o.x + o.w > r.x);
  const hNorth = hasNorthRoom ? 12 : WALL_H;

  const neStart = toIso(r.x, r.y);
  const neEnd = toIso(r.x + r.w, r.y);

  drawPoly([
    neStart,
    neEnd,
    { x: neEnd.x, y: neEnd.y - hNorth },
    { x: neStart.x, y: neStart.y - hNorth }
  ], wallRightCol, 'rgba(0,0,0,0.32)', 1);

  drawPoly([
    { x: neStart.x, y: neStart.y - hNorth },
    { x: neEnd.x, y: neEnd.y - hNorth },
    { x: neEnd.x + thickness, y: neEnd.y - hNorth - thickness * 0.5 },
    { x: neStart.x + thickness, y: neStart.y - hNorth - thickness * 0.5 }
  ], wallTopCol, 'rgba(0,0,0,0.25)', 0.8);

  ctx.strokeStyle = w.accent || 'rgba(255,255,255,0.2)';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(neStart.x, neStart.y - 2);
  ctx.lineTo(neEnd.x, neEnd.y - 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (!hasNorthRoom && r.w >= 2) {
    drawWallWindows(r.x, r.y, r.w, 'north', hNorth, w);
  }

  const cornerH = Math.max(hWest, hNorth);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(neStart.x, neStart.y);
  ctx.lineTo(neStart.x, neStart.y - cornerH);
  ctx.stroke();
}

function drawWallWindows(rx, ry, len, side, wallH, w) {
  ctx.save();
  for (let i = 0; i < len; i++) {
    if (i % 2 === 1) continue;
    const pA = side === 'west' ? toIso(rx, ry + i + 0.25) : toIso(rx + i + 0.25, ry);
    const pB = side === 'west' ? toIso(rx, ry + i + 0.75) : toIso(rx + i + 0.75, ry);
    const winTop = wallH - 7;
    const winBot = 11;

    let glassCol = 'rgba(186, 230, 253, 0.55)';
    if (G.world === 'cyber') glassCol = 'rgba(6, 182, 212, 0.65)';
    else if (G.world === 'egypt') glassCol = 'rgba(251, 191, 36, 0.45)';
    else if (G.world === 'space') glassCol = 'rgba(192, 132, 252, 0.5)';
    else if (G.world === 'classic') glassCol = 'rgba(254, 240, 138, 0.45)';

    drawPoly([
      { x: pA.x, y: pA.y - winBot },
      { x: pB.x, y: pB.y - winBot },
      { x: pB.x, y: pB.y - winTop },
      { x: pA.x, y: pA.y - winTop }
    ], glassCol, w.wallTop || '#ffffff', 1.2);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pA.x + (pB.x - pA.x) * 0.25, pA.y - winBot - 3);
    ctx.lineTo(pA.x + (pB.x - pA.x) * 0.55, pA.y - winTop + 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLockedRoom(r, w) {
  const p0 = toIso(r.x, r.y);
  const p1 = toIso(r.x + r.w, r.y);
  const p2 = toIso(r.x + r.w, r.y + r.h);
  const p3 = toIso(r.x, r.y + r.h);

  ctx.save();
  ctx.setLineDash([5, 5]);
  drawPoly([p0, p1, p2, p3], 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.28)', 1.5);
  ctx.setLineDash([]);

  const mid = toIso(r.x + r.w / 2, r.y + r.h / 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(mid.x - 42, mid.y - 16, 84, 32, 8);
  ctx.fill();
  ctx.strokeStyle = w.accent || 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🔒 ${r.name}`, mid.x, mid.y - 2);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`$${fmt(r.cost)}`, mid.x, mid.y + 10);
  ctx.restore();
}

// ===== NÁBYTOK A VYBAVENIE MIESTNOSTÍ =====
function drawRoomProps(r) {
  const mid = toIso(r.x + r.w / 2, r.y + r.h / 2);
  ctx.fillStyle = 'rgba(15,23,42,0.45)';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${r.icon} ${r.name}`, mid.x, mid.y - 2);

  if (r.type === 'lobby') {
    const desk = toIso(8, 7.2);
    drawIsoBox(desk.x, desk.y, 34, 16, 16, '#92400e', '#78350f', '#b45309');
    ctx.font = '13px sans-serif';
    ctx.fillText('🛎️', desk.x, desk.y - 18);

    const wash = toIso(10.1, 8.8);
    drawIsoBox(wash.x, wash.y, 18, 16, 18, '#e2e8f0', '#94a3b8', '#f8fafc');
    ctx.fillStyle = G.washTimer > 0 ? '#38bdf8' : '#334155';
    ctx.beginPath();
    ctx.arc(wash.x + 4, wash.y - 7, 5, 0, Math.PI * 2);
    ctx.fill();
    if (G.laundryBasket > 0) {
      ctx.font = '12px sans-serif';
      ctx.fillText(`🧺${G.laundryBasket}`, wash.x - 16, wash.y - 6);
    }

    const linen = toIso(5.8, 8.8);
    drawIsoBox(linen.x, linen.y, 18, 14, 15, '#cbd5e1', '#94a3b8', '#f1f5f9');
    ctx.font = '12px sans-serif';
    ctx.fillText(`🧻${G.cleanTowels}`, linen.x, linen.y - 17);
  }

  if (r.type === 'guest' || r.type === 'vip') {
    const bp = toIso(r.bedX, r.bedY);
    const bedCol = r.type === 'vip' ? '#9333ea' : '#2563eb';
    drawIsoBox(bp.x, bp.y, 26, 20, 10, bedCol, shade(bedCol, -25), r.dirty ? '#78716c' : '#f8fafc');
    if (r.dirty) {
      ctx.font = '14px sans-serif';
      ctx.fillText('🧹💩', bp.x, bp.y - 16);
    } else if (!r.hasTowel) {
      ctx.font = '13px sans-serif';
      ctx.fillText('❗🧻', bp.x, bp.y - 16);
    } else if (r.occupied) {
      ctx.font = '13px sans-serif';
      ctx.fillText('💤', bp.x, bp.y - 16);
    }
  }

  if (r.type === 'cafe' || r.type === 'bar') {
    const cp = toIso(r.x + 2, r.y + 1.5);
    drawIsoBox(cp.x, cp.y, 28, 14, 15, '#78350f', '#451a03', '#b45309');
    ctx.font = '14px sans-serif';
    ctx.fillText(r.type === 'bar' ? '🍸' : '☕', cp.x, cp.y - 17);
  }
  if (r.type === 'pool') {
    const pp = toIso(r.x + 2.5, r.y + 2);
    drawPoly([
      { x: pp.x, y: pp.y - 18 },
      { x: pp.x + 36, y: pp.y },
      { x: pp.x, y: pp.y + 18 },
      { x: pp.x - 36, y: pp.y }
    ], '#0ea5e9', '#e0f2fe', 2);
  }
  if (r.type === 'gym') {
    const gp = toIso(r.x + 2, r.y + 2);
    ctx.font = '18px sans-serif';
    ctx.fillText('🏋️', gp.x, gp.y - 4);
  }
  if (r.type === 'spa') {
    const sp = toIso(r.x + 2.5, r.y + 2);
    ctx.font = '18px sans-serif';
    ctx.fillText('♨️', sp.x, sp.y - 4);
  }
  if (r.type === 'casino') {
    const cap = toIso(r.x + 2, r.y + 2);
    ctx.font = '18px sans-serif';
    ctx.fillText('🎰', cap.x, cap.y - 4);
  }
}

function drawIsoBox(cx, cy, w, d, h, leftCol, rightCol, topCol) {
  const hw = w / 2, hh = d / 2;
  drawPoly([
    { x: cx - hw, y: cy - h },
    { x: cx, y: cy + hh - h },
    { x: cx, y: cy + hh },
    { x: cx - hw, y: cy }
  ], leftCol, 'rgba(0,0,0,0.2)');
  drawPoly([
    { x: cx + hw, y: cy - h },
    { x: cx, y: cy + hh - h },
    { x: cx, y: cy + hh },
    { x: cx + hw, y: cy }
  ], rightCol, 'rgba(0,0,0,0.2)');
  drawPoly([
    { x: cx, y: cy - hh - h },
    { x: cx + hw, y: cy - h },
    { x: cx, y: cy + hh - h },
    { x: cx - hw, y: cy - h }
  ], topCol, 'rgba(0,0,0,0.18)');
}

// ===== POSTAVY (HOSTIA, ZAMESTNANCI, HRÁČI) =====
function drawPerson(gx, gy, shirt, skin, hair, bob, label, carry) {
  const p = toIso(gx, gy);
  const y = p.y - bob;

  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 3, 9, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(p.x - 4, y - 6, 3, 7);
  ctx.fillRect(p.x + 1, y - 6, 3, 7);

  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(p.x - 6, y - 18, 12, 13, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(p.x, y - 23, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(p.x, y - 25, 6, Math.PI, Math.PI * 2);
  ctx.fill();

  if (carry) {
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(carry, p.x + 10, y - 16);
  }
  if (label) {
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 2.5;
    ctx.strokeText(label, p.x, y - 33);
    ctx.fillText(label, p.x, y - 33);
  }
}

function drawGuest(g) {
  const bob = Math.abs(Math.sin(g.walkT || 0)) * 2.5;
  let icon = '';
  if (g.state === 'toDesk' || g.state === 'waitDesk') icon = '🛎️';
  else if (g.state === 'needTowel') icon = '🧻';
  else if (g.state === 'waitService') icon = '☕';
  drawPerson(g.x, g.y, g.color, g.skin, g.hair, bob, icon, g.vip ? '👑' : '');
}

function drawStaff(s) {
  const bob = Math.abs(Math.sin(s.walkT || 0)) * 2.5;
  const cols = { maid: '#ec4899', reception: '#0ea5e9', porter: '#f59e0b', barista: '#10b981' };
  const icons = { maid: '🧹', reception: '🤵', porter: '🧳', barista: '👨‍🍳' };
  drawPerson(s.x, s.y, cols[s.role] || '#64748b', '#fde68a', '#1e293b', bob, icons[s.role], s.carryIcon || '');
}

function drawPlayer(p, isPeer) {
  const bob = Math.abs(Math.sin(p.walkT || 0)) * 3;
  let carry = '';
  if (p.carryType === 'dirty') carry = `🧺${p.carryCount}`;
  else if (p.carryType === 'clean') carry = `🧻${p.carryCount}`;
  drawPerson(
    p.x, p.y,
    isPeer ? '#ec4899' : '#3b82f6',
    '#fed7aa',
    isPeer ? '#fef08a' : '#1e293b',
    bob,
    isPeer ? 'P2' : 'TY',
    carry
  );
}

// ===== PLÁVAJÚCE TEXTY A EFEKTY =====
function drawFx() {
  G.floats.forEach(f => {
    const p = toIso(f.x, f.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, p.x, p.y - 26 - (1 - f.life) * 24);
    ctx.fillStyle = f.color || '#fde047';
    ctx.fillText(f.text, p.x, p.y - 26 - (1 - f.life) * 24);
    ctx.restore();
  });
}

function getRoomAt(gx, gy) {
  return G.rooms.find(r => r.unlocked && gx >= r.x && gx < r.x + r.w && gy >= r.y && gy < r.y + r.h);
}

function rrect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
