const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function createGame(){
  const document = {
    addEventListener(){},
    getElementById(id){
      if(id === 'c') return { getContext(){ return {}; } };
      return {
        style: {},
        classList: { contains(){ return false; }, add(){}, remove(){}, toggle(){} },
        textContent: ''
      };
    },
    body: { classList: { contains(){ return false; }, add(){}, remove(){}, toggle(){} } }
  };
  const context = vm.createContext({
    document,
    localStorage: { getItem(){ return null; } },
    performance: { now(){ return 0; } },
    sfx: { alarm(){} },
    vibe(){},
    setTimeout(){},
    console,
    Math
  });
  for(const file of ['config.js', 'state.js', 'guests.js', 'economy.js', 'events.js', 'nav.js', 'sim.js']){
    const source = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
    vm.runInContext(source, context, { filename: file });
  }
  const langSource = fs.readFileSync(path.join(__dirname, '..', 'js', 'lang.js'), 'utf8');
  vm.runInContext(langSource, context, { filename: 'lang.js' });
  vm.runInContext('G = fresh()', context);
  return expression => vm.runInContext(expression, context);
}

test('incomplete wedding fails instead of paying a success reward', () => {
  const run = createGame();
  run(`G.S.money = 0; G.S.rate = 3; G.gs = [];
    G.dynEv.active = { type: 'wedding', batchId: 1, total: 3, served: 1, rem: 40, reward: 320, fine: 0, repLoss: 0.08 };
    updateDynamicEvents(0.01);`);
  assert.equal(run('G.dynEv.active'), null);
  assert.equal(run('G.S.money'), 0);
  assert.equal(run('G.S.rate'), 2.92);
});

test('event prestige skill increases event-category rewards', () => {
  const run = createGame();
  assert.equal(run(`G.S.pr.skills.eco_events = 4;
    const before = G.S.money; moneyCat(100, 0, 0, 'events'); G.S.money - before`), 160);
});

test('bill discount reduces actual operating costs', () => {
  const run = createGame();
  const noSkillCost = run(`(() => { G.S.money = 10000; G.S.worlds[0].built = 1;
    const before = G.S.money; updateEconomy(25); return before - G.S.money; })()`);
  const discountedCost = run(`(() => { G.S.money = 10000; G.S.eco.billTimer = 25; G.S.pr.skills.eco_bills = 5;
    const before = G.S.money; updateEconomy(25); return before - G.S.money; })()`);
  assert.ok(discountedCost < noSkillCost);
});

test('one guest satisfaction update changes hotel rating only once', () => {
  const run = createGame();
  assert.equal(run(`G.S.rate = 3;
    const guest = { x: 0, y: 0, prof: { t: 'tourist', nm: 'Test', b: 1, pat: 30, stay: 1, pick: 1,
      sat: { c: 100, k: 100, s: 100, f: 100, p: 100 } } };
    mood(guest, true); finishGuestSatisfaction(guest); G.S.rate`), 3.06);
});

test('service prices affect demand and guest price satisfaction', () => {
  const run = createGame();
  assert.equal(run(`G.S.prices.rest = 'prem'; getPriceDemandMult('rest')`), 0.86);
  assert.equal(run(`G.S.prices.wellness = 'lux'; getPriceDemandMult('shower')`), 0.88);
  assert.equal(run(`G.S.prices.cinema = 'vip'; getPriceDemandMult('cinema')`), 0.85);
  assert.equal(run(`G.S.prices.rest = 'prem';
    const guest = { prof: { t: 'tourist', nm: 'Test', b: 1, pat: 30, stay: 1, pick: 1,
      sat: { c: 80, k: 80, s: 80, f: 80, p: 80 } } };
    applyServicePriceSatisfaction(guest, 'rest'); guest.prof.sat.p`), 74);
});

test('player work prestige skill speeds up repair actions', () => {
  const run = createGame();
  const progress = run(`G.S.pr.skills.pl_fast = 4;
    const ev = { type: 'blackout', prog: 0, rem: 10 };
    G.dynEv.active = ev;
    const spot = getEventTargetSpot(ev);
    tryPlayerHandleEvent({ x: spot[0], y: spot[1], pr: 0 }, 0.1);
    ev.prog`);
  assert.ok(Math.abs(progress - 0.1184) < 1e-10);
});

test('all outfit names and descriptions are translated in supported languages', () => {
  const run = createGame();
  for(const lang of ['en', 'cz', 'ru']){
    assert.deepEqual(JSON.parse(run(`currentLang = '${lang}';
      JSON.stringify(OUTFITS.filter(outfit =>
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[${JSON.stringify(lang)}], outfit.name) ||
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[${JSON.stringify(lang)}], outfit.desc))
        .map(outfit => outfit.name))`)), []);
  }
});

