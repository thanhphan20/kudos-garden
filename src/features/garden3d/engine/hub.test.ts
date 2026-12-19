import { beforeAll, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import type { centrePlan as CentrePlan, buildWorldTree as BuildWorldTree, buildHubMotion as BuildHubMotion } from "./hub";

let centrePlan: typeof CentrePlan;
let buildWorldTree: typeof BuildWorldTree;
let buildHubMotion: typeof BuildHubMotion;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  ({ centrePlan, buildWorldTree, buildHubMotion } = await import("./hub"));
});

it("builds all four hub springs when the main island has no river", async () => {
  const { planRiver, dryRiver } = await import("../river");
  const hub = buildHubMotion(dryRiver(planRiver(1, 2)), ["#d9623b"], []);
  expect(hub.group.children.length).toBeGreaterThan(0);
  hub.dispose();
});

describe("world tree clearance", () => {
  it("keeps its crown and roots near the central square", () => {
    const tree = buildWorldTree(["#d9623b", "#4b80e6"], "clearance");
    const corners = tree.corners();
    expect(Math.max(...corners.map(([, y]) => y!))).toBeLessThan(14);
    expect(Math.max(...corners.map(([x, , z]) => Math.hypot(x!, z!)))).toBeLessThan(6);
    tree.dispose();
  });

  it("fades its own paint and pencil, then restores their normal materials", () => {
    const tree = buildWorldTree(["#d9623b"], "hover") as unknown as {
      solidMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
      strokeMeshes: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
      setHoverOpacity(alpha: number): void;
      dispose(): void;
    };
    const paint = tree.solidMesh.material;
    const pencil = tree.strokeMeshes[0]!.material;
    const originalBlend = pencil.blending;
    tree.setHoverOpacity(0.16);
    expect(paint.uniforms.uTreeOpacity.value).toBe(0.16);
    expect(paint.transparent).toBe(true);
    expect(paint.depthWrite).toBe(false);
    expect(pencil.blending).toBe(THREE.NormalBlending);
    expect(pencil.fragmentShader).toContain("cover * uTreeOpacity");
    tree.setHoverOpacity(1);
    expect(paint.transparent).toBe(false);
    expect(paint.depthWrite).toBe(true);
    expect(pencil.blending).toBe(originalBlend);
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
