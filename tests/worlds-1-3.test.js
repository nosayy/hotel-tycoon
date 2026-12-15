const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { expandScripts } = require('./helpers/game-harness.cjs');

function setupTestEnvironment(){
  const sandbox = {
    console,
    Math,
    Date,
    Set,
    Map,
    Int16Array,
    Uint8Array,
    Array,
    Object,
    Number,
    String,
    Boolean,
    JSON,
    performance: { now: () => 1000 },
    window: {},
    document: {
      getElementById: () => ({
        getContext: () => ({}),
        style: {},
        classList: { add(){}, remove(){}, toggle(){}, contains: () => false },
        textContent: '',
        value: '',
        appendChild(){},
        prepend(){},
        setAttribute(){},
        children: []
      }),
      body: {
        classList: { add(){}, remove(){}, toggle(){}, contains: () => false }
      },
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    localStorage: {
      store: {},
      getItem(k){ return this.store[k] || null; },
      setItem(k, v){ this.store[k] = String(v); },
      removeItem(k){ delete this.store[k]; }
    },
    navigator: { vibrate(){}, clipboard: { writeText: async () => {} } },
    sfx: {},
    vibe(){},
    setTimeout(){}
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;

  const runFile = relPath => {
    if(/^js\/[^/]+\.js$/.test(relPath) && relPath !== 'js/daily-challenges.js'){
      expandScripts([relPath.slice(3)]).forEach(file => runOne('js/' + file));
      return;
    }
    runOne(relPath);
  };
  const runOne = relPath => {
    const fullPath = path.join(__dirname, '..', relPath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInNewContext(code, sandbox, { filename: fullPath });
  };

  runFile('js/config.js');
  runFile('js/state.js');
  runFile('js/daily-challenges.js');
  runFile('js/tutorial.js');
  runFile('js/economy.js');
  runFile('js/nav.js');
  runFile('js/sim-events.js');
  runFile('js/lang.js');

  // Top-level let/const bindings in classic scripts are not window properties.
  const api = { ...sandbox };
  for(const name of ['G', 'WORLD_DEFS', 'ROOM_W', 'ROOMX', 'getWorldState']){
    Object.defineProperty(api, name, {
      get: () => vm.runInNewContext(name, sandbox),
      set: value => {
        sandbox.__testValue = value;
        vm.runInNewContext(name + ' = __testValue', sandbox);
        delete sandbox.__testValue;
      }
    });
  }
  return api;
}

test('Svet 0, 1 a 2 majú 18–22 stavieb a unikátne rozloženie', () => {
  const env = setupTestEnvironment();
  assert.ok(env.WORLD_DEFS[0].builds.length >= 18 && env.WORLD_DEFS[0].builds.length <= 22);
  assert.ok(env.WORLD_DEFS[1].builds.length >= 18 && env.WORLD_DEFS[1].builds.length <= 22);
  assert.ok(env.WORLD_DEFS[2].builds.length >= 18 && env.WORLD_DEFS[2].builds.length <= 22);

  /* Overenie dynamických rozmerov izieb */
  assert.equal(env.getRoomW(0), 220);
  assert.equal(env.getRoomW(1), 210);
  assert.equal(env.getRoomW(2), 215);

  /* Overenie synchronizácie globálnych súradníc po prepnutí na pláž */
  env.syncWorldLayoutGlobals(1);
  assert.equal(env.ROOM_W, 210);
  assert.equal(env.ROOMX[0][0], 180);
});

test('Unikátne suroviny sú správne priradené k svetom 0, 1 a 2', () => {
  const env = setupTestEnvironment();
  assert.equal(env.WORLD_DEFS[0].resource.id, 'contacts');
  assert.equal(env.WORLD_DEFS[1].resource.id, 'sunPoints');
  assert.equal(env.WORLD_DEFS[2].resource.id, 'energy');
});

test('Každý svet 0, 1 a 2 má 4 kapitoly vrátane záverečnej skúšky', () => {
  const env = setupTestEnvironment();
  [0, 1, 2].forEach(wId => {
    const chapters = env.WORLD_DEFS[wId].chapters;
    assert.equal(chapters.length, 4);
    assert.equal(chapters[3].final, true);
    assert.ok(chapters[3].target.stars <= 4.2, `world ${wId} final rating target must remain achievable from guest reviews`);
  });
});

test('Postup v kapitolách a vyzdvihnutie odmeny funguje spoľahlivo', () => {
  const env = setupTestEnvironment();
  env.G = env.fresh();
  env.G.S.worldId = 0;

  const ch0 = env.getCurrentChapter(0);
  assert.equal(ch0.id, 'city_1');

  /* Na začiatku nie je splnená */
  let prog = env.getChapterObjectiveProgress(0);
  assert.equal(prog.done, false);

  /* Simulujeme splnenie podmienok (4 budovy, 8 hostí) */
  env.getWorldState(0).built = 4;
  env.G.S.stats.guests = 8;
  prog = env.getChapterObjectiveProgress(0);
  assert.equal(prog.done, true);

  /* Vyzdvihnutie odmeny */
  const success = env.doClaimChapter(0, 'test_claim_1');
  assert.equal(success, true);
  assert.equal(env.getWorldState(0).chaptersClosed, 1);
  assert.equal(env.getWorldState(0).chapterIndex, 1);
  assert.ok(env.getWorldState(0).resource >= 15);
});

test('Mechaniky prostredia: Príliv na pláži a Mráz v horách', () => {
  const env = setupTestEnvironment();
  env.G = env.fresh();

  /* Svet 1: Príliv / Odliv */
  env.G.S.worldId = 1;
  const ws1 = env.getWorldState(1);
  const initialTide = ws1.env.tide;
  env.updateBeachMechanics(2.0, ws1);
  assert.notEqual(ws1.env.tide, initialTide);

  /* Svet 2: Tepelný okruh a zamŕzanie vody */
  env.G.S.worldId = 2;
  const ws2 = env.getWorldState(2);
  ws2.resource = 0;
  ws2.env.heatLevel = 2;
  env.updateMountainMechanics(1.0, ws2);
  assert.equal(ws2.env.frozenPipes, true);
});

test('verifyStateIntegrity zachováva a validuje novú štruktúru kapitol a prostredia', () => {
  const env = setupTestEnvironment();
  const g = env.fresh();
  env.G = g;
  g.S.worlds[0].chapterIndex = 999;
  g.S.worlds[1].env = null;

  const fixes = env.verifyStateIntegrity(g);
  assert.ok(fixes > 0);
  assert.ok(g.S.worlds[0].chapterIndex <= env.WORLD_DEFS[0].chapters.length - 1);
  assert.ok(typeof g.S.worlds[1].env === 'object');
  assert.notEqual(g.S.worlds[1].env, null);
});

test('Číslo kapitoly sa normalizuje aj pri načítaní uloženej hry', () => {
  for(const [invalid, expected] of [[999, 3], [-1, 0], [1.5, 1], [NaN, 0]]){
    const env = setupTestEnvironment();
    const saved = env.fresh();
    saved.S.worlds[0].chapterIndex = invalid;
    const migrated = env.migrateSave(saved);
    const idx = migrated.S.worlds[0].chapterIndex;
    assert.equal(idx, expected);
    assert.ok(Number.isInteger(idx));
    assert.ok(idx >= 0 && idx < env.WORLD_DEFS[0].chapters.length);
    env.G = env.fresh();
    env.G.S.worlds[0].chapterIndex = invalid;
    assert.ok(env.verifyStateIntegrity(env.G) > 0);
    assert.equal(env.G.S.worlds[0].chapterIndex, expected);
  }
});