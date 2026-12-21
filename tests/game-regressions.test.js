const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { expandScripts } = require("./helpers/game-harness.cjs");

function createGame() {
  const storage = new Map();
  const document = {
    querySelectorAll(){return [];},
    addEventListener() {},
    getElementById(id) {
      if (id === "c")
        return {
          getContext() {
            return {};
          },
        };
      return {
        style: {},
        classList: {
          contains() {
            return false;
          },
          add() {},
          remove() {},
          toggle() {},
        },
        textContent: "",
      };
    },
    body: {
      classList: {
        contains() {
          return false;
        },
        add() {},
        remove() {},
        toggle() {},
      },
    },
  };
  const context = vm.createContext({
    document,
    localStorage: {
      getItem(key) {
        return storage.get(key) || null;
      },
      setItem(key, value) {
        storage.set(key, value);
      },
      removeItem(key) {
        storage.delete(key);
      },
    },
    performance: {
      now() {
        return 0;
      },
    },
    sfx: { alarm() {} },
    vibe() {},
    setTimeout() {},
    console,
    Math,
  });
  for (const file of expandScripts([
    "config.js",
    "state.js",
    "daily-challenges.js",
    "tutorial.js",
    "guests.js",
    "economy.js",
    "events.js",
    "nav.js",
    "sim-guests.js",
    "sim-services.js",
    "sim-events.js",
    "sim-staff.js",
    "sim-core.js",
    "net.js",
  ])) {
    const source = fs.readFileSync(
      path.join(__dirname, "..", "js", file),
      "utf8",
    );
    vm.runInContext(source, context, { filename: file });
  }
  for (const file of expandScripts(["lang.js"])) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", file), "utf8"), context, { filename: file });
  }
  vm.runInContext("G = fresh()", context);
  return (expression) => vm.runInContext(expression, context);
}

test("guest activity completion continues the stay and finalizes only once", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const oldPick = pickNextActivityForGuest;
    const oldFinish = finishGuestSatisfaction;
    let picks = 0, finishes = 0;
    pickNextActivityForGuest = () => ++picks === 1;
    finishGuestSatisfaction = guest => { finishes++; guest.ratedDone = true; };
    const guest = { mode: 'cinema' };
    const continued = completeGuestActivity(guest);
    const firstState = [continued, guest.mode, guest.journey.completedActivities, finishes].join(':');
    completeGuestActivity(guest);
    const finalState = [guest.mode, guest.ratedDone, finishes].join(':');
    pickNextActivityForGuest = oldPick;
    finishGuestSatisfaction = oldFinish;
    return firstState + '|' + finalState;
  })()`), "true:cinema:1:0|leave:true:1");
});

test("guest stay has a hard activity limit", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const oldPick = pickNextActivityForGuest;
    const oldFinish = finishGuestSatisfaction;
    let picks = 0, finishes = 0;
    pickNextActivityForGuest = () => { picks++; return true; };
    finishGuestSatisfaction = guest => { finishes++; guest.ratedDone = true; };
    const guest = { mode: 'cinema', journey: { selectedActivities: 3, completedActivities: 3 } };
    const continued = continueGuestStay(guest);
    pickNextActivityForGuest = oldPick;
    finishGuestSatisfaction = oldFinish;
    return [continued, picks, finishes, guest.mode].join(':');
  })()`), "false:0:1:leave");
});

test("reception timeout diagnostics distinguish room capacity from desk availability", () => {
  const run = createGame();
  const result = run(`(() => {
    G.q = [10, 11];
    G.gs = [{ id: 10, mode: 'q' }, { id: 11, mode: 'q' }];
    G.npc = [{ k: 'rec', x: 545, y: 845, navBlocked: false }];
    G.S.worlds[G.S.worldId].built=8;
    G.rooms.forEach((room,index)=>{
      room.st=1;
      room.occupants=Array.from({length:getRoomBedCapacity(index)},(_,bedIndex)=>({guestId:1000+index*10+bedIndex,bedIndex,remaining:5,started:true}));
    });
    G.rooms[0].st=0;G.rooms[0].occupants=[];
    recordReceptionTimeoutDiagnostics(G.gs[1]);
    G.rooms[0].st = 2;
    recordReceptionTimeoutDiagnostics(G.gs[0]);
    return JSON.stringify(G.receptionTimeoutStats);
  })()`);
  const stats = JSON.parse(result);
  assert.equal(stats.timeouts, 2);
  assert.equal(stats.withFreeRoom, 1);
  assert.equal(stats.withoutFreeRoom, 1);
  assert.equal(stats.queueLengthTotal, 4);
  assert.equal(stats.queuePositionTotal, 1);
  assert.equal(stats.receptionistsTotal, 2);
  assert.equal(stats.receptionistsAtDeskTotal, 2);
  assert.equal(stats.receptionistsBlockedTotal, 0);
});

test("wallet theft is recorded as a paid expense before the thief is caught",()=>{
  const run=createGame();
  const result=JSON.parse(run(`(()=>{
    G.S.money=1000;
    const walletLoss=20;G.S.money-=walletLoss;recordExpense('thief',walletLoss);
    G.th={stole:walletLoss,walletStole:walletLoss};
    catchThiefReward(580,900);
    return JSON.stringify({cashFlow:getEcoTotals().cashFlow,cash:G.S.money,expense:G.S.eco.expense.thief,paid:G.S.eco.paidExpense.thief});
  })()`));
  assert.deepEqual(result,{cashFlow:55,cash:1055,expense:0,paid:0});
  const source=fs.readFileSync(path.join(__dirname,"..","js","sim-core.js"),"utf8");
  assert.match(source,/recordExpense\('thief', walletLoss\)/);
});

test("room bed capacity follows upgrades and suite room design",()=>{
  const run=createGame();
  const result=JSON.parse(run(`(()=>{G.S.worlds[G.S.worldId].built=bl().length;const base=[getRoomBedCapacity(0),getRoomBedCapacity(3),getRoomBedCapacity(7)];G.S.worlds[G.S.worldId].rl[0]=2;return JSON.stringify({base,upgraded:getRoomBedCapacity(0)});})()`));
  assert.deepEqual(result,{base:[1,2,2],upgraded:2});
});
test("legacy single-bed room saves migrate their sleeping guest to a bed slot",()=>{
  const run=createGame();
  const result=JSON.parse(run(`(()=>{
    G.S.worlds[G.S.worldId].built=bl().length;
    G.S.worlds[G.S.worldId].rl[0]=2;
    const room=G.rooms[0];delete room.occupants;room.st=1;room.t=9;room.hasStayed=false;
    const guest={id:909,room:0,mode:'sleep'};G.gs=[guest];
    const occupants=ensureRoomOccupants(0);
    return JSON.stringify({bedIndex:guest.bedIndex,occupants:occupants.map(item=>({guestId:item.guestId,bedIndex:item.bedIndex,remaining:item.remaining})),hasStayed:room.hasStayed,freeBed:getRoomFreeBedIndex(0)});
  })()`));
  assert.deepEqual(result,{
    bedIndex:0,
    occupants:[{guestId:909,bedIndex:0,remaining:9}],
    hasStayed:true,
    freeBed:1
  });
});

test("multiple guests reserve separate beds and room is dirtied after final checkout",()=>{
  const run=createGame();
  const result=JSON.parse(run(`(()=>{
    G.S.worlds[G.S.worldId].built=bl().length;G.S.worlds[G.S.worldId].rl[0]=1;
    const room=G.rooms[0];room.st=0;room.t=0;room.occupants=[];room.hasStayed=false;G.laundry.dirty=0;
    const first={id:901,mode:'q'},second={id:902,mode:'q'};G.gs=[first,second];
    const firstReserved=reserveGuestRoom(first,0);
    const secondDeniedAtLevel1=reserveGuestRoom(second,0);
    G.S.worlds[G.S.worldId].rl[0]=2;
    const secondReserved=reserveGuestRoom(second,0),slots=[first.bedIndex,second.bedIndex];
    room.hasStayed=true;first.mode='checkout';releaseGuestRoom(first);
    const afterFirst={state:room.st,occupants:room.occupants.length,dirty:G.laundry.dirty};
    second.mode='checkout';releaseGuestRoom(second);
    return JSON.stringify({firstReserved,secondDeniedAtLevel1,secondReserved,slots,afterFirst,final:{state:room.st,occupants:room.occupants.length,dirty:G.laundry.dirty,linen:room.dirtyLinen}});
  })()`));
  assert.deepEqual(result,{firstReserved:true,secondDeniedAtLevel1:false,secondReserved:true,slots:[0,1],afterFirst:{state:1,occupants:1,dirty:0},final:{state:2,occupants:0,dirty:1,linen:true}});
});

test("each bed has an independent sleep timer and room dirties only after final checkout",()=>{
  const run=createGame();
  const result=JSON.parse(run(`(()=>{
    G.S.worlds[G.S.worldId].built=bl().length;
    G.S.worlds[G.S.worldId].rl[0]=2;
    const room=G.rooms[0];room.st=1;room.t=5;room.hasStayed=true;room.cash=0;room.occupants=[
      {guestId:910,bedIndex:0,remaining:2,started:true},
      {guestId:911,bedIndex:1,remaining:5,started:true}
    ];
    const first={id:910,room:0,bedIndex:0,mode:'sleep',pay:100,x:500,y:300};
    const second={id:911,room:0,bedIndex:1,mode:'sleep',pay:120,x:600,y:330};
    G.gs=[first,second];G.laundry.dirty=0;
    finishGuestSatisfaction=()=>{};
    continueGuestStay=guest=>{guest.mode='leave';return false;};
    recordWeddingGuestCompleted=()=>{};
    sim(2);
    const afterFirst={state:room.st,occupants:room.occupants.length,secondRemaining:room.occupants[0]&&room.occupants[0].remaining,dirty:G.laundry.dirty};
    sim(3);
    return JSON.stringify({afterFirst,final:{state:room.st,occupants:room.occupants.length,dirty:G.laundry.dirty,linen:room.dirtyLinen,cash:room.cash}});
  })()`));
  assert.deepEqual(result,{
    afterFirst:{state:1,occupants:1,secondRemaining:3,dirty:0},
    final:{state:2,occupants:0,dirty:1,linen:true,cash:220}
  });
});

test("guest journey outcomes are aggregated once at finalization", () => {
  const run = createGame();
  const result = run(`(() => {
    G.guestJourneyStats = null;
    G.S.clock.elapsed = 130;
    const guest = { journey: { selectedActivities: 3, completedActivities: 4, completedSelectedActivities: 2, startedAt: 30 } };
    recordGuestJourneyOutcome(guest, "blocked route");
    recordGuestJourneyOutcome(guest, "duplicate finish");
    return JSON.stringify(G.guestJourneyStats);
  })()`);
  assert.deepEqual(JSON.parse(result), {
    stays: 1,
    selectedActivities: 3,
    completedActivities: 2,
    multiActivityStays: 1,
    incompleteActivities: 1,
    reasonedFinishes: 1,
    totalStaySeconds: 100,
    minStaySeconds: 100,
    maxStaySeconds: 100,
    departureReasons: { "blocked route": 1 },
    activityCounts: { 0: 0, 1: 0, 2: 0, 3: 1 }
  });
});
test("guest journey counts only completed selected follow-up activities", () => {
  const run = createGame();
  const result = run(`(() => {
    const original = continueGuestStay;
    continueGuestStay = () => false;
    const first = {};
    completeGuestActivity(first);
    const followUp = { journey: { selectedActivities: 1, completedActivities: 1, completedSelectedActivities: 0 } };
    completeGuestActivity(followUp);
    continueGuestStay = original;
    return JSON.stringify({ first: first.journey, followUp: followUp.journey });
  })()`);
  const data = JSON.parse(result);
  assert.equal(data.first.completedActivities, 1);
  assert.equal(data.first.completedSelectedActivities || 0, 0);
  assert.equal(data.followUp.completedActivities, 2);
  assert.equal(data.followUp.completedSelectedActivities, 1);
});
test("corridor navigation graph keeps every waypoint reachable", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const seen = new Set([0]);
    const queue = [0];
    for(let i = 0; i < queue.length; i++) {
      for(const next of NAV_ADJ[queue[i]]) {
        if(!seen.has(next)) { seen.add(next); queue.push(next); }
      }
    }
    return seen.size;
  })()`), run("NAV_NODES.length"));
});

test("corridor pathfinding does not invent a route across disconnected nodes", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const original = NAV_ADJ.map(list => list.slice());
    NAV_ADJ.forEach((list, index) => {
      NAV_ADJ[index] = list.filter(node => node !== 1);
    });
    NAV_ADJ[1] = [];
    clearNavCache();
    const path = findCorridorPath(...NAV_NODES[0], ...NAV_NODES[1]);
    NAV_ADJ.forEach((list, index) => {
      NAV_ADJ[index] = original[index];
    });
    clearNavCache();
    return path.length;
  })()`), 0);
});

