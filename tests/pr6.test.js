const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createGame } = require('./helpers/game-harness.cjs');

function read(game, expression){ return JSON.parse(game.run(`JSON.stringify(${expression})`)); }
function withDebug(game){
  game.context.location.search = '?debug=1';
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/debug.js'), 'utf8'), game.context);
}

test('PR6: all worlds use mild revenue tuning and one investment curve', () => {
  const game = createGame();
  assert.equal(game.run('WORLD_DEFS.length'), 6);
  assert.equal(game.run('WORLD_DEFS.every(w => w.payMult >= 1 && w.payMult <= 1.1)'), true);
  assert.equal(game.run('WORLD_BUILD_DEFS.every(bs => bs.every((b,i) => b[1] === Math.round(220+160*i+30*i*i)))'), true);
});

test('PR6: season, weather and occupancy change bounded market prices', () => {
  const game = createGame();
  const base = game.run("getMarketFactors('cinema').total");
  game.run("G.season = {types:['cinema']}");
  const seasonal = game.run("getMarketFactors('cinema').total");
  assert.ok(seasonal > base);
  game.run('ensureDynEvents().weather = 30');
  assert.ok(game.run("getMarketFactors('cinema').total") > seasonal);
  game.run("G.rooms[0].st = 1; G.rooms[0].occupants = [{ guestId: 99, bedIndex: 0, remaining: 5, started: true }]");
  assert.ok(game.run("getMarketFactors('cinema').demand") > 0.96);
  assert.ok(game.run("getMarketFactors('cinema').total") <= 1.2);
});

test('PR6: investments are not operating costs, bills reconcile exactly', () => {
  const game = createGame();
  game.run("G.S.money=5000; recordIncome('rooms',5000); doBuy('spd','purchase'); G.S.clock.elapsed=100; updateEconomy(25)");
  const result = read(game, 'getEcoTotals()');
  assert.ok(result.investments > 0);
  assert.ok(result.operatingProfit > result.cashFlow);
  assert.equal(result.cashFlow, Math.round(game.run('G.S.money')));
  assert.equal(result.totalOut, game.run('5000-getEcoTotals().investments-G.S.money'));
});

test('PR6: caught thief reconciles wallet refunds and recovered receivables', () => {
  const game = createGame();
  game.run("G.S.money=900; recordIncome('rooms',1000); recordExpense('thief',100); G.th={stole:150,walletStole:100}; catchThiefReward(580,900)");
  assert.equal(game.run('getEcoTotals().cashFlow'), game.run('G.S.money'));
  assert.equal(game.run('G.S.eco.expense.thief'), 0);
  assert.equal(game.run('G.S.eco.paidExpense.thief'), 0);
});

test('PR6: date-seeded challenges are deterministic and have multiple variants', () => {
  const game = createGame();
  assert.deepEqual(read(game, "generateDailyChallenge('2026-12-03')"), read(game, "generateDailyChallenge('2026-12-03')"));
  const days = game.run("new Set(Array.from({length:28},(_,i)=>JSON.stringify(generateDailyChallenge('2026-12-'+String(i+1).padStart(2,'0'))))).size");
  assert.ok(days > 10);
  assert.equal(game.run('gameDate(Date.parse("2026-12-03T23:59:59Z"))'), '2026-12-03');
  assert.equal(game.run('gameDate(Date.parse("2026-12-04T00:00:00Z"))'), '2026-12-04');
});

test('PR6: daily resource rewards go to the issued branch exactly once after reload', () => {
  const game = createGame();
  const issued = read(game, 'getDailyChallenge()');
  game.run(`G.S.stats[${JSON.stringify(issued.stat)}]=${issued.baseline + issued.target}; G.S.worldId=1`);
  assert.equal(game.run("doClaimDailyChallenge('daily1')"), true);
  assert.equal(game.run('getWorldState(0).resource'), issued.resourceReward);
  assert.equal(game.run('getWorldState(1).resource'), 0);
  game.run('G = migrateSave(JSON.parse(JSON.stringify(G)))');
  assert.equal(game.run("doClaimDailyChallenge('daily2')"), false);
  assert.equal(game.run('getWorldState(0).resource'), issued.resourceReward);
});

test('PR6: debug day offset advances calendar, gameplay and backwards clocks do not reissue claims', () => {
  const game = createGame();
  game.run('getDailyChallenge(); G.S.clock.elapsed = 3600');
  assert.equal(game.run('getDailyChallenge().day'), '2026-12-03');
  game.run('G.S.clock.dayOffset = 1');
  assert.equal(game.run('getDailyChallenge().day'), '2026-12-04');
  game.run('G.S.dailyChallenge.claimed=true; G.S.clock.dayOffset=0');
  assert.equal(game.run('getDailyChallenge().day'), '2026-12-04');
  assert.equal(game.run('getDailyChallenge().claimed'), true);
});

test('PR6: a guest renders the host daily challenge without using local calendar', () => {
  const game = createGame();
  game.run('getDailyChallenge(); role="guest"; G.S.clock.dayOffset=20');
  assert.equal(game.run('getDailyChallenge().day'), '2026-12-03');
  assert.equal(game.run("doClaimDailyChallenge('guestclaim')"), false);
});

test('PR6: final chapter rewards cannot be claimed repeatedly', () => {
  const game = createGame({worldId:3});
  game.run('getWorldState().built=bl().length; G.S.stats.guests=100; getWorldState().chapterIndex=1');
  assert.equal(game.run("doClaimChapter(3,'first-final')"), true);
  const money = game.run('G.S.money');
  assert.equal(game.run("doClaimChapter(3,'second-final')"), false);
  assert.equal(game.run('G.S.money'), money);
});

