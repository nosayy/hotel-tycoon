'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { createGame } = require('./helpers/game-harness.cjs');

function renderSamples(game, kind){
  return JSON.parse(game.run(`JSON.stringify((()=>{
    const original = drawPerson;
    const calls = [];
    drawPerson = (...args) => {
      if(args[12] === ${JSON.stringify(kind)}) calls.push({phase:args[3], moving:args[4], icon:args[10]});
      original(...args);
    };
    try { draw(); } finally { drawPerson = original; }
    return calls;
  })())`));
}

test('moving guests animate, including while walking to a service', () => {
  const game = createGame({ worldId: 1 });
  game.run("spawnGuestAtEntrance(false,false,0,false,500,1100); G.gs[0].mode='eat'");
  renderSamples(game, 'guest');
  game.run('G.gs[0].x += 40');
  const [walking] = renderSamples(game, 'guest');
  assert.equal(walking.moving, true);
  assert.ok(walking.phase > 0);
});

test('stationary guests do not walk in place', () => {
  const game = createGame({ worldId: 1 });
  game.run('spawnGuestAtEntrance(false,false,0,false,500,1100)');
  renderSamples(game, 'guest');
  const [idle] = renderSamples(game, 'guest');
  assert.equal(idle.moving, false);
});

test('staff movement and work symbols reach the actual renderer', () => {
  const game = createGame({ worldId: 1 });
  game.run("G.S.staff.rec=1; npcSync(); G.npc[0].actIcon='🛎️'");
  renderSamples(game, 'staff');
  game.run('G.npc[0].x += 40; G.npc[0].w=3');
  const [worker] = renderSamples(game, 'staff');
  assert.equal(worker.icon, '🛎️');
  assert.equal(worker.moving, true);
  assert.ok(worker.phase > 0);
});

test('equipped chef outfit changes body color and hat on every world', () => {
  for(let world=0;world<6;world++){
    const game = createGame({ worldId: world });
    const output = JSON.parse(game.run(`JSON.stringify((()=>{
      G.S.ownedOutfits.push('chef'); doEquipOrBuyOutfit('chef',0,'render-chef');
      const originalGradient=x.createLinearGradient, originalArc=x.arc;
      const colors=[]; let chefHat=false;
      x.createLinearGradient=()=>({addColorStop:(offset,color)=>{if(offset===.42)colors.push(color);}});
      x.arc=(px,py,r,...rest)=>{if(px===580&&r===6.5)chefHat=true;originalArc(px,py,r,...rest);};
      try{drawPerson(580,930,'#2563eb',0,false,'Audit','#fed7aa','#1e293b','cap',{},'',0,'player1');}
      finally{x.createLinearGradient=originalGradient;x.arc=originalArc;}
      return {color:colors[0],chefHat};
    })())`));
    assert.deepEqual(output,{color:'#f8fafc',chefHat:true},'world '+world);
  }
});

test('render cache discards departed guests without deleting co-op prediction', () => {
  const game = createGame({ worldId: 1 });
  game.run('spawnGuestAtEntrance(false,false,0,false,500,1100); draw(); VM.p0={x:123,y:456}; VM.p1={x:234,y:567}');
  const key = game.run("'g'+G.gs[0].id");
  assert.equal(game.run(`Object.hasOwn(VM,${JSON.stringify(key)})`),true);
  game.run('G.gs=[]; G.q=[]; draw()');
  assert.equal(game.run(`Object.hasOwn(VM,${JSON.stringify(key)})`),false);
  assert.equal(game.run('VM.p0.x'),123);
  assert.equal(game.run('VM.p1.x'),234);
});

test('depth order uses the interpolated guest position on all six worlds', () => {
  for(let world=0;world<6;world++){
    const game=createGame({worldId:world});
    const result=JSON.parse(game.run(`JSON.stringify((()=>{
      spawnGuestAtEntrance(false,false,0,false,580,1050);
      G.p[0].x=580; G.p[0].y=1000; draw();
      G.gs[0].y=950;
      const calls=[]; const original=drawPerson;
      drawPerson=(...args)=>{if(['guest','player1'].includes(args[12]))calls.push([args[12],args[1]]);};
      try{draw();}finally{drawPerson=original;}
      return calls;
    })())`));
    assert.equal(result.length,2);
    assert.ok(result[0][1]<=result[1][1],JSON.stringify({world,result}));
  }
});

test('reception front is depth sorted between a clerk and a guest', () => {
  for(let world=0;world<6;world++){
    const game=createGame({worldId:world});
    const result=JSON.parse(game.run(`JSON.stringify((()=>{
      G.p[0].x=580; G.p[0].y=845;
      spawnGuestAtEntrance(false,false,0,false,580,920);
      const calls=[], originalPerson=drawPerson, originalImage=x.drawImage;
      drawPerson=(...args)=>{if(['guest','player1'].includes(args[12]))calls.push(args[12]);};
      x.drawImage=(image,...args)=>{if(args[0]===500&&args[1]===840)calls.push('counter');originalImage(image,...args);};
      try{draw();}finally{drawPerson=originalPerson;x.drawImage=originalImage;}
      return calls;
    })())`));
    assert.deepEqual(result,['player1','counter','guest'],'world '+world);
  }
});

test('front room walls are cached as separate segments, preserving the doorway', () => {
  for(let world=0;world<6;world++){
    const game=createGame({worldId:world});
    const result=JSON.parse(game.run(`JSON.stringify((()=>{
      draw();
      const [rx,ry]=getRoomPos(0), bottom=ry+getRoomH()/2;
      if(typeof depthSprites==='undefined')return [];
      return depthSprites.filter(s=>s.y===bottom&&s.kind==='wall'&&s.left<rx+getRoomW()/2&&s.right>rx-getRoomW()/2).map(s=>[s.left,s.right]);
    })())`));
    assert.equal(result.length,2,'world '+world);
    assert.ok(result[0][1]<=result[1][0]-56,'world '+world);
  }
});

test('person label decluttering applies to every world',()=>{
  for(let world=0;world<6;world++){
    const game=createGame({worldId:world});
    assert.equal(game.run(`personLabels.length=0; drawPerson(580,930,'#123456',0,false,'Guest','#fed7aa','#123456','',{},'',0,'guest'); personLabels.length`),1,'world '+world);
  }
});

test('all building stages reuse foreground sprites until the world or build changes',()=>{
  const game=createGame({worldId:0});
  for(let world=0;world<6;world++){
    const result=JSON.parse(game.run(`JSON.stringify((()=>{
      G.S.worldId=${world}; getWorldState().built=bl().length;
      resetWorldEntities(${world}); clearVisualCache(); draw();
      const first=depthSprites.slice(), size=depthSpriteCache.size;
      markBgDirty(); draw();
      return {walls:first.filter(s=>s.kind==='wall').length, reused:first.every((s,i)=>s===depthSprites[i]), count:depthSprites.length,cache:depthSpriteCache.size,size};
    })())`));
    assert.ok(result.walls>=16,'world '+world);
    assert.equal(result.reused,true);
    assert.equal(result.count,result.cache);
    assert.equal(result.size,result.cache);
  }
});
