const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createGame, readScripts, readStyles } = require('./helpers/game-harness.cjs');

test('PR7: three independent slots preserve old saves and switch without overwriting', () => {
  const game = createGame();
  const run=game.run;
  assert.equal(run('SAVE_SLOT_COUNT'),3);
  run('G.S.money=111;save()');
  assert.equal(run('selectSaveSlot(1)'),true);
  run('G=fresh();G.S.money=222;save()');
  assert.equal(run('selectSaveSlot(2)'),true);
  run('G=fresh();G.S.money=333;save()');
  assert.deepEqual(JSON.parse(run(`JSON.stringify([readSaved(false,0).S.money,readSaved(false,1).S.money,readSaved(false,2).S.money])`)),[111,222,333]);
  assert.equal(run('getActiveSaveSlot()'),2);
  assert.equal(run('getSaveSlotSummaries().filter(slot=>slot.occupied).length'),3);
});

test('PR7: single-save migration copies old progress into slot one and keeps original intact', () => {
  const game=createGame();
  game.run('G.S.money=7654');
  const oldSave=game.run('JSON.stringify({saveVersion:8,S:G.S})');
  game.storage.set('mph_ult_1160',oldSave);
  const loaded=game.run('readSaved(false,0)');
  assert.ok(loaded&&Number(loaded.S.money)===7654);
  assert.equal(game.storage.has('mph_ult_1160'),true);
  assert.ok(game.storage.has('mph_ult_1160_slot_1'));
  assert.equal(game.run('readSaved(false,1)'),null);
});

test('PR7: invalid slot selection and guest/host slot switching are rejected', () => {
  const game=createGame();
  for(const slot of [-1,3,1.4,'junk'])assert.equal(game.run(`selectSaveSlot(${JSON.stringify(slot)})`),false);
  game.run("role='guest'");
  assert.equal(game.run('selectSaveSlot(1)'),false);
  game.run("role='host'");
  assert.equal(game.run('selectSaveSlot(1)'),false);
});

test('PR7.2: Co-op has isolated slots, legacy migration, explicit Continue and deletion', () => {
  const game=createGame();
  const run=game.run;
  run("G.S.money=4321;const oldCoop=JSON.stringify({saveVersion:SAVE_VERSION,appVersion:APP_VERSION,S:G.S,quests:G.quests,qi:G.qi,reviews:G.reviews})");
  game.storage.set('mph_ult_1160_coop',run('oldCoop'));
  const loaded=run('readSaved(true,0)');
  assert.equal(loaded.S.money,4321);
  assert.equal(game.storage.has('mph_ult_1160_coop_slot_1'),true);
  assert.equal(run('readSaved(false,0)'),null);
  run("role='host';G=fresh();G.S.money=1200;loadCoopSaveIntoG(false)");
  assert.equal(run('G.S.money'),1200);
  run('G=fresh();loadCoopSaveIntoG(true)');
  assert.equal(run('G.S.money'),4321);
  run("role='solo';G=null;document.getElementById('menu').style.display='flex';localStorage.setItem(coopSaveSlotKey(0)+'_auto','[]')");
  assert.equal(run('deleteSaveSlot(0,true)'),true);
  assert.equal(run('readSaved(true,0)'),null);
  assert.equal(game.storage.has('mph_ult_1160_coop_slot_1_auto'),false);
});

test('PR7.2: deleting a solo save removes its autosaves and prevents legacy resurrection', () => {
  const game=createGame(),run=game.run;
  run('G.S.money=999;save()');
  assert.ok(game.storage.has('mph_ult_1160_slot_1'));
  run("G=null;document.getElementById('menu').style.display='flex';localStorage.setItem('mph_ult_1160_slot_1_auto','[]')");
  assert.equal(run('deleteSaveSlot(0,false)'),true);
  assert.equal(run('readSaved(false,0)'),null);
  assert.equal(game.storage.has('mph_ult_1160_slot_1_auto'),false);
});

