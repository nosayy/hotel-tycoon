const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createGame } = require('./helpers/game-harness.cjs');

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
  game.run(fs.readFileSync(path.join(__dirname,'../js/audio.js'),'utf8'));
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
  const draw=fs.readFileSync(path.join(__dirname,'../js/draw.js'),'utf8');
  const css=fs.readFileSync(path.join(__dirname,'../style.css'),'utf8');
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.match(draw,/bgCanvas/);
  assert.match(draw,/prefers-reduced-motion/);
  assert.match(draw,/if\(REDUCED_MOTION\)return;/);
  assert.match(draw,/function drawBuildingDetails/);
  assert.match(draw,/function drawHeatmap/);
  assert.match(draw,/function downloadPostcard/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.doesNotMatch(css,/@import[^;]*googleapis/i);
  assert.match(html,/js\/audio\.js\?v=4\.0\.0/);
  assert.match(html,/data-save-slot="0"/);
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
  for(const key of ['📜 Novinky v4.0.0','Slot uloženia','Heatmapa','Stiahnuť pohľadnicu','Vysoký kontrast','Mesto','Pláž','Hory','Palác','Ostrov','Safari']){
    assert.ok(game.run(`['en','cz','ru'].every(lang=>TRANSLATIONS[${JSON.stringify(key)}]?.[lang])`),key);
  }
});

test('PR7: app, package and service-worker versions agree on 4.0.0', () => {
  const game=createGame();
  assert.equal(game.run('APP_VERSION'),'v4.0.0');
  assert.equal(JSON.parse(fs.readFileSync(path.join(__dirname,'../package.json'))).version,'4.0.0');
  const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
  assert.match(sw,/hotel-tycoon-v4\.0\.0/);
  assert.match(sw,/\?v=4\.0\.0/);
});
