const TUTORIAL_STEPS = [
  { text: 'Začni Verejnými sprchami. Máš štartovací kapitál: pohybuj sa klávesmi WASD/šípkami alebo ľavým joystickom, dôjdi na žltú stavebnú podložku a počkaj na dokončenie.', action: 'Ukázať stavebnú podložku' },
  { text: 'Nábor nie je v Správe personálu: otvor Kanceláriu vylepšení, vyber záložku Nábor AI a kúp dostupného zamestnanca. Po stavbe máš dosť na prvý nábor; tlačidlo ukazuje cenu a dôvod, ak je nákup zamknutý.', action: 'Otvoriť Nábor AI' },
  { text: 'Kapitola mesta ukazuje konkrétny cieľ. Dokonči ho a stlač výrazné tlačidlo Prevziať; po odmene sa panel skryje, kým nebudeš postupovať v ďalšej kapitole.', action: 'Ukázať cieľ kapitoly' },
  { text: 'Otvor Centrálu hotelov. Tu uvidíš pobočky, ich výsledky a ďalší postup.', action: 'Otvoriť Centrálu' }
];
let tutorialCameraFocus = null;

function ensureTutorial(){
  if(!G || !G.S) return null;
  if(!G.S.tutorial || typeof G.S.tutorial !== 'object')
    G.S.tutorial = { step: 0, skipped: false, hqOpened: false };
  const state = G.S.tutorial;
  state.step = cl(Math.floor(Number(state.step) || 0), 0, TUTORIAL_STEPS.length);
  return state;
}

function updateTutorial(){
  const state = ensureTutorial();
  if(!state) return state;
  if(state.skipped || curWorldId() !== 0 || role === 'guest'){
    tutorialCameraFocus = null;
    return state;
  }
  const done = [
    getWorldState(0).built >= 1,
    Object.values(G.S.staff).some(count => count > 0),
    !!getWorldState(0).chapterClaimed.city_1,
    !!state.hqOpened
  ];
  while(state.step < done.length && done[state.step]) state.step++;
  if(state.step > 0) tutorialCameraFocus = null;
  return state;
}

function getTutorialCameraTarget(fallback){
  if(!tutorialCameraFocus) return fallback;
  const moving = Math.abs(jv[0] || 0) > 0.1 || Math.abs(jv[1] || 0) > 0.1;
  if(!G || role === 'guest' || curWorldId() !== 0 || G.S.tutorial?.skipped || G.S.tutorial?.step !== 0 || moving){
    tutorialCameraFocus = null;
    return fallback;
  }
  return tutorialCameraFocus;
}

function tutorialAction(){
  const state = updateTutorial();
  if(!state) return;
  if(state.step === 0){
    const spot = buildSpot();
    tutorialCameraFocus = { x: spot[0] + spot[2] / 2, y: spot[1] + spot[3] / 2 };
    camX = tutorialCameraFocus.x; camY = tutorialCameraFocus.y;
  }else if(state.step === 1){
    activeUpTab='hire';
    manualUpOpen=true;
    upDismissed=false;
    renderUpgradesList();
    document.body.classList.add('up-open');
  }else if(state.step === 2){
    const banner = $('chapterBanner');
    if(banner && banner.textContent) banner.scrollIntoView({ block: 'nearest' });
  }else if(state.step === 3) openHQPanel();
}

function skipTutorial(){
  if(role === 'guest' || !G) return false;
  tutorialCameraFocus = null;
  ensureTutorial().skipped = true;
  save();
  return true;
}
