/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeAll, describe, expect, it, vi } from "vitest";

let KITS: typeof import("./kits").KITS;
let Sheet: any;
let buildVignette: any;
let emptyLights: any;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    ({ KITS } = await import("./kits"));
    ({ Sheet } = await import("../sheet"));
    ({ buildVignette } = await import("../vignettes"));
    ({ emptyLights } = await import("../light-layout"));
  } finally {
    vi.unstubAllGlobals();
  }
});

describe.each(["orchard", "meadow", "camp"] as const)("%s kit", (id) => {
  it("has 4+ scenes and a centre that draw without throwing", () => {
    const kit = KITS[id]!;
    expect(Object.keys(kit.scenes).length).toBeGreaterThanOrEqual(4);
    expect(kit.centre).toBeTypeOf("function");
    for (const kind of Object.keys(kit.scenes)) {
      const [S, P, Tr] = [0, 1, 2].map(() => new Sheet(`t:${id}:${kind}`, { capacity: 8192 }));
      expect(() => buildVignette(kind, { S, P, Tr, block: () => {}, lights: emptyLights() }, 10, 10, 1.4, kit), kind).not.toThrow();
    }
    for (const thanks of [0, 30, 90]) {
      const T = new Sheet(`c:${id}`, { capacity: 8192 });
      T.glows = [];
      expect(() => kit.centre!(T, { colour: "#d9623b", thanks, g: 0.92 + 0.28 * Math.min(1, thanks / 60), rng: T.rng }), `${thanks}`).not.toThrow();
      expect(T.glows.length).toBeGreaterThan(0);
    }
  });
});
