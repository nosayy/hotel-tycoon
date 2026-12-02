const { expect, test } = require("@playwright/test");

test("mock co-op syncs host purchases across isolated browser contexts", async ({
  browser,
}) => {
  const hostContext = await browser.newContext();
  const clientContext = await browser.newContext();
  const host = await hostContext.newPage();
  const client = await clientContext.newPage();
  const runtimeErrors = [];
  for (const page of [host, client]) {
    page.on("pageerror", (error) => runtimeErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") runtimeErrors.push(message.text());
    });
  }

  try {
    await host.goto("/?mocknet=1");
    await host.locator("#bh").click();
    await expect(host.locator("#bs")).toBeVisible();
    const match = (await host.locator("#msg").textContent()).match(/\b\d{4}\b/);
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
    expect(runtimeErrors).toEqual([]);
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});
