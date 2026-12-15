const { expect, test } = require("@playwright/test");

test("mock co-op syncs purchases and player movement across isolated browser contexts", async ({
  browser,
}) => {
  const hostContext = await browser.newContext();
  const clientContext = await browser.newContext();
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();
  const runtimeErrors = [];
  let mockHttpRequests = 0;
  for (const page of [host, client]) {
    page.on("request", (request) => {
      if (request.url().includes("/__mocknet/")) mockHttpRequests += 1;
    });
    page.on("pageerror", (error) => runtimeErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") runtimeErrors.push(message.text());
    });
  }

  try {
    await host.goto("/?mocknet=1");
    await host.locator("#bh").click();
    await expect(host.locator("#bs")).toBeVisible();
    const match = (await host.locator("#msg").textContent()).match(/\b\d{8}\b/);
    expect(match).not.toBeNull();
    const roomCode = match[0];
    await host.locator("#bs").click();
    await expect(host.locator("#menu")).toBeHidden();
    await host.evaluate(() => {
      G.S.money = 5000;
    });

    await client.goto("/?mocknet=1");
    await client.locator("#code").fill(roomCode);
    await client.locator("#bj").click();
    await expect(client.locator("#st")).toContainText("Co-op", {
      timeout: 5000,
    });

    await host.locator("#upHudBtn").click();
    await host.locator("#uspd").click();
    await expect
      .poll(() =>
        client.evaluate(() => ({
          speed: G.S.up.spd,
          money: G.S.money,
        })),
      )
      .toEqual({ speed: 1, money: 4840 });

    // A guest-originated purchase must be applied by the host and then
    // replicated back to the guest as authoritative shared state.
    await client.evaluate(() => buy("cap"));
    await expect.poll(() => host.evaluate(() => G.S.up.cap)).toBe(1);
    await expect.poll(() => client.evaluate(() => G.S.up.cap)).toBe(1);

    const guestStartX = await host.evaluate(() => G.p[1].x);
    await client.evaluate(() => { jv = [1, 0]; });
    await expect.poll(() => host.evaluate(() => G.p[1].x)).toBeGreaterThan(guestStartX + 2);
    await client.evaluate(() => { jv = [0, 0]; });
    await expect.poll(() => host.evaluate(() => G.p[1].j)).toEqual([0, 0]);

    await client.evaluate(() => { window.__mocknetDrop = true; jv = [1, 0]; });
    await new Promise(resolve => setTimeout(resolve, 500));
    // The host must keep the last acknowledged input while guest packets are
    // dropped; player coordinates may still drift due to movement inertia.
    await expect.poll(() => host.evaluate(() => G.p[1].j)).toEqual([0, 0]);
    await client.evaluate(() => { window.__mocknetDrop = false; jv = [1, 0]; });
    await expect.poll(() => host.evaluate(() => G.p[1].j))
      .toEqual([1, 0]);
    await client.evaluate(() => { jv = [0, 0]; });
    await expect.poll(() => host.evaluate(() => G.p[1].j)).toEqual([0, 0]);

    const hostStartX = await host.evaluate(() => G.p[0].x);
    await host.evaluate(() => { G.p[0].x += 40; });
    await expect.poll(() => client.evaluate(() => VM.p0 && VM.p0.x))
      .toBeGreaterThan(hostStartX + 20);

    expect(runtimeErrors).toEqual([]);
    // The test clients use isolated browser contexts, so their mock transport
    // must communicate through the HTTP relay rather than BroadcastChannel.
    expect(mockHttpRequests).toBeGreaterThan(0);
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});