test("entity navigation refuses to fabricate a route when corridors are disconnected", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const original = NAV_ADJ.map(list => list.slice());
    NAV_ADJ.forEach((list, index) => { NAV_ADJ[index] = []; });
    clearNavCache();
    const route = buildEntityPath({ x: NAV_NODES[0][0], y: NAV_NODES[0][1] }, {
      entry: NAV_NODES[1], door: [600, 900], target: [620, 900], zone: 'r0'
    });
    NAV_ADJ.forEach((list, index) => { NAV_ADJ[index] = original[index]; });
    clearNavCache();
    return route.length;
  })()`), 0);
});

test("guests abandon unreachable activities instead of getting stuck or falsely arriving", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      const oldSat = adjGuestSat, oldFinish = finishGuestSatisfaction;
      adjGuestSat = () => {};
      finishGuestSatisfaction = () => {};
      const guest = { mode: 'gym', navBlocked: true, navKey: 'gym_0', wps: [] };
      const treatedAsMoving = followGuestWaypoints(guest, 138, 0.1);
      const activityState = [guest.mode, guest.navBlocked, guest.navKey, treatedAsMoving].join(':');
      const exitingGuest = { mode: 'leave', navBlocked: true, navKey: 'leave_0', wps: [] };
      followGuestWaypoints(exitingGuest, 144, 0.1);
      adjGuestSat = oldSat;
      finishGuestSatisfaction = oldFinish;
      return activityState + '|' + exitingGuest.dead;
    })()`),
    'leave:false::true|1',
  );
});

test("staff completed-task counters are separate from XP awards", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.clock.elapsed = 125;
    addStaffXp('atr', 0, 2);
    addStaffXp('atr', 0, 5, 10, 20, 'attraction_cash_collection');
    addStaffXp('mgr', 0, 3);
    addStaffXp('mgr', 0, 4, 10, 20, 'tips_collection');
    return JSON.stringify({
      attraction: getStaffMeta('atr', 0).completedTasks,
      manager: getStaffMeta('mgr', 0).completedTasks,
      attractionXpAwards: getStaffMeta('atr', 0).tasks,
      managerXpAwards: getStaffMeta('mgr', 0).tasks
    });
  })()`));
  assert.deepEqual(result, {
    attraction: { total: 1, byType: { attraction_cash_collection: 1 }, lastAt: 125 },
    manager: { total: 1, byType: { tips_collection: 1 }, lastAt: 125 },
    attractionXpAwards: 2,
    managerXpAwards: 2
  });
  const staffSource = fs.readFileSync(path.join(__dirname, "..", "js", "sim-staff.js"), "utf8");
  assert.match(staffSource, /n\.t = 8; addStaffXp\('atr', ni, 2\);/);
  assert.match(staffSource, /n\.t = 8; addStaffXp\('mgr', ni, 3\);/);
});

test("staff activity metrics distinguish duty stations from real work", () => {
  const run = createGame();
  assert.equal(run(`G.S.clock.elapsed = 100; staffHasActiveWork('rec', { navKey: 'rec_desk', workUntil: 99 })`), false);
  assert.equal(run(`staffHasActiveWork('rec', { navKey: 'rec_desk', workUntil: 101 })`), true);
  assert.equal(run(`staffHasActiveWork('chf', { navKey: 'chf_kit' })`), false);
  const restIndex = run(`bl().findIndex(building => building[2] === 'rest')`);
  assert.ok(restIndex >= 0, "restaurant building must exist in the starter world");
  assert.equal(run(`getWorldState().built = ${restIndex + 1}; G.kitchen.stock = 4; G.S.staff.chf = 1; staffHasActiveWork('chf', { navKey: 'chf_kit' })`), true);
  assert.equal(run(`G.kitchen.stock = 10; staffHasActiveWork('chf', { navKey: 'chf_kit' })`), false);
  assert.equal(run(`staffHasActiveWork('wai', { navKey: 'wai_idle' })`), false);
  assert.equal(run(`staffHasActiveWork('wai', { navKey: 'wai_tbl_0' })`), true);
  run(`G.S.staffMeta = {}; G.S.clock.elapsed = 100;`);
  run(`recordStaffActivity('rec', 0, { navKey: 'rec_desk', workUntil: 99 }, 2);`);
  assert.equal(run(`G.S.staffMeta.rec_0.activity.idle`), 2);
  run(`recordStaffActivity('rec', 0, { navKey: 'rec_desk', workUntil: 101 }, 3);`);
  assert.equal(run(`G.S.staffMeta.rec_0.activity.working`), 3);
});

test("automated player defers emergencies to qualified hired staff", () => {
  const run = createGame();
  assert.equal(run("staffCanHandleDynamicEvent('medical', { med: 1 }, [{ k: 'med', i: 0 }])"), true);
  assert.equal(run("staffCanHandleDynamicEvent('medical', { med: 0 }, [{ k: 'med', i: 0 }])"), false);
  assert.equal(run("staffCanHandleDynamicEvent('blackout', { tec: 1 }, [{ k: 'tec', i: 0 }])"), true);
  assert.equal(run("staffCanHandleDynamicEvent('water', { tec: 1 }, [{ k: 'tec', i: 0 }])"), true);
  assert.equal(run("staffCanHandleDynamicEvent('fire', { tec: 1 }, [{ k: 'tec', i: 0 }])"), true);
  assert.equal(run("staffCanHandleDynamicEvent('fire', { sec: 1 }, [{ k: 'sec', i: 0 }])"), true);
  assert.equal(run("G.th = {}; staffCanHandleDynamicEvent('fire', { sec: 1 }, [{ k: 'sec', i: 0 }])"), false);
  assert.equal(run("staffCanHandleDynamicEvent('fire', { sec: 0, tec: 0 }, [])"), false);
  assert.equal(run("staffCanHandleDynamicEvent('wedding', { med: 1, tec: 1, sec: 1 }, [])"), false);
  assert.equal(run("G.th = null; G.S.staffMeta.med_0 = { rest: true }; staffCanHandleDynamicEvent('medical', { med: 1 }, [{ k: 'med', i: 0 }])"), false);
  assert.equal(run("G.S.staffMeta.tec_0 = { rest: false }; staffCanHandleDynamicEvent('blackout', { tec: 1 }, [{ k: 'tec', i: 0, navBlocked: true }])"), false);
  const botSource = fs.readFileSync(path.join(__dirname, "..", "js", "main.js"), "utf8");
  assert.match(botSource, /!staffCanHandleDynamicEvent\(evAct\.type, S\.staff\)/,
    "automated player must defer emergency tasks to hired specialists");
});

test("staff skips a task target during its navigation cooldown", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.clock.elapsed = 100;
    const maid = { blockedNavKey: 'mai_tr_7', blockedNavUntil: 110 };
    const blocked = staffTaskIsCoolingDown(maid, 'mai_tr_7');
    const otherTask = staffTaskIsCoolingDown(maid, 'mai_tr_8');
    G.S.clock.elapsed = 110;
    const expired = staffTaskIsCoolingDown(maid, 'mai_tr_7');
    return [blocked, otherTask, expired].join(':');
  })()`), "true:false:false");
});

test("emergency responders can retry blocked incidents only after cooldown", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.clock.elapsed = 100;
    const responder = { blockedNavKey: 'tec_fire', blockedNavUntil: 112 };
    const techBlocked = staffTaskIsCoolingDown(responder, 'tec_fire');
    const otherIncident = staffTaskIsCoolingDown(responder, 'tec_water');
    responder.blockedNavKey = 'med_help_guest7';
    const medicBlocked = staffTaskIsCoolingDown(responder, 'med_help_guest7');
    responder.blockedNavKey = 'sec_fire';
    const guardBlocked = staffTaskIsCoolingDown(responder, 'sec_fire');
    G.S.clock.elapsed = 112;
    const retryAllowed = !staffTaskIsCoolingDown(responder, 'sec_fire');
    return [techBlocked, otherIncident, medicBlocked, guardBlocked, retryAllowed].join(':');
  })()`), "true:false:true:true:true");
});

test("maid and waiter task queues skip targets in navigation cooldown", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.clock.elapsed = 50;
    const maid = { blockedNavKey: 'mai_wc_clean_wc1', blockedNavUntil: 65 };
    const waiter = { blockedNavKey: 'wai_clean_2', blockedNavUntil: 65 };
    const maidTasks = [
      { target: { x: 10, y: 10 }, key: 'mai_wc_clean_wc1' },
      { target: { x: 20, y: 20 }, key: 'mai_wc_clean_wc2' }
    ].filter(task => !staffTaskIsCoolingDown(maid, task.key));
    const waiterTasks = [
      { target: { x: 10, y: 10 }, key: 'wai_clean_2' },
      { target: { x: 20, y: 20 }, key: 'wai_clean_3' }
    ].filter(task => !staffTaskIsCoolingDown(waiter, task.key));
    return [maidTasks.length, maidTasks[0].key, waiterTasks.length, waiterTasks[0].key].join(':');
  })()`), "1:mai_wc_clean_wc2:1:wai_clean_3");
});

test("shared staff task availability rejects cooldown targets across all role families", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.clock.elapsed = 20;
    const worker = { blockedNavKey: 'lif_pool_4', blockedNavUntil: 30 };
    const keys = ['lif_pool_4', 'lif_shw_2', 'chf_tbl_1', 'cin_3', 'lou_2', 'hel_1', 'sec_thief'];
    const blocked = keys.map(key => staffTaskIsCoolingDown(worker, key));
    worker.blockedNavKey = 'chf_tbl_1';
    const chefBlocked = staffTaskIsCoolingDown(worker, 'chf_tbl_1');
    G.S.clock.elapsed = 30;
    const retry = !staffTaskIsCoolingDown(worker, 'chf_tbl_1');
    return [blocked.join(','), chefBlocked, retry].join(':');
  })()`), "true,false,false,false,false,false,false:true:true");
});

test("staff navigation marks unreachable destinations blocked instead of arriving", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      const original = NAV_ADJ.map(list => list.slice());
      NAV_ADJ.forEach((list, index) => { NAV_ADJ[index] = []; });
      clearNavCache();
      const entity = { x: NAV_NODES[0][0], y: NAV_NODES[0][1] };
      setNavTarget(entity, 'blocked_test', {
        zone: 'r0', entry: NAV_NODES[1], target: [620, 900]
      });
      const blocked = entity.navBlocked;
      const treatedAsMoving = followWaypoints(entity, 100, 1);
      NAV_ADJ.forEach((list, index) => { NAV_ADJ[index] = original[index]; });
      clearNavCache();
      setNavTarget(entity, 'blocked_test', {
        zone: 'r0', entry: NAV_NODES[1], target: [620, 900]
      });
      return [blocked, treatedAsMoving, entity.navBlocked].join(':');
    })()`),
    'true:true:false',
  );
});

test("corridor navigation edges avoid the active collision geometry", () => {
  const run = createGame();
  const blocked = run(`(() => {
    const OB = obs();
    const bad = [];
    NAV_EDGES.forEach(([a, b], edgeIndex) => {
      const from = NAV_NODES[a], to = NAV_NODES[b];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const steps = Math.max(1, Math.ceil(length / 8));
      for(let step = 0; step <= steps; step++) {
        const t = step / steps;
        if(!isFreePoint(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, OB, 8)) {
          const x = from[0] + (to[0] - from[0]) * t;
          const y = from[1] + (to[1] - from[1]) * t;
          const obstacle = OB.find(([a, b, w, h]) => {
            const cx = Math.max(a, Math.min(x, a + w));
            const cy = Math.max(b, Math.min(y, b + h));
            return Math.hypot(x - cx, y - cy) < 9;
          });
          bad.push({ edgeIndex, x, y, obstacle });
          break;
        }
      }
    });
    return bad;
  })()`);
  assert.equal(JSON.stringify(blocked), '[]');
});

