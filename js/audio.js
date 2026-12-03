let wakeLock = null;
async function requestWakeLock(){
  try{
    if('wakeLock' in navigator && document.visibilityState === 'visible'){
      if(wakeLock && !wakeLock.released) return;
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  }catch(_){}
}
function releaseWakeLock(){
  try{ if(wakeLock && !wakeLock.released) wakeLock.release(); }catch(_){}
  wakeLock = null;
}
function vibe(pattern){ try{ if(navigator.vibrate) navigator.vibrate(pattern); }catch(_){} }

let AC = null, mute = false, activeNodes = 0;
let ambientBus = null, ambientOscillators = [], ambientFilter = null, ambientWorld = -1;
const AMBIENT_PRESETS = [
  { tone: 110, fifth: 164.81, filter: 480 },
  { tone: 146.83, fifth: 220, filter: 720 },
  { tone: 82.41, fifth: 123.47, filter: 360 },
  { tone: 130.81, fifth: 196, filter: 560 },
  { tone: 174.61, fifth: 261.63, filter: 1200 },
  { tone: 98, fifth: 146.83, filter: 800 }
];

/* Nastavenia hlasitosti a režimu zvuku ukladané do localStorage */
let audioCfg = { mode: 'all', sfxVol: 1.0, musVol: 0.65 };
try{
  const savedAudio = JSON.parse(localStorage.getItem('hotel_tycoon_audio'));
  if(savedAudio && typeof savedAudio === 'object'){
    if(['all','sfx','mute'].includes(savedAudio.mode)) audioCfg.mode = savedAudio.mode;
    if(isFinite(savedAudio.sfxVol)) audioCfg.sfxVol = Math.max(0, Math.min(1, savedAudio.sfxVol));
    if(isFinite(savedAudio.musVol)) audioCfg.musVol = Math.max(0, Math.min(1, savedAudio.musVol));
  }
}catch(_){}
mute = (audioCfg.mode === 'mute');

function saveAudioCfg(){
  try{ localStorage.setItem('hotel_tycoon_audio', JSON.stringify(audioCfg)); }catch(_){}
  mute = (audioCfg.mode === 'mute');
  if(typeof syncAudioUi === 'function') syncAudioUi();
}
function setAudioMode(mode){
  if(!['all','sfx','mute'].includes(mode)) return;
  audioCfg.mode = mode;
  if(mode !== 'mute' && typeof initAudio === 'function') initAudio();
  saveAudioCfg();
}
function setSfxVol(pct){
  audioCfg.sfxVol = Math.max(0, Math.min(1, (+pct || 0) / 100));
  saveAudioCfg();
}
function setMusVol(pct){
  audioCfg.musVol = Math.max(0, Math.min(1, (+pct || 0) / 100));
  saveAudioCfg();
}

function initAudio() {
  if(!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){}
  }
  if(AC && AC.state === 'suspended') AC.resume().catch(()=>{});
  ensureAmbient();
}

function ensureAmbient(){
  if(!AC||ambientBus)return;
  ambientBus=AC.createGain();ambientBus.gain.value=0;
  ambientFilter=AC.createBiquadFilter();ambientFilter.type='lowpass';ambientFilter.frequency.value=500;
  const soft=AC.createOscillator(),high=AC.createOscillator(),bus=AC.createGain();
  soft.type='sine';high.type='triangle';soft.frequency.value=110;high.frequency.value=164.81;
  bus.gain.value=.22;soft.connect(bus);high.connect(bus);bus.connect(ambientFilter);ambientFilter.connect(ambientBus);ambientBus.connect(AC.destination);
  soft.start();high.start();ambientOscillators=[soft,high];syncAmbient(true);
}

function syncAmbient(force=false){
  if(!AC||!ambientBus)return;
  const world=typeof curWorldId==='function'?curWorldId():0;
  const preset=AMBIENT_PRESETS[world]||AMBIENT_PRESETS[0];
  if(force||world!==ambientWorld){
    ambientWorld=world;
    ambientOscillators[0].frequency.setTargetAtTime(preset.tone,AC.currentTime,.8);
    ambientOscillators[1].frequency.setTargetAtTime(preset.fifth,AC.currentTime,.8);
    ambientFilter.frequency.setTargetAtTime(preset.filter,AC.currentTime,1.2);
  }
  const enabled=audioCfg.mode==='all'&&!mute&&audioCfg.musVol>.01&&!document.hidden&&
    typeof inMenu==='function'&&!inMenu()&&typeof G!=='undefined'&&!!G;
  ambientBus.gain.setTargetAtTime(enabled ? .09 * audioCfg.musVol : 0,AC.currentTime,.7);
}

