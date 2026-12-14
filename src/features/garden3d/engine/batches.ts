import * as THREE from "three";

/**
 * Many moving models in few draws: every part with the same key is one instanced
 * mesh. A part is a plain Object3D, so it is posed like any other; `paint`
 * copies where each one ended up.
 */
export class Batches {
  private readonly batches = new Map<string, { mesh: THREE.InstancedMesh; parts: THREE.Object3D[] }>();

  constructor(
    private group: THREE.Group,
    private material: () => THREE.Material,
    private capacity: number,
  ) {}

  part(parent: THREE.Object3D, key: string, shape: () => THREE.BufferGeometry) {
    let batch = this.batches.get(key);
    if (!batch) {
      const mesh = new THREE.InstancedMesh(shape(), this.material(), this.capacity);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.group.add(mesh);
      batch = { mesh, parts: [] };
      this.batches.set(key, batch);
    }
    const part = new THREE.Object3D();
    parent.add(part);
    batch.parts.push(part);
    return part;
  }

  /** `roots` are the parentless objects the parts hang from, in the group's space. */
  paint(roots: Iterable<THREE.Object3D>) {
    for (const root of roots) root.updateMatrixWorld(true);
    for (const { mesh, parts } of this.batches.values()) {
      let count = 0;
      // a hidden part (a folded wing, an open eyelid) is simply not drawn
      for (const part of parts) if (part.visible) mesh.setMatrixAt(count++, part.matrixWorld);
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    for (const { mesh } of this.batches.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.batches.clear();
  }
}