test("emergency staff reservations assign one responder per incident", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      const first = { k: 'tec', navKey: '' };
      const second = { k: 'tec', navKey: '' };
      const medic = { k: 'med', navKey: '' };
      const before = staffTaskIsFree([first, second], second, 'tec_fire');
      first.navKey = 'tec_fire';
      const after = staffTaskIsFree([first, second], second, 'tec_fire');
      const otherRole = staffTaskIsFree([first, medic], medic, 'tec_fire');
      return [before, after, otherRole].join(':');
    })()`),
    "true:false:true",
  );
});

test("restaurant staff duties are separated by profession", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "js", "sim-staff.js"), "utf8");
  const maidStart = source.indexOf("}else if(n.k === 'mai'){");
  const waiterStart = source.indexOf("}else if(n.k === 'wai'){", maidStart);
  const chefStart = source.indexOf("}else if(n.k === 'chf'){", waiterStart);
  const managerStart = source.indexOf("}else if(n.k === 'mgr'){", chefStart);
  assert.ok(maidStart >= 0 && waiterStart > maidStart && chefStart > waiterStart && managerStart > chefStart);
  const maid = source.slice(maidStart, waiterStart);
  const waiter = source.slice(waiterStart, source.indexOf("}else if(n.k === 'cin' || n.k === 'lou' || n.k === 'hel'){", waiterStart));
  const chef = source.slice(chefStart, managerStart);
  assert.doesNotMatch(maid, /G\.tables|mai_tbl_cash_|rest_tbl_clean_/);
  assert.match(waiter, /task\.item\.dirty \|\| task\.item\.cash > 0/);
  assert.match(waiter, /rest_tbl_clean_/);
  assert.match(waiter, /wai_tbl_cash_/);
  assert.doesNotMatch(chef, /G\.tables|rest_tbl_clean_/);
  assert.match(chef, /chf_kit/);
  assert.match(chef, /n\.actIcon = '🍳'/);
});

test("staff duties keep lifeguards on pool watch and assign hygiene and facility cash elsewhere", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "js", "sim-staff.js"), "utf8");
  const lifeguardStart = source.indexOf("}else if(n.k === 'lif'){");
  const maidStart = source.indexOf("}else if(n.k === 'mai'){", lifeguardStart);
  const attractionStart = source.indexOf("}else if(n.k === 'atr'){");
  const technicianStart = source.indexOf("}else if(n.k === 'tec'){", attractionStart);
  assert.ok(lifeguardStart >= 0 && maidStart > lifeguardStart && attractionStart > maidStart && technicianStart > attractionStart);
  const lifeguard = source.slice(lifeguardStart, maidStart);
  const attractions = source.slice(attractionStart, technicianStart);
  assert.match(lifeguard, /lif_watch_pool/);
  assert.doesNotMatch(lifeguard, /G\.showers|G\.laundry|money\(/);
  assert.match(source.slice(maidStart, attractionStart), /G\.showers/);
  assert.match(source.slice(maidStart, attractionStart), /mai_gym_/);
  assert.equal(source.slice(maidStart, attractionStart).split('else if(gymCash)').length - 1, 1);
  assert.doesNotMatch(source.slice(maidStart, attractionStart), /hasLif/);
  assert.match(attractions, /\['pool', G\.pool/);
  assert.match(attractions, /\['sauna', G\.sauna/);
  assert.match(attractions, /\['gym', G\.gym/);
});

test("pool rescue incidents target pool guests and belong to the lifeguard", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.gs = [{ id: "pool_guest", mode: "pool", x: 342, y: 228 }];
    const event = { type: "pool_rescue", guestId: "pool_guest" };
    const spot = getEventTargetSpot(event);
    return spot.join(",") + ":" + getRepairCostForEvent(event);
  })()`), "342,228:0");

  const events = fs.readFileSync(path.join(__dirname, "..", "js", "events.js"), "utf8");
  const staff = fs.readFileSync(path.join(__dirname, "..", "js", "sim-staff.js"), "utf8");
  const lifeguardStart = staff.indexOf("}else if(n.k === 'lif'){");
  const maidStart = staff.indexOf("}else if(n.k === 'mai'){", lifeguardStart);
  const lifeguard = staff.slice(lifeguardStart, maidStart);
  assert.match(events, /G\.gs\.find\(g => g\.mode === 'pool' && !g\.medLock\)/);
  assert.match(events, /pool_rescue: 0/);
  assert.match(events, /'blackout', 'water', 'fire', 'medical', 'pool_rescue'/);
  assert.match(lifeguard, /G\.dynEv\.active\.type === 'pool_rescue'/);
  assert.match(lifeguard, /completeDynamicEventSuccess\(rescueEv/);
  assert.match(lifeguard, /addStaffXp\('lif'/);
});

test("staff AI balances task value, urgency, and travel distance", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      const tasks = [
        { id: 'near', value: 100, target: { x: 10, y: 0 } },
        { id: 'far', value: 180, target: { x: 800, y: 0 } }
      ];
      const efficient = chooseStaffTaskCandidate(tasks, 0, 0).id;
      tasks[1].urgency = 2.5;
      const urgent = chooseStaffTaskCandidate(tasks, 0, 0).id;
      const nearest = chooseStaffTaskCandidate([
        { id: 'far', value: 1, target: { x: 800, y: 0 } },
        { id: 'near', value: 1, target: { x: 10, y: 0 } }
      ], 0, 0).id;
      return efficient + ':' + urgent + ':' + nearest;
    })()`),
    "near:far:near",
  );
});

test("bell staff chooses nearest available luggage and skips cooling-down targets", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.clock.elapsed = 50;
    const porter = { blockedNavKey: 'bel_pick_1', blockedNavUntil: 70 };
    const bags = [
      { id: 1, x: 10, y: 0 },
      { id: 2, x: 90, y: 0 },
      { id: 3, x: 20, y: 0 }
    ];
    const candidates = bags
      .filter(bag => !staffTaskIsCoolingDown(porter, 'bel_pick_' + bag.id))
      .map(item => ({ item, target: item, value: 1 }));
    const selected = chooseStaffTaskCandidate(candidates, 0, 0).item.id;
    return String(selected);
  })()`), "3");
});

test("staff activity metrics track working moving idle rest and blocked time", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    recordStaffActivity('mai', 0, { navKey: 'mai_rm_1', w: 0 }, 2);
    recordStaffActivity('mai', 0, { navKey: 'mai_rm_1', w: 1 }, 3);
    recordStaffActivity('mai', 0, { navKey: 'mai_idle0', w: 0 }, 4);
    recordStaffActivity('mai', 0, { actIcon: '💤', navKey: 'rest_mai_0' }, 5);
    recordStaffActivity('mai', 0, { navKey: 'mai_rm_2', navBlocked: true }, 6);
    return JSON.stringify(getStaffMeta('mai', 0).activity);
  })()`));
  assert.deepEqual(result, {
    working: 2, moving: 3, idle: 4, resting: 5, blocked: 6
  });
});

test("waiter task scoring prioritizes guests near timeout without ignoring distance", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      const tasks = [
        { id: 'near', value: 100, urgency: 1 + Math.min(1.5, 1 / 20), target: { x: 10, y: 0 } },
        { id: 'waiting', value: 100, urgency: 1 + Math.min(1.5, 30 / 20), target: { x: 100, y: 0 } }
      ];
      const first = chooseStaffTaskCandidate(tasks, 0, 0).id;
      tasks[1].urgency = 1;
      const second = chooseStaffTaskCandidate(tasks, 0, 0).id;
      return first + ':' + second;
    })()`),
    "waiting:near",
  );
});

test("restaurant table cleanup reservations are shared across maid waiter and chef", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const key = 'rest_tbl_clean_4';
    const maid = { k: 'mai', navKey: key };
    const waiter = { k: 'wai', navKey: '' };
    const chef = { k: 'chf', navKey: '' };
    const maidBlockedWaiter = !staffTaskIsFree([maid, waiter, chef], waiter, key);
    const chefBlockedByWaiter = !staffTaskIsFree([maid, waiter, { ...chef, navKey: key }], chef, key);
    const differentTableAvailable = staffTaskIsFree([maid, waiter, chef], chef, 'rest_tbl_clean_5');
    const unrelatedRoleTaskRemainsIndependent = staffTaskIsFree([maid], { k: 'wai', navKey: '' }, 'wai_tbl_4');
    return [maidBlockedWaiter, chefBlockedByWaiter, differentTableAvailable, unrelatedRoleTaskRemainsIndependent].join(':');
  })()`), "true:true:true:true");
});

test("waiter cleanup selection chooses the nearest available dirty table", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const tasks = [
      { index: 0, value: 55, urgency: 1, target: { x: 700, y: 0 } },
      { index: 1, value: 55, urgency: 1, target: { x: 25, y: 0 } }
    ];
    return String(chooseStaffTaskCandidate(tasks, 0, 0).index);
  })()`), "1");
});

test("maid attraction cash selection weighs value and travel distance", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const tasks = [
      { id: 'far-rich', value: 220, urgency: 1 + Math.min(1, 220 / 150), target: { x: 900, y: 0 } },
      { id: 'near-small', value: 35, urgency: 1 + Math.min(1, 35 / 150), target: { x: 25, y: 0 } },
      { id: 'near-rich', value: 160, urgency: 1 + Math.min(1, 160 / 150), target: { x: 80, y: 0 } }
    ];
    return chooseStaffTaskCandidate(tasks, 0, 0).id;
  })()`), "near-rich");
});

test("east wing staff skips attraction targets in navigation cooldown", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.clock.elapsed = 40;
    const worker = { blockedNavKey: 'atr_bowling_2', blockedNavUntil: 55 };
    const tasks = [
      { id: 2, key: 'atr_bowling_2', value: 300, target: { x: 10, y: 0 } },
      { id: 3, key: 'atr_bowling_3', value: 80, target: { x: 50, y: 0 } }
    ];
    const available = tasks.filter(task => !staffTaskIsCoolingDown(worker, task.key));
    return String(chooseStaffTaskCandidate(available, 0, 0).id);
  })()`), "3");
});

test("east wing attraction task selection weighs cash value and travel distance", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    const tasks = [
      { zone: 'aquapark', value: 30, urgency: 1.2, target: { x: 900, y: 0 } },
      { zone: 'bowling', value: 120, urgency: 1.8, target: { x: 80, y: 0 } },
      { zone: 'massage', value: 45, urgency: 1.3, target: { x: 20, y: 0 } }
    ];
    return chooseStaffTaskCandidate(tasks, 0, 0).zone;
  })()`), "bowling");
});

test("guest activity choices prioritize unmet needs and reduce repetitive visits", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    const guest = { prof: createGuestProfile({}) };
    guest.prof.sat = { c: 20, k: 80, s: 80, f: 20, p: 80 };
    const funUrgent = getGuestActivityNeedMult(guest, 'cinema');
    const cleanUrgent = getGuestActivityNeedMult(guest, 'wc');
    guest.prof.sat.f = 95;
    guest.prof.sat.c = 95;
    const funSatisfied = getGuestActivityNeedMult(guest, 'cinema');
    const cleanSatisfied = getGuestActivityNeedMult(guest, 'wc');
    guest.activityHistory = { cinema: 3 };
    const repeated = getGuestActivityNeedMult(guest, 'cinema');
    guest.lastActivity = 'cinema';
    const consecutive = getGuestActivityNeedMult(guest, 'cinema');
    return JSON.stringify({ funUrgent, cleanUrgent, funSatisfied, cleanSatisfied, repeated, consecutive });
  })()`));
  assert.ok(result.funUrgent > result.funSatisfied);
  assert.ok(result.cleanUrgent > result.cleanSatisfied);
  assert.ok(result.repeated < result.funSatisfied);
  assert.ok(result.consecutive < result.repeated);
});

test("wedding event diagnostics count attempts blocked before the event unlocks", () => {
  const run = createGame();
  run("triggerDynamicEvent()");
  assert.equal(run("G.dynEv.weddingDiagnostics.checks"), 1);
  assert.equal(run("G.dynEv.weddingDiagnostics.blockedByBuild"), 1);
  assert.equal(run("G.dynEv.weddingDiagnostics.eligible"), 0);
  assert.equal(run("G.dynEv.weddingDiagnostics.offered"), 0);
});

test("weddings can queue guests without free rooms but respect reception and bus limits", () => {
  const run = createGame();
  assert.equal(run("canStartWedding(4, 'idle')"), true);
  assert.equal(run("canStartWedding(4, 'leave')"), true);
  assert.equal(run("canStartWedding(4, 'arrive')"), false);
  assert.equal(run("canStartWedding(4, 'drop')"), false);
  assert.equal(run("canStartWedding(5, 'idle')"), false);
});

