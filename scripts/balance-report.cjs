const { createGame } = require('../tests/helpers/game-harness.cjs');

function runScenario(worldId, seed, seconds){
  const game = createGame({ worldId, seed, bot: true });
  const chapterTimes = [];
  const initialCash = game.run('G.S.money');
  let firstProfitSeconds = null, at300 = null, minOperatingProfitFirst300 = 0, actualSeconds = seconds;
  const dt = 0.05, steps = Math.ceil(seconds / dt);
  for(let step = 1; step <= steps; step++){
    game.advance(dt);
    if(step % 20 !== 0) continue;
    const elapsed = step / 20;
    const snapshot = game.run(`(() => {
      const ch = getCurrentChapter();
      let claimed = null;
      if(ch && !getWorldState().chapterClaimed[ch.id] && getChapterObjectiveProgress().done){
        if(doClaimChapter(curWorldId(), 'balance_claim_' + (++gseq))) claimed = ch.id;
      }
      const daily = getDailyChallenge();
      if(daily && !daily.claimed && daily.progress >= daily.target) doClaimDailyChallenge('balance_daily_' + (++gseq));
      return JSON.stringify({ ...getEcoTotals(), cash: G.S.money, built: curBuilt(),
        chapter: claimed, chaptersClosed: getWorldState().chaptersClosed,
        allChapters: getWorld().chapters.length, debugUsed: !!G.S.debugUsed,
        errors: window.__debugGetSnapshot().errors, stuckDetections: window.__debugGetSnapshot().stuckDetections,
        stuckByTask: window.__debugGetSnapshot().stuckByTask,
        stuckEvents: window.__debugGetSnapshot().stuckEvents });
    })()`);
    const row = JSON.parse(snapshot);
    if(row.errors.length || game.errors.length || row.debugUsed) throw new Error(`Invalid simulation: world=${worldId}, seed=${seed}: ${JSON.stringify(row.errors.concat(game.errors))}`);
    if(row.chapter) chapterTimes.push({ chapter: row.chapter, seconds: elapsed });
    if(firstProfitSeconds === null && row.operatingProfit > 0) firstProfitSeconds = elapsed;
    if(elapsed <= 300) minOperatingProfitFirst300 = Math.min(minOperatingProfitFirst300, row.operatingProfit);
    if(elapsed === 300) at300 = JSON.parse(game.run(`JSON.stringify((() => {
      const totals = getEcoTotals();
      return {
        ...totals, cash: Math.round(G.S.money), built: curBuilt(),
        roomCash: Math.round((G.rooms || []).slice(0, nrooms()).reduce((sum, room) => sum + (Number(room.cash) || 0), 0)),
        deskCash: Math.round(Number(G.desk) || 0),
        tipsJarCash: Math.round(Number(G.tipsJar) || 0),
        recyclerCash: Math.round(Number(G.recycler && G.recycler.cash) || 0),
        earnedStat: Math.round(Number(G.S.stats && G.S.stats.earned) || 0),
        thief: G.th ? { stole: Number(G.th.stole) || 0, walletStole: Number(G.th.walletStole) || 0, escaped: !G.th.fl } : null,
        thiefExpense: Math.round(Number(G.S.eco && G.S.eco.expense && G.S.eco.expense.thief) || 0),
        thiefPaidExpense: Math.round(Number(G.S.eco && G.S.eco.paidExpense && G.S.eco.paidExpense.thief) || 0),
        paidExpense: G.S.eco && G.S.eco.paidExpense ? { ...G.S.eco.paidExpense } : {},
        income: G.S.eco && G.S.eco.income ? { ...G.S.eco.income } : {},
        investments: Math.round(Number(G.S.eco && G.S.eco.investments) || 0),
        activeRoomOccupants: (G.rooms || []).slice(0, nrooms()).reduce((sum, room) => sum + (Array.isArray(room.occupants) ? room.occupants.length : 0), 0)
      };
    })())`));
    // Continue for the full requested horizon after the final chapter.
    // Post-progression play is required to measure long-run finances and NPC stability.
  }
  const summary = JSON.parse(game.run('JSON.stringify(getEcoTotals())'));
  const finalState = JSON.parse(game.run(`JSON.stringify((() => {
    const ws = getWorldState();
    const samples = Array.isArray(G.S.ratingSamples) ? G.S.ratingSamples.slice(-12) : [];
    const guestAverages = (G.gs || []).filter(g => !g.dead && g.mode !== 'leave').map(g => getGuestSatAvg(g));
    const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    const targetRating = samples.length ? 1 + average(samples) / 25 : null;
    return {
      built: curBuilt(), stars: G.S.rate, resource: ws.resource,
      chapter: getCurrentChapter().id, progress: getChapterObjectiveProgress(),
      ratingSamples: samples, ratingSampleAverage: average(samples), targetRating,
      activeGuests: guestAverages.length, guestSatisfactionAverage: average(guestAverages),
      receptionTimeouts: (() => {
        const stats = G.receptionTimeoutStats || {};
        const timeouts = Number(stats.timeouts) || 0;
        const average = key => timeouts ? Math.round((Number(stats[key]) || 0) / timeouts * 100) / 100 : 0;
        return {
          ...stats,
          averageQueueLength: average('queueLengthTotal'),
          averageQueuePosition: average('queuePositionTotal'),
          averageFreeRooms: average('freeRoomsTotal'),
          averageFreeBeds: average('freeBedsTotal'),
          averageTotalBeds: average('totalBedsTotal'),
          averageOccupiedRooms: average('occupiedRoomsTotal'),
          averageDirtyRooms: average('dirtyRoomsTotal'),
          averageReceptionists: average('receptionistsTotal'),
          averageReceptionistsAtDesk: average('receptionistsAtDeskTotal'),
          averageReceptionistsBlocked: average('receptionistsBlockedTotal'),
          withFreeRoomPct: timeouts ? Math.round((Number(stats.withFreeRoom) || 0) / timeouts * 1000) / 10 : 0
        };
      })(),
      guestJourney: (() => {
        const stats = G.guestJourneyStats || {
          stays: 0, selectedActivities: 0, completedActivities: 0,
          multiActivityStays: 0, incompleteActivities: 0, reasonedFinishes: 0,
          totalStaySeconds: 0, minStaySeconds: null, maxStaySeconds: 0, departureReasons: {},
          activityCounts: { 0: 0, 1: 0, 2: 0, 3: 0 }
        };
        const stays = Number(stats.stays) || 0;
        const selected = Number(stats.selectedActivities) || 0;
        return {
          ...stats,
          activityCounts: { ...(stats.activityCounts || {}) },
          averageActivitiesPerStay: stays ? Math.round(selected / stays * 100) / 100 : 0,
          multiActivityRatePct: stays ? Math.round((Number(stats.multiActivityStays) || 0) / stays * 1000) / 10 : 0,
          activityCompletionPct: selected ? Math.round((Number(stats.completedActivities) || 0) / selected * 1000) / 10 : 0,
          averageStaySeconds: stays ? Math.round((Number(stats.totalStaySeconds) || 0) / stays) : 0,
          departureReasons: { ...(stats.departureReasons || {}) },
          activeGuestsWithJourney: (G.gs || []).filter(g => !g.dead && g.mode !== 'leave' && g.journey).length
        };
      })(),
      trash: (G.trash || []).length,
      dirtyWc: (G.wcStalls || []).filter(item => item.dirty).length,
      frozenPipes: !!(ws.env && ws.env.frozenPipes),
      heatLevel: ws.env && ws.env.heatLevel,
      powerOut: typeof isPowerOut === 'function' ? !!isPowerOut() : null,
      waterOut: typeof isWaterOut === 'function' ? !!isWaterOut() : null,
      incomeBreakdown: { ...G.S.eco.income },
      expenseBreakdown: { ...G.S.eco.expense },
      paidExpenseBreakdown: { ...G.S.eco.paidExpense },
      liabilities: { ...G.S.eco.liabilities },
      eventCosts: G.S.eco.eventCosts || 0,
      hygieneInspections: {
        successes: G.hygiene && G.hygiene.successCount || 0,
        failures: G.hygiene && G.hygiene.failureCount || 0
      },
      dynamicEvents: {
        successes: G.dynEv && G.dynEv.successCount || 0,
        failures: G.dynEv && G.dynEv.failureCount || 0,
        successByType: { ...(G.dynEv && G.dynEv.successByType || {}) },
        failureByType: { ...(G.dynEv && G.dynEv.failureByType || {}) },
        startedByType: { ...(G.dynEv && G.dynEv.startedByType || {}) },
        weddingDiagnostics: { ...(G.dynEv && G.dynEv.weddingDiagnostics || {}) },
        active: G.dynEv && G.dynEv.active ? G.dynEv.active.type : null
      }
    };
  })())`));
  const staffActivity = JSON.parse(game.run(`JSON.stringify((() => {
    const staff = G.S.staff || {};
    const meta = G.S.staffMeta || {};
    const keys = ['working','moving','idle','resting','blocked'];
    const roles = {};
    const total = Object.fromEntries(keys.map(key => [key, 0]));
    for(const [role, count] of Object.entries(staff)){
      const members = [];
      const roleTotal = Object.fromEntries(keys.map(key => [key, 0]));
      for(let i = 0; i < (Number(count) || 0); i++){
        const activity = (meta[role + '_' + i] && meta[role + '_' + i].activity) || {};
        const workerMeta = meta[role + '_' + i] || {};
        const xpAwards = Number(workerMeta.tasks || 0);
        const completed = workerMeta.completedTasks || {};
        const completedTasks = Number(completed.total || 0);
        const tasksByType = { ...(completed.byType || {}) };
        const row = { worker: i, xpAwards, completedTasks, tasksByType, ...Object.fromEntries(keys.map(key => [key, Number(activity[key]) || 0])) };
        members.push(row);
        keys.forEach(key => { roleTotal[key] += row[key]; total[key] += row[key]; });
      }
      if(members.length){
        const roleSeconds = keys.reduce((sum, key) => sum + roleTotal[key], 0);
        roles[role] = {
          workers: members.length,
          xpAwards: members.reduce((sum, member) => sum + member.xpAwards, 0),
          completedTasks: members.reduce((sum, member) => sum + member.completedTasks, 0),
          tasksByType: members.reduce((totals, member) => { Object.entries(member.tasksByType).forEach(([type, count]) => { totals[type] = (totals[type] || 0) + (Number(count) || 0); }); return totals; }, {}),
          seconds: Math.round(roleSeconds * 100) / 100,
          percentages: Object.fromEntries(keys.map(key => [key, roleSeconds > 0 ? Math.round(roleTotal[key] / roleSeconds * 1000) / 10 : 0])),
          totals: Object.fromEntries(keys.map(key => [key, Math.round(roleTotal[key] * 100) / 100])),
          members
        };
      }
    }
    const seconds = keys.reduce((sum, key) => sum + total[key], 0);
    const percentages = Object.fromEntries(keys.map(key => [key, seconds > 0 ? Math.round(total[key] / seconds * 1000) / 10 : 0]));
    return { seconds: Math.round(seconds * 100) / 100, totals: Object.fromEntries(keys.map(key => [key, Math.round(total[key] * 100) / 100])), percentages, roles };
  })())`));
  return { worldId, seed, initialCash, seconds: actualSeconds, limitSeconds: seconds, firstProfitSeconds, at300, minOperatingProfitFirst300,
    chapterTimes, completedSeconds: chapterTimes.length === game.run('getWorld().chapters.length')
      ? chapterTimes[chapterTimes.length - 1].seconds : null,
    ...summary, cash: Math.round(game.run('G.S.money')), finalState, staffActivity, debugGrants: 0,
    stuckDetections: game.run('window.__debugGetSnapshot().stuckDetections'),
    stuckByTask: JSON.parse(game.run('JSON.stringify(window.__debugGetSnapshot().stuckByTask)')),
    stuckEvents: JSON.parse(game.run('JSON.stringify(window.__debugGetSnapshot().stuckEvents)')) };
}

