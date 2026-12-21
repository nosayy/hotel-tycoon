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
