'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { expect, test } = require('@playwright/test');
const { createGame } = require('../helpers/game-harness.cjs');

const WORLD_IDS = ['city', 'beach', 'ski', 'palace', 'futuristic', 'safari'];

test('mobile menu, vehicle visibility and six biome snapshots', async ({ page }) => {
  const runtimeErrors = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  page.on('console', message => {
    if(message.type() === 'error') runtimeErrors.push(message.text());
  });
  // The screenshot audit does not test sound; mute it before the first click
  // so headless Chromium's missing audio device cannot masquerade as a game error.
  await page.addInitScript(() => localStorage.setItem('hotel_tycoon_audio', JSON.stringify({
    mode: 'mute', sfxVol: 0, musVol: 0
  })));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?audit=1');
  await expect(page.locator('#menu')).toBeVisible();

  const menuAudit = await page.evaluate(() => {
    const menu = document.querySelector('#menu');
    const buttons = [...menu.querySelectorAll('button')].filter(button => {
      const rect = button.getBoundingClientRect();
      return getComputedStyle(button).display !== 'none' && rect.width > 0 && rect.height > 0;
    });
    const overlaps = [];
    for(let i = 0; i < buttons.length; i++){
      for(let j = i + 1; j < buttons.length; j++){
        const a = buttons[i].getBoundingClientRect(), b = buttons[j].getBoundingClientRect();
        if(Math.min(a.right,b.right) - Math.max(a.left,b.left) > 1
          && Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top) > 1){
          overlaps.push([buttons[i].id || buttons[i].textContent, buttons[j].id || buttons[j].textContent]);
        }
      }
    }
    const overflowing = [...menu.querySelectorAll('button,.menu-badge,.menu-sub')].filter(el => el.scrollWidth > el.clientWidth + 2);
    return {
      width: document.documentElement.scrollWidth,
      overlaps,
      overflowing: overflowing.map(el => el.id || el.className),
      slots: getComputedStyle(document.querySelector('.save-slot-row')).gridTemplateColumns
    };
  });
  expect(menuAudit.width).toBeLessThanOrEqual(390);
  expect(menuAudit.overlaps).toEqual([]);
  expect(menuAudit.overflowing).toEqual([]);

  await page.locator('#bn').click();
  if(await page.locator('#confYes').isVisible()) await page.locator('#confYes').click();
  await expect(page.locator('#menu')).toBeHidden();
  await page.evaluate(() => {
    if(G?.S?.tutorial) G.S.tutorial.skipped = true;
    if(typeof tutorialCameraFocus !== 'undefined') tutorialCameraFocus = null;
    document.querySelector('#tutorialPanel')?.setAttribute('hidden', '');
  });
  const screenshotDir = path.join(__dirname, '..', 'screenshots');
  fs.mkdirSync(screenshotDir, { recursive: true });
  await page.evaluate(() => {
    G.S.unlockedWorlds = [1,1,1,1,1,1];
    G.S.worlds.forEach((worldState, index) => {
      worldState.built = Math.min(8, WORLD_BUILDS[index].length);
      worldState.rl = worldState.rl.map(level => Math.max(1, level));
    });
    window.requestAnimationFrame = () => 0;
    loopRunning = false;
  });
  await page.waitForTimeout(40);
  const hudPalettes = [];
  for(let index = 0; index < WORLD_IDS.length; index++){
    const selection = await page.evaluate(worldId => {
      doSelectWorld(worldId, 'visual-audit-world-' + worldId);
      camX = 580; camY = 940;
      targetZoom = camZoom = 0.92;
      G.fx.length = 0; G.bl.length = 0; G.it.length = 0;
      draw(0.016);
      return { worldId: G.S.worldId, theme: document.body.dataset.world };
    }, index);
    expect(selection.worldId).toBe(index);
    expect(selection.theme).toBe(WORLD_IDS[index]);
    hudPalettes.push(await page.locator('#hudMoney').evaluate(element => ({
      frame: getComputedStyle(document.body).getPropertyValue('--ui-frame').trim(),
      border: getComputedStyle(element).borderTopColor,
      background: getComputedStyle(element).backgroundImage
    })));
    await page.screenshot({
      path: path.join(screenshotDir, `full-visual-${WORLD_IDS[index]}.png`),
      animations: 'disabled'
    });
    await page.evaluate(() => {
      $('menu').style.display = 'flex';
      updateTopBarsVisibility();
      draw(0.016);
    });
    await page.screenshot({
      path: path.join(screenshotDir, `full-menu-${WORLD_IDS[index]}.png`),
      animations: 'disabled'
    });
    await page.evaluate(() => {
      $('menu').style.display = 'none';
      updateTopBarsVisibility();
    });
  }
  expect(new Set(hudPalettes.map(palette => palette.frame)).size).toBe(6);
  expect(new Set(hudPalettes.map(palette => palette.background)).size).toBe(6);

  const vehiclePixels = await page.evaluate(() => {
    doSelectWorld(0, 'visual-audit-car');
    G.p[0].x = 580; G.p[0].y = 1100;
    G.cars = [{ id: 999, x: 580, y: 1320, targetX: 580, state: 'drop', color: '#facc15', isTaxi: true, guestPending: false, waitT: 0 }];
    if(G.bus) G.bus.active = false;
    camX = 580; camY = 1100; targetZoom = camZoom = 1;
    draw(0.016);
    const metrics = vehicleVisualAudit[0];
    const rect = cv.getBoundingClientRect(), dpr = cv.width / rect.width;
    const px = (worldX, worldY) => [
      Math.max(0, Math.min(cv.width - 1, Math.round((rect.width / 2 + (worldX - camX) * camZoom) * dpr))),
      Math.max(0, Math.min(cv.height - 1, Math.round((rect.height / 2 + (worldY - camY) * camZoom) * dpr)))
    ];
    const body = px(580, 1324), road = px(580, 1400);
    const ctx = cv.getContext('2d');
    const color = point => [...ctx.getImageData(point[0], point[1], 1, 1).data].slice(0,3);
    const bodyRGB = color(body), roadRGB = color(road);
    const contrast = Math.abs(bodyRGB[0]-roadRGB[0]) + Math.abs(bodyRGB[1]-roadRGB[1]) + Math.abs(bodyRGB[2]-roadRGB[2]);
    return { metrics, bodyRGB, roadRGB, contrast };
  });
  expect(vehiclePixels.metrics.width).toBeGreaterThanOrEqual(60);
  expect(vehiclePixels.metrics.alpha).toBe(1);
  expect(vehiclePixels.metrics.contrast).toBe(true);
  expect(vehiclePixels.contrast).toBeGreaterThan(50);

  await page.evaluate(() => document.body.classList.add('modal-prestige'));
  const prestigeHeader = await page.evaluate(() => {
    const box = document.querySelector('#prestigeModal .modal-box');
    const title = box.querySelector('.modal-title'), close = box.querySelector('.modal-sticky-close');
    return {
      paddingRight: parseFloat(getComputedStyle(title).paddingRight),
      closeTop: close.getBoundingClientRect().top,
      titleTop: title.getBoundingClientRect().top,
      closeHeight: close.getBoundingClientRect().height
    };
  });
  expect(prestigeHeader.paddingRight).toBeGreaterThanOrEqual(48);
  expect(prestigeHeader.closeTop).toBeLessThanOrEqual(prestigeHeader.titleTop + 2);
  expect(prestigeHeader.closeHeight).toBeGreaterThanOrEqual(40);
  await page.evaluate(() => document.body.classList.remove('modal-prestige'));
  expect(runtimeErrors).toEqual([]);
});