test('all world building names and guest descriptions have translations', () => {
  const run = createGame();
  for(const lang of ['en', 'cz', 'ru']){
    assert.deepEqual(JSON.parse(run(`currentLang = '${lang}';
      JSON.stringify([...new Set([
        ...WORLD_BUILDS.flat().map(build => build[0]),
        ...Object.values(GUEST_TYPES).flatMap(guest => [guest.name, guest.desc])
      ])].filter(key => !Object.prototype.hasOwnProperty.call(TRANSLATIONS[${JSON.stringify(lang)}], key)))`)), []);
  }
});

test('worlds, themes, achievements, prestige skills and roles have translations', () => {
  const run = createGame();
  for(const lang of ['en', 'cz', 'ru']){
    assert.deepEqual(JSON.parse(run(`currentLang = '${lang}';
      JSON.stringify([
        ...WORLDS.flatMap(item => [item.name, item.desc]),
        ...HOTEL_THEMES.flatMap(item => [item.name, item.desc]),
        ...ACHIEVEMENTS.flatMap(item => [item.name, item.desc]),
        ...PRESTIGE_SKILLS.flatMap(item => [item.name, item.desc]),
        ...Object.values(STAFF).flatMap(item => [item.name, item.label, item.desc].filter(Boolean)),
        ...Object.values(COOP_ROLES).flatMap(item => [item.label, item.desc].filter(Boolean))
      ].filter(key => !Object.prototype.hasOwnProperty.call(TRANSLATIONS[currentLang], key)))`)), []);
  }
});

test('generated guest reviews stay translated after changing languages', () => {
  const run = createGame();
  assert.equal(run(`{
    currentLang = 'en';
    const guest = { x: 0, y: 0, prof: { t: 'tourist', nm: 'Test', ret: false,
      sat: { c: 100, k: 70, s: 80, f: 60, p: 50 } } };
    buildDetailedReview(guest, 72);
    const vars = Object.fromEntries(Object.entries(G.reviews[0].textVars).map(([key, value]) => [key, t(value)]));
    t(G.reviews[0].textKey, vars)
  }`), "“The hotel was spotless! I'll definitely be back.”");
  assert.equal(run(`{
    currentLang = 'cz';
    const vars = Object.fromEntries(Object.entries(G.reviews[0].textVars).map(([key, value]) => [key, t(value)]));
    t(G.reviews[0].textKey, vars)
  }`), '„Čistota v hotelu byla perfektní! Určitě se vrátím.“');
  assert.equal(run(`{
    const vars = Object.fromEntries(Object.entries(G.reviews[0].nameVars).map(([key, value]) => [key, t(value)]));
    t(G.reviews[0].nameKey, vars)
  }`), '📸 Test (Turista)');
});

test('all changelog entries stay translated in supported languages', () => {
  const run = createGame();
  for(const lang of ['en', 'cz', 'ru']){
    assert.equal(run(`{
      currentLang = '${lang}';
      JSON.stringify(CHANGELOG.filter(item =>
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[currentLang], item.notes)
      ).map(item => item.ver))
    }`), '[]');
  }
});

test('player control tooltips and backup placeholder have translations', () => {
  const run = createGame();
  const keys = [
    'Priblížiť', 'Oddialiť', 'Prepnúť rolu v Co-ope', '🤝 K partnerovi',
    'Vyprázdniť inventár', 'Šprint', 'Označiť miesto partnerovi', 'Rýchle správy',
    'Sem sa vygeneruje alebo sem vlož kód zálohy...'
  ];
  for(const lang of ['en', 'cz', 'ru']){
    assert.deepEqual(JSON.parse(run(`{
      currentLang = '${lang}';
      const keys = ${JSON.stringify(keys)};
      JSON.stringify(keys.filter(key =>
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[currentLang], key)
      ))
    }`)), []);
  }
});

test('dynamic event messages translate while preserving their reward amounts', () => {
  const run = createGame();
  const expected = {
    en: '⚡ POWER RESTORED! +$42',
    cz: '⚡ ELEKTŘINA OPRAVENA! +$42',
    ru: '⚡ ЭЛЕКТРИЧЕСТВО ВОССТАНОВЛЕНО! +$42'
  };
  for(const [lang, message] of Object.entries(expected)){
    assert.equal(run(`{
      currentLang = '${lang}';
      fx(0, 0, t('⚡ ELEKTRINA OPRAVENÁ! +\${amount}', { amount: 42 }));
      G.fx[G.fx.length - 1].v
    }`), message);
  }
});

test('attraction level-up feedback translates during simulation', () => {
  const run = createGame();
  assert.equal(run(`{
    currentLang = 'en';
    G.S.money = 1000000;
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    resetWorldEntities();
    const pad = attrPad('cinema');
    G.p[0] = mk(pad[0], pad[1]);
    G.S.worlds[0].ap.cinema = attrCost('cinema') - 0.001;
    sim(0.1);
    G.fx.find(item => String(item.v).includes('Level'))?.v
  }`), '⭐ Level 2!');
});
