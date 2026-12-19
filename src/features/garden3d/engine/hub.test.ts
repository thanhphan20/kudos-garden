import { beforeAll, describe, expect, it, vi } from "vitest";
import type { centrePlan as CentrePlan, buildWorldTree as BuildWorldTree } from "./hub";

let centrePlan: typeof CentrePlan;
let buildWorldTree: typeof BuildWorldTree;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  ({ centrePlan, buildWorldTree } = await import("./hub"));
});

describe("world tree clearance", () => {
  it("keeps its crown and roots near the central square", () => {
    const tree = buildWorldTree(["#d9623b", "#4b80e6"], "clearance");
    const corners = tree.corners();
    expect(Math.max(...corners.map(([, y]) => y!))).toBeLessThan(14);
    expect(Math.max(...corners.map(([x, , z]) => Math.hypot(x!, z!)))).toBeLessThan(6);
    tree.dispose();
  });
});

const islands = [
  { tid: "main", colour: "#d9623b", theme: "farm", thanks: 3 },
  { tid: "b", colour: "#4b80e6", theme: "snow", thanks: 40 },
  { tid: "c", colour: "#ffd640", theme: "zen", thanks: 0 },
  { tid: "d", colour: "#4b80e6", theme: "lake", thanks: 9 },
];

describe("centrePlan", () => {
  it("gives only main the world tree, in every island's colour", () => {
    expect(centrePlan(islands[0]!, islands).colours).toEqual(["#d9623b", "#4b80e6", "#ffd640"]);
    for (const I of islands.slice(1)) expect(centrePlan(I, islands).colours).toBeNull();
  });

  it("keeps main's tree the same however many thanks it gets", () => {
    const more = { ...islands[0]!, thanks: 500 };
    expect(centrePlan(more, islands).key).toBe(centrePlan(islands[0]!, islands).key);
    expect(centrePlan({ ...islands[1]!, thanks: 41 }, islands).key).not.toBe(centrePlan(islands[1]!, islands).key);
  });
});