test("wedding guests can enter the reception queue while every room is occupied", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.worlds[G.S.worldId].built=bl().length;
    G.rooms.forEach((room,index)=>{
      room.st=1;room.t=-1;
      room.occupants=Array.from({length:getRoomBedCapacity(index)},(_,bedIndex)=>({guestId:7000+index*10+bedIndex,bedIndex,remaining:-1,started:false}));
    });
    const spawned = spawnGuestAtEntrance(true, false, 0, false);
    const guest = G.gs[G.gs.length - 1];
    return [spawned, pickBestFreeRoomForGuest(guest), guest.mode, G.q.length].join(':');
  })()`), "true:-1:q:1");
});

test("wedding guests keep their reception place long enough for the event", () => {
  const run = createGame();
  assert.equal(run(`getGuestPatienceLimit({ wedBatch: 12, prof: { t: 'tourist', pat: 35 } })`), 360);
  assert.equal(run(`getGuestPatienceLimit({ prof: { t: 'tourist', pat: 35 } })`), 49);
});

test("wedding guests count a completed room stay once even without an attraction visit", () => {
  const run = createGame();
  run(`G.S.money = 0; G.S.rate = 3;
    G.dynEv.active = { type: 'wedding', batchId: 7, total: 1, served: 0, rem: 40, reward: 320, fine: 0, repGain: 0.18, repLoss: 0.08 };
    const guest = { id: 77, wedBatch: 7 };
    recordWeddingGuestCompleted(guest);
    recordWeddingGuestCompleted(guest);`);
  assert.equal(run("G.dynEv.active"), null);
  assert.equal(run("G.S.money"), 400);
  assert.equal(run("G.S.rate"), 3);
});

test("wedding room checkout records attendance", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "js", "sim-core.js"), "utf8");
  const sleepBlock = source.match(/if\(g\.mode === 'sleep'\)[\s\S]*?\n {4}}/);
  assert.ok(sleepBlock);
  assert.match(sleepBlock[0], /recordWeddingGuestCompleted\(g\)/);
  const roomCheckout = source.match(/G\.rooms\.forEach\(\(r,i\)=>\{[\s\S]*?recordWeddingGuestCompleted\(guest\)[\s\S]*?continueGuestStay\(guest\)[\s\S]*?\n {2}\}\);/);
  assert.ok(roomCheckout, "per-bed room checkout loop must exist");
  assert.ok(roomCheckout[0].indexOf("recordWeddingGuestCompleted(guest)") < roomCheckout[0].indexOf("continueGuestStay(guest)"),
    "wedding attendance must be recorded before an optional post-checkout attraction");
  const eventsSource = fs.readFileSync(path.join(__dirname, "..", "js", "events.js"), "utf8");
  assert.match(eventsSource, /type: 'wedding', batchId, total: cnt, served: 0, rem: 300, max: 300/);
  assert.match(eventsSource, /canStartWedding\(weddingQueueLength, weddingBusState\)/, "wedding eligibility must use the shared capacity and bus-state gate");
  assert.match(eventsSource, /k < Math.min\(3, Math.max\(2, weddingFreeRooms\)\)/, "wedding batch size must be at least two and never exceed three guests");
});

test("incomplete wedding fails instead of paying a success reward", () => {
  const run = createGame();
  run(`G.S.money = 0; G.S.rate = 3; G.gs = [];
    G.dynEv.active = { type: 'wedding', batchId: 1, total: 3, served: 1, rem: 40, reward: 320, fine: 0, repLoss: 0.08 };
    updateDynamicEvents(0.01);`);
  assert.equal(run("G.dynEv.active"), null);
  assert.equal(run("G.S.money"), 0);
  assert.equal(run("G.S.rate"), 2.92);
});

test("event prestige skill increases event-category rewards", () => {
  const run = createGame();
  assert.equal(
    run(`G.S.pr.skills.eco_events = 4;
    const before = G.S.money; moneyCat(100, 0, 0, 'events'); G.S.money - before`),
    160,
  );
});

test("bill discount reduces actual operating costs", () => {
  const run = createGame();
  const noSkillCost = run(`(() => { G.S.clock.elapsed = 60; G.S.money = 10000; G.S.worlds[0].built = 1;
    const before = G.S.money; updateEconomy(25); return before - G.S.money; })()`);
  const discountedCost =
    run(`(() => { G.S.money = 10000; G.S.eco.billTimer = 25; G.S.pr.skills.eco_bills = 5;
    const before = G.S.money; updateEconomy(25); return before - G.S.money; })()`);
  assert.ok(discountedCost < noSkillCost);
});

test("guests receive varied appearance profiles and rating trend is readable", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(run(`(() => {
      G.S.ratingSamples = [60, 65, 70, 80];
      G.S.rate = 4.2;
      const guest = createGuestProfile({ rich: false });
      const trend = getRatingTrend();
      return JSON.stringify({
        appearanceComplete: !!(guest.appearance && guest.appearance.palette && guest.appearance.hair && guest.appearance.skin),
        trend: trend.label,
        change: trend.change
      });
    })()`)),
    { appearanceComplete: true, trend: "rastúce", change: 12 },
  );
});

test("hotel star target maps 85 percent guest satisfaction to 4.4 stars", () => {
  const run = createGame();
  const result = run(`(() => {
    G.S.ratingSamples = [85, 85, 85];
    G.S.rate = 3;
    const guest = { x: 580, y: 900, prof: { t: 'tourist', nm: 'Guest', b: 1, pat: 30, stay: 1, pick: 1, ret: false,
      sat: { c: 85, k: 85, s: 85, f: 85, p: 85 } } };
    finishGuestSatisfaction(guest);
    return G.S.rate;
  })()`);
  assert.ok(Math.abs(result - 3.168) < 0.0001, `expected smoothed rating toward 4.4 stars, got ${result}`);
});

test("hygiene inspection outcomes are counted independently", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(run(`(() => {
      G.hygiene.successCount = 0;
      G.hygiene.failureCount = 0;
      recordHygieneInspectionResult(true);
      recordHygieneInspectionResult(false);
      recordHygieneInspectionResult(true);
      return JSON.stringify({ success: G.hygiene.successCount, failure: G.hygiene.failureCount });
    })()`)),
    { success: 2, failure: 1 },
  );
});

test("hygiene streak increases inspection rewards without exceeding the cap", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(run(`(() => {
      G.hygiene = { active: true, timer: 140, rem: 18, streak: 0 };
      const first = getHygieneInspectionReward();
      G.hygiene.streak = 3;
      const third = getHygieneInspectionReward();
      G.hygiene.streak = 20;
      const capped = getHygieneInspectionReward();
      return JSON.stringify({ first, third, capped });
    })()`)),
    { first: 438, third: 719, capped: 906 },
  );
});

test("upgrade pauses after one star until the player re-enters the pad", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(run(`(() => {
      const player = mk(100, 100);
      player.z = 'u0';
      player.upLock = false;
      const before = canContinueUpgrade(player);
      player.upLock = true;
      const locked = canContinueUpgrade(player);
      player.upLock = false;
      player.z = '';
      const resetReady = canContinueUpgrade(player);
      return JSON.stringify({ before, locked, resetReady });
    })()`)),
    { before: true, locked: false, resetReady: true },
  );
});

test("upgrade re-entry lock resets safely after save reload and survives co-op transfer", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(run(`(() => {
      G.p[0].z = 'u2';
      G.p[0].upLock = true;
      save();
      const saved = readSaved();
      G = fresh();
      loadSavedDataIntoG(saved);
      const restoredLock = G.p[0].upLock;
      G.p[0].z = 'at:pool';
      G.p[0].upLock = true;
      const transfer = JSON.parse(JSON.stringify(packState(G)));
      return JSON.stringify({ restoredLock, transferLock: transfer.p[0].upLock });
    })()`)),
    { restoredLock: false, transferLock: true },
  );
});

test("celebrity and achievement rewards scale beyond fixed early-game values", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.worlds[0].built = 20;
    G.S.money = 30000;
    G.S.rate = 4.2;
    const guest = { x: 580, y: 900, celeb: true, prof: { t: 'millionaire', nm: 'Celeb', b: 2.4, pat: 30, stay: 1, pick: 1, ret: false,
      sat: { c: 100, k: 100, s: 100, f: 100, p: 100 } } };
    finishGuestSatisfaction(guest);
    const achievementReward = getScaledTaskReward(500, 18);
    return JSON.stringify({ ratingStayedHigh: G.S.rate >= 4, achievementReward });
  })()`));
  assert.equal(result.ratingStayedHigh, true);
  assert.ok(result.achievementReward > 500);
});

test("successful hotel repairs subtract and record real expenses", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.money = 10000;
    G.S.worlds[0].built = 8;
    G.dynEv.active = { type: 'water', rem: 20, max: 42, x: WATER_VALVE[0], y: WATER_VALVE[1], reward: 130, fine: 70, repGain: 0.08, repLoss: 0.12 };
    const repairCost = getRepairCostForEvent(G.dynEv.active);
    completeDynamicEventSuccess(G.dynEv.active, WATER_VALVE[0], WATER_VALVE[1]);
    return JSON.stringify({
      waterExpense: G.S.eco.expense.water,
      repairCost,
      eventCleared: G.dynEv.active === null
    });
  })()`));
  assert.ok(result.waterExpense > 0);
  assert.equal(result.repairCost, result.waterExpense);
  assert.equal(result.eventCleared, true);
});

test("late-game task rewards scale with hotel production and theft stays meaningful", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.worlds[0].built = 30;
    G.S.money = 100000;
    G.S.up.prof = 5;
    const early = getScaledTaskReward(55, 12);
    G.S.worlds[0].built = 8;
    G.S.money = 30000;
    const base = getScaledTaskReward(55, 12);
    G.S.money = 30000;
    const theft = getScaledTheftAmount();
    return JSON.stringify({ early, base, theft });
  })()`));
  assert.ok(result.early > result.base);
  assert.ok(result.theft >= 250);
  assert.ok(result.theft <= 5000);
});

test("east entrance guests leave through the parking exit", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(run(`JSON.stringify(getGuestExitDestination({ entrance: 'east' }))`)),
    { entry: [1850, 1095], target: [1850, 1225] },
  );
  assert.deepEqual(
    JSON.parse(run(`JSON.stringify(getGuestExitDestination({ entrance: 'front' }))`)),
    { entry: [580, 1095], target: [580, 1225] },
  );
});

test("one guest satisfaction update changes hotel rating only once", () => {
  const run = createGame();
  assert.equal(
    run(`G.S.rate = 3;
    const guest = { x: 0, y: 0, prof: { t: 'tourist', nm: 'Test', b: 1, pat: 30, stay: 1, pick: 1,
      sat: { c: 100, k: 100, s: 100, f: 100, p: 100 } } };
    mood(guest, true); finishGuestSatisfaction(guest); G.S.rate`),
    3.06,
  );
});

test("service prices affect demand and guest price satisfaction", () => {
  const run = createGame();
  assert.equal(
    run(`getDailyModifier = () => ({ demand: 1, bills: 1 }); G.S.prices.rest = 'prem'; getPriceDemandMult('rest') * getMarketFactors('rest').total`),
    0.86,
  );
  assert.equal(
    run(`getDailyModifier = () => ({ demand: 1, bills: 1 }); G.S.prices.wellness = 'lux'; getPriceDemandMult('shower') * getMarketFactors('wellness').total`),
    0.88,
  );
  assert.equal(
    run(`getDailyModifier = () => ({ demand: 1, bills: 1 }); G.S.prices.cinema = 'vip'; getPriceDemandMult('cinema') * getMarketFactors('cinema').total`),
    0.85,
  );
  assert.equal(
    run(`G.S.prices.rest = 'prem';
    const guest = { prof: { t: 'tourist', nm: 'Test', b: 1, pat: 30, stay: 1, pick: 1,
      sat: { c: 80, k: 80, s: 80, f: 80, p: 80 } } };
    applyServicePriceSatisfaction(guest, 'rest'); guest.prof.sat.p`),
    74,
  );
});

test("player work prestige skill speeds up repair actions", () => {
  const run = createGame();
  const progress = run(`G.S.pr.skills.pl_fast = 4;
    const ev = { type: 'blackout', prog: 0, rem: 10 };
    G.dynEv.active = ev;
    const spot = getEventTargetSpot(ev);
    tryPlayerHandleEvent({ x: spot[0], y: spot[1], pr: 0 }, 0.1);
    ev.prog`);
  assert.ok(Math.abs(progress - 0.1184) < 1e-10);
});

test("save and load preserve player progress", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    G.S.money = 12345;
    G.S.worldId = 2;
    G.S.unlockedWorlds[2] = 1;
    save();
    const saved = readSaved();
    G = fresh();
    loadSavedDataIntoG(saved);
    return JSON.stringify({ money: G.S.money, worldId: G.S.worldId, saveVer: G.S.saveVer });
  })()`),
    ),
    { money: 12345, worldId: 2, saveVer: 9 },
  );
});

test("daily challenge progress can be claimed only once", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    const now = new Date();
    const day = \`\${now.getFullYear()}-\${String(now.getMonth() + 1).padStart(2, '0')}-\${String(now.getDate()).padStart(2, '0')}\`;
    G.S.dailyChallenge = { day, id: 'guests', baseline: 0, progress: 0, claimed: false };
    G.S.stats.guests = 8;
    const challenge = getDailyChallenge();
    const first = doClaimDailyChallenge('daily-test-first');
    const second = doClaimDailyChallenge('daily-test-second');
    return JSON.stringify({ progress: challenge.progress, first, second, claimed: G.S.dailyChallenge.claimed });
  })()`),
    ),
    { progress: 8, first: true, second: false, claimed: true },
  );
});

