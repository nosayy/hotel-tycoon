const {test,expect}=require('@playwright/test');
test.use({viewport:{width:393,height:851}});
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{
    const frame=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>callback.name==='loop'?0:frame(callback);
    navigator.vibrate=()=>false;
  });
});

async function start(page){
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await page.locator('#bn').click();
  await expect(page.locator('#menu')).toBeHidden();
  await page.evaluate(()=>{upUI();draw(0);});
}
async function menu(page){
  await page.locator('#mobileHudMenuBtn').click();
  await page.locator('[data-mobile-action="menuBtn"]').click();
}

test('PR7 exposes three isolated save slots and restores the selected game',async({page})=>{
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-save-slot]')).toHaveCount(3);
  await page.locator('[data-save-slot="2"]').click();
  await expect(page.locator('[data-save-slot="2"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#bn').click();await expect(page.locator('#menu')).toBeHidden();
  await page.evaluate(()=>{G.S.money=3210;save();});
  await menu(page);
  await expect(page.locator('#menu')).toBeVisible();
  await page.locator('[data-save-slot="0"]').click();
  await page.locator('#bn').click();await expect(page.locator('#menu')).toBeHidden();
  expect(await page.evaluate(()=>G.S.money)).toBe(0);
  await menu(page);
  await page.locator('[data-save-slot="2"]').click();
  await page.locator('#bc').click();
  expect(await page.evaluate(()=>G.S.money)).toBe(3210);
  expect(await page.evaluate(()=>getActiveSaveSlot())).toBe(2);
});

test('PR7 accessible mobile tools toggle heatmap and contrast and download a canvas postcard',async({page})=>{
  await start(page);
  await expect(page.locator('#c')).toHaveAttribute('aria-label',/WASD/);
  await page.locator('#mobileHudMenuBtn').click();
  await page.locator('#heatmapBtn').click();
  await expect(page.locator('#heatmapBtn')).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>document.body.classList.contains('heatmap-enabled'))).toBe(true);
  await page.locator('#contrastBtn').click();
  await expect(page.locator('#contrastBtn')).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>document.body.classList.contains('high-contrast'))).toBe(true);
  const download=page.waitForEvent('download');
  await page.locator('#postcardBtn').click();
  expect((await download).suggestedFilename()).toMatch(/hotel-tycoon-v4\.0\.0-1\.png/);
  expect(await page.evaluate(()=>document.body.classList.contains('photo-mode'))).toBe(false);
  await page.keyboard.press('h');
  await expect(page.locator('#heatmapBtn')).toHaveAttribute('aria-pressed','false');
  await page.keyboard.press('c');
  expect(await page.evaluate(()=>document.body.classList.contains('high-contrast'))).toBe(false);
});

test('PR7 gamepad stick moves the player and buttons trigger supported actions',async({page})=>{
  await start(page);
  await page.evaluate(()=>{
    const buttons=Array.from({length:16},()=>({pressed:false}));
    const pad={connected:true,axes:[0.7,0],buttons};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    window.__mockPad=pad;
  });
  await page.evaluate(()=>pollGamepad());
  expect(await page.evaluate(()=>jv[0])).toBeGreaterThan(0.6);
  await page.evaluate(()=>{window.__mockPad.buttons[0].pressed=true;pollGamepad();});
  expect(await page.evaluate(()=>sprintLocal.active)).toBeGreaterThan(0);
  await page.evaluate(()=>{window.__mockPad.buttons.forEach(b=>b.pressed=false);pollGamepad();window.__mockPad.buttons[3].pressed=true;pollGamepad();});
  await page.evaluate(()=>upUI());
  expect(await page.evaluate(()=>document.body.classList.contains('up-open'))).toBe(true);
});

test('PR7 shortcut remapping persists and accepts no movement keys',async({page})=>{
  await start(page);
  await page.locator('#mobileHudMenuBtn').click();
  await page.locator('#shortcutsBtn').click();
  await expect(page.locator('#shortcutDialog')).toBeVisible();
  const field=page.locator('[data-shortcut-action="heatmapBtn"]');
  await field.focus();await page.keyboard.press('w');
  await expect(field).toHaveValue('KeyH');
  await page.keyboard.press('j');await expect(field).toHaveValue('KeyJ');
  await page.keyboard.press('Escape');
  await expect(page.locator('#shortcutDialog')).not.toBeVisible();
  await page.keyboard.press('j');
  expect(await page.evaluate(()=>heatmapEnabled)).toBe(true);
  await page.reload({waitUntil:'domcontentloaded'});
  expect(await page.evaluate(()=>shortcutBindings.heatmapBtn)).toBe('KeyJ');
});

test('PR7 all six worlds render tiered buildings and heatmap without browser errors',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page);
  for(let world=0;world<6;world++){
    const result=await page.evaluate(world=>{
      G.S.worldId=world;G.S.unlockedWorlds[world]=1;
      syncWorldLayoutGlobals(world);resetWorldEntities(world);
      const state=getWorldState();state.built=bl().length;state.rl=state.rl.map(()=>3);
      state.al=Object.fromEntries(Object.keys(state.al).map(key=>[key,3]));
      G.S.settings.heatmap=true;bgDirty=true;draw(.05);
      return cv.toDataURL('image/png').length;
    },world);
    expect(result).toBeGreaterThan(10000);
  }
  expect(errors).toEqual([]);
});

test('PR7 updates save slot accessible labels and canvas instructions in four languages',async({page})=>{
  await page.goto('/',{waitUntil:'domcontentloaded'});
  for(const [language,label]of[['en','Save slot 1'],['cz','Slot uložení 1'],['ru','Слот сохранения 1'],['sk','Slot uloženia 1']]){
    await page.evaluate(language=>setLanguage(language),language);
    await expect(page.locator('[data-save-slot="0"]')).toHaveAttribute('aria-label',label);
    await expect(page.locator('#c')).toHaveAttribute('aria-label',/WASD|WASD/);
  }
});
