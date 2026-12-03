/* Offline calendar and daily challenges. UTC is used on every device. */
const DAILY_GENERATOR_VERSION = 1;
const DAILY_MODIFIERS = [
  { id: 'busy', label: 'Rušný deň', demand: 1.15, bills: 1 },
  { id: 'green', label: 'Úsporný deň', demand: 1, bills: 0.85 },
  { id: 'calm', label: 'Pokojný deň', demand: 0.95, bills: 0.9 }
];

function dailySeed(text){
  let seed = 2166136261;
  for(const char of String(text)) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return seed >>> 0;
}

function gameDate(now = Date.now()){
  const clock = G && G.S && G.S.clock;
  const offset = clock ? clock.dayOffset || 0 : 0;
  return new Date(now + offset * 86400000).toISOString().slice(0, 10);
}

function generateDailyChallenge(day){
  const seed = dailySeed(`daily-v${DAILY_GENERATOR_VERSION}:${day}`);
  const def = DAILY_CHALLENGE_DEFS[seed % DAILY_CHALLENGE_DEFS.length];
  const modifier = DAILY_MODIFIERS[(seed >>> 8) % DAILY_MODIFIERS.length];
  const target = Math.max(1, Math.round(def.target * (1 + ((seed >>> 16) % 3) * 0.15)));
  return { ...def, target, day, version: DAILY_GENERATOR_VERSION, modifier: { ...modifier },
    resourceReward: 8 + ((seed >>> 24) % 9) };
}

function readDailyChallenge(now = Date.now()){
  if(!G || !G.S) return null;
  const previous = G.S.dailyChallenge;
  if(role === 'guest' && !previous) return null;
  // Never issue a second challenge when the device clock is turned backwards.
  const day = previous && /^\d{4}-\d{2}-\d{2}$/.test(previous.day) && (role === 'guest' || previous.day > gameDate(now))
    ? previous.day : gameDate(now);
  const generated = generateDailyChallenge(day);
  let challenge = previous;
  if(!challenge || challenge.day !== day){
    challenge = G.S.dailyChallenge = {
      ...generated, baseline: Math.max(0, Number(G.S.stats[generated.stat]) || 0),
      rewardWorld: curWorldId(), progress: 0, claimed: false
    };
  }else if(!challenge.version){
    // Preserve the target, baseline and claim of an already-issued legacy day.
    const legacyDef = DAILY_CHALLENGE_DEFS.find(item => item.id === challenge.id) || generated;
    Object.assign(challenge, { ...generated, ...legacyDef, ...challenge,
      modifier: generated.modifier, resourceReward: generated.resourceReward,
      rewardWorld: curWorldId(), version: DAILY_GENERATOR_VERSION });
  }
  const def = DAILY_CHALLENGE_DEFS.find(item => item.id === challenge.id) || generated;
  const target = Math.max(1, Number(challenge.target) || def.target);
  const progress = Math.min(target, Math.max(0, (Number(G.S.stats[def.stat]) || 0) - (Number(challenge.baseline) || 0)));
  challenge.progress = progress;
  return { ...def, ...challenge, target, progress, claimed: challenge.claimed === true };
}

function getDailyModifier(){
  const challenge = getDailyChallenge();
  return challenge ? challenge.modifier || DAILY_MODIFIERS[0] : { demand: 1, bills: 1 };
}
