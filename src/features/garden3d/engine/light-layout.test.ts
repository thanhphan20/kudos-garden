import { describe, expect, it } from "vitest";
import { LOT, PATH_W } from "../layout";
import { streetLampPositions, type Patch } from "./light-layout";

describe("streetLampPositions", () => {
  it("uses a stable checkerboard of crossings and keeps the whole base on both paths", () => {
    const posts = streetLampPositions(2, () => true, []);
    expect(posts).toEqual(streetLampPositions(2, () => true, []));
    expect(posts).toHaveLength(18);
    const crossings = posts.map(([x, z]) => {
      const a = Math.round(x / LOT + 0.5), b = Math.round(z / LOT + 0.5);
      expect((a + b) % 2 || 0).toBe(0);
      expect(Math.abs(x - (a - 0.5) * LOT) + 0.2).toBeLessThan(PATH_W / 2);
      expect(Math.abs(z - (b - 0.5) * LOT) + 0.2).toBeLessThan(PATH_W / 2);
      return [a, b].join();
    });
    expect(new Set(crossings).size).toBe(posts.length);
  });

  it("tries another corner around decor and skips crossings blocked by habitat or shore", () => {
    const initial = streetLampPositions(1, () => true, []);
    const [decorX, decorZ] = initial[0]!;
    const [habitatX, habitatZ] = initial[1]!;
    const [shoreX, shoreZ] = initial[2]!;
    const occupied: Patch[] = [[decorX, decorZ, 0.3], [habitatX, habitatZ, 2]];
    const inside = (x: number, z: number, margin: number) => Math.hypot(x - shoreX, z - shoreZ) > 2 + margin;
    const posts = streetLampPositions(1, inside, occupied);
    expect(posts).toHaveLength(initial.length - 2);
    expect(posts[0]).not.toEqual(initial[0]);
    expect(posts.every(([x, z]) => inside(x, z, 0.2) &&
      occupied.every(([u, v, r]) => Math.hypot(x - u, z - v) > r + 0.2))).toBe(true);
  });
});