test("automatic backups keep five restore points and restore saved progress", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    role = 'solo';
    G.S.money = 1234;
    save();
    G.S.money = 9999;
    save();
    for(let i = 1; i <= 6; i++){
      createAutoBackup('test', { S: { money: i } }, i * AUTO_BACKUP_INTERVAL_MS);
    }
    const count = readAutoBackups('test').length;
    const restored = restoreAutoBackup(0);
    return JSON.stringify({ count, restored, money: G.S.money });
  })()`),
    ),
    { count: 5, restored: true, money: 1234 },
  );
});

test("Co-op net status renders the ping without shadowing the translation helper", () => {
  const run = createGame();
  assert.equal(
    run(
      `role = 'host'; conn = { open: true }; lastRx = 0; netRttMs = 42; netUI(); lastNetSt.includes('Ping: 42 ms')`,
    ),
    true,
  );
});

test("legacy saves migrate world progression to the current schema", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    const migrated = migrateSave({
      saveVersion: 3,
      S: {
        money: 2500,
        unlockedWorlds: [1, 1, 0, 0],
        worlds: [{ built: 4 }, { built: 2 }, { built: 0 }, { built: 0 }]
      }
    });
    return JSON.stringify({
      saveVersion: migrated.saveVersion,
      unlockedWorlds: migrated.S.unlockedWorlds,
      worldCount: migrated.S.worlds.length,
      money: migrated.S.money
    });
  })()`),
    ),
    {
      saveVersion: 9,
      unlockedWorlds: [1, 1, 0, 0, 0, 0],
      worldCount: 6,
      money: 2500,
    },
  );
});

test("world definitions provide the unified world and resource schema", () => {
  const run = createGame();
  assert.equal(
    run(`WORLD_DEFS.length === 6 && WORLD_DEFS.every(world =>
      ['id', 'name', 'icon', 'desc', 'palette', 'builds', 'rules', 'guestPool',
        'resource', 'chapters', 'unlock'].every(key => world[key] !== undefined) &&
      Array.isArray(world.builds) && Array.isArray(world.guestPool) &&
      Array.isArray(world.chapters) && typeof world.rules === 'object' &&
      typeof world.resource.id === 'string')`),
    true,
  );
});

test("managed branches accrue capped offline income and resources", () => {
  const run = createGame();
  const result = JSON.parse(
    run(`(() => {
    const now = 1000000000;
    G.S.worldId = 0;
    G.S.unlockedWorlds = [1, 1, 0, 0, 0, 0];
    const branch = G.S.worlds[1];
    branch.built = 4;
    branch.manager = true;
    branch.lastManagedAt = now;
    const rate = getManagedBranchIncomePerHour(1);
    const credited = applyHQOfflineEarnings(now + 9 * 60 * 60 * 1000);
    return JSON.stringify({ rate, credited, bank: branch.bank, resource: branch.resource, lastManagedAt: branch.lastManagedAt });
  })()`),
  );
  assert.equal(result.credited, Math.floor(result.rate * 8));
  assert.equal(result.bank, result.rate * 8);
  assert.equal(result.resource, 0.02 * 8 * 60 * 60);
  assert.equal(result.lastManagedAt, 1000000000 + 9 * 60 * 60 * 1000);
});

test("HQ logistics transfers resources and activates compatible synergies", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    G.S.unlockedWorlds = [1, 1, 1, 1, 1, 1];
    G.S.worlds[0].resource = 500;
    G.S.worlds[0].manager = false;
    const linked = doHQSetSynergy(0, 4, 'contacts-manager', 'hq-link');
    const discount = getWorldSynergyBonus(4, 'contacts-manager');
    const managerCost = getHQManagerCost(4);
    G.S.worlds[0].resource = 20;
    const transferred = doHQTransferResource(0, 1, 7, 'hq-transfer');
    const assigned = doHQAssignBranch(1, 1, 'hq-assign');
    const snapshot = packState(G);
    return JSON.stringify({
      linked, discount, managerCost, transferred, assigned,
      source: G.S.worlds[0].resource,
      imported: G.S.worlds[1].imports.contacts,
      guestBranch: snapshot.S.hq.coopBranches[1],
      snapshotImport: snapshot.S.worlds[1].imports.contacts
    });
  })()`),
    ),
    {
      linked: true,
      discount: 0.15,
      managerCost: 1870,
      transferred: true,
      assigned: true,
      source: 13,
      imported: 7,
      guestBranch: 1,
      snapshotImport: 7,
    },
  );
  assert.equal(
    run(`doHQSetSynergy(3, 4, 'contacts-manager', 'bad-hq-link')`),
    false,
  );
});

test("World Expo rewards nominations and hotel news changes branch demand", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    G.S.unlockedWorlds = [1, 1, 1, 0, 0, 0];
    G.S.worlds[1].built = 3;
    G.S.hq.expo.timer = 0.01;
    G.S.hq.news.timer = 0.01;
    updateHQ(0.02);
    const expoStarted = G.S.hq.expo.active;
    const trend = G.S.hq.news.trend;
    const trendMultiplier = getHQTrendMultiplier(trend);
    const nominated = hqNominate(1, G.S.hq.expo.discipline);
    updateHQ(90);
    return JSON.stringify({
      expoStarted, nominated, lastWinner: G.S.hq.expo.lastWinner,
      trendValid: trend >= 0 && trend < WORLDS.length,
      trendMultiplier, expoClosed: !G.S.hq.expo.active
    });
  })()`),
    ),
    {
      expoStarted: true,
      nominated: true,
      lastWinner: 1,
      trendValid: true,
      trendMultiplier: 1.15,
      expoClosed: true,
    },
  );
});

test("version 5 saves are backed up before migration and preserve progress", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    const original = JSON.stringify({
      saveVersion: 5,
      S: {
        money: 98765,
        worldId: 4,
        unlockedWorlds: [1, 1, 1, 0, 1, 0],
        worlds: [{ built: 3 }, { built: 2 }, { built: 1 }, { built: 0 }, { built: 4 }, { built: 0 }],
        pr: { pts: 37, total: 52, count: 3, skills: {} },
        achievements: { unlocked: { first_10k: true }, claimed: { first_10k: true } }
      }
    });
    localStorage.setItem('mph_ult_1160', original);
    const migrated = readSaved();
    const persisted = JSON.parse(localStorage.getItem(saveSlotKey()));
    return JSON.stringify({
      backupPreserved: localStorage.getItem('mph_ult_1160_backup_v3') === original,
      saveVersion: persisted.saveVersion,
      money: migrated.S.money,
      unlockedWorlds: migrated.S.unlockedWorlds,
      prestigePoints: migrated.S.pr.pts,
      networkSkill: migrated.S.pr.skills.eco_network,
      achievementClaimed: migrated.S.achievements.claimed.first_10k
    });
  })()`),
    ),
    {
      backupPreserved: true,
      saveVersion: 9,
      money: 98765,
      unlockedWorlds: [1, 1, 1, 0, 1, 0],
      prestigePoints: 37,
      networkSkill: 3,
      achievementClaimed: true,
    },
  );
});

test("co-op host applies a repeated action id only once", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
    let buyCount = 0;
    role = 'host';
    net = 1;
    doBuy = (key, aid) => { if(claimId(aid)) buyCount++; };
    const handlers = {};
    const fakeConn = { open: false, on(name, callback){ handlers[name] = callback; }, close(){} };
    hookConn(fakeConn);
    handlers.data({ b: 'spd', aid: 'duplicate-upgrade' });
    handlers.data({ b: 'spd', aid: 'duplicate-upgrade' });
    return buyCount;
  })()`),
    1,
  );
});

test("a late disconnect event cannot clear a replacement co-op connection", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
    role = 'host';
    const oldHandlers = {};
    const oldConn = { open: false, on(name, callback){ oldHandlers[name] = callback; }, close(){} };
    hookConn(oldConn);
    const newHandlers = {};
    const newConn = { open: false, on(name, callback){ newHandlers[name] = callback; }, close(){} };
    hookConn(newConn);
    oldHandlers.close();
    return conn === newConn;
  })()`),
    true,
  );
});

test("host stops the guest movement immediately when the co-op data connection closes", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
    role = 'host';
    G.p[1].j = [1, -1];
    const handlers = {};
    const fakeConn = {
      open: false,
      on(name, callback){ handlers[name] = callback; },
      close(){},
    };
    hookConn(fakeConn);
    handlers.close();
    return conn === null && G.p[1].j[0] === 0 && G.p[1].j[1] === 0;
  })()`),
    true,
  );
});

test("co-op keepalive continues while players wait in the room menu", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
    const sent=[];
    conn={open:true,dataChannel:{bufferedAmount:0},send(message){sent.push(message);}};
    lastRx=0;lastNetProbe=0;
    tickNetworkProbe(2000);
    return sent.length===1 && Number.isFinite(sent[0].np);
  })()`),
    true,
  );
});

test("co-op host skips snapshots when the data channel is congested", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
    conn = { dataChannel: { bufferedAmount: 64 * 1024 + 1 } };
    return shouldSendCoopState(1000, 900);
  })()`),
    false,
  );
  assert.equal(
    run(`(() => {
    conn.dataChannel.bufferedAmount = 32 * 1024;
    return shouldSendCoopState(1400, 900);
  })()`),
    true,
  );
  assert.equal(run("shouldSendCoopState(974, 900)"), false);
  assert.equal(
    run(`(() => {
    conn.dataChannel.bufferedAmount = 12 * 1024 + 1;
    return shouldSendCoopState(1400, 900);
  })()`),
    true,
  );
  assert.equal(
    run(`(() => {
    conn.dataChannel.bufferedAmount = 6 * 1024 + 1;
    return shouldSendCoopState(1200, 900);
  })()`),
    false,
  );
  assert.equal(
    run(`(() => {
    conn.dataChannel.bufferedAmount = 12 * 1024 + 1;
    return shouldSendCoopState(1299, 900);
  })()`),
    false,
  );
});

test("Prestige progression unlocks each world in order", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    const reached = [];
    renderWorldModal = () => {};
    renderUpgradesList = () => {};
    G.S.stats.earned = 100000;
    for(let world = 0; world < WORLDS.length; world++){
      G.S.worldId = world;
      G.S.worlds[world].built = WORLD_BUILDS[world].length;
      doPrestige('world-progression-' + world);
      reached.push(G.S.worldId);
    }
    return JSON.stringify(reached);
  })()`),
    ),
    [1, 2, 3, 4, 5, 5],
  );
});

test("Prestige preserves the completed branch and awards a network skill", () => {
  const run = createGame();
  const maxBuilt = run("WORLD_DEFS[0].builds.length");
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    renderWorldModal = () => {};
    renderUpgradesList = () => {};
    G.S.worldId = 0;
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    G.S.worlds[0].manager = true;
    G.S.worlds[0].resource = 42;
    doPrestige('keep-world-progress');
    return JSON.stringify({
      world: G.S.worldId,
      built: G.S.worlds[0].built,
      manager: G.S.worlds[0].manager,
      resource: G.S.worlds[0].resource,
      chaptersClosed: G.S.worlds[0].chaptersClosed,
      networkSkill: G.S.pr.skills.eco_network
    });
  })()`),
    ),
    {
      world: 1,
      built: maxBuilt,
      manager: true,
      resource: 42,
      chaptersClosed: 1,
      networkSkill: 1,
    },
  );
});

test("all hotel worlds simulate with finite finances and guest progression", () => {
  const run = createGame();
  const worlds = JSON.parse(
    run(`(() => {
    const results = [];
    for(let world = 0; world < WORLDS.length; world++){
      G = fresh();
      G.S.worldId = world;
      G.S.unlockedWorlds[world] = 1;
      G.S.money = 1000000;
      G.S.worlds[world].built = WORLD_BUILDS[world].length;
      G.S.staff.rec = 1;
      G.S.staff.mai = 1;
      G.S.staff.bel = 1;
      resetWorldEntities();
      npcSync();
      for(let tick = 0; tick < 2400; tick++) sim(0.05);
      results.push({
        id: G.S.worldId,
        money: G.S.money,
        rate: G.S.rate,
        guests: G.S.stats.guests,
        earned: G.S.stats.earned
      });
    }
    return JSON.stringify(results);
  })()`),
  );
  assert.equal(worlds.length, 6);
  for (const world of worlds) {
    assert.ok(Number.isFinite(world.money) && world.money >= 0);
    assert.ok(
      Number.isFinite(world.rate) && world.rate >= 1 && world.rate <= 5,
    );
    assert.ok(world.guests > 0);
    assert.ok(world.earned > 0);
  }
});