test('NPC movement and transient arrays stay bounded under a deterministic simulation', () => {
  const game = createGame({ seed: 42, worldId: 0 });
  game.run(`for(let i=0;i<6;i++) spawnGuestAtEntrance(false,false,0,false,460+i*8,1200);`);
  const initial = game.run(`({x:G.gs[0].x,y:G.gs[0].y})`);
  game.advance(0.05, 400);
  const after = game.run(`({
    moved:G.gs[0].x!==${initial.x} || G.gs[0].y!==${initial.y},
    particles:G.fx.length, coins:G.bl.length, trails:G.it.length
  })`);
  expect(after.moved).toBe(true);
  game.run(`for(let i=0;i<100;i++){
    fx(580,900,'audit'); G.bl.push({x:0,y:0,p:0,t:0,d:.38}); G.it.push({x:0,y:0,tx:1,ty:1,t:0});
  }`);
  game.advance(0.05, 12);
  const bounded = game.run(`({particles:G.fx.length,coins:G.bl.length,trails:G.it.length})`);
  expect(bounded.particles).toBeLessThanOrEqual(28);
  expect(bounded.coins).toBeLessThanOrEqual(100);
  expect(bounded.trails).toBeLessThanOrEqual(100);
  expect(game.errors).toEqual([]);
});

