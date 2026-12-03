function debugEnabled(){
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1';
}

function runDebugAction(action, value){
  if(!debugEnabled() || !G || !G.S || !['solo', 'host'].includes(role)) return false;
  const amount = cl(Math.floor(Number(value) || 1000), 1, 1000000);
  if(action === 'branch'){
    const id = Number(value);
    if(!Number.isInteger(id) || !WORLD_DEFS[id]) return false;
    G.S.unlockedWorlds[id] = 1;
    doSelectWorld(id, 'debug_world_' + (++gseq));
  }else if(action === 'money'){
    G.S.money = Math.min(1e12, G.S.money + amount);
  }else if(action === 'resources'){
    G.S.worlds.forEach(ws => { ws.resource = Math.min(1e6, ws.resource + amount); });
  }else if(action === 'day'){
    normalizePR6State(G.S);
    G.S.clock.dayOffset++;
    getDailyChallenge();
  }else if(action === 'weather'){
    const modes = ['clear', 'rain', 'snow'];
    const env = getWorldState().env;
    const mode = modes[(modes.indexOf(env.weatherOverride) + 1) % modes.length];
    setWorldWeather(mode);
  }else if(action === 'tide'){
    const env = getWorldState(1).env;
    env.tideLocked = env.tideLocked === 1 ? 0 : 1;
    env.tide = env.tideLocked;
  }else if(action === 'event'){
    const d = ensureDynEvents();
    if(d.active) return false;
    triggerDynamicEvent(value || 'blackout', true);
  }else if(action === 'chapter'){
    const ch = getCurrentChapter();
    if(!ch || getWorldState().chapterClaimed[ch.id]) return false;
    const target = ch.target || {}, ws = getWorldState();
    if(target.built) ws.built = Math.min(bl().length, Math.max(ws.built, target.built));
    if(target.builtKey){
      const idx = bl().findIndex(build => build[2] === target.builtKey);
      if(idx >= 0) ws.built = Math.max(ws.built, idx + 1);
    }
    if(target.guests) G.S.stats.guests = Math.max(G.S.stats.guests, target.guests);
    if(target.resource) ws.resource = Math.max(ws.resource, target.resource);
    if(target.stars) G.S.rate = Math.max(G.S.rate, target.stars);
    markBgDirty();
    if(!doClaimChapter(curWorldId(), 'debug_chapter_' + (++gseq))) return false;
  }else return false;
  G.S.debugUsed = true;
  save();
  if(typeof upUI === 'function') upUI();
  return true;
}

function mountDebugTools(){
  if(!debugEnabled() || !$('dbgPanel') || $('dbgTools')) return;
  const box = document.createElement('div');
  box.id = 'dbgTools';
  const note = document.createElement('p');
  note.dataset.i18n = 'Debug zásahy sa ukladajú. Nepoužívaj ich v ostrom postupe.';
  note.textContent = t(note.dataset.i18n);
  box.appendChild(note);
  const branch = document.createElement('select'); branch.id = 'dbgBranch';
  WORLD_DEFS.forEach(world => {
    const option = document.createElement('option'); option.value = world.id;
    option.dataset.i18n = world.name; option.textContent = t(world.name);
    branch.appendChild(option);
  });
  box.appendChild(branch);
  const amount = document.createElement('input');
  amount.id = 'dbgAmount'; amount.type = 'number'; amount.min = '1'; amount.max = '1000000'; amount.value = '1000';
  amount.setAttribute('aria-label', t('Množstvo')); box.appendChild(amount);
  const event = document.createElement('select'); event.id = 'dbgEvent';
  [['blackout', 'Výpadok elektriny'], ['water', 'Porucha vody'], ['fire', 'Požiar'], ['weather', 'Búrka']].forEach(([value, label]) => {
    const option = document.createElement('option'); option.value = value;
    option.dataset.i18n = label; option.textContent = t(label); event.appendChild(option);
  });
  box.appendChild(event);
  [
    ['branch', 'Prepnúť pobočku', () => branch.value],
    ['money', 'Pridať peniaze', () => amount.value],
    ['resources', 'Pridať všetkých 6 surovín', () => amount.value],
    ['day', 'Preskočiť deň'],
    ['weather', 'Prepnúť počasie'],
    ['tide', 'Prepnúť príliv'],
    ['event', 'Vyvolať udalosť', () => event.value],
    ['chapter', 'Dokončiť kapitolu']
  ].forEach(([action, label, getValue]) => {
    const button = document.createElement('button'); button.type = 'button';
    button.dataset.debugAction = action; button.dataset.i18n = label; button.textContent = t(label);
    button.onclick = () => {
      const ok = runDebugAction(action, getValue ? getValue() : undefined);
      $('dbgActionStatus').textContent = t(ok ? 'Debug akcia vykonaná.' : 'Akcia nie je dostupná.');
    };
    box.appendChild(button);
  });
  const status = document.createElement('p'); status.id = 'dbgActionStatus'; status.setAttribute('role', 'status');
  box.appendChild(status); $('dbgPanel').appendChild(box);
}