test('PR7.2: corrupted saves remain deletable and long panels get a sticky close control', () => {
  const game=createGame(),run=game.run;
  game.storage.set('mph_ult_1160_slot_2','{broken');
  assert.equal(run('getSaveSlotSummaries()[1].corrupt'),true);
  run("G=null;document.getElementById('menu').style.display='flex'");
  assert.equal(run('deleteSaveSlot(1,false)'),true);
  const ui=readScripts('ui.js');
  const css=readStyles();
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.match(ui,/function addStickyModalClose/);
  assert.match(css,/\.modal-sticky-close\{position:sticky/);
  assert.match(html,/id="dailyCalendarBtn"/);
  assert.match(html,/id="dailyCalendarGrid"/);
});

test('PR7.2: tutorial sends new players to hire tab with enough starter cash', () => {
  const game=createGame();
  assert.equal(game.run('fresh().S.money'),1200);
  game.run('G.S.tutorial.step=1;tutorialAction()');
  assert.equal(game.run('activeUpTab'),'hire');
  const tutorial=JSON.parse(game.run('JSON.stringify(TUTORIAL_STEPS.map(step=>step.text))'));
  assert.match(tutorial[1],/Kanceláriu vylepšení/);
  assert.match(tutorial[1],/Nábor nie je v Správe personálu/);
});

test('PR7.2: daily calendar archives completed and missed days deterministically', () => {
  const game=createGame(),run=game.run;
  run(`G.S.clock.dayOffset=0;G.S.stats.guests=5;G.S.dailyChallenge={
    day:'2026-12-01',id:'guests',label:'Ubytuj hostí',target:8,baseline:0,progress:0,claimed:false
  };readDailyChallenge(Date.parse('2026-12-03T12:00:00Z'))`);
  const history=JSON.parse(run('JSON.stringify(G.S.dailyHistory)'));
  assert.equal(history.find(item=>item.day==='2026-12-01').progress,5);
  assert.equal(history.find(item=>item.day==='2026-12-02').missed,true);
  const month=JSON.parse(run("JSON.stringify(getDailyCalendarMonth(Date.parse('2026-12-03T12:00:00Z')))"));
  assert.equal(month.days.filter(day=>day&&day.day==='2026-12-02')[0].status,'missed');
  assert.equal(month.days.filter(day=>day&&day.day==='2026-12-03')[0].status,'today');
});

test('PR7.2: Co-op smooths player movement and applies host NPC positions on guests', () => {
  const game=createGame({bot:true}),run=game.run;
  assert.equal(run('COOP_PLAYER_STATE_INTERVAL'),50);
  assert.equal(run('COOP_STATE_INTERVAL'),250);
  run("role='guest';myId=1;G=fresh();VM.p1={...G.p[1]};jv=[1,0];predictGuestPlayer(0.1)");
  assert.ok(run('VM.p1.x')>run('G.p[1].x'));
  const guestPlayerTargets=run(`(() => {
    G=fresh();role='guest';myId=1;VM.p1={...G.p[1]};
    const handlers={},fake={open:false,on(name,callback){handlers[name]=callback;},close(){}};
    hookConn(fake);
    handlers.data({pm:[
      {x:700,y:800,ph:1.5,mv:1},
      {x:G.p[1].x+20,y:G.p[1].y,ph:0.5,mv:1}
    ]});
    return JSON.stringify({remote:VM.p0,local:VM.p1,authoritative:G.p[1],startX:G.p[1].x-20});
  })()`);
  const targets=JSON.parse(guestPlayerTargets);
  assert.equal(targets.remote.x,700);
  assert.ok(targets.local.x>targets.startX && targets.local.x<targets.authoritative.x);
  const drawSource=readScripts('draw.js');
  assert.match(drawSource,/const vpPlus = V\('p_' \+ idx, vp\)/);
  const remoteGuestPosition=run(`(() => {
    const incoming=fresh(),local=fresh();
    incoming.gs=[{id:919,x:900,y:1100,mode:'q',entrance:'front',inZone:'',pt:0,wt:0,wps:[],navKey:'',prof:{t:'tourist'}}];
    local.gs=[{...incoming.gs[0],x:580,y:1205}];
    G=local;role='guest';myId=1;
    const handlers={},fake={open:false,on(name,callback){handlers[name]=callback;},close(){}};
    hookConn(fake);handlers.data({s:packState(incoming)});
    return JSON.stringify([G.gs[0].x,G.gs[0].y]);
  })()`);
  assert.deepEqual(JSON.parse(remoteGuestPosition),[900,1100]);
  const draw=readScripts('draw.js');
  assert.match(draw,/if\(idx === 1 && role === 'solo'\) return/);
  assert.match(draw,/const remoteOffline=!!net && idx!==myId && !connected\(\)/);
});

test('PR7.2: remote guest and NPC render positions interpolate smoothly', () => {
  const game=createGame(), run=game.run;
  run("clearVisualCache();frameDt=0.016;const entity={x:100,y:200,ph:0,mv:0};V('interpolation-regression',entity)");
  const first=JSON.parse(run("JSON.stringify(VM['interpolation-regression'])"));
  assert.deepEqual(first,{x:100,y:200,ph:0,mv:0});
  run("entity.x=200;entity.y=300;V('interpolation-regression',entity)");
  const next=JSON.parse(run("JSON.stringify(VM['interpolation-regression'])"));
  assert.ok(next.x>100&&next.x<200, `expected interpolated x between 100 and 200, got ${next.x}`);
  assert.ok(next.y>200&&next.y<300, `expected interpolated y between 200 and 300, got ${next.y}`);
});

test('PR7.2: important new save, tutorial and calendar text is translated in all languages', () => {
  const game=createGame();
  const keys=[
    'Co-op uloženia','🗑️ Vymazať sólo uloženie','🗑️ Vymazať Co-op uloženie',
    '▶ Pokračovať v Co-ope','➕ Nová Co-op miestnosť','Denné odmeny a kalendár',
    'Denné úlohy','Vyzdvihnuté: {claimed} · hotové bez odmeny: {complete} · nesplnené: {missed} · bez záznamu: {unknown}',
    'Odmena vyzdvihnutá','Hotové, odmena čaká','Nesplnené','Dnes','Ešte nezačalo','Bez záznamu',
    '🎁 VYZDVIHNI ${amount} + surovinu','🎁 VYZDVIHNI ODMENU',
    'Aktívne tlačidlo Najať môžeš kúpiť. Sivé tlačidlo znamená: málo peňazí, plný počet miest alebo chýbajúcu budovu. Máš ${money}$.',
    'Začni Verejnými sprchami. Máš štartovací kapitál: pohybuj sa klávesmi WASD/šípkami alebo ľavým joystickom, dôjdi na žltú stavebnú podložku a počkaj na dokončenie.',
    'Nábor nie je v Správe personálu: otvor Kanceláriu vylepšení, vyber záložku Nábor AI a kúp dostupného zamestnanca. Po stavbe máš dosť na prvý nábor; tlačidlo ukazuje cenu a dôvod, ak je nákup zamknutý.',
    'Kapitola mesta ukazuje konkrétny cieľ. Dokonči ho a stlač výrazné tlačidlo Prevziať; po odmene sa panel skryje, kým nebudeš postupovať v ďalšej kapitole.',
    'Otvor Centrálu hotelov. Tu uvidíš pobočky, ich výsledky a ďalší postup.'
  ];
  for(const key of keys){
    const translations=JSON.parse(game.run(`JSON.stringify(TRANSLATIONS[${JSON.stringify(key)}])`));
    assert.ok(translations?.en&&translations?.cz&&translations?.ru,key);
    const tokens=text=>(text.match(/\{[^}]+\}/g)||[]).sort();
    for(const lang of ['en','cz','ru'])assert.deepEqual(tokens(translations[lang]),tokens(key),`${lang}: ${key}`);
  }
});