test("co-op routes reception check-in and luggage prompts to the guest and applies answers on the host", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const clientContext = await browser.newContext();
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();
  const runtimeErrors = [];
  for (const page of [host, client]) {
    page.on("pageerror", error => runtimeErrors.push(error.message));
  }

  try {
    await host.goto("/?mocknet=1");
    await host.locator("#bh").click();
    await expect(host.locator("#bs")).toBeVisible();
    const roomCode = (await host.locator("#msg").textContent()).match(/\b\d{8}\b/)?.[0];
    expect(roomCode).toBeTruthy();
    await host.locator("#bs").click();
    await expect(host.locator("#menu")).toBeHidden();

    await client.goto("/?mocknet=1");
    await client.locator("#code").fill(roomCode);
    await client.locator("#bj").click();
    await expect(client.locator("#st")).toContainText("Co-op", { timeout: 5000 });

    await host.evaluate(() => {
      G.S.worlds[0].built = 8;
      G.rooms.forEach(room => { room.st = 0; });
      spawnGuestAtEntrance(false, false, 0, true);
      const guest = G.gs[G.gs.length - 1];
      guest.mode = "q";
      guest.y = 900;
      G.q = [guest.id];
    });
    await expect.poll(() => client.evaluate(() => !!getCheckinChallenge()), { timeout: 8000 }).toBe(true);
    await host.evaluate(() => {
      if (!requestReceptionPrompt(1, "checkin")) throw new Error("Check-in prompt was not sent");
    });
    await expect(client.locator("#checkinModal")).toBeVisible();
    await client.evaluate(() => {
      const challenge = getCheckinChallenge();
      const choice = Array.from(document.querySelectorAll("#checkinChoices .checkin-choice"))
        .find(button => button.textContent === `Izba ${challenge.room + 1}`);
      if (!choice) throw new Error("Correct check-in room was not offered");
      choice.click();
    });
    await expect(client.locator("#checkinModal")).toBeHidden();
    await expect.poll(() => host.evaluate(() => G.S.stats.checkinWins || 0)).toBe(1);

    await host.evaluate(() => {
      const occupiedRoom = G.gs.find(guest => Number.isInteger(guest.room))?.room ?? 0;
      G.luggage = [{ id: 8801, room: occupiedRoom, reward: 90, ttl: 60 }];
    });
    await expect.poll(() => client.evaluate(() => !!getLuggageChallenge()), { timeout: 8000 }).toBe(true);
    const luggageRoom = await client.evaluate(() => getLuggageChallenge().room);
    await host.evaluate(() => {
      if (!requestReceptionPrompt(1, "luggage")) throw new Error("Luggage prompt was not sent");
    });
    await expect(client.locator("#luggageModal")).toBeVisible();
    await client.evaluate(() => {
      const challenge = getLuggageChallenge();
      const choice = Array.from(document.querySelectorAll("#luggageChoices .checkin-choice"))
        .find(button => button.textContent === `Izba ${challenge.room + 1}`);
      if (!choice) throw new Error("Correct luggage room was not offered");
      choice.click();
    });
    await expect(client.locator("#luggageModal")).toBeHidden();
    await expect.poll(() => host.evaluate(() => ({
      wins: G.S.stats.luggageWins || 0,
      remaining: G.luggage.length,
      bagRoom: G.p[1].bagRoom
    }))).toEqual({ wins: 1, remaining: 0, bagRoom: luggageRoom });

    expect(runtimeErrors).toEqual([]);
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});

