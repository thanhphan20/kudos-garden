import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "no-preference" });

for (const canvasAvailable of [true, false]) {
  test(`welcome finishes before 3D starts (2D canvas ${canvasAvailable ? "available" : "unavailable"})`, async ({ page, context }) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

    // Deliver the complete document at once so fast garden data races the intro.
    // Streaming from a slow database otherwise hides the startup collision.
    await page.route("/", async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: await response.body() });
    });
    await page.addInitScript(({ canvasAvailable }) => {
      // A flag left by the old release must not suppress a new session's welcome.
      localStorage.setItem("kudos-garden:welcome-seen", "1");
      const probe = { starts: [] as boolean[], paints: [] as number[] };
      Object.assign(window, { welcomeProbe: probe });
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
        if (kind === "webgl2") {
          probe.starts.push(!!document.querySelector('[aria-label="Welcome to Kudos Garden"]'));
          // Exercise startup without spending the test compiling the whole scene.
          return null;
        }
        if (!canvasAvailable && kind === "2d") return null;
        return Reflect.apply(getContext, this, [kind, ...args]);
      } as typeof getContext;
      const clearRect = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        if (this.canvas.dataset.front === "true") probe.paints.push(performance.now());
        return clearRect.apply(this, args);
      };
    }, { canvasAvailable });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const probe = () => page.evaluate(() => (window as unknown as {
      welcomeProbe: { starts: boolean[]; paints: number[] };
    }).welcomeProbe);
    await expect.poll(async () => (await probe()).starts.length).toBeGreaterThan(0);
    const result = await probe();
    expect(result.starts.every(welcomeShowing => !welcomeShowing)).toBe(true);
    await expect(page.getByRole("region", { name: "Welcome to Kudos Garden" })).toHaveCount(0);
    if (canvasAvailable) {
      expect(result.paints.length).toBeGreaterThan(5);
      expect(result.paints.at(-1)! - result.paints[0]!).toBeGreaterThan(1000);
    }
    await expect(page.locator("[inert]")).toHaveCount(0);
  });
}

test("welcome appears once per tab session and returns in a new tab", async ({ page, context }) => {
  await context.route("**/*.woff2", route => route.abort());
  // Avoid constructing the real scene in this navigation regression test.
  await context.addInitScript(() => {
    localStorage.setItem("kudos-garden:welcome-seen", "1");
    Object.assign(window, { welcomeAppeared: false, startupAttempted: false });
    new MutationObserver(() => {
      if (document.querySelector('[aria-label="Welcome to Kudos Garden"]')) {
        Object.assign(window, { welcomeAppeared: true });
      }
    }).observe(document, { childList: true, subtree: true });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      if (kind === "webgl2") {
        Object.assign(window, { startupAttempted: true });
        return null;
      }
      return Reflect.apply(original, this, [kind, ...args]);
    } as typeof original;
  });
  await page.goto("/");
  const appeared = () => page.evaluate(() => (window as unknown as { welcomeAppeared: boolean }).welcomeAppeared);
  await expect.poll(appeared).toBe(true);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("kudos-garden:welcome-seen"))).toBe("1");
  await expect(page.getByRole("region", { name: "Welcome to Kudos Garden" })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("button", { name: "Thank someone" })).toBeVisible();
  // Wait for the startup decision to finish before checking that it skipped.
  await expect.poll(() => page.evaluate(() => (window as unknown as { startupAttempted: boolean }).startupAttempted)).toBe(true);
  expect(await appeared()).toBe(false);
  await expect(page.getByRole("region", { name: "Welcome to Kudos Garden" })).toHaveCount(0);
  await expect(page.locator("[inert]")).toHaveCount(0);

  await page.close();
  const nextTab = await context.newPage();
  await nextTab.goto("/");
  await expect.poll(() => nextTab.evaluate(() => (window as unknown as { welcomeAppeared: boolean }).welcomeAppeared)).toBe(true);
  await nextTab.close();
});
