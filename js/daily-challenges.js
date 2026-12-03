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

function dailyChallengeProgress(challenge){
  const def=DAILY_CHALLENGE_DEFS.find(item=>item.id===challenge.id);
  if(!def || !G || !G.S) return Math.max(0,Number(challenge.progress)||0);
  const target=Math.max(1,Number(challenge.target)||def.target);
  return Math.min(target,Math.max(0,(Number((G.S.stats||{})[def.stat])||0)-(Number(challenge.baseline)||0)));
}

function archiveDailyChallenge(challenge, missed = false){
  if(!G || !G.S || !challenge || !/^\d{4}-\d{2}-\d{2}$/.test(challenge.day)) return;
  const progress=missed?0:dailyChallengeProgress(challenge);
  const entry={
    day:challenge.day,id:challenge.id,label:challenge.label,
    progress,target:Math.max(1,Number(challenge.target)||1),
    claimed:!missed && challenge.claimed===true,
    completed:!missed && progress>=Math.max(1,Number(challenge.target)||1),
    missed:!!missed
  };
  if(!Array.isArray(G.S.dailyHistory))G.S.dailyHistory=[];
  const at=G.S.dailyHistory.findIndex(item=>item.day===entry.day);
  if(at>=0)G.S.dailyHistory[at]=entry;else G.S.dailyHistory.push(entry);
  G.S.dailyHistory.sort((a,b)=>a.day.localeCompare(b.day));
  G.S.dailyHistory=G.S.dailyHistory.slice(-60);
}

function readDailyChallenge(now = Date.now()){
  if(!G || !G.S) return null;
  const previous = G.S.dailyChallenge;
  if(role === 'guest' && !previous) return null;
  let changed=false;
  // Never issue a second challenge when the device clock is turned backwards.
  const day = previous && /^\d{4}-\d{2}-\d{2}$/.test(previous.day) && (role === 'guest' || previous.day > gameDate(now))
    ? previous.day : gameDate(now);
  const generated = generateDailyChallenge(day);
  let challenge = previous;
  if(!challenge || challenge.day !== day){
    if(previous && previous.day < day && role !== 'guest'){
      archiveDailyChallenge(previous,false);
      const start=Date.parse(previous.day+'T00:00:00Z')+86400000;
      const end=Date.parse(day+'T00:00:00Z');
      const first=Math.max(start,end-60*86400000);
      for(let stamp=first;stamp<end;stamp+=86400000){
        const missedDay=new Date(stamp).toISOString().slice(0,10);
        archiveDailyChallenge(generateDailyChallenge(missedDay),true);
      }
    }
    challenge = G.S.dailyChallenge = {
      ...generated, baseline: Math.max(0, Number(G.S.stats[generated.stat]) || 0),
      rewardWorld: curWorldId(), progress: 0, claimed: false
    };
    changed=true;
  }else if(!challenge.version){
    // Preserve the target, baseline and claim of an already-issued legacy day.
    const legacyDef = DAILY_CHALLENGE_DEFS.find(item => item.id === challenge.id) || generated;
    Object.assign(challenge, { ...generated, ...legacyDef, ...challenge,
      modifier: generated.modifier, resourceReward: generated.resourceReward,
      rewardWorld: curWorldId(), version: DAILY_GENERATOR_VERSION });
    changed=true;
  }
  const def = DAILY_CHALLENGE_DEFS.find(item => item.id === challenge.id) || generated;
  const target = Math.max(1, Number(challenge.target) || def.target);
  const progress = Math.min(target, Math.max(0, (Number(G.S.stats[def.stat]) || 0) - (Number(challenge.baseline) || 0)));
  challenge.progress = progress;
  if(changed && role !== 'guest' && typeof save==='function')save();
  return { ...def, ...challenge, target, progress, claimed: challenge.claimed === true };
}

function getDailyCalendarMonth(now = Date.now()){
  if(!G || !G.S)return null;
  const current=gameDate(now),[year,month]=current.split('-').map(Number);
  const today=getDailyChallenge(now);
  const history=Array.isArray(G.S.dailyHistory)?G.S.dailyHistory:[];
  const map=new Map(history.map(item=>[item.day,item]));
  const count=new Date(Date.UTC(year,month,0)).getUTCDate();
  const firstWeekday=(new Date(Date.UTC(year,month-1,1)).getUTCDay()+6)%7;
  const days=[];
  for(let index=0;index<firstWeekday;index++)days.push(null);
  for(let number=1;number<=count;number++){
    const day=`${year}-${String(month).padStart(2,'0')}-${String(number).padStart(2,'0')}`;
    let challenge=day===current?today:map.get(day);
    let untracked=false;
    if(!challenge){
      const generated=generateDailyChallenge(day);
      challenge={...generated,progress:0,claimed:false,completed:false,missed:false};
      untracked=day<current;
    }
    const completed=challenge.completed===true || (Number(challenge.progress)||0)>=Math.max(1,Number(challenge.target)||1);
    const status=challenge.claimed?'claimed':completed?'complete':day===current?'today':day>current?'future':untracked?'unknown':'missed';
    days.push({day,number,challenge,status});
  }
  return {year,month,current,today,days,firstWeekday};
}

function getDailyModifier(){
  const challenge = getDailyChallenge();
  return challenge ? challenge.modifier || DAILY_MODIFIERS[0] : { demand: 1, bills: 1 };
}
