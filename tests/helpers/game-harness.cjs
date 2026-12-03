const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createGame({ seed = 1, worldId = 0, bot = false, date = '2026-12-03T12:00:00Z' } = {}){
  let randomState = seed >>> 0, milliseconds = 0;
  const random = () => {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  const math = Object.create(Math); math.random = random;
  const epoch = Date.parse(date);
  class GameDate extends Date {
    constructor(...args){ super(...(args.length ? args : [epoch])); }
    static now(){ return epoch; }
  }
  const elements = new Map(), storage = new Map();
  const element = () => ({
    style: {}, dataset: {}, textContent: '', innerHTML: '', value: '',
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    getContext(){ return {}; }, addEventListener(){}, setAttribute(){}, appendChild(){}, append(){}, prepend(){},
    scrollIntoView(){}, click(){ if(this.onclick) this.onclick(); }
  });
  const document = {
    getElementById(id){ if(!elements.has(id)) elements.set(id, element()); return elements.get(id); },
    createElement: element, querySelectorAll: () => [], addEventListener(){}, body: element()
  };
  const errors = [];
  const context = vm.createContext({
    document, Math: math, Date: GameDate, URLSearchParams, Set, Map, Int16Array, Uint8Array,
    performance: { now: () => milliseconds }, location: { search: bot ? '?bot=1' : '' },
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, String(value)), removeItem: key => storage.delete(key) },
    console: { log(){}, warn(){}, error: (...args) => errors.push(args.join(' ')) },
    navigator: { vibrate(){}, clipboard: { writeText: async () => {} } },
    addEventListener(){}, requestAnimationFrame(){ return 1; }, setTimeout(){}, setInterval(){},
    keysDown: new Set(), sfx: {}, vibe(){}, alert: message => errors.push(message),
    renderUpgradesList(){}, renderWorldModal(){}, updateTopBarsVisibility(){}, requestWakeLock(){}, rs(){},
    upUI(){}, closeMobileHudMenu(){}, initAudio(){}, triggerSprint(){},
    begin(){}, clearVisualCache(){}
  });
  context.window = context;
  const run = source => vm.runInContext(source, context);
  const files = [
    'config', 'state', 'daily-challenges', 'tutorial', 'guests', 'economy', 'events', 'nav',
    'sim-guests', 'sim-services', 'sim-events', 'sim-staff', 'sim-core', 'net', 'draw', 'lang'
  ];
  const root = path.resolve(__dirname, '../..');
  for(const name of files) vm.runInContext(fs.readFileSync(path.join(root, 'js', name + '.js'), 'utf8'), context, { filename: name + '.js' });
  // Rendering/input is outside the Node simulation. No gameplay function is mocked.
  run(`draw = () => {}; G = fresh(); G.S.worldId = ${worldId};
    G.S.unlockedWorlds[${worldId}] = 1; resetWorldEntities(${worldId});
    document.getElementById('menu').style.display = 'none';`);
  if(bot){
    vm.runInContext(fs.readFileSync(path.join(root, 'js/main.js'), 'utf8'), context, { filename: 'main.js' });
    run(`document.getElementById('menu').style.display = 'none'`);
  }
  const stepScripts = new Map();
  return {
    run, context, storage, errors,
    advance(dt = 0.05, steps = 1){
      for(let i = 0; i < steps; i++){
        milliseconds += dt * 1000;
        if(!stepScripts.has(dt)) stepScripts.set(dt, new vm.Script(`sprintLocal.active = Math.max(0, sprintLocal.active - ${dt});
          sprintLocal.cd = Math.max(0, sprintLocal.cd - ${dt});
          homeLocal.cd = Math.max(0, homeLocal.cd - ${dt});
          ${bot ? `window.__debugStep(${dt});` : ''} sim(${dt});`));
        stepScripts.get(dt).runInContext(context);
      }
    }
  };
}
module.exports = { createGame };