function tone(f, d, t = 'sine', v = .14, s = 0){
  if(mute || audioCfg.mode === 'mute' || audioCfg.sfxVol <= 0.01 || activeNodes > 14) return;
  try{
    initAudio();
    if(!AC) return;
    const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + s;
    const vol = Math.max(0.001, v * audioCfg.sfxVol);
    activeNodes++;
    o.type = t; o.frequency.setValueAtTime(f, n);
    g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + d);
    o.connect(g); g.connect(AC.destination);
    o.onended = () => { activeNodes = Math.max(0, activeNodes - 1); try{ o.disconnect(); g.disconnect(); }catch(_){} };
    o.start(n); o.stop(n + d);
  }catch(_){}
}
const sfx = {
  click: () => tone(880, .045, 'sine', .055),
  cash: () => { tone(1200, .1, 'triangle'); tone(1600, .12, 'triangle', .12, .06); },
  clean: () => tone(300, .12, 'sawtooth', .07),
  build: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .28, 'square', .09, i * .11)); },
  alarm: () => { for(let i = 0; i < 4; i++) tone(i % 2 ? 600 : 900, .18, 'square', .1, i * .2); },
  pick: () => tone(700, .05, 'sine', .08),
  recycle: () => { tone(420, .09, 'sawtooth', .08, 0); tone(660, .12, 'triangle', .12, .06); tone(990, .14, 'triangle', .12, .14); },
  quest: () => { tone(660, .1, 'triangle', .14, 0); tone(880, .1, 'triangle', .14, .09); tone(1174, .18, 'triangle', .16, .18); },
  emote: () => { tone(780, .07, 'sine', .09, 0); tone(1040, .08, 'sine', .09, .05); },
  ping: () => { tone(980, .08, 'sine', .14, 0); tone(1320, .14, 'triangle', .14, .07); },
  boost: () => { [587, 880, 1174, 1568].forEach((f, i) => tone(f, .16, 'triangle', .14, i * .07)); },
  bus: () => { tone(220, .22, 'sawtooth', .12, 0); tone(277, .3, 'sawtooth', .12, .18); },
  error: () => { tone(200, .15, 'square', .15); vibe([50, 50, 50]); }
};

/* ===== HOTELOVÁ HUDBA: generovaná, tichá, štýl podľa mapy ===== */
const MUSIC_VOL = 0.22;
const MUSIC_STYLES = [
  { bpm: 72, pad: 'sine', pluck: 'triangle', prob: .45, arp: [1, 2, 3, 5, 6, 7], chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]] },
  { bpm: 84, pad: 'triangle', pluck: 'sine', prob: .55, arp: [0, 2, 3, 4, 6, 7], chords: [[65, 69, 72, 76], [62, 65, 69, 72], [67, 71, 74, 77], [60, 64, 67, 71]] },
  { bpm: 58, pad: 'sine', pluck: 'sine', prob: .3, arp: [2, 5, 7], chords: [[62, 64, 69, 74], [57, 59, 64, 69], [55, 57, 62, 67], [64, 66, 71, 76]] },
  { bpm: 66, pad: 'triangle', pluck: 'triangle', prob: .5, arp: [0, 2, 4, 6], chords: [[62, 65, 69, 74], [58, 62, 65, 70], [65, 69, 72, 77], [57, 61, 64, 69]] },
  { bpm: 96, pad: 'sine', pluck: 'square', prob: .5, arp: [0, 1, 2, 3, 4, 5, 6, 7], chords: [[64, 67, 71, 74], [60, 64, 67, 71], [67, 71, 74, 78], [62, 66, 69, 74]] },
  { bpm: 80, pad: 'triangle', pluck: 'triangle', prob: .5, arp: [0, 3, 4, 6, 7], chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 67]] }
];
let musicGain = null, musicFilter = null, musicWorld = -1, musicNext = 0, musicStep = 0;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function musicNote(m, start, dur, type, vol, attack){
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(mtof(m), start);
  g.gain.setValueAtTime(.0001, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  g.gain.exponentialRampToValueAtTime(.0001, start + dur);
  o.connect(g); g.connect(musicFilter);
  o.onended = () => { try{ o.disconnect(); g.disconnect(); }catch(_){} };
  o.start(start); o.stop(start + dur + .1);
}

function musicScheduleStep(st, step, t, sd){
  const chord = st.chords[Math.floor(step / 8) % st.chords.length], pos = step % 8;
  if(pos === 0){
    chord.forEach(m => musicNote(m, t, sd * 8, st.pad, .05, 1.1));
    musicNote(chord[0] - 24, t, sd * 3, 'sine', .16, .03);
  }
  if(pos === 4) musicNote(chord[2] - 24, t, sd * 2, 'sine', .1, .03);
  if(st.arp.includes(pos) && Math.random() < st.prob){
    const m = chord[Math.floor(Math.random() * chord.length)] + (Math.random() < .5 ? 12 : 24);
    musicNote(m, t, sd * 2.5, st.pluck, .06, .005);
  }
}

function musicTick(){
  try{
    if(!AC || AC.state !== 'running') return;
    ensureAmbient();
    syncAmbient();
    const play = !mute && audioCfg.mode === 'all' && audioCfg.musVol > 0.01 && !document.hidden && typeof inMenu === 'function' && !inMenu() && typeof G !== 'undefined' && !!G;
    if(!musicGain){
      musicGain = AC.createGain(); musicGain.gain.value = 0;
      musicFilter = AC.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 1800;
      musicFilter.connect(musicGain); musicGain.connect(AC.destination);
    }
    musicGain.gain.setTargetAtTime(play ? MUSIC_VOL * audioCfg.musVol : 0, AC.currentTime, .4);
    if(!play){ musicNext = 0; return; }
    const w = (typeof curWorldId === 'function') ? curWorldId() : 0;
    if(w !== musicWorld){ musicWorld = w; musicStep = 0; musicNext = AC.currentTime + .3; }
    if(!musicNext || musicNext < AC.currentTime - 1) musicNext = AC.currentTime + .2;
    const st = MUSIC_STYLES[w] || MUSIC_STYLES[0], sd = 60 / st.bpm / 2;
    while(musicNext < AC.currentTime + .7){ musicScheduleStep(st, musicStep, musicNext, sd); musicNext += sd; musicStep++; }
  }catch(_){}
}
setInterval(musicTick, 250);