test("reception staffing stays capped at one after hotel expansion", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G = fresh();
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    G.S.money = 100000;
    G.S.staff.rec = 0;
    renderUpgradesList = () => {};
    const max = staffMax('rec');
    hire('rec');
    hire('rec');
    const hired = G.S.staff.rec;
    G.S.staff.rec = 4;
    verifyStateIntegrity(G);
    return JSON.stringify({ max, hired, normalized: G.S.staff.rec });
  })()`));
  assert.deepEqual(result, { max: 1, hired: 1, normalized: 1 });
});

test("single-station and incident staff do not gain generic expansion slots", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G = fresh();
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    return JSON.stringify({
      fixed: ['rec','lif','sec','cin','lou','hel','tec','chf','mgr','med'].every(kind => staffMax(kind) === STAFF[kind].max),
      flexible: ['mai','bel','wai','atr'].every(kind => staffMax(kind) >= STAFF[kind].max)
    });
  })()`));
  assert.deepEqual(result, { fixed: true, flexible: true });
});

test("automatic maid zones distribute work by specialization", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.staffCfg.zones.mai_0 = 'auto';
    G.S.staff.mai = 1;
    const one = getMaidZone(0);
    G.S.staff.mai = 2;
    const two = [getMaidZone(0), getMaidZone(1)];
    G.S.staff.mai = 3;
    const three = [getMaidZone(0), getMaidZone(1), getMaidZone(2)];
    return JSON.stringify({ one, two, three });
  })()`));
  assert.deepEqual(result, {
    one: "all",
    two: ["rooms", "hygiene"],
    three: ["rooms", "hygiene", "attr"]
  });
});

test("maid staff panel inherits the automatic zone setting for every worker", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.staffCfg.zones.mai_0 = 'auto';
    G.S.staff.mai = 3;
    return [getMaidZoneSetting(0), getMaidZoneSetting(1), getMaidZoneSetting(2)].join('|');
  })()`), "auto|auto|auto");
});

test("staff activity labels are translated in all supported languages", () => {
  const run = createGame();
  assert.equal(run(`['en','cz','ru'].every(lang =>
    ['Čas personálu','Práca','Presun','Čakanie','Prestávka','Zablokované']
      .every(key => TRANSLATIONS[key] && TRANSLATIONS[key][lang])
  )`), true);
});

test("all staff AI roles remain active in simulation", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    G = fresh();
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    G.S.money = 1000000;
    STAFF_KINDS.forEach(kind => { G.S.staff[kind] = 1; });
    resetWorldEntities();
    npcSync();
    G.tt = { t: 100000, car: 100000, trash: 100000 };
    G.cars = [];
    G.bus.timer = G.vip.timer = G.rush.timer = G.party.timer = G.hygiene.timer = 100000;
    G.S.staffCfg.zones.mai_0 = 'rooms';
    for(let tick = 0; tick < 200; tick++) sim(0.05);
    return JSON.stringify({
      hired: G.npc.map(n => n.k).sort(),
      positionsValid: G.npc.every(n => Number.isFinite(n.x) && Number.isFinite(n.y)),
      serviceStaffWorked: G.npc.some(n => n.k === 'chf' && G.kitchen.stock > 4)
    });
  })()`),
    ),
    {
      hired: [
        'atr',
        "bel",
        "chf",
        "cin",
        "hel",
        "lif",
        "mai",
        "med",
        "mgr",
        "rec",
        "sec",
        "tec",
        "wai",
        "lou",
      ].sort(),
      positionsValid: true,
      serviceStaffWorked: true,
    },
  );
});

test("multiple waiters reserve different occupied restaurant tables", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G = fresh();
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    G.S.money = 1000000;
    G.S.staff.wai = 2;
    resetWorldEntities();
    npcSync();
    G.tt = { t: 100000, car: 100000, trash: 100000 };
    G.cars = [];
    G.bus.timer = G.vip.timer = G.rush.timer = G.party.timer = G.hygiene.timer = 100000;
    G.gs = [];
    G.q = [];
    G.kitchen.stock = 10;
    G.tables.forEach((table, i) => {
      table.guestId = i < 2 ? 700 + i : 0;
      table.dish = i < 2;
      table.dirty = false;
    });
    G.npc.filter(n => n.k === 'wai').forEach(n => {
      n.x = 960; n.y = 765; n.t = 0; n.navKey = ''; n.wps = [];
    });
    for(let tick = 0; tick < 5; tick++) updateStaffSimulation(0.05, G.S, G.S.staff, obs());
    return JSON.stringify(G.npc.filter(n => n.k === 'wai').map(n => n.navKey));
  })()`));
  assert.equal(result.length, 2);
  assert.notEqual(result[0], result[1]);
  assert.ok(result.every(key => /^wai_tbl_[01]$/.test(key)));
});

test("waiter does not reserve a food-service table while the kitchen is out of stock", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G = fresh();
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    G.S.money = 1000000;
    G.S.staff.wai = 1;
    resetWorldEntities();
    npcSync();
    G.tt = { t: 100000, car: 100000, trash: 100000 };
    G.cars = [];
    G.bus.timer = G.vip.timer = G.rush.timer = G.party.timer = G.hygiene.timer = 100000;
    G.gs = [];
    G.q = [];
    G.kitchen.stock = 0;
    G.tables.forEach((table, i) => {
      table.guestId = i === 0 ? 701 : 0;
      table.dish = i === 0;
      table.dirty = i === 1;
      table.cash = 0;
    });
    const waiter = G.npc.find(n => n.k === 'wai');
    waiter.x = 960; waiter.y = 765; waiter.t = 0; waiter.navKey = ''; waiter.wps = [];
    updateStaffSimulation(0.05, G.S, G.S.staff, obs());
    return waiter.navKey;
  })()`), "rest_tbl_clean_1");
});

test("waiter clears dirty restaurant tables when maids are assigned elsewhere", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
    G = fresh();
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    G.S.money = 1000000;
    G.S.staff.wai = 1;
    G.S.staff.chf = 1;
    G.S.staff.mai = 1;
    G.S.staffCfg.zones.mai_0 = 'rooms';
    resetWorldEntities();
    npcSync();
    G.tt = { t: 100000, car: 100000, trash: 100000 };
    G.cars = [];
    G.bus.timer = G.vip.timer = G.rush.timer = G.party.timer = G.hygiene.timer = 100000;
    G.gs = [];
    G.q = [];
    G.tables[0].dirty = true;
    for(let tick = 0; tick < 600; tick++) sim(0.05);
    return G.tables[0].dirty;
  })()`),
    false,
  );
});

test("blocked staff routes release reservations and retry after cooldown", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(run(`(() => {
      G = fresh();
      G.S.staff.mai = 1;
      resetWorldEntities();
      npcSync();
      const maid = G.npc.find(n => n.k === 'mai');
      const originalSetNavTarget = setNavTarget;
      let attempts = 0;
      setNavTarget = (entity, key) => {
        attempts++;
        entity.navKey = key;
        entity.wps = [];
        entity.navBlocked = true;
      };
      const dest = { zone: '', entry: NAV_NODES[1], target: [600, 900] };
      setStaffNavTarget(maid, 'maid_blocked_test', dest);
      const first = { blocked: maid.navBlocked, reservation: maid.navKey, key: maid.blockedNavKey };
      setStaffNavTarget(maid, 'maid_blocked_test', dest);
      const attemptsDuringCooldown = attempts;
      G.S.clock.elapsed = maid.blockedNavUntil + 0.1;
      setNavTarget = (entity, key) => {
        attempts++;
        entity.navKey = key;
        entity.wps = [{ x: 600, y: 900 }];
        entity.navBlocked = false;
      };
      setStaffNavTarget(maid, 'maid_blocked_test', dest);
      setNavTarget = originalSetNavTarget;
      return JSON.stringify({ first, attemptsDuringCooldown, attempts,
        blocked: maid.navBlocked, reservation: maid.navKey,
        blockedKey: maid.blockedNavKey, blockedUntil: maid.blockedNavUntil });
    })()`)),
    {
      first: { blocked: true, reservation: "", key: "maid_blocked_test" },
      attemptsDuringCooldown: 1,
      attempts: 2,
      blocked: false,
      reservation: "maid_blocked_test",
      blockedKey: "",
      blockedUntil: 0,
    },
  );
});

