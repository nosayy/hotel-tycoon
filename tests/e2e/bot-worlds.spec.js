const { expect, test } = require("@playwright/test");

test.describe("turbo bot world integrity", () => {
  test.describe.configure({ mode: "parallel" });

  for (const worldId of [0, 1, 2, 3, 4, 5]) {
    test(`simulates world ${worldId} without integrity errors`, async ({
      page,
    }) => {
      test.setTimeout(30_000);
      const runtimeErrors = [];
      page.on("pageerror", (error) => runtimeErrors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") runtimeErrors.push(message.text());
      });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "vibrate", {
          configurable: true,
          value: () => true,
        });
      });

      await page.goto("/?bot=1&speed=32&turbo=1");
      await expect(page.locator("body")).toHaveClass(/game-active/);
      await page.evaluate((id) => {
        if (!WORLD_DEFS[id]) throw new Error(`Missing world definition: ${id}`);
        G.S.unlockedWorlds = WORLD_DEFS.map(() => 1);
        G.S.worldId = id;
        G.S.money = 1_000_000_000;
      }, worldId);

      const deadline = Date.now() + 25_000;
      let simulatedSeconds = 0;
      while (simulatedSeconds < 60 && Date.now() < deadline) {
        await page.waitForTimeout(100);
        expect(runtimeErrors, `runtime errors in world ${worldId}`).toEqual([]);
        simulatedSeconds = await page.evaluate(() => {
          if (!G || !G.S) throw new Error("Game state was not initialized");
          const seen = new WeakSet();
          const findNaN = (value, path) => {
            if (typeof value === "number" && Number.isNaN(value)) return path;
            if (!value || typeof value !== "object" || seen.has(value))
              return "";
            seen.add(value);
            for (const [key, child] of Object.entries(value)) {
              const found = findNaN(child, `${path}.${key}`);
              if (found) return found;
            }
            return "";
          };
          const invalidValue = findNaN(G, "G");
          if (invalidValue) throw new Error(`NaN state at ${invalidValue}`);
          const fixes = verifyStateIntegrity(G);
          if (fixes !== 0)
            throw new Error(`State integrity required ${fixes} fixes`);
          return window.__debugGetSnapshot().simSec;
        });
      }

      expect(
        simulatedSeconds,
        `world ${worldId} simulation duration`,
      ).toBeGreaterThanOrEqual(60);
      expect(runtimeErrors).toEqual([]);
    });
  }
});
