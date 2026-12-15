const assert = require('node:assert/strict');
const test = require('node:test');
const { runScenario, balanceReport } = require('../scripts/balance-report.cjs');

test('balance report validates its horizon instead of inventing unavailable 5-minute data', () => {
  assert.throws(()=>balanceReport({seconds:10}), /seconds/);
  assert.throws(()=>balanceReport({seconds:NaN}), /seconds/);
});

test('balance report: all six fresh worlds reach positive operating profit by 300 seconds', {timeout:120000}, () => {
  for(let worldId=0;worldId<6;worldId++){
    const row = runScenario(worldId, 42, 300);
    assert.equal(row.initialCash, 1200);
    assert.equal(row.debugGrants, 0);
    assert.ok(row.firstProfitSeconds > 0 && row.firstProfitSeconds <= 300);
    assert.ok(Number.isFinite(row.minOperatingProfitFirst300), `world ${worldId}: early operating result must be measured`);
    assert.ok(row.at300.operatingProfit > 0, `world ${worldId}: operating result at 300 seconds`);
    // Desk, room and tip-jar cash are earned assets not yet transferred to the wallet.
    const heldCash = row.at300.deskCash + row.at300.roomCash + row.at300.tipsJarCash;
    const cashAccountingDelta = row.initialCash + row.at300.cashFlow - row.at300.cash - heldCash;
    // The billing system intentionally preserves a 20-cash emergency reserve.
    assert.ok(cashAccountingDelta >= -20 && cashAccountingDelta <= 1, `world ${worldId}: cash accounting outside held cash and the documented reserve ${JSON.stringify({ cashAccountingDelta, heldCash, initialCash: row.initialCash, at300: row.at300 })}`);
    assert.ok(row.completedSeconds === null || row.completedSeconds <= 300);
  }
});

test('balance report continues after the final chapter to complete its requested horizon', {timeout:120000}, () => {
  const row = runScenario(1, 42, 1800);
  assert.equal(row.seconds, 1800);
  const journey = row.finalState.guestJourney;
  assert.ok(journey.stays > 0, "completed guest journeys must be measured");
  assert.equal(Object.values(journey.activityCounts).reduce((sum, count) => sum + count, 0), journey.stays);
  assert.ok(journey.averageActivitiesPerStay >= 0 && journey.averageActivitiesPerStay <= 3);
  assert.ok(journey.multiActivityRatePct >= 0 && journey.multiActivityRatePct <= 100);
  assert.ok(journey.activityCompletionPct >= 0 && journey.activityCompletionPct <= 100);
  assert.ok(journey.averageStaySeconds > 0, "guest stay duration must be measured");
  assert.equal(Object.values(journey.departureReasons).reduce((sum, count) => sum + count, 0), journey.stays);
  const reception = row.finalState.receptionTimeouts;
  assert.equal(reception.timeouts || 0, journey.departureReasons['dlhé čakanie na recepcii'] || 0);
  assert.equal((reception.withFreeRoom || 0) + (reception.withoutFreeRoom || 0), reception.timeouts || 0);
  assert.ok(reception.averageQueueLength >= 0);
  assert.ok(reception.averageFreeBeds >= 0);
  assert.ok(reception.averageTotalBeds >= reception.averageFreeBeds);
  assert.ok(row.completedSeconds > 0 && row.completedSeconds < 1800,
    JSON.stringify({ completedSeconds: row.completedSeconds, chapterTimes: row.chapterTimes,
      chapter: row.finalState.chapter, progress: row.finalState.progress, built: row.finalState.built,
      activeGuests: row.finalState.activeGuests }));
});

test('balance report is reproducible for the same seed and reports unfinished chapters as null', {timeout:120000}, () => {
  const first = runScenario(0, 7, 300);
  const repeat = runScenario(0, 7, 300);
  assert.deepEqual(first, repeat);
  assert.equal(first.completedSeconds, null);
});