test("co-op guest UI controls update shared pricing, staff settings, role and HQ branch resources", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const clientContext = await browser.newContext();
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();

  try {
    await host.goto("/?mocknet=1");
    await host.locator("#bh").click();
    await expect(host.locator("#bs")).toBeVisible();
    const roomCode = (await host.locator("#msg").textContent()).match(/\b\d{8}\b/)?.[0];
    expect(roomCode).toBeTruthy();
    await host.locator("#bs").click();
    await expect(host.locator("#menu")).toBeHidden();

    await client.goto("/?mocknet=1");
    await client.locator("#code").fill(roomCode);
    await client.locator("#bj").click();
    await expect(client.locator("#st")).toContainText("Co-op", { timeout: 5000 });

    await host.evaluate(() => {
      G.S.unlockedWorlds[0] = 1;
      G.S.unlockedWorlds[1] = 1;
      G.S.unlockedWorlds[2] = 1;
      G.S.hq.coopBranches = [0, 0];
      G.S.money = 100000;
      G.S.hq.expo.active = true;
      G.S.hq.expo.activeFor = 90;
      getWorldState(1).resource = 25;
      getWorldState(2).resource = 31;
      G.S.staff.mai = 1;
      G.S.staffCfg = makeDefaultStaffCfg();
      G.S.prices = makeDefaultPrices();
      G.S.achievements.unlocked.first_10k = true;
    });
    await expect.poll(() => client.evaluate(() => G.S.unlockedWorlds[1])).toBe(1);
    await expect.poll(() => client.evaluate(() => G.S.staff.mai)).toBe(1);

    await client.locator("#hqBtn").click();
    const branchSelectors = client.locator("#hqPanel .hq-coop-row select");
    await expect(branchSelectors).toHaveCount(2);
    await expect(branchSelectors.nth(0)).toBeDisabled();
    await expect(branchSelectors.nth(1)).toBeEnabled();
    const firstBranchCard = client.locator("#hqPanel .hq-branch-card").first();
    const hireManagerButton = firstBranchCard.getByRole("button", { name: /Prijať manažéra/ });
    await expect(hireManagerButton).toBeVisible({ timeout: 5000 });
    await hireManagerButton.click({ timeout: 5000 });
    await expect.poll(() => host.evaluate(() => G.S.worlds[0].manager)).toBe(true);
    const expoSection = client.locator("#hqPanel .hq-section").filter({ hasText: "Hotelová výstava" });
    const nominateButton = expoSection.getByRole("button", { name: "Nominovať pobočku" });
    await expect(nominateButton).toBeVisible({ timeout: 5000 });
    await nominateButton.click({ timeout: 5000 });
    await expect.poll(() => host.evaluate(() => G.S.hq.expo.nominee)).toEqual({ worldId: 0, discipline: "luxury" });
    await client.locator("#hqClose").click();

    // Exercise the real guest-facing controls, not only their helper functions.
    await client.locator("#staffBtn").click();
    await client.locator("#staffControls .seg-row").first()
      .getByRole("button", { name: /Intenzívna/ }).click();
    await client.locator("#staffControls .item-act").click();
    await client.locator("#staffList .fin-card .seg-row").first()
      .getByRole("button", { name: /Izby/ }).click();
    await client.locator("#staffClose").click();

    await client.locator("#finBtn").click();
    await client.locator("#finTabPrice").click();
    await client.locator("#financeBody .fin-card").first()
      .getByRole("button", { name: "Luxusná" }).click();
    await client.locator("#finClose").click();

    await expect(client.locator("#coopRoleBtn")).toBeVisible();
    await client.locator("#coopRoleBtn").click();

    await client.locator("#achBtn").click();
    await client.locator("#achBody").getByRole("button", { name: /Prevziať/ }).click();
    await client.locator("#achClose").click();

    await client.locator("#hqBtn").click();
    await client.locator("#hqPanel .hq-coop-row select").nth(1).selectOption("1");
    await expect.poll(() => host.evaluate(() => G.S.hq.coopBranches[1])).toBe(1);
    await expect.poll(() => client.evaluate(() => G.S.hq.coopBranches[1])).toBe(1);

    const assignedBranchCard = client.locator("#hqPanel .hq-branch-card").nth(1);
    await expect(assignedBranchCard.getByRole("button", { name: "Prepnúť na pobočku" })).toHaveCount(0);

    await client.locator("#hqPanel .hq-transfer-row input").fill("3");
    await client.locator("#hqPanel .hq-transfer-row").getByRole("button", { name: "Presunúť zásobu" }).click();
    await expect.poll(() => host.evaluate(() => ({
      price: G.S.prices.roomStd,
      shift: G.S.staffCfg.shift,
      zone: G.S.staffCfg.zones.mai_0,
      autoBreak: G.S.staffCfg.autoBreak,
      role: G.S.coopRoles[1],
      branch: G.S.hq.coopBranches[1],
      achievementClaimed: !!G.S.achievements.claimed.first_10k,
      source: Math.floor(G.S.worlds[1].resource),
      imported: G.S.worlds[0].imports[WORLD_DEFS[1].resource.id] || 0
    }))).toEqual({
      price: "lux",
      shift: "intense",
      zone: "rooms",
      autoBreak: false,
      role: "front",
      branch: 1,
      achievementClaimed: true,
      source: 22,
      imported: 3
    });

    await expect.poll(() => client.evaluate(() => ({
      price: G.S.prices.roomStd,
      shift: G.S.staffCfg.shift,
      zone: G.S.staffCfg.zones.mai_0,
      role: G.S.coopRoles[1],
      branch: G.S.hq.coopBranches[1],
      imported: G.S.worlds[0].imports[WORLD_DEFS[1].resource.id] || 0
    }))).toEqual({
      price: "lux",
      shift: "intense",
      zone: "rooms",
      role: "front",
      branch: 1,
      imported: 3
    });
    const synergyRow = client.locator("#hqPanel .hq-example-row").filter({ hasText: "Mestské kontakty" });
    await synergyRow.getByRole("button", { name: "Prepojiť" }).click();
    await expect.poll(() => host.evaluate(() => G.S.hq.links.some(link =>
      link.source === 0 && link.target === 1 && link.type === "contacts-manager"
    ))).toBe(true);
    await expect(synergyRow.getByRole("button", { name: "Odpojiť" })).toBeVisible();
    await client.locator("#hqClose").click();

    // Host transfers must also use the host's assigned branch, not merely the currently displayed world.
    await host.locator("#hqBtn").click();
    const hostBranchSelectors = host.locator("#hqPanel .hq-coop-row select");
    await hostBranchSelectors.nth(0).selectOption("2");
    await expect.poll(() => host.evaluate(() => G.S.hq.coopBranches[0])).toBe(2);
    await expect(host.locator("#hqPanel .hq-transfer-row span")).toContainText("31");
    await host.locator("#hqPanel .hq-transfer-row input").fill("4");
    await host.locator("#hqPanel .hq-transfer-row").getByRole("button", { name: "Presunúť zásobu" }).click();
    await expect.poll(() => host.evaluate(() => ({
      source: Math.floor(G.S.worlds[2].resource),
      imported: G.S.worlds[0].imports[WORLD_DEFS[2].resource.id] || 0
    }))).toEqual({ source: 27, imported: 4 });
    await host.locator("#hqClose").click();

    // Exercise the acquisition control once every world and its required resources are available.
    await host.evaluate(() => {
      G.S.unlockedWorlds = [1, 1, 1, 1, 1, 1];
      G.S.money = 100000;
      getWorldState(0).resource = 50;
      getWorldState(2).resource = 50;
      getWorldState(4).resource = 50;
    });
    await expect.poll(() => client.evaluate(() => G.S.unlockedWorlds.filter(Boolean).length)).toBe(6);
    await client.locator("#hqBtn").click();
    const rivalSection = client.locator("#hqPanel .hq-section").filter({ hasText: "Hotelová sieť" });
    const acquireButton = rivalSection.getByRole("button", { name: "Získať" }).first();
    await expect(rivalSection).toBeVisible({ timeout: 5000 });
    await expect(acquireButton).toBeVisible({ timeout: 5000 });
    await acquireButton.click({ timeout: 5000 });
    await expect.poll(() => host.evaluate(() => G.S.hq.rivals[0].owned)).toBe(true);
    await expect(client.locator("#hqPanel .hq-rival-row").first()).toContainText("Získaný");
    await client.locator("#hqClose").click();
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});

