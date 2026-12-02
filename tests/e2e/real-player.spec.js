const { expect, test } = require("@playwright/test");

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

test("manual construction and management panels fit a mobile viewport", async ({
  page,
}) => {
  const runtimeErrors = [];
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") runtimeErrors.push(message.text());
  });

  await page.goto("/");
  await page.locator("#bn").click();
  await expect(page.locator("body")).toHaveClass(/game-active/);
  await page.evaluate(() => {
    G.S.money = 10000;
    const [x, y] = buildSpot();
    G.p[0].x = x;
    G.p[0].y = y;
    camX = x;
    camY = y;
  });

  await page.locator("#mobileHudMenuBtn").click();
  await page.locator('[data-mobile-action="upHudBtn"]').click();
  await expect(page.locator("#up")).toBeVisible();
  await page.locator("#uspd").click();
  await expect.poll(() => page.evaluate(() => G.S.up.spd)).toBe(1);
  await page.locator("#upClose").click();

  const canvas = page.locator("#c");
  const canvasBox = await canvas.boundingBox();
  expect(canvasBox).not.toBeNull();
  await page.touchscreen.tap(
    canvasBox.x + canvasBox.width / 2,
    canvasBox.y + canvasBox.height / 2,
  );
  await expect.poll(() => page.evaluate(() => G.S.worlds[0].built)).toBe(1);

  const assertModalFits = async (selector) => {
    const box = await page.locator(selector).boundingBox();
    expect(box, `${selector} should have a layout box`).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
  };

  await page.locator("#mobileHudMenuBtn").click();
  await page.locator('[data-mobile-action="staffBtn"]').click();
  await expect(page.locator("#staffModal")).toBeVisible();
  await assertModalFits("#staffModal .modal-box");
  await page.locator("#staffControls .seg-btn").nth(2).click();
  await expect
    .poll(() => page.evaluate(() => G.S.staffCfg.shift))
    .toBe("intense");
  await page.locator("#staffClose").click();

  await page.locator("#mobileHudMenuBtn").click();
  await page.locator('[data-mobile-action="finBtn"]').click();
  await expect(page.locator("#financeModal")).toBeVisible();
  await assertModalFits("#financeModal .modal-box");
  await page.locator("#finTabPrice").click();
  await expect(page.locator("#financeBody")).toContainText("Wellness");
  expect(runtimeErrors).toEqual([]);
});
