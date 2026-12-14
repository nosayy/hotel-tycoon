const { expect, test } = require("@playwright/test");

test("menu, language switching, changelog, and solo game startup work", async ({
  page,
}) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await expect(page.locator("#menu")).toBeVisible();
  await page.locator("#lang-toggle-btn").click();
  await expect(page.locator("#bn")).toHaveText("✨ New Game");

  await page.locator("#bcl").click();
  await expect(page.locator("#changelogModal")).toBeVisible();
  await expect(page.locator("#changelogList")).toContainText("Fixed events");
  await page.locator("#changelogClose").click();

  await page.locator("#bn").click();
  await expect(page.locator("#menu")).toBeHidden();
  await expect(page.locator("body")).toHaveClass(/game-active/);
  await expect(page.locator("#dailyChallengeBanner")).toBeVisible();
  await page.evaluate(() => {
    const challenge = getDailyChallenge();
    G.S.stats[challenge.stat] = challenge.baseline + challenge.target;
  });
  await expect(page.locator("#dailyChallengeBanner .daily-challenge-claim")).toBeVisible();
  await page.locator("#dailyChallengeBanner .daily-challenge-claim").click();
  await expect(page.locator("#dailyChallengeBanner .daily-challenge-claim")).toHaveCount(0);
  expect(await page.evaluate(() => getDailyChallenge().claimed)).toBe(true);
  await expect(page.locator("#dailyChallengeBanner")).toBeHidden();
  await page.locator("#reviewsBtn").click();
  await expect(page.locator("#reviewsModal")).toBeVisible();
  await expect(pageErrors).toEqual([]);
});

test("backup export and import restore saved progress", async ({ page }) => {
  await page.goto("/");
  await page.locator("#bn").click();
  await expect(page.locator("body")).toHaveClass(/game-active/);
  await page.evaluate(() => {
    G.S.money = 12345;
    save();
  });

  await page.locator("#menuBtn").click();
  await page.locator("#bbk").click();
  await expect(page.locator("#backupModal")).toBeVisible();
  await expect(page.locator("#autoBackupList .auto-backup-row")).toHaveCount(1);
  await page.locator("#bkExportBtn").click();
  const backupCode = await page.locator("#backupText").inputValue();
  expect(backupCode).not.toBe("");
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#autoBackupList .auto-backup-row button").click();
  await expect(page.locator("#bkStatus")).toContainText("Záloha obnovená.");
  expect(await page.evaluate(() => G.S.money)).toBe(1200);

  await page.evaluate(() => {
    G.S.money = 7;
    save();
  });
  await page.locator("#backupText").fill(backupCode);
  await page.locator("#bkImportBtn").click();
  await expect(page.locator("#bkStatus")).toContainText(
    "Hotel úspešne načítaný",
  );
  expect(await page.evaluate(() => G.S.money)).toBe(12345);
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem(saveSlotKey())).S.money,
    ),
  ).toBe(12345);
});

test("debug console localizes its dynamic status after switching language", async ({
  page,
}) => {
  await page.goto("/?debug=1&dbgopen=1");
  await expect(page.locator("#dbgPanel")).toBeVisible();

  await page.locator("#lang-toggle-btn").click();
  await expect(page.locator("#dbgTitle")).toHaveText("🤖 DEBUG & ECONOMY");
  await expect(page.locator("#dbgEcon")).toHaveText("$0/min | avg. $0/m");

  await page.locator("#lang-toggle-btn").click();
  await expect(page.locator("#dbgSpeedBtn")).toHaveText("⚡ 1×");
  await page.locator("#bn").click();
  await expect(page.locator("#dbgHotel")).toContainText(/Svět \d+/);
});

test("major management panels open and invalid backups are rejected", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#bn").click();

  const panels = [
    ["upHudBtn", "#upClose"],
    ["staffBtn", "#staffClose"],
    ["finBtn", "#finClose"],
    ["achBtn", "#achClose"],
    ["statsBtn", "#statsClose"],
    ["reviewsBtn", "#reviewsClose"],
    ["worldBtn", "#worldClose"],
    ["wardrobeBtn", "#wardrobeClose"],
    ["mute", "#audioClose"],
  ];
  for (const [buttonId, closeSelector] of panels) {
    await page.locator("#" + buttonId).click();
    await expect(page.locator(closeSelector)).toBeVisible();
    await page.locator(closeSelector).click();
  }

  await page.locator("#menuBtn").click();
  await page.locator("#bbk").click();
  await page.locator("#backupText").fill("not-a-valid-backup");
  await page.locator("#bkImportBtn").click();
  await expect(page.locator("#bkStatus")).toContainText(
    "Chybný alebo poškodený kód zálohy",
  );
});

