import * as THREE from "three";
import { expect, it, vi } from "vitest";

type DetailMesh = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

it("combines detail geometry in island space and restores the original meshes on disposal", async () => {
  vi.stubGlobal("window", {});
  const { PlotDetailBatch } = await import("./plot-detail");
  const { Sheet } = await import("./sheet");
  const { box } = await import("./kit");
  vi.unstubAllGlobals();

  const scene = new THREE.Group();
  const sheets = [20, 26].map((x) => {
    const sheet = new Sheet("plot", { sweep: true }) as InstanceType<typeof Sheet> & {
      group: THREE.Group;
      meshes: DetailMesh[];
      solidMesh: DetailMesh;
      strokeMeshes: THREE.Mesh<THREE.InstancedBufferGeometry>[];
    };
    sheet.addStatic(box(2, 1, 2, {}), "wood");
    sheet.finish().setReveal(1, null);
    sheet.group.position.set(x, 0, 0);
    sheet.group.updateMatrix();
    scene.add(sheet.group);
    return sheet;
  });
  const meshes = sheets.flatMap((sheet) => sheet.meshes);
  const signText = new THREE.Object3D();
  sheets[0]!.group.add(signText);
  const batch = new PlotDetailBatch(meshes, 20, 0);
  scene.add(batch.group);
  batch.setVisible(true);

  const [solid, ink] = batch.group.children as DetailMesh[];
  const singleSolid = sheets[0]!.solidMesh.geometry.getAttribute("position");
  const combinedSolid = solid!.geometry.getAttribute("position");
  expect(combinedSolid.count).toBe(singleSolid.count * 2);
  expect(combinedSolid.getX(singleSolid.count)).toBeCloseTo(singleSolid.getX(0) + 6);
  const singleInk = sheets[0]!.strokeMeshes[0]!.geometry;
  const combinedInk = ink!.geometry as THREE.InstancedBufferGeometry;
  expect(combinedInk.instanceCount).toBe(singleInk.instanceCount * 2);
  expect(combinedInk.getAttribute("iP0").getX(singleInk.instanceCount))
    .toBeCloseTo(singleInk.getAttribute("iP0").getX(0) + 6);
  expect(combinedInk.getAttribute("iColor").normalized).toBe(true);
  expect(meshes.every((mesh) => !mesh.visible)).toBe(true);
  expect(signText.visible).toBe(true);

  const dispose = vi.spyOn(combinedInk, "dispose");
  batch.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  expect(batch.group.parent).toBeNull();
  expect(meshes.every((mesh) => mesh.visible)).toBe(true);
  for (const sheet of sheets) sheet.dispose();
});
