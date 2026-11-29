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

function initAudio() {
  if(!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){}
  }
  if(AC && AC.state === 'suspended') AC.resume().catch(()=>{});
}

function tone(f, d, t = 'sine', v = .14, s = 0){
  if(mute || activeNodes > 14) return;
  try{
    initAudio();
    if(!AC) return;
    const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + s;
    activeNodes++;
    o.type = t; o.frequency.setValueAtTime(f, n);
    g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d);
    o.connect(g); g.connect(AC.destination);
    o.onended = () => { activeNodes = Math.max(0, activeNodes - 1); try{ o.disconnect(); g.disconnect(); }catch(_){} };
    o.start(n); o.stop(n + d);
  }catch(_){}
}
const sfx = {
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
