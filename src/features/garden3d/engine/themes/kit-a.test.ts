import { beforeAll, describe, expect, it, vi } from "vitest";
import type { KITS as Kits } from "./kits";
import type { Sheet as SheetT } from "../sheet";
import { emptyLights } from "../light-layout";
import { RNG } from "../rng";

// The zen, snow, tropical and oasis kits: enough scenes, a centrepiece, and every builder draws into a real sheet.
let KITS: typeof Kits;
let Sheet: typeof SheetT;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    ({ KITS } = await import("./kits"));
    ({ Sheet } = await import("../sheet"));
  } finally {
    vi.unstubAllGlobals();
  }
});

const H = Math.SQRT1_2;

describe.each(["zen", "snow", "tropical", "oasis"] as const)("%s kit", (id) => {
  it("has 4+ scenes and a centre that draw without throwing", () => {
    const kit = KITS[id]!;
    expect(Object.keys(kit.scenes).length).toBeGreaterThanOrEqual(4);
    expect(kit.centre).toBeTypeOf("function");
    for (const [name, build] of Object.entries(kit.scenes)) {
      const S = new Sheet(`s:${name}`), P = new Sheet(`p:${name}`), Tr = new Sheet(`t:${name}`);
      const x = 3, z = -2, at = (u: number, v: number) => [x + (u + v) * H, z + (v - u) * H];
      expect(() => build({ S, P, Tr, x, z, at, block: () => {}, rng: new RNG(name), lights: emptyLights(), scale: 1 }), name).not.toThrow();
      expect(S.corners().length, name).toBeGreaterThan(0);
    }
    for (const thanks of [0, 80]) {
      const T = new Sheet(`c:${id}:${thanks}`, { capacity: 8192 }) as SheetT & { glows: number[][] };
      T.glows = [];
      kit.centre!(T, { colour: "#e05a8a", thanks, g: 0.92 + 0.28 * Math.min(1, thanks / 60), rng: new RNG(id) });
      expect(T.corners().length).toBeGreaterThan(0);
      expect(() => T.finish()).not.toThrow();
    }
  });
});
