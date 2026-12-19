/** Y rotation used by Three.js: positive angles turn +x toward -z. */
export function islandAngle(tid: string): number {
  if (tid === "main") return 0;
  let hash = 2166136261;
  for (let i = 0; i < tid.length; i++) hash = Math.imul(hash ^ tid.charCodeAt(i), 16777619);
  return (((hash >>> 0) / 0xffffffff) * 16 - 8) * Math.PI / 180;
}

export function localToWorld(x: number, z: number, ox: number, oz: number, angle: number): [number, number] {
  const dx = x - ox, dz = z - oz, c = Math.cos(angle), s = Math.sin(angle);
  return [ox + c * dx + s * dz, oz - s * dx + c * dz];
}

export function worldToLocal(x: number, z: number, ox: number, oz: number, angle: number): [number, number] {
  return localToWorld(x, z, ox, oz, -angle);
}

/** The children use absolute x/z positions, so move their parent to rotate around the island centre. */
export function liftOffset(ox: number, oz: number, angle: number): [number, number] {
  const [rx, rz] = localToWorld(0, 0, ox, oz, angle);
  return [rx, rz];
}