test("co-op guest HUD actions sync teleport, ping, emote, sprint and inventory to host", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const clientContext = await browser.newContext();
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();

  try {
    await host.goto("/?mocknet=1");
    await host.locator("#bh").click();
    await expect(host.locator("#bs")).toBeVisible();
    const roomCode = (await host.locator("#msg").textContent()).match(/\b\d{8}\b/)?.[0];
    expect(roomCode).toBeTruthy();
    await host.locator("#bs").click();
    await expect(host.locator("#menu")).toBeHidden();

    await client.goto("/?mocknet=1");
    await client.locator("#code").fill(roomCode);
    await client.locator("#bj").click();
    await expect(client.locator("#st")).toContainText("Co-op", { timeout: 5000 });

    await host.evaluate(() => {
      G.p[1].x = 780;
      G.p[1].y = 1120;
      G.p[1].st = 1;
    });
    await expect.poll(() => client.evaluate(() => G.p[1].st)).toBe(1);
    await expect(client.locator("#clearInvBtn")).toBeVisible();

    await client.locator("#homeBtn").click();
    await expect.poll(() => host.evaluate(() => [G.p[1].x, G.p[1].y])).toEqual([580, 965]);

    await client.locator("#tpBtn").click();
    await expect.poll(() => host.evaluate(() => Math.hypot(G.p[1].x - G.p[0].x, G.p[1].y - G.p[0].y)))
      .toBeLessThan(80);

    await client.locator("#pingBtn").click();
    await expect.poll(() => host.evaluate(() => mapPins.filter(pin => pin.pid === 1).length)).toBeGreaterThan(0);

    await client.locator("#emoteBtn").click();
    const emote = client.locator("#emoteBar button").first();
    await expect(emote).toBeVisible();
    const emoteText = await emote.textContent();
    await emote.click();
    await expect.poll(() => host.evaluate(text => chatBubbles.some(bubble => bubble.pid === 1 && bubble.text === text), emoteText))
      .toBe(true);

    await client.locator("#sprintBtn").click();
    await expect.poll(() => host.evaluate(() => G.p[1].sprint)).toBeGreaterThan(0);

    await client.locator("#clearInvBtn").click();
    await expect.poll(() => host.evaluate(() => G.p[1].st)).toBe(0);
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});

