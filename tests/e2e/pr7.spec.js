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
  expect(await page.evaluate(()=>G.S.money)).toBe(1200);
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
  expect((await download).suggestedFilename()).toMatch(/hotel-tycoon-v\d+\.\d+\.\d+-1\.png/);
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
  await expect(page.locator('#c')).toBeFocused();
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

test('PR7.2 separates Co-op and Solo saves and deletes selected slots only after confirmation',async({page})=>{
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
    const old=fresh();old.S.money=9876;
    localStorage.setItem('mph_ult_1160_coop',JSON.stringify({saveVersion:SAVE_VERSION,S:old.S}));
    refreshCoopSaveButton();
  });
  await expect(page.locator('[data-coop-save-slot="0"]')).toContainText(/9,?876/);
  await expect(page.locator('#coopSaveSlotStatus')).toContainText('hotel');
  await expect(page.locator('#continueCoopBtn')).toBeVisible();
  await expect(page.locator('#bc')).toBeHidden();
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#deleteCoopSaveBtn').click();
  await expect(page.locator('#deleteCoopSaveBtn')).toBeDisabled();
  expect(await page.evaluate(()=>localStorage.getItem('mph_ult_1160_coop_slot_1'))).toBeNull();
  await page.evaluate(()=>{
    const solo=fresh();
    localStorage.setItem('mph_ult_1160_slot_1',JSON.stringify({saveVersion:SAVE_VERSION,S:solo.S}));
    refreshSaveButton();
  });
  await expect(page.locator('#bc')).toBeVisible();
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#deleteSaveBtn').click();
  await expect(page.locator('#deleteSaveBtn')).toBeDisabled();
  expect(await page.evaluate(()=>localStorage.getItem('mph_ult_1160_slot_1'))).toBeNull();
});

test('PR7.2 tutorial opens hiring and long panels keep close at the top',async({page})=>{
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await page.locator('#bn').click();
  await page.evaluate(()=>{G.S.tutorial.step=1;tutorialAction();});
  await expect(page.locator('#up')).toBeVisible();
  await expect(page.locator('#hrec')).toBeVisible();
  await expect(page.locator('#hrec')).toBeEnabled();
  await page.locator('#upClose').click();
  await page.locator('#mobileHudMenuBtn').click();
  await page.locator('[data-mobile-action="staffBtn"]').click();
  const box=page.locator('#staffModal .modal-box');
  const close=box.locator('.modal-sticky-close');
  await box.evaluate(el=>{
    const filler=document.createElement('div');filler.style.height='1400px';el.insertBefore(filler,el.lastElementChild);
    el.scrollTop=el.scrollHeight;
  });
  await expect(close).toBeInViewport();
  await close.click();
  await expect(page.locator('#staffModal')).toBeHidden();
});

test('PR7.2 daily reward claim hides its HUD banner and appears in the calendar',async({page})=>{
  await start(page);
  await page.evaluate(()=>{
    const challenge=getDailyChallenge();
    G.S.stats[challenge.stat]=(G.S.stats[challenge.stat]||0)+challenge.target;
    getDailyChallenge();upUI();
  });
  const claim=page.locator('#dailyChallengeBanner .daily-challenge-claim');
  await expect(claim).toBeVisible();
  await claim.click();
  await expect(page.locator('#dailyChallengeBanner')).toBeHidden();
  expect(await page.evaluate(()=>G.S.dailyChallenge.claimed)).toBe(true);
  await page.locator('#mobileHudMenuBtn').click();
  await page.locator('#dailyCalendarBtn').click();
  await expect(page.locator('#dailyCalendarModal')).toBeVisible();
  await expect(page.locator('#dailyCalendarGrid .claimed')).toHaveCount(1);
  await page.locator('#dailyCalendarClose').click();
  await expect(page.locator('#dailyCalendarModal')).toBeHidden();
});

test('PR7.2 chapter banner is clear, actionable, and hides after reward claim',async({page})=>{
  await start(page);
  await page.evaluate(()=>{
    getWorldState(0).built=4;
    G.S.stats.guests=8;
    upUI();
  });
  await expect(page.locator('#chapterBanner')).toBeVisible();
  await expect(page.locator('#chapterBanner .chapter-description')).toContainText('Postav');
  await page.locator('#chapterBanner .daily-challenge-claim').click();
  await expect(page.locator('#chapterBanner')).toBeHidden();
  expect(await page.evaluate(()=>getWorldState(0).chapterClaimed.city_1)).toBe(true);
});
