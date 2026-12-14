const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 393, height: 851 } });

async function boot(page, query = ''){
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.addInitScript(() => {
    // Drive simulation explicitly, without real-time canvas animation or vibration.
    const nativeFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => callback.name === 'loop' ? 0 : nativeFrame(callback);
    navigator.vibrate = () => false;
  });
  await page.goto('/' + query, {waitUntil:'domcontentloaded'});
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  await page.locator('#bn').click();
  await page.evaluate(() => { upUI(); draw(0); });
}

test('PR6 mobile tutorial follows construction, staff, chapter and HQ', async ({page}) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await boot(page);
  await expect(page.locator('#tutorialPanel')).toContainText('Tutoriál 1/4');
  expect(await page.evaluate(()=>{
    const a=$('tutorialPanel').getBoundingClientRect(),b=$('dailyChallengeBanner').getBoundingClientRect();
    return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  })).toBe(false);
  await page.locator('#tutorialAction').click();
  const focus=await page.evaluate(()=>{const spot=buildSpot();return [spot[0]+spot[2]/2,spot[1]+spot[3]/2];});
  expect(await page.evaluate(() => [camX,camY])).toEqual(focus);
  await page.evaluate(() => draw(.1));
  expect(await page.evaluate(() => [camX,camY])).toEqual(focus);
  await page.evaluate(() => { getWorldState().built=1; upUI(); });
  await expect(page.locator('#tutorialPanel')).toContainText('Tutoriál 2/4');
  await page.locator('#tutorialAction').click();
  await expect(page.locator('body')).toHaveClass(/up-open/);
  expect(await page.evaluate(() => activeUpTab)).toBe('hire');
  await page.locator('#upClose').click();
  await page.evaluate(() => { G.S.staff.rec=1; upUI(); });
  await expect(page.locator('#tutorialPanel')).toContainText('Tutoriál 3/4');
  await page.evaluate(() => {
    getWorldState().built=4; G.S.stats.guests=8;
    doClaimChapter(0,'pr6-tutorial-chapter'); upUI();
  });
  await expect(page.locator('#tutorialPanel')).toContainText('Tutoriál 4/4');
  await page.locator('#tutorialAction').click();
  await expect(page.locator('body')).toHaveClass(/hq-open/);
  await page.evaluate(() => upUI());
  await expect(page.locator('#tutorialPanel')).toBeHidden();
  expect(errors).toEqual([]);
});

test('PR6 daily challenge rewards resources once and persists through reload', async ({page}) => {
  await boot(page);
  const expected = await page.evaluate(() => {
    const ch=getDailyChallenge(); G.S.stats[ch.stat]=ch.baseline+ch.target; upUI();
    return {amount:ch.resourceReward,world:ch.rewardWorld};
  });
  await page.locator('#dailyChallengeBanner .daily-challenge-claim').click();
  expect(await page.evaluate(w=>getWorldState(w).resource,expected.world)).toBe(expected.amount);
  await page.reload();
  await page.locator('#bc').click();
  await page.evaluate(()=>upUI());
  expect(await page.evaluate(()=>getDailyChallenge().claimed)).toBe(true);
  await expect(page.locator('#dailyChallengeBanner .daily-challenge-claim')).toHaveCount(0);
});

test('PR6 debug buttons operate on mobile and reject guest actions', async ({page}) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page,'?debug=1');
  await page.locator('#dbgFab').click();
  const startingMoney = await page.evaluate(()=>G.S.money);
  await page.locator('#dbgAmount').fill('100');
  await page.locator('[data-debug-action="money"]').click();
  expect(await page.evaluate(()=>G.S.money)).toBe(startingMoney + 100);
  await page.locator('[data-debug-action="resources"]').click();
  expect(await page.evaluate(()=>G.S.worlds.map(w=>w.resource))).toEqual([100,100,100,100,100,100]);
  await page.locator('#dbgBranch').selectOption('1');
  await page.locator('[data-debug-action="branch"]').click();
  expect(await page.evaluate(()=>curWorldId())).toBe(1);
  await page.locator('[data-debug-action="tide"]').click();
  expect(await page.evaluate(()=>getWorldState().env.tide)).toBe(1);
  const before=await page.evaluate(()=>getDailyChallenge().day);
  await page.locator('[data-debug-action="day"]').click();
  expect(await page.evaluate(()=>getDailyChallenge().day)).not.toBe(before);
  await page.locator('[data-debug-action="weather"]').click();
  await page.locator('[data-debug-action="weather"]').click();
  expect(await page.evaluate(()=>getWorldState().env.rain)).toBe(true);
  await page.locator('[data-debug-action="event"]').click();
  expect(await page.evaluate(()=>ensureDynEvents().active.type)).toBe('blackout');
  await page.locator('[data-debug-action="chapter"]').click();
  expect(await page.evaluate(()=>getWorldState().chaptersClosed)).toBe(1);
  expect(await page.evaluate(()=>{role='guest';return runDebugAction('money',1000);})).toBe(false);
  expect(errors).toEqual([]);
});

test('PR6 normal URL exposes no debug tools; skipped tutorial stays skipped', async ({page}) => {
  await boot(page);
  await expect(page.locator('#dbgTools')).toHaveCount(0);
  await page.locator('#tutorialSkip').click();
  await expect(page.locator('#tutorialPanel')).toBeHidden();
  await page.reload(); await page.locator('#bc').click(); await page.evaluate(()=>upUI());
  await expect(page.locator('#tutorialPanel')).toBeHidden();
});

test('PR6 tutorial and daily texts change across all four languages', async ({page}) => {
  await boot(page);
  for(const [language,label] of [['en','Tutorial 1/4'],['cz','Tutoriál 1/4'],['ru','Обучение 1/4'],['sk','Tutoriál 1/4']]){
    await page.evaluate(language=>{setLanguage(language);upUI();},language);
    await expect(page.locator('#tutorialPanel')).toContainText(label);
    const text=await page.locator('#dailyChallengeBanner').innerText();
    expect(text.length).toBeGreaterThan(10);
  }
});