test('PR6: tutorial follows real goals, survives reload, and can be skipped', () => {
  const game = createGame();
  assert.equal(game.run('updateTutorial().step'), 0);
  game.run('getWorldState().built=1');
  assert.equal(game.run('updateTutorial().step'), 1);
  game.run('G.S.staff.rec=1');
  assert.equal(game.run('updateTutorial().step'), 2);
  game.run('getWorldState().chapterClaimed.city_1=true');
  assert.equal(game.run('updateTutorial().step'), 3);
  game.run('G.S.tutorial.hqOpened=true; updateTutorial(); G=migrateSave(JSON.parse(JSON.stringify(G)))');
  assert.equal(game.run('updateTutorial().step'), 4);
  assert.equal(game.run('skipTutorial(); G.S.tutorial.skipped'), true);
});

test('PR6: migration repairs malformed clock and tutorial without losing progress', () => {
  const game = createGame();
  game.run('G.S.money=1234; G.S.clock={elapsed:-9,dayOffset:Infinity}; G.S.tutorial={step:99}; G=migrateSave(JSON.parse(JSON.stringify(G)))');
  assert.deepEqual(read(game, 'G.S.clock'), {elapsed:0,dayOffset:0});
  assert.equal(game.run('G.S.tutorial.step'), 4);
  assert.equal(game.run('G.S.money'), 1234);
});

test('PR6: actual Continue path preserves tutorial flags, calendar, capex and final claim maps', () => {
  const game = createGame();
  game.run(`G.S.tutorial={step:3,skipped:true,hqOpened:true};G.S.clock={elapsed:123,dayOffset:2};
    G.S.debugUsed=true;recordInvestment(321);getWorldState().chapterClaimed.city_exam=true;
    savedPR6=JSON.parse(JSON.stringify(G));G=fresh();loadSavedDataIntoG(savedPR6)`);
  assert.deepEqual(read(game,'G.S.tutorial'),{step:3,skipped:true,hqOpened:true});
  assert.deepEqual(read(game,'G.S.clock'),{elapsed:123,dayOffset:2});
  assert.equal(game.run('G.S.debugUsed'),true);
  assert.equal(game.run('getEcoTotals().investments'),321);
  assert.equal(game.run('getWorldState().chapterClaimed.city_exam'),true);
});

test('PR6: debug grants require explicit flag and are rejected for guests', () => {
  const game = createGame();
  withDebug(game);
  game.context.location.search = '';
  assert.equal(game.run("runDebugAction('money',1000)"), false);
  game.context.location.search = '?bot=1';
  assert.equal(game.run("runDebugAction('money',1000)"), false);
  game.context.location.search = '?debug=1';
  game.run("role='guest'");
  assert.equal(game.run("runDebugAction('resources',10)"), false);
  assert.equal(game.run('G.S.money'), 1200);
});

test('PR6: debug money, six resources, branch, date, tide, weather, event and chapter work', () => {
  const game = createGame(); withDebug(game);
  assert.equal(game.run("runDebugAction('money',1000)"), true);
  assert.equal(game.run('G.S.money'), 2200);
  assert.equal(game.run("runDebugAction('resources',10)"), true);
  assert.equal(game.run('G.S.worlds.every(ws=>ws.resource===10)'), true);
  assert.equal(game.run("runDebugAction('branch',1); curWorldId()"), 1);
  assert.equal(game.run("runDebugAction('day'); getDailyChallenge().day"), '2026-12-04');
  game.run("runDebugAction('tide'); updateWorldMechanics(1)");
  assert.equal(game.run('getWorldState().env.tide'), 1);
  game.run("runDebugAction('weather'); runDebugAction('weather'); updateWorldMechanics(1)");
  assert.equal(game.run('getWorldState().env.rain'), true);
  assert.equal(game.run("runDebugAction('event','blackout'); ensureDynEvents().active.type"), 'blackout');
  assert.equal(game.run("runDebugAction('chapter')"), true);
  assert.equal(game.run('getWorldState().chaptersClosed'), 1);
  assert.equal(game.run('G.S.debugUsed'), true);
});

test('PR6: all new UI texts have SK, EN, CZ and RU translations and matching placeholders', () => {
  const game = createGame();
  const rows = read(game, 'PR6_TRANSLATIONS');
  for(const row of rows){
    assert.equal(row.length, 4);
    const placeholders = text => (text.match(/\{[^}]+\}/g) || []).sort();
    for(const value of row){
      assert.ok(value && value.trim());
      assert.deepEqual(placeholders(value), placeholders(row[0]));
    }
    for(const language of ['en','cz','ru']){
      assert.equal(game.run(`currentLang=${JSON.stringify(language)}; t(${JSON.stringify(row[0])})`), row[['sk','en','cz','ru'].indexOf(language)]);
    }
  }
  const keys = read(game, '[...DAILY_CHALLENGE_DEFS.map(d=>d.label),...TUTORIAL_STEPS.flatMap(s=>[s.text,s.action]),...DAILY_MODIFIERS.map(d=>d.label)]');
  for(const key of keys) for(const language of ['en','cz','ru'])
    assert.ok(game.run(`!!(TRANSLATIONS[${JSON.stringify(key)}] && TRANSLATIONS[${JSON.stringify(key)}][${JSON.stringify(language)}])`), `${key}: ${language}`);
});