test('PR7: Web Audio synthesizes distinct ambience presets for all six worlds', () => {
  const game=createGame();
  class Param { constructor(value=0){this.value=value;} setValueAtTime(v){this.value=v;} linearRampToValueAtTime(v){this.value=v;} exponentialRampToValueAtTime(v){this.value=v;} setTargetAtTime(v){this.value=v;} }
  class AudioNode {
    constructor(){this.frequency=new Param(0);this.gain=new Param(0);this.type='sine';this.connections=[];}
    connect(node){this.connections.push(node);return node;} disconnect(){} start(){} stop(){} setTargetAtTime(){}
  }
  class AudioContextMock {
    constructor(){this.currentTime=10;this.state='running';this.destination=new AudioNode();this.nodes=[];}
    createOscillator(){const node=new AudioNode();this.nodes.push(node);return node;}
    createGain(){return new AudioNode();}
    createBiquadFilter(){return new AudioNode();}
    resume(){return Promise.resolve();}
  }
  game.context.AudioContext=AudioContextMock;
  game.context.AudioContextMock=AudioContextMock;
  game.context.setInterval=()=>0;
  game.run("document.getElementById('menu').style.display='none';initAudio();musicTick()");
  assert.ok(game.run('AC instanceof AudioContextMock'));
  assert.equal(game.run('ambientOscillators.length'),2);
  const presets=game.run('AMBIENT_PRESETS.map(p=>p.tone)');
  assert.equal(new Set(presets).size,6);
  game.run('G.S.worldId=4;syncAmbient()');
  assert.equal(game.run('ambientWorld'),4);
  game.run("setAudioMode('mute')");
  assert.equal(game.run('audioCfg.mode'),'mute');
});

