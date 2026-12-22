// Start pnpm dev, then run node scripts/garden3d-benchmark.mjs with Chrome installed.
// Set GARDEN_BENCH_URL for a different server. Pass --check to enforce the 8-team budget.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const baseURL = process.env.GARDEN_BENCH_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: "chrome",
  args: process.platform === "win32" ? ["--use-angle=d3d11"] : [],
});

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
  });
  await page.addInitScript(() => localStorage.setItem("kudos-garden:mood", "day"));

  for (const teams of [0, 4, 8]) {
    await page.goto(`${baseURL}/dev/garden3d?islands=${teams}&thanks=${teams ? 160 : 40}`, {
      waitUntil: "commit",
    });
    await page.waitForFunction(() => {
      const garden = document.querySelector("canvas")?.__dev?.garden;
      return garden?.model && !garden.intro;
    }, undefined, { timeout: 60_000 });

    const measurement = await page.evaluate(async () => {
      const { garden, renderer, view } = document.querySelector("canvas").__dev;
      const gl = renderer.getContext();
      const debug = gl.getExtension("WEBGL_debug_renderer_info");
      const adapter = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);

      // Fit the archipelago without changing the island-focus detail threshold.
      const { pic, fitCenter, fitPpm } = view;
      view.setFit(garden.wholePoints(), { padTop: 82, padBottom: 82 });
      view.target.set(view.fitCenter.x, 0, view.fitCenter.z);
      view.ppm = view.fitPpm * 0.85;
      const centerX = view.target.x;
      Object.assign(view, { pic, fitCenter, fitPpm, touched: true });
      view.apply();

      const originalRender = renderer.render;
      renderer.info.autoReset = false;
      renderer.info.reset();
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

      try {
        // Let wide-view batches upload and shader compilation settle.
        await wait(1500);
        const results = {};
        for (const mode of ["idle", "pan"]) {
          const frames = [];
          const renderCalls = [];
          const submissionTimes = [];
          let frameStart = null;
          const start = performance.now();
          renderer.render = function (scene, camera) {
            frameStart ??= performance.now();
            originalRender.call(this, scene, camera);
            if (scene !== garden.scene || camera !== view.camera) return;
            const now = performance.now();
            frames.push(now);
            submissionTimes.push(now - frameStart);
            renderCalls.push(renderer.info.render.calls);
            renderer.info.reset();
            frameStart = null;
            if (mode === "pan") {
              view.target.x = centerX + 16 * Math.sin((now - start) / 550);
              view.apply();
            }
          };
          renderer.info.reset();
          await wait(4000);

          const gaps = frames.slice(1).map((time, index) => time - frames[index]);
          const average = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
          const p95 = (list) => list.toSorted((a, b) => a - b)[Math.ceil(list.length * 0.95) - 1];
          const round = (n) => Math.round(n * 10) / 10;
          results[mode] = {
            frames: frames.length,
            fps: round(1000 / average(gaps)),
            p95FrameMs: round(p95(gaps)),
            p95RenderSubmissionMs: round(p95(submissionTimes)),
            averageDrawCalls: round(average(renderCalls)),
          };
        }
        return {
          adapter,
          islands: garden.islands.size,
          flowers: garden.model.flowers.length,
          size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          ...results,
        };
      } finally {
        renderer.render = originalRender;
        renderer.info.autoReset = true;
        renderer.info.reset();
      }
    });

    assert.deepEqual(measurement.size, [1280, 800]);
    assert.equal(measurement.islands, teams || 1);
    for (const result of [measurement.idle, measurement.pan]) {
      assert(result.frames > 1 && result.averageDrawCalls > 0, "Expected rendered garden frames");
    }
    console.log(JSON.stringify(measurement));
    if (teams === 8 && process.argv.includes("--check")) {
      for (const mode of ["idle", "pan"]) {
        const { fps, p95FrameMs } = measurement[mode];
        assert(fps >= 30 && p95FrameMs <= 33.3, `${mode}: ${fps} FPS, p95 ${p95FrameMs} ms`);
      }
    }
  }
} finally {
  await browser.close();
}
