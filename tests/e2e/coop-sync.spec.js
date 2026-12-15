const { expect, test } = require("@playwright/test");

test("mock co-op syncs host purchases across isolated browser contexts", async ({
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
    const guestStartX = await host.evaluate(() => G.p[1].x);
    await client.evaluate(() => { jv = [1, 0]; });
    await expect.poll(() => host.evaluate(() => G.p[1].x)).toBeGreaterThan(guestStartX + 2);
    await client.evaluate(() => { jv = [0, 0]; });

    const hostStartX = await host.evaluate(() => G.p[0].x);
    await host.evaluate(() => { G.p[0].x += 40; });
    await expect.poll(() => client.evaluate(() => VM.p0 && VM.p0.x))
      .toBeGreaterThan(hostStartX + 20);

    expect(runtimeErrors).toEqual([]);
    // Chromium supports BroadcastChannel, so the mock transport must not
    // also flood the test server with redundant HTTP polling.
    expect(mockHttpRequests).toBe(0);
  } finally {
    await Promise.all([hostContext.close(), clientContext.close()]);
  }
});