test('PR7: static layer stays offscreen and reduced-motion limits animated particles', () => {
  const draw=readScripts('draw.js');
  const css=readStyles();
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.match(draw,/bgCanvas/);
  assert.match(draw,/prefers-reduced-motion/);
  assert.match(draw,/if\(REDUCED_MOTION\)return;/);
  assert.match(draw,/function drawBuildingDetails/);
  assert.match(draw,/function drawHeatmap/);
  assert.match(draw,/function downloadPostcard/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.doesNotMatch(css,/@import[^;]*googleapis/i);
  const version=createGame().run('APP_VERSION').slice(1);
  assert.ok(html.includes('js/audio.js?v='+version));
  assert.match(html,/data-save-slot="0"/);
});

test('PR7.1: tutorial build focus stays on the pad until the player moves', () => {
  const game=createGame();
  const spot=JSON.parse(game.run('JSON.stringify(buildSpot())'));
  game.run('tutorialAction()');
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(tutorialCameraFocus)')),{
    x:spot[0]+spot[2]/2,y:spot[1]+spot[3]/2
  });
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(getTutorialCameraTarget({x:0,y:0}))')),{
    x:spot[0]+spot[2]/2,y:spot[1]+spot[3]/2
  });
  game.run('jv=[1,0]');
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(getTutorialCameraTarget({x:12,y:34}))')),{x:12,y:34});
  assert.equal(game.run('tutorialCameraFocus'),null);
});

test('PR7.1: hotel growth unlocks staff capacity up to three extra hires', () => {
  const game=createGame();
  assert.equal(game.run("staffMax('mai')"),4);
  game.run('getWorldState().built=6');
  assert.equal(game.run("staffMax('mai')"),5);
  game.run('getWorldState().built=18;G.S.money=1000000');
  assert.equal(game.run("staffMax('mai')"),7);
  game.run("for(let i=0;i<7;i++)hire('mai')");
  assert.equal(game.run('G.S.staff.mai'),7);
  assert.equal(game.run("staffMax('rec')"),1);
});

test('PR7: all new displayed copy has SK, EN, CZ and RU translations', () => {
  const game=createGame();
  const rows=JSON.parse(game.run('JSON.stringify(PR6_TRANSLATIONS)'));
  const v4=rows.find(row=>row[0].includes('pohľadnica')&&row[0].includes('canvas'));
  assert.ok(v4);
  for(const [sk,en,cz,ru] of rows){
    const tokens=text=>(text.match(/\{[^}]+\}/g)||[]).sort();
    assert.deepEqual(tokens(en),tokens(sk));
    assert.deepEqual(tokens(cz),tokens(sk));
    assert.deepEqual(tokens(ru),tokens(sk));
  }
  for(const key of ['📜 Novinky '+game.run('APP_VERSION'),'Zobrazenie HUD-u','Skryť úlohy','Zobraziť úlohy','Skryť udalosti','Zobraziť udalosti','Každých 6 budov pridá jeden slot personálu (max. +3). Hotové: {built} · extra sloty: +{slots}','Slot uloženia','Heatmapa','Stiahnuť pohľadnicu','Vysoký kontrast','Mesto','Pláž','Hory','Palác','Ostrov','Safari']){
    assert.ok(game.run(`['en','cz','ru'].every(lang=>TRANSLATIONS[${JSON.stringify(key)}]?.[lang])`),key);
  }
});

test('PR7: app, package, manifest and service-worker versions agree', () => {
  const version=createGame().run('APP_VERSION').slice(1);
  const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'../package.json')));
  const lock=JSON.parse(fs.readFileSync(path.join(__dirname,'../package-lock.json')));
  const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../manifest.json')));
  assert.equal(pkg.version,version);
  assert.equal(lock.version,version);
  assert.equal(lock.packages[''].version,version);
  assert.ok(manifest.name.endsWith(' '+version));
  assert.ok(manifest.short_name.endsWith(' '+version));
  const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
  const index=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.ok(sw.includes('hotel-tycoon-v'+version));
  assert.ok(sw.includes('?v='+version));
  assert.ok(index.includes('js/main.js?v='+version));
});

test('PR7: characters and all built structures use world-aware Canvas art', () => {
  const draw=readScripts('draw.js');
  assert.match(draw,/function drawPerson/);
  assert.match(draw,/function drawWorldBuildingFrameC/);
  assert.match(draw,/drawWorldBuildingFrameC\(c, wId\)/);
  assert.doesNotMatch(draw,/PLAYER_ART|player-(city|beach|ski|palace|futuristic|safari)\.png/);
});