test("mobile viewport keeps touch controls and management HUD usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#bn").click();
  await expect(page.locator("body")).toHaveClass(/game-active/);
  await expect(page.locator("#c")).toBeVisible();
  await expect(page.locator("#zoomInBtn")).toBeVisible();
  await expect(page.locator("#zoomOutBtn")).toBeVisible();
  await expect(page.locator("#staffBtn")).toBeHidden();
  await expect(page.locator("#mobileHudMenuBtn")).toBeVisible();
  await expect(page.locator("#actionStack")).toBeVisible();

  const canvas = await page.locator("#c").boundingBox();
  expect(canvas).not.toBeNull();
  await page.mouse.move(canvas.width / 2, canvas.height / 2);
  await page.mouse.down();
  await page.mouse.move(canvas.width / 2 + 35, canvas.height / 2 + 20);
  await page.mouse.up();

  await page.locator("#mobileHudMenuBtn").click();
  await expect(page.locator("#mobileHudMenu")).toBeVisible();
  await expect(page.locator(".mobile-hud-title")).toHaveText("Ponuka hotela");
  await expect(page.locator(".mobile-hud-section-title")).toHaveCount(4);
  await page.locator("[data-mobile-action='staffBtn']").click();
  await expect(page.locator("#mobileHudMenu")).toBeHidden();
  await expect(page.locator("#staffModal")).toBeVisible();
});

test("check-in minigame opens, shows choices, and closes after a choice", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#bn").click();
  await page.evaluate(() => {
    G.S.worlds[0].built = 8;
    G.rooms.forEach((room) => {
      room.st = 0;
    });
    spawnGuestAtEntrance(false, false, 0, true);
    const guest = G.gs[G.gs.length - 1];
    guest.mode = "q";
    guest.y = 900;
    G.q = [guest.id];
  });
  await page.evaluate(() => openCheckinMinigame());
  await expect(page.locator("#checkinModal")).toBeVisible();
  await expect(page.locator(".checkin-choice")).toHaveCount(4);
  await page.evaluate(() => {
    const challenge = getCheckinChallenge();
    const button = Array.from(
      document.querySelectorAll(".checkin-choice"),
    ).find((item) => item.textContent === `Izba ${challenge.room + 1}`);
    button.click();
  });
  await expect(page.locator("#checkinModal")).toBeHidden();
});

test("luggage minigame opens and assigns the sorted bag", async ({ page }) => {
  await page.goto("/");
  await page.locator("#bn").click();
  await page.evaluate(() => {
    G.S.worlds[0].built = 8;
    G.rooms.forEach((room) => {
      room.st = 0;
    });
    [0, 1, 2, 3].forEach((room) => {
      G.rooms[room].st = 1;
    });
    G.luggage = [{ id: 77, room: 3, reward: 90, ttl: 60 }];
  });
  await page.evaluate(() => openLuggageMinigame());
  await expect(page.locator("#luggageModal")).toBeVisible();
  await expect(page.locator("#luggageChoices .checkin-choice")).toHaveCount(4);
  await page.evaluate(() => {
    const challenge = getLuggageChallenge();
    const button = Array.from(
      document.querySelectorAll("#luggageChoices .checkin-choice"),
    ).find((item) => item.textContent === `Izba ${challenge.room + 1}`);
    button.click();
  });
  await expect(page.locator("#luggageModal")).toBeHidden();
  expect(
    await page.evaluate(() => ({
      bagRoom: G.p[0].bagRoom,
      luggageCount: G.luggage.length,
    })),
  ).toEqual({ bagRoom: 3, luggageCount: 0 });
});

test("evening rush banner shows countdown and three goals", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#bn").click();
  await page.evaluate(() => {
    G.S.worlds[0].built = 8;
    G.rush.active = true;
    G.rush.rem = 60;
    G.rush.goals = {
      guests: { base: G.S.stats.guests || 0, target: 4 },
      cleaned: { base: G.S.stats.cleaned || 0, target: 3 },
      bags: { base: G.S.stats.bags || 0, target: 2 },
    };
  });
  await expect(page.locator("#rushBanner")).toContainText("RUSH");
  await expect(page.locator("#rushBanner")).toContainText("4");
  await expect(page.locator("#rushBanner")).toContainText("3");
  await expect(page.locator("#rushBanner")).toContainText("2");
});
