import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import type { PortraitSpec } from "./portraits";

// The ported engine reads window.matchMedia as it loads.
vi.hoisted(() => vi.stubGlobal("window", {}));

const { portraitKey } = await import("./portraits");
const { Bed } = await import("./engine/plot");

const spec: PortraitSpec = {
  kind: "daisy",
  petal: "butter",
  accent: "butter",
  center: "amber",
  height: 2,
  leaves: "round",
  variant: 0,
};

describe("portraitKey", () => {
  it("is stable for a flower and differs by kudos and by look", () => {
    expect(portraitKey("a", { ...spec })).toBe(portraitKey("a", spec));
    expect(portraitKey("b", spec)).not.toBe(portraitKey("a", spec));
    expect(portraitKey("a", { ...spec, golden: true })).not.toBe(portraitKey("a", spec));
  });
});

// The garden's "is new" detection: setFlowers returns how many draw themselves in.
describe("a bed's new flowers", () => {
  const flower = (id: string, qx: number) => ({ id, qx, qy: 1, spec, at: 0 });
  const bed = () => {
    const plot = { pid: "p", group: new THREE.Group() };
    return new (Bed as unknown as new (p: unknown, i: number, at: number[], animate: boolean) => {
      setFlowers(flowers: ReturnType<typeof flower>[], now: number, animate: boolean): number;
    })(plot, 0, [0, 0], false);
  };

  it("grows only a flower the last render did not have", () => {
    const b = bed();
    expect(b.setFlowers([flower("a", -1)], 0, false)).toBe(0);
    expect(b.setFlowers([flower("a", -1), flower("b", 1)], 0, true)).toBe(1);
    expect(b.setFlowers([flower("a", -1), flower("b", 1)], 0, true)).toBe(0);
    // Moved, not new.
    expect(b.setFlowers([flower("a", 3), flower("b", 1)], 0, true)).toBe(0);
  });

  it("does not animate when motion is off", () => {
    const b = bed();
    expect(b.setFlowers([flower("a", -1)], 0, false)).toBe(0);
  });
});