function balanceReport({ seeds = [7, 42, 2026], seconds = 1800, worlds = [0,1,2,3,4,5], onScenario } = {}){
  if(!Number.isFinite(seconds) || seconds < 300 || seconds > 14400) throw new Error('seconds must be between 300 and 14400');
  const rows = [];
  for(const world of worlds) for(const seed of seeds){
    const row = runScenario(world, seed, seconds);
    rows.push(row);
    if(typeof onScenario === 'function') onScenario(row);
  }
  return { strategy: 'production-bot-v2; fresh branch; starter cash=1200; no prestige, no debug grants; real movement, purchases and simulation at dt=0.05; blocked-route skips and player stuck detections (not successful teleports); generated at runtime',
    definitions: { firstProfit: 'first positive cumulative operating result excluding event/task rewards and investments',
      at300: 'cumulative operating income minus operating costs at 300 game seconds; capex and cash flow separate',
      chapters: 'actual successful claims; null means not completed within limit' }, rows };
}

if(require.main === module){
  const secondsArg = process.argv.find(arg => arg.startsWith('--seconds='));
  const singleSeed = process.argv.find(arg => arg.startsWith('--seed='));
  const report = balanceReport({
    seconds: secondsArg ? Number(secondsArg.split('=')[1]) : 1800,
    worlds: process.argv.find(arg => arg.startsWith('--world=')) ? [Number(process.argv.find(arg => arg.startsWith('--world=')).split('=')[1])] : [0,1,2,3,4,5],
    seeds: singleSeed ? [Number(singleSeed.split('=')[1])] : [7, 42, 2026],
    onScenario: process.argv.includes('--progress') ? row => console.error(JSON.stringify(row)) : undefined
  });
  if(process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else{
    console.log(report.strategy);
    console.table(report.rows.map(row => ({
      world: row.worldId, seed: row.seed, firstProfitSeconds: row.firstProfitSeconds,
      profit300: row.at300.operatingProfit, cashFlow300: row.at300.cashFlow,
      chapters: row.chapterTimes.length, completedSeconds: row.completedSeconds ?? 'NOT COMPLETED'
    })));
    console.log(JSON.stringify(report, null, 2));
  }
  if(report.rows.some(row => row.firstProfitSeconds === null || row.at300?.operatingProfit < 0)) process.exitCode = 1;
}
module.exports = { balanceReport, runScenario };