test("co-op guest can hire staff and upgrade AI through the management UI", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const clientContext = await browser.newContext();
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();

  try {
    await host.goto("/?mocknet=1");
    await host.locator("#bh").click();
    await expect(host.locator("#bs")).toBeVisible();
    const roomCode = (await host.locator("#msg").textContent()).match(/\b\d{8}\b/)?.[0];
    expect(roomCode).toBeTruthy();
    await host.locator("#bs").click();
    await expect(host.locator("#menu")).toBeHidden();

    await client.goto("/?mocknet=1");
    await client.locator("#code").fill(roomCode);
    await client.locator("#bj").click();
    await expect(client.locator("#st")).toContainText("Co-op", { timeout: 5000 });

    await host.evaluate(() => {
      G.S.money = 100000;
      G.S.staff.mai = 0;
      G.S.bu = makeDefaultBu();
    });
    await expect.poll(() => client.evaluate(() => G.S.money)).toBe(100000);

    await client.locator("#upHudBtn").click();
    await client.locator("#tabHire").click();
    await expect(client.locator("#hmai")).toBeEnabled();
    await client.locator("#hmai").click();
    await expect.poll(() => host.evaluate(() => G.S.staff.mai)).toBe(1);
    await expect.poll(() => client.evaluate(() => G.S.staff.mai)).toBe(1);

    await client.locator("#tabBots").click();
    await expect(client.locator("#bmai_wrk")).toBeVisible();
    await client.locator("#bmai_wrk").click();
    await expect.poll(() => host.evaluate(() => G.S.bu.mai.wrk)).toBe(1);
    await expect.poll(() => client.evaluate(() => G.S.bu.mai.wrk)).toBe(1);
    await client.locator("#upClose").click();
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});

