import * as THREE from "three";
import { mergeAttributes } from "three/addons/utils/BufferGeometryUtils.js";
import { multiGouache } from "./look";

type DetailMesh = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
type BatchSource = { mesh: DetailMesh; offset: THREE.Vector3 };

// Plot sheets are only translated. Keep the original stroke quads and bake each
// plot's position into the per-instance endpoints alongside the solid vertices.
function batchGeometry(sources: BatchSource[]) {
  const first = sources[0]!.mesh.geometry;
  const instanced = first instanceof THREE.InstancedBufferGeometry;
  const geometry = instanced ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  const bounds = new THREE.Box3();
  for (const [name, attribute] of Object.entries(first.attributes)) {
    if (instanced && name === "corner") {
      geometry.setAttribute(name, attribute.clone());
      continue;
    }
    const attributes = sources.map(({ mesh }) => mesh.geometry.getAttribute(name) as THREE.BufferAttribute);
    const merged = mergeAttributes(attributes)!;
    if (name === "position" || name === "iP0" || name === "iP1") {
      let start = 0;
      for (const [index, { offset }] of sources.entries()) {
        const end = start + attributes[index]!.count;
        for (let i = start; i < end; i++) {
          merged.setXYZ(i, merged.getX(i) + offset.x, merged.getY(i) + offset.y, merged.getZ(i) + offset.z);
        }
        start = end;
      }
      const attributeBounds = new THREE.Box3().setFromBufferAttribute(merged);
      bounds.union(attributeBounds);
    }
    geometry.setAttribute(name, instanced
      ? new THREE.InstancedBufferAttribute(merged.array, merged.itemSize, merged.normalized)
      : merged);
  }
  if (geometry instanceof THREE.InstancedBufferGeometry) {
    geometry.setIndex(first.index!.clone());
    geometry.instanceCount = geometry.getAttribute("iP0").count;
    bounds.expandByScalar(1); // The shader widens the strokes on either side of their endpoints.
  }
  geometry.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
  return geometry;
}

export class PlotDetailBatch {
  readonly group = new THREE.Group();

  /** Bake source positions in the island lift's local coordinates before batching. */
  constructor(private readonly meshes: DetailMesh[], x: number, z: number, lift: THREE.Group = new THREE.Group()) {
    this.group.name = "plot details";
    this.group.position.set(x, 0, z);
    this.group.visible = false;
    lift.updateWorldMatrix(true, false);
    const inverseLift = lift.matrixWorld.clone().invert();
    const batches = new Map<number, BatchSource[]>();
    for (const mesh of meshes) {
      // Sheets use manual matrices, including on the first frame after being attached.
      mesh.updateWorldMatrix(true, false, true);
      const offset = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld).applyMatrix4(inverseLift).sub(this.group.position);
      const sources = batches.get(mesh.renderOrder) ?? [];
      sources.push({ mesh, offset });
      batches.set(mesh.renderOrder, sources);
    }
    for (const sources of batches.values()) {
      const first = sources[0]!.mesh;
      // Finished stroke sheets share the same uniforms for each stroke tool.
      const material = first.geometry instanceof THREE.InstancedBufferGeometry ? first.material : multiGouache();
      const mesh = new THREE.Mesh(batchGeometry(sources), material);
      mesh.layers.mask = first.layers.mask;
      mesh.renderOrder = first.renderOrder;
      this.group.add(mesh);
    }
  }

  setVisible(visible: boolean) {
    if (this.group.visible === visible) return;
    this.group.visible = visible;
    for (const mesh of this.meshes) mesh.visible = !visible;
  }

  dispose() {
    this.setVisible(false);
    this.group.removeFromParent();
    for (const mesh of this.group.children as DetailMesh[]) mesh.geometry.dispose();
  }
}
