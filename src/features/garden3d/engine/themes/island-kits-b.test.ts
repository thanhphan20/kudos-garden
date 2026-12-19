import { describe, expect, it, vi } from "vitest";

// Each of the lighthouse, greenhouse, lake and fairy kits: 9+ scenes, props, features and a centre, all drawing into a real sheet.
describe.each(["lighthouse", "greenhouse", "lake", "fairy"] as const)("%s kit", (id) => {
  const load = async () => {
    vi.stubGlobal("window", {});
    try {
      const { KITS } = await import("./kits");
      const { Sheet } = await import("../sheet");
      const { RNG } = await import("../rng");
      const { emptyLights } = await import("../light-layout");
      return { kit: KITS[id]!, Sheet, RNG, emptyLights };
    } finally {
      vi.unstubAllGlobals();
    }
  };

  it("has 4+ scenes and a centre", async () => {
    const { kit } = await load();
    expect(Object.keys(kit.scenes).length).toBeGreaterThanOrEqual(4);
    expect(kit.centre).toBeTypeOf("function");
  });

  it("builds every scene and the centre without throwing", async () => {
    const { kit, Sheet, RNG, emptyLights } = await load();
    for (const [name, build] of Object.entries(kit.scenes)) {
      const [S, P, Tr] = ["s", "p", "t"].map((k) => new Sheet(`${id}:${name}:${k}`, { capacity: 4096 }));
      const lights = emptyLights();
      const blocks: number[][] = [];
      expect(() =>
        build({
          S, P, Tr, x: 10, z: 20, lights, scale: 1.6,
          at: (u: number, v: number) => [10 + (u + v) * Math.SQRT1_2, 20 + (v - u) * Math.SQRT1_2],
          block: (...b: number[]) => blocks.push(b),
          rng: new RNG(`${id}:${name}`),
        }),
      ).not.toThrow();
    }
    for (const thanks of [0, 40]) {
      const T = new Sheet(`${id}:centre`, { capacity: 8192 }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
      T.glows = [];
      expect(() => kit.centre!(T, { colour: "#e0553b", thanks, g: 1, rng: T.rng })).not.toThrow();
      expect(T.glows.length).toBeGreaterThan(0);
    }
  });
});