test("co-op guest can equip outfits and themes and claim daily and chapter rewards", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const clientContext = await browser.newContext();
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();

  try {
    await host.goto("/?mocknet=1");
    await host.locator("#bh").click();
    await expect(host.locator("#bs")).toBeVisible();
    const roomCode = (await host.locator("#msg").textContent()).match(/\b\d{8}\b/)?.[0];
    expect(roomCode).toBeTruthy();
    await host.locator("#bs").click();
    await expect(host.locator("#menu")).toBeHidden();

    await client.goto("/?mocknet=1");
    await client.locator("#code").fill(roomCode);
    await client.locator("#bj").click();
    await expect(client.locator("#st")).toContainText("Co-op", { timeout: 5000 });

    await host.evaluate(() => {
      G.S.ownedOutfits = ['manager', 'chef'];
      G.S.achievements.claimed.perfect_hotel = true;
      G.S.outfit[1] = 'manager';
      const challenge = getDailyChallenge();
      G.S.stats[challenge.stat] = Math.max(Number(G.S.stats[challenge.stat]) || 0, Number(challenge.baseline) || 0) + challenge.target;
      G.S.stats.guests = Math.max(G.S.stats.guests || 0, 8);
      getDailyChallenge();
      getWorldState(0).built = 4;
      upUI();
    });

    await expect.poll(() => client.evaluate(() => G.S.ownedOutfits.includes('chef'))).toBe(true);
    await client.locator("#wardrobeBtn").click();
    const chefRow = client.locator("#wardrobeList .item-row").filter({ hasText: "Šéfkuchár" });
    const equipChef = chefRow.getByRole("button", { name: "Obliecť" });
    await expect(equipChef).toBeVisible({ timeout: 5000 });
    await equipChef.click({ timeout: 5000 });
    await expect.poll(() => host.evaluate(() => G.S.outfit[1])).toBe("chef");
    await client.locator("#wardrobeClose").click();

    await client.locator("#achBtn").click();
    await client.locator("#achTabTheme").click();
    const goldThemeRow = client.locator("#achBody .item-row").filter({ hasText: "Kráľovské zlato" });
    const equipGold = goldThemeRow.getByRole("button", { name: "Nastaviť" });
    await expect(equipGold).toBeVisible({ timeout: 5000 });
    await equipGold.click({ timeout: 5000 });
    await expect.poll(() => host.evaluate(() => G.S.theme)).toBe("gold");
    await client.locator("#achClose").click();

    const dailyClaim = client.locator("#dailyChallengeBanner .daily-challenge-claim");
    await expect(dailyClaim).toBeVisible({ timeout: 10000 });
    await dailyClaim.click({ timeout: 5000 });
    await expect.poll(() => host.evaluate(() => G.S.dailyChallenge.claimed)).toBe(true);

    const chapterClaim = client.locator("#chapterBanner .daily-challenge-claim");
    await expect(chapterClaim).toBeVisible({ timeout: 10000 });
    await chapterClaim.click({ timeout: 5000 });
    await expect.poll(() => host.evaluate(() => getWorldState(0).chapterClaimed.city_1)).toBe(true);

    // Prestige skill purchases are shared actions and must be applied by the host.
    await host.evaluate(() => {
      G.S.pr.pts = 5;
      G.S.pr.skills = {};
    });
    await expect.poll(() => client.evaluate(() => G.S.pr.pts)).toBe(5);
    await client.locator("#worldBtn").click();
    await client.locator("#worldList").getByRole("button", { name: /Strom schopností/ }).click();
    await expect(client.locator("#prestigeModal")).toBeVisible();
    const firstSkill = client.locator("#prestigeList .item-row").first();
    await firstSkill.getByRole("button", { name: "1 b." }).click();
    await expect.poll(() => host.evaluate(() => G.S.pr.skills.eco_profit)).toBe(1);
    await expect.poll(() => host.evaluate(() => G.S.pr.pts)).toBe(4);
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});

