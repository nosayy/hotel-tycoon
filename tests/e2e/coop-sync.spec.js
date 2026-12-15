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