test("staff leave rest mode when their break destination is unreachable", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      G = fresh();
      G.S.staff.mai = 1;
      resetWorldEntities();
      npcSync();
      const maid = G.npc.find(n => n.k === 'mai');
      const meta = getStaffMeta(maid.k, maid.i || 0);
      meta.rest = true;
      meta.energy = 5;
      const originalSetNavTarget = setNavTarget;
      setNavTarget = (entity, key) => {
        entity.navKey = key;
        entity.wps = [];
        entity.navBlocked = true;
      };
      updateStaffSimulation(0.1, G.S, G.S.staff, obs());
      setNavTarget = originalSetNavTarget;
      return JSON.stringify({ rest: meta.rest, blocked: maid.navBlocked, navKey: maid.navKey });
    })()`),
    JSON.stringify({ rest: false, blocked: false, navKey: "" }),
  );
});

test("zone-assigned maids do not recycle trash from outside their zone", () => {
  const run = createGame();
  assert.deepEqual(
    JSON.parse(
      run(`(() => {
    G = fresh();
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    G.S.money = 1000000;
    G.S.staff.mai = 1;
    G.S.staffCfg.zones.mai_0 = 'rooms';
    resetWorldEntities();
    npcSync();
    G.tt = { t: 100000, car: 100000, trash: 100000 };
    G.cars = [];
    G.bus.timer = G.vip.timer = G.rush.timer = G.party.timer = G.hygiene.timer = 100000;
    G.gs = [];
    G.q = [];
    const maid = G.npc.find(n => n.k === 'mai');
    maid.x = 760; maid.y = 1015;
    G.trash = [{ id: 99999, x: maid.x, y: maid.y, k: 'can' }];
    for(let tick = 0; tick < 200; tick++) sim(0.05);
    return JSON.stringify({ trashLeft: G.trash.length, recycled: G.S.stats.recycled || 0 });
  })()`),
    ),
    { trashLeft: 1, recycled: 0 },
  );
});

test("all outfit names and descriptions are translated in supported languages", () => {
  const run = createGame();
  for (const lang of ["en", "cz", "ru"]) {
    assert.deepEqual(
      JSON.parse(
        run(`currentLang = '${lang}';
      JSON.stringify(OUTFITS.filter(outfit =>
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[outfit.name] || {}, currentLang) ||
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[outfit.desc] || {}, currentLang))
        .map(outfit => outfit.name))`),
      ),
      [],
    );
  }
});

test("all world building names and guest descriptions have translations", () => {
  const run = createGame();
  for (const lang of ["en", "cz", "ru"]) {
    assert.deepEqual(
      JSON.parse(
        run(`currentLang = '${lang}';
      JSON.stringify([...new Set([
        ...WORLD_BUILDS.flat().map(build => build[0]),
        ...Object.values(GUEST_TYPES).flatMap(guest => [guest.name, guest.desc])
      ])].filter(key => !Object.prototype.hasOwnProperty.call(TRANSLATIONS[key] || {}, currentLang)))`),
      ),
      [],
    );
  }
});

test("worlds, themes, achievements, prestige skills and roles have translations", () => {
  const run = createGame();
  for (const lang of ["en", "cz", "ru"]) {
    assert.deepEqual(
      JSON.parse(
        run(`currentLang = '${lang}';
      JSON.stringify([
        ...WORLDS.flatMap(item => [item.name, item.desc, item.resource.name]),
        ...HOTEL_THEMES.flatMap(item => [item.name, item.desc]),
        ...ACHIEVEMENTS.flatMap(item => [item.name, item.desc]),
        ...PRESTIGE_SKILLS.flatMap(item => [item.name, item.desc]),
        ...Object.values(STAFF).flatMap(item => [item.name, item.label, item.desc].filter(Boolean)),
        ...Object.values(COOP_ROLES).flatMap(item => [item.label, item.desc].filter(Boolean))
      ].filter(key => !Object.prototype.hasOwnProperty.call(TRANSLATIONS[key] || {}, currentLang)))`),
      ),
      [],
    );
  }
});

test("headquarters interface strings are translated in all supported languages", () => {
  const run = createGame();
  const hqStrings = [
    "🏛️ Centrála hotelov",
    "Hotelová sieť",
    "Hotelové pobočky",
    "Odomknuté svety: {count}",
    "🔒 Zamknuté",
    "Príjem / hodinu",
    "Synergie medzi svetmi",
    "Hotelová výstava",
    "Hotelové noviny",
    "🏆 Expo reward +${amount}",
    "Co-op pobočky",
    "Presunúť zásobu",
  ];
  for (const lang of ["en", "cz", "ru"]) {
    assert.deepEqual(
      JSON.parse(
        run(`currentLang = '${lang}';
      JSON.stringify(${JSON.stringify(hqStrings)}.filter(key =>
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[key] || {}, currentLang)))`),
      ),
      [],
    );
  }
});

test("generated guest reviews stay translated after changing languages", () => {
  const run = createGame();
  assert.equal(
    run(`{
    currentLang = 'en';
    const guest = { x: 0, y: 0, prof: { t: 'tourist', nm: 'Test', ret: false,
      sat: { c: 100, k: 70, s: 80, f: 60, p: 50 } } };
    buildDetailedReview(guest, 72);
    const vars = Object.fromEntries(Object.entries(G.reviews[0].textVars).map(([key, value]) => [key, t(value)]));
    t(G.reviews[0].textKey, vars)
  }`),
    "“The hotel was spotless! I'll definitely be back.”",
  );
  assert.equal(
    run(`{
    currentLang = 'cz';
    const vars = Object.fromEntries(Object.entries(G.reviews[0].textVars).map(([key, value]) => [key, t(value)]));
    t(G.reviews[0].textKey, vars)
  }`),
    "„Čistota v hotelu byla perfektní! Určitě se vrátím.“",
  );
  assert.equal(
    run(`{
    const vars = Object.fromEntries(Object.entries(G.reviews[0].nameVars).map(([key, value]) => [key, t(value)]));
    t(G.reviews[0].nameKey, vars)
  }`),
    "📸 Test (Turista)",
  );
});

test("all changelog entries stay translated in supported languages", () => {
  const run = createGame();
  for (const lang of ["en", "cz", "ru"]) {
    assert.equal(
      run(`{
      currentLang = '${lang}';
      JSON.stringify(CHANGELOG.filter(item =>
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[item.notes] || {}, currentLang)
      ).map(item => item.ver))
    }`),
      "[]",
    );
  }
});

test("player control tooltips and backup placeholder have translations", () => {
  const run = createGame();
  const keys = [
    "Priblížiť",
    "Oddialiť",
    "Prepnúť rolu v Co-ope",
    "🤝 K partnerovi",
    "Vyprázdniť inventár",
    "Šprint",
    "Označiť miesto partnerovi",
    "Rýchle správy",
    "Sem sa vygeneruje alebo sem vlož kód zálohy...",
  ];
  for (const lang of ["en", "cz", "ru"]) {
    assert.deepEqual(
      JSON.parse(
        run(`{
      currentLang = '${lang}';
      const keys = ${JSON.stringify(keys)};
      JSON.stringify(keys.filter(key =>
        !Object.prototype.hasOwnProperty.call(TRANSLATIONS[key] || {}, currentLang)
      ))
    }`),
      ),
      [],
    );
  }
});

test("debug console dynamic messages translate and retain their values", () => {
  const run = createGame();
  const expected = {
    en: {
      task: "Delivering luggage to Room 3",
      economy: "$12/min | avg. $8/m",
      fps: "60 FPS | 2 errors",
      speed: "⚡ 4x",
      status: "Status: World=2, Cash=$123, Rating=4.5, Buildings=3/8, Rooms=4",
    },
    cz: {
      task: "Nesu kufr do pokoje 3",
      economy: "$12/min | průměr $8/m",
      fps: "60 FPS | 2 chyb",
      speed: "⚡ 4×",
      status: "Stav: Svět=2, Peníze=$123, Hodnocení=4.5, Budovy=3/8, Pokoje=4",
    },
    ru: {
      task: "Несу багаж в номер 3",
      economy: "$12/мин | ср. $8/мин",
      fps: "60 FPS | 2 ошибок",
      speed: "⚡ 4×",
      status:
        "Состояние: Мир=2, Деньги=$123, Рейтинг=4.5, Постройки=3/8, Номера=4",
    },
  };
  for (const [lang, messages] of Object.entries(expected)) {
    assert.deepEqual(
      JSON.parse(
        run(`{
      currentLang = '${lang}';
      JSON.stringify({
        task: t('Nesiem kufor Izba {room}', { room: 3 }),
        economy: t('\${current}/min | Ø \${average}/m', { current: 12, average: 8 }),
        fps: t('{fps} FPS | {errors} err', { fps: 60, errors: 2 }),
        speed: t('⚡ {speed}x', { speed: 4 }),
        status: t('Stav: Svet={world}, Peniaze=\${money}, Rating={rating}, Stavby={built}/{total}, Izby={rooms}', {
          world: 2, money: 123, rating: '4.5', built: 3, total: 8, rooms: 4
        })
      })
    }`),
      ),
      messages,
    );
  }
});

test("dynamic event messages translate while preserving their reward amounts", () => {
  const run = createGame();
  const expected = {
    en: "⚡ POWER RESTORED! +$42",
    cz: "⚡ ELEKTŘINA OPRAVENA! +$42",
    ru: "⚡ ЭЛЕКТРИЧЕСТВО ВОССТАНОВЛЕНО! +$42",
  };
  for (const [lang, message] of Object.entries(expected)) {
    assert.equal(
      run(`{
      currentLang = '${lang}';
      fx(0, 0, t('⚡ ELEKTRINA OPRAVENÁ! +\${amount}', { amount: 42 }));
      G.fx[G.fx.length - 1].v
    }`),
      message,
    );
  }
});

test("attraction level-up feedback translates during simulation", () => {
  const run = createGame();
  assert.equal(
    run(`{
    currentLang = 'en';
    G.S.money = 1000000;
    G.S.worlds[0].built = WORLD_BUILDS[0].length;
    resetWorldEntities();
    const pad = attrPad('cinema');
    G.p[0] = mk(pad[0], pad[1]);
    G.S.worlds[0].ap.cinema = attrCost('cinema') - 0.001;
    sim(0.1);
    G.fx.find(item => String(item.v).includes('Level'))?.v
  }`),
    "⭐ Level 2!",
  );
});

test("co-op action validation rejects malformed values", () => {
  const run = createGame();
  assert.equal(
    run(`[
    validCoopString('valid-action', 32),
    validCoopString('', 32),
    validCoopString('x'.repeat(33), 32),
    validCoopNumber(3, 0, 5),
    validCoopNumber(-1, 0, 5),
    validCoopNumber(Infinity, 0, 5)
  ].join('|')`),
    "true|false|false|true|false|false",
  );
});

test("co-op guest state requires an object state and two players", () => {
  const run = createGame();
  assert.equal(
    run(`[
    sanitizeGuestCoopState(null) === null,
    sanitizeGuestCoopState({ S: {}, p: [{}, {}] }) !== null,
    sanitizeGuestCoopState({ S: {}, p: [{}] }) === null
  ].join('|')`),
    "true|true|true",
  );
});

test("Co-op snapshots omit pathfinding internals while preserving entity state", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.gs = [{ id: 7, x: 120, y: 240, wps: [[1, 2], [3, 4]], navKey: 'guest-route' }];
    G.npc = [{ id: 8, x: 320, y: 440, wps: [[5, 6]], chkX: 9, chkY: 10, chkT: 11, k: 'mai' }];
    G.th = { x: 520, y: 640, wps: [[7, 8]], navKey: 'th-route' };
    const snapshot = packState(G);
    return JSON.stringify({ guest: snapshot.gs[0], npc: snapshot.npc[0], thief: snapshot.th });
  })()`));
  assert.deepEqual(result.guest, { id: 7, x: 120, y: 240 });
  assert.deepEqual(result.npc, { id: 8, x: 320, y: 440, k: 'mai' });
  assert.deepEqual(result.thief, { x: 520, y: 640 });
});

test("Co-op snapshots keep finance totals and prices on every update", () => {
  const run = createGame();
  const snapshots = JSON.parse(run(`(() => {
    G.S.eco.income.rooms = 1234;
    G.S.eco.expense.wages = 345;
    G.S.eco.investments = 678;
    G.S.prices.rest = 'prem';
    netMetaTick = 0;
    const packets = [];
    for(let i = 0; i < 14; i++){
      const state = packState(G).S;
      packets.push({
        hasEco: !!state.eco,
        roomIncome: state.eco && state.eco.income.rooms,
        wages: state.eco && state.eco.expense.wages,
        investments: state.eco && state.eco.investments,
        restaurantPrice: state.prices && state.prices.rest
      });
    }
    return JSON.stringify(packets);
  })()`));
  assert.equal(snapshots.length, 14);
  snapshots.forEach(snapshot => {
    assert.equal(snapshot.hasEco, true);
    assert.equal(snapshot.roomIncome, 1234);
    assert.equal(snapshot.wages, 345);
    assert.equal(snapshot.investments, 678);
    assert.equal(snapshot.restaurantPrice, 'prem');
  });
});

test("Co-op reception prompts open for the player who approached", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    role = 'host'; net = 1; myId = 0; lastRx = 0;
    G.sentPrompts = []; G.openedPrompts = [];
    conn = { open: true, send(message){ G.sentPrompts.push(message); } };
    openCheckinMinigame = () => G.openedPrompts.push('checkin');
    openLuggageMinigame = () => G.openedPrompts.push('luggage');
    const hostPrompt = requestReceptionPrompt(0, 'checkin');
    const guestPrompt = requestReceptionPrompt(1, 'checkin');
    const duplicate = requestReceptionPrompt(1, 'checkin');
    role = 'guest'; myId = 1;
    const guestOpened = receiveReceptionPrompt(1, 'checkin');
    const wrongPlayerOpened = receiveReceptionPrompt(0, 'luggage');
    return JSON.stringify({ hostPrompt, guestPrompt, duplicate, guestOpened, wrongPlayerOpened,
      local: G.openedPrompts, remote: G.sentPrompts });
  })()`));
  assert.deepEqual(result, {
    hostPrompt: true,
    guestPrompt: true,
    duplicate: false,
    guestOpened: true,
    wrongPlayerOpened: false,
    local: ["checkin", "checkin"],
    remote: [{ rp: "checkin", pid: 1 }],
  });
});

test("Co-op luggage sorting assigns the bag to the player who answered", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    role = 'host'; myId = 0;
    G.S.worlds[0].built = 8; resetWorldEntities(0);
    G.luggage = [{ id: 8101, room: 1, reward: 50, x: 485, y: 920, ttl: 60 }];
    G.p[0].bagRoom = -1; G.p[1].bagRoom = -1;
    const accepted = doLuggageAnswer(1, 'coop-luggage-player-2', 1);
    return JSON.stringify({ accepted, hostBag: G.p[0].bagRoom, guestBag: G.p[1].bagRoom,
      remainingBags: G.luggage.length });
  })()`));
  assert.equal(result.accepted, true);
  assert.equal(result.hostBag, -1);
  assert.equal(result.guestBag, 1);
  assert.equal(result.remainingBags, 0);
});

test("co-op guest retry waits for the retry interval and only runs while enabled", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      role = 'guest';
      autoRetry = true;
      connecting = false;
      coopRetryCount = 0;
      conn = null;
      lastTry = 1000;
      return [
        shouldRetryCoop(5499),
        shouldRetryCoop(5500),
        shouldRetryCoop(5501)
      ].join('|');
    })()`),
    "false|true|true",
  );
});

test("co-op guest retry stops after the bounded retry count", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      role = 'guest';
      autoRetry = true;
      connecting = false;
      coopRetryCount = COOP_MAX_RETRIES;
      conn = null;
      lastTry = 1000;
      return shouldRetryCoop(10000);
    })()`),
    false,
  );
});

test("co-op retries a room that is still registering with bounded backoff", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      role = 'guest'; autoRetry = true; connecting = false; conn = null;
      coopRetryCount = 1; lastTry = 10000;
      const first = scheduleUnavailableRoomRetry(10000);
      const firstWait = [shouldRetryCoop(10999), shouldRetryCoop(11000)];
      coopRetryCount = 2; lastTry = 20000;
      scheduleUnavailableRoomRetry(20000);
      const secondWait = [shouldRetryCoop(21999), shouldRetryCoop(22000)];
      return JSON.stringify({first, firstWait, secondWait});
    })()`),
    JSON.stringify({first:true, firstWait:[false,true], secondWait:[false,true]}),
  );
});

test("co-op stops retrying after the global attempt limit", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      role = 'guest'; autoRetry = true; coopRetryCount = COOP_MAX_RETRIES;
      const retry = scheduleUnavailableRoomRetry(50000);
      return JSON.stringify([retry, autoRetry]);
    })()`),
    "[false,false]",
  );
});

