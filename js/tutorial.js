const TUTORIAL_STEPS = [
  { text: 'Postav prvú budovu na vyznačenej podložke.', action: 'Ukázať stavbu' },
  { text: 'Najmi prvého zamestnanca v správe personálu.', action: 'Otvoriť personál' },
  { text: 'Splň a prevezmi prvú kapitolu mesta.', action: 'Ukázať kapitolu' },
  { text: 'Otvor Centrálu hotelov a pozri si pobočky.', action: 'Otvoriť Centrálu' }
];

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
  if(!state || state.skipped || curWorldId() !== 0 || role === 'guest') return state;
  const done = [
    getWorldState(0).built >= 1,
    Object.values(G.S.staff).some(count => count > 0),
    !!getWorldState(0).chapterClaimed.city_1,
    !!state.hqOpened
  ];
  while(state.step < done.length && done[state.step]) state.step++;
  return state;
}

function tutorialAction(){
  const state = updateTutorial();
  if(!state) return;
  if(state.step === 0){
    const spot = buildSpot();
    camX = spot[0]; camY = spot[1];
  }else if(state.step === 1){
    $('staffBtn').click();
  }else if(state.step === 2){
    const banner = $('chapterBanner');
    if(banner) banner.scrollIntoView({ block: 'nearest' });
  }else if(state.step === 3) openHQPanel();
}

function skipTutorial(){
  if(role === 'guest' || !G) return false;
  ensureTutorial().skipped = true;
  save();
  return true;
}
