const { expect, test } = require("@playwright/test");

test.describe("turbo bot world integrity", () => {
  test.describe.configure({ mode: "parallel" });

  for (const worldId of [0, 1, 2, 3, 4, 5]) {
    test(`simulates world ${worldId} without integrity errors`, async ({
      page,
    }) => {
      // All 61 production simulation/render/integrity batches still run.
      // Leave enough headroom for software-rendered, memory-limited CI.
      test.setTimeout(180_000);
      const runtimeErrors = [];
      page.on("pageerror", (error) => runtimeErrors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") runtimeErrors.push(message.text());
      });
      await page.addInitScript(() => {
        // Advance the production bot and simulation explicitly below. Rendering
        // speed on the test machine must not decide whether 60 seconds pass.
        window.requestAnimationFrame = () => 1;
        Object.defineProperty(navigator, "vibrate", {
          configurable: true,
          value: () => true,
        });
      });

      await page.goto("/?bot=1&speed=32&turbo=1");
      await page.evaluate(() => window.__debugStep(0));
      await expect(page.locator("body")).toHaveClass(/game-active/);
      await page.evaluate((id) => {
        if (!WORLD_DEFS[id]) throw new Error(`Missing world definition: ${id}`);
        G.S.unlockedWorlds = WORLD_DEFS.map(() => 1);
        G.S.worldId = id;
        resetWorldEntities(id);
        clearVisualCache();
        G.S.money = 1_000_000_000;
      }, worldId);

      let simulatedSeconds = 0;
      for (let batch = 0; batch < 61; batch++) {
        expect(runtimeErrors, `runtime errors in world ${worldId}`).toEqual([]);
        simulatedSeconds = await page.evaluate(() => {
          if (!G || !G.S) throw new Error("Game state was not initialized");
          for (let step = 0; step < 20; step++) {
            window.__debugStep(0.05);
            sim(0.05);
          }
          draw(0.05);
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
          const debugErrors = window.__debugGetSnapshot().errors;
          if (debugErrors.length) throw new Error(JSON.stringify(debugErrors));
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