test('player, occupied bed and cash collection have visible motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?audit=1');
  await page.locator('#bn').click();
  if(await page.locator('#confYes').isVisible()) await page.locator('#confYes').click();
  await expect(page.locator('#menu')).toBeHidden();
  await page.waitForFunction(() => typeof drawPerson === 'function');
  const motion = await page.evaluate(() => {
    lastWalkDustAt = 0;
    drawPerson(580, 930, '#1e3a8a', .8, true, 'Audit', '#fcd34d', '#1e293b', '', {}, '', 0, 'player1');
    const ctx = cv.getContext('2d');
    const cx = Math.floor(cv.width / 2), cy = Math.floor(cv.height / 2);
    const renderWalk = phase => {
      ctx.clearRect(cx - 36, cy - 48, 72, 72);
      drawPerson(cx, cy, '#1e3a8a', phase, true, 'Audit', '#fcd34d', '#1e293b', '', {}, '', 0, 'player1');
      return ctx.getImageData(cx - 36, cy - 48, 72, 72).data;
    };
    const early = renderWalk(.8), later = renderWalk(2.4);
    let walkPixelChanges = 0;
    for(let i = 0; i < early.length; i++) if(early[i] !== later[i]) walkPixelChanges++;
    const bedEarly = getBedMotion(true, 2, .05);
    const bedLater = getBedMotion(true, 2, .55);
    const coin = getMoneyFlightPoint({ x: 100, y: 200, t: .62, d: .62 }, 38, 42);
    return { walkPixelChanges, bedDelta: Math.abs(bedEarly.clothLift - bedLater.clothLift), coin };
  });
  expect(motion.walkPixelChanges).toBeGreaterThan(0);
  expect(motion.bedDelta).toBeGreaterThan(.2);
  expect(motion.coin.x).toBeCloseTo(38, 5);
  expect(motion.coin.y).toBeCloseTo(42, 5);
});

test('HUD task and event toggles work independently and persist', async ({ page }) => {
  await page.goto('/?mocknet=1');
  await page.evaluate(() => {
    document.querySelector('#menu').style.display = 'none';
    updateTopBarsVisibility();
  });
  await page.locator('#hudTasksToggle').click();
  await expect(page.locator('body')).toHaveClass(/hud-tasks-hidden/);
  await expect(page.locator('body')).not.toHaveClass(/hud-events-hidden/);
  await page.locator('#hudEventsToggle').click();
  await expect(page.locator('body')).toHaveClass(/hud-events-hidden/);
  await expect(page.locator('#hudTasksToggle')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#hudEventsToggle')).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/hud-tasks-hidden/);
  await expect(page.locator('body')).toHaveClass(/hud-events-hidden/);
});

test('all guest archetypes and staff roles reach the character renderer', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hotel_tycoon_audio', JSON.stringify({
    mode: 'mute', sfxVol: 0, musVol: 0
  })));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?audit=1');
  await page.locator('#bn').click();
  if(await page.locator('#confYes').isVisible()) await page.locator('#confYes').click();
  await expect(page.locator('#menu')).toBeHidden();

  const rendered = await page.evaluate(() => {
    if(G?.S?.tutorial) G.S.tutorial.skipped = true;
    const guestTypes = Object.keys(GUEST_TYPES);
    const staffTypes = [...Object.keys(STAFF), 'plm'];
    G.gs = guestTypes.map((type, index) => ({
      id: 7000 + index,
      x: 180 + index * 260,
      y: 900,
      mode: 'q',
      rich: false,
      vip: false,
      bus: false,
      wt: 0,
      inZone: '',
      wps: [],
      navKey: '',
      wantIcon: '',
      prof: { t: type, nm: 'Audit Guest', appearance: null }
    }));
    G.npc = staffTypes.map((type, index) => ({
      k: type,
      i: index,
      x: 160 + index * 145,
      y: 1080,
      w: 0,
      mv: 0,
      walk: false,
      act: '',
      carry: 0
    }));

    const original = drawPerson;
    const renderedKinds = [];
    drawPerson = function(...args) {
      renderedKinds.push(args[12]);
      return original.apply(this, args);
    };
    try {
      draw(0.016);
    } finally {
      drawPerson = original;
    }
    return {
      guestTypes,
      staffTypes,
      guestDrawCalls: renderedKinds.filter(kind => kind === 'guest').length,
      staffDrawCalls: renderedKinds.filter(kind => kind === 'staff').length,
      canvasBytes: cv.toDataURL('image/png').length
    };
  });

  expect(rendered.guestTypes).toHaveLength(6);
  expect(rendered.staffTypes).toHaveLength(15);
  expect(rendered.guestDrawCalls).toBe(6);
  expect(rendered.staffDrawCalls).toBe(15);
  expect(rendered.canvasBytes).toBeGreaterThan(10000);
});