test("operating bills accrue in full and unpaid balances are settled later", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.worlds[0].built = 8;
    G.S.clock.elapsed = 1000;
    G.S.money = 25;
    updateEconomy(25);
    const first = getEcoTotals();
    const firstCash = G.S.money;
    G.S.money = 1000;
    updateEconomy(25);
    const second = getEcoTotals();
    return JSON.stringify({
      firstCash,
      firstExpense: first.totalOut,
      firstPaid: first.paidOut,
      firstDebt: first.outstandingBills,
      secondExpense: second.totalOut,
      secondPaid: second.paidOut,
      secondDebt: second.outstandingBills,
      secondCash: G.S.money
    });
  })()`));
  assert.equal(result.firstCash, 20);
  assert.ok(result.firstExpense > result.firstPaid);
  assert.equal(result.firstDebt, result.firstExpense - result.firstPaid);
  assert.ok(result.secondExpense > result.firstExpense);
  assert.equal(result.secondDebt, 0);
  assert.equal(result.secondPaid, result.secondExpense);
  assert.ok(result.secondCash >= 20);
});

test("existing liabilities can be paid even when the current invoice is zero", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.worlds[0].built = 0;
    G.S.clock.elapsed = 1000;
    G.S.money = 100;
    ensureEcoState().liabilities.wages = 20;
    updateEconomy(25);
    return [G.S.money, getEcoTotals().outstandingBills, getEcoTotals().paidOut].join('|');
  })()`), "80|0|20");
});

test("dynamic event outcomes are counted by type for diagnostics", () => {
  const run = createGame();
  run(`G.S.money = 10000;
    G.dynEv.active = { type: 'water', rem: 1, fine: 70, repLoss: 0.12 };
    failDynamicEvent(G.dynEv.active);
    G.dynEv.active = { type: 'fire', reward: 120, repGain: 0.1 };
    completeDynamicEventSuccess(G.dynEv.active, 580, 900);`);
  assert.deepEqual(JSON.parse(run("JSON.stringify({successes:G.dynEv.successCount,failures:G.dynEv.failureCount,successByType:G.dynEv.successByType,failureByType:G.dynEv.failureByType})")), {
    successes: 1, failures: 1, successByType: { fire: 1 }, failureByType: { water: 1 }
  });
});

test("event rewards do not generate operating overhead", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.worlds[0].built = 3;
    G.S.clock.elapsed = 1000;
    G.S.money = 1000000;
    const eco = ensureEcoState();
    eco.income.events = 1000000;
    updateEconomy(25);
    const afterBaseline = eco.expense.maint;
    eco.income.events += 10000;
    updateEconomy(25);
    const afterEventReward = eco.expense.maint;
    eco.income.rooms += 10000;
    updateEconomy(25);
    const afterRoomRevenue = eco.expense.maint;
    return JSON.stringify({
      baselineOverhead: afterBaseline,
      eventOverhead: afterEventReward - afterBaseline,
      operatingOverhead: afterRoomRevenue - afterEventReward
    });
  })()`));
  assert.ok(result.baselineOverhead > 0);
  assert.equal(result.eventOverhead, result.baselineOverhead);
  assert.ok(result.operatingOverhead > result.eventOverhead);
});

test("legacy finance ledgers migrate without inventing old debt", () => {
  const run = createGame();
  const result = JSON.parse(run(`(() => {
    G.S.eco = {
      income: { rooms: 250 },
      expense: { wages: 120 },
      billTimer: 25
    };
    const totals = getEcoTotals();
    return JSON.stringify({
      paidWages: G.S.eco.paidExpense.wages,
      wageDebt: G.S.eco.liabilities.wages,
      totalOut: totals.totalOut,
      paidOut: totals.paidOut,
      debt: totals.outstandingBills,
      cashFlow: totals.cashFlow
    });
  })()`));
  assert.deepEqual(result, {
    paidWages: 120,
    wageDebt: 0,
    totalOut: 120,
    paidOut: 120,
    debt: 0,
    cashFlow: 130
  });
});

test("one-off event expenses are recorded as paid cash costs", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.money = 500;
    recordExpense('repairs', 75, true);
    const totals = getEcoTotals();
    return [totals.totalOut, totals.paidOut, totals.outstandingBills, G.S.eco.eventCosts].join('|');
  })()`), "75|75|0|75");
});

test("operational reward bonuses do not directly inflate hotel stars", () => {
  const ratingWriters = [
    "js/sim-core.js",
    "js/events.js",
    "js/sim-guests.js",
    "js/sim-staff.js",
    "js/state.js"
  ];
  const guestSource = fs.readFileSync(path.join(__dirname, "..", "js/guests.js"), "utf8");
  assert.equal(guestSource.includes("G.S.rate = cl(G.S.rate + 0.18"), false, "celebrity reward must not grant fixed stars outside review scoring");
  for (const file of ratingWriters) {
    const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    assert.doesNotMatch(
      source,
      /(?:G\.)?S\.rate\s*=\s*cl\(\s*(?:G\.)?S\.rate\s*\+/,
      `${file} must not grant stars directly for side rewards`
    );
  }
});

test("passive hotel rating decay uses game-minute units", () => {
  const run = createGame();
  assert.equal(run("RATE_DECAY"), 0.0002);
  const afterMinute = run(`(() => {
    let rating = 4.5;
    for(let i = 0; i < 1200; i++){
      const dt = 0.05;
      rating = Math.max(1, rating - RATE_DECAY * 1.4 * (rating - 1) * dt);
    }
    return rating;
  })()`);
  assert.ok(afterMinute > 4.4 && afterMinute < 4.5, `rating after one minute: ${afterMinute}`);
});

test("trash rating penalty uses game-minute units", () => {
  const run = createGame();
  const afterMinute = run(`(() => {
    G.S.rate = 4.5;
    G.trash = Array.from({ length: 10 }, (_, index) => ({ id: index + 1, x: 0, y: 0, k: 'can' }));
    const before = G.S.rate;
    applyTrashRatingPenalty(60);
    return { before, after: G.S.rate };
  })()`);
  assert.ok(afterMinute.after < afterMinute.before);
  assert.ok(Math.abs(afterMinute.after - 4.404) < 0.000001, `rating after one minute with 10 trash items: ${afterMinute.after}`);
});

test("home teleport cooldown expires as simulation time advances", () => {
  const run = createGame();
  assert.equal(
    run(`(() => {
      homeLocal.cd = 15;
      G = fresh();
      sim(6);
      const afterSix = homeLocal.cd;
      sim(9);
      return [afterSix, homeLocal.cd].join('|');
    })()`),
    "9|0",
  );
});

test("saving reports success and storage failures", () => {
  const run = createGame();
  assert.equal(run(`role = 'solo'; G.S.money = 42; save()`), true);
  assert.equal(
    run(`(() => {
    const original = localStorage.setItem;
    localStorage.setItem = () => { throw new Error('quota'); };
    const result = save();
    localStorage.setItem = original;
    return result;
  })()`),
    false,
  );
});

test("check-in challenge rewards only the best room choice", () => {
  const run = createGame();
  const result = JSON.parse(
    run(`(() => {
      role = 'solo';
      G.S.worlds[0].built = 8;
      G.S.money = 100;
      G.rooms.forEach(room => { room.st = 0; });
      for(let i = 0; i < G.rooms.length; i++) G.rooms[i].st = i === 0 ? 1 : 0;
      spawnGuestAtEntrance(false, false, 0, true);
      const guest = G.gs[G.gs.length - 1];
      guest.mode = 'q';
      guest.y = 900;
      G.q = [guest.id];
      const challenge = getCheckinChallenge();
      const wrong = challenge.room === 1 ? 2 : 1;
      doCheckinAnswer(wrong, 'checkin-wrong');
      const wrongStreak = G.S.stats.checkinStreak;
      G.rooms.forEach(room => { room.st = 0; });
      spawnGuestAtEntrance(false, false, 0, true);
      const guest2 = G.gs[G.gs.length - 1];
      guest2.mode = 'q';
      guest2.y = 900;
      G.q = [guest2.id];
      const challenge2 = getCheckinChallenge();
      doCheckinAnswer(challenge2.room, 'checkin-right');
      return JSON.stringify({
        wrongStreak,
        streak: G.S.stats.checkinStreak,
        wins: G.S.stats.checkinWins
      });
    })()`),
  );
  assert.deepEqual(result, { wrongStreak: 0, streak: 1, wins: 1 });
});

test("luggage sorting keeps wrong choices in place and assigns sorted bags", () => {
  const run = createGame();
  const result = JSON.parse(
    run(`(() => {
    role = 'solo';
    G.S.worlds[0].built = 8;
    G.luggage = [{ id: 77, room: 3, reward: 90, ttl: 60 }];
    G.rooms.forEach(room => { room.st = 0; });
    G.rooms[3].st = 1;
    G.p[0].bagRoom = -1;
    G.p[0].bagReward = 0;
    const wrongRoom = 2;
    doLuggageAnswer(wrongRoom, 'luggage-wrong');
    const wrongStreak = G.S.stats.luggageStreak;
    const remainingAfterWrong = G.luggage.length;
    doLuggageAnswer(3, 'luggage-right');
    return JSON.stringify({
      wrongStreak,
      remainingAfterWrong,
      remainingAfterRight: G.luggage.length,
      streak: G.S.stats.luggageStreak,
      wins: G.S.stats.luggageWins,
      bagRoom: G.p[0].bagRoom
    });
  })()`),
  );
  assert.deepEqual(result, {
    wrongStreak: 0,
    remainingAfterWrong: 1,
    remainingAfterRight: 0,
    streak: 1,
    wins: 1,
    bagRoom: 3,
  });
});

test("evening rush completes with at least two goals and resets on failure", () => {
  const run = createGame();
  const result = JSON.parse(
    run(`(() => {
      G.S.worlds[0].built = 8;
      G.S.stats.guests = 10;
      G.S.stats.cleaned = 8;
      G.S.stats.bags = 5;
      G.rush = {
        active: true,
        timer: 0,
        rem: 0.01,
        goals: {
          guests: { base: 6, target: 4 },
          cleaned: { base: 5, target: 3 },
          bags: { base: 5, target: 2 }
        }
      };
      sim(0.02);
      const successStreak = G.S.stats.rushStreak;
      const successWins = G.S.stats.rushWins;

      G.S.stats.guests = 1;
      G.S.stats.cleaned = 1;
      G.S.stats.bags = 1;
      G.rush = {
        active: true,
        timer: 0,
        rem: 0.01,
        goals: {
          guests: { base: 1, target: 4 },
          cleaned: { base: 1, target: 3 },
          bags: { base: 1, target: 2 }
        }
      };
      sim(0.02);
      return JSON.stringify({
        successStreak,
        successWins,
        failureStreak: G.S.stats.rushStreak
      });
    })()`),
  );
  assert.equal(result.successStreak, 1);
  assert.equal(result.successWins, 1);
  assert.equal(result.failureStreak, 0);
});
test("cinema lounge and heliport attendants choose the best available cash task", () => {
  const run = createGame();
  assert.equal(run(`(() => {
    G.S.clock.elapsed = 40;
    const worker = { blockedNavKey: 'cin_1', blockedNavUntil: 55 };
    const spots = [
      { id: 1, x: 10, y: 0, cash: 500 },
      { id: 2, x: 35, y: 0, cash: 150 },
      { id: 3, x: 800, y: 0, cash: 250 }
    ];
    const available = spots
      .filter(spot => spot.cash > 0 && !staffTaskIsCoolingDown(worker, 'cin_' + spot.id))
      .map(item => ({ item, value: item.cash, urgency: 1 + Math.min(1, item.cash / 150), target: item }));
    const selected = chooseStaffTaskCandidate(available, 0, 0).item.id;
    return String(selected);
  })()`), "2");
  const source = fs.readFileSync(path.join(__dirname, "..", "js", "sim-staff.js"), "utf8");
  const start = source.indexOf("}else if(n.k === 'cin' || n.k === 'lou' || n.k === 'hel'){");
  const end = source.indexOf("}else if(n.k === 'atr'){", start);
  const attendants = source.slice(start, end);
  assert.match(attendants, /chooseStaffTaskCandidate\(spots/);
  assert.match(attendants, /free\(A\.key \+ sp\.id\)/);
  assert.match(attendants, /urgency: 1 \+ Math\.min\(1, item\.cash \/ 150\)/);
});
