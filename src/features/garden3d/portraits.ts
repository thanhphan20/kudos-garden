/**
 * Portraits of single flowers for the plot panel: the prototype's FlowerArt. One
 * flower on a patch of soil, printed and seen as in the garden (no cast shadows),
 * drawn by one shared renderer and handed out as an image. Client only.
 */
import * as THREE from "three";
import { MOODS } from "./engine/moods";
import { rgb } from "./engine/palette";
import { U, VIEW_F, VIEW_R, VIEW_U, loadTextureAsync, setLighting } from "./engine/shared";
import { seesStrokes } from "./engine/look";
import { cyl } from "./engine/kit";
import { Sheet, toPic } from "./engine/sheet";
import { drawFlower } from "./engine/flowers";
import { lookKey } from "./engine/plot";
import type { PlantSpec } from "./model";

/** CSS pixels of the card's picture, drawn at twice that. */
const W = 168 * 2;
const H = 184 * 2;
const DIST = 500;

export type PortraitSpec = PlantSpec & { golden?: boolean };

export const portraitKey = (id: string, spec: PortraitSpec) => `${id}|${lookKey(spec)}`;

// What we use of the ported Sheet (not type-checked itself).
type StrokeBounds = { n: number; min: number[]; max: number[] };
type SheetHandle = {
  group: THREE.Group;
  ink: StrokeBounds;
  chalk: StrokeBounds;
  addStatic(geo: unknown, style: string, opts: { order: number[] }): void;
  corners(): number[][];
  finish(): void;
  setReveal(r: number): void;
  dispose(): void;
};

const uniforms = U as unknown as Record<"uTooth" | "uCloud" | "uUpp" | "uDpr", { value: unknown }>;
const cache = new Map<string, string>();
let rig: Promise<((id: string, spec: PortraitSpec) => string) | null> | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function createRig() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power", stencil: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setSize(W, H, false);
  const [r, g, b] = rgb("paper") as number[];
  renderer.setClearColor(new THREE.Color(r, g, b), 1);
  // The garden usually got here first; load the paper only if it has not.
  const texture = (file: URL) => loadTextureAsync(file.href, {});
  uniforms.uTooth.value ??= await texture(new URL("./engine/tooth.png", import.meta.url));
  uniforms.uCloud.value ??= await texture(new URL("./engine/cloud.png", import.meta.url));

  const scene = new THREE.Scene();
  const camera = seesStrokes(new THREE.OrthographicCamera(-1, 1, 1, -1, DIST - 300, DIST + 300));
  // Disposed one portrait late, so the shader programs stay compiled.
  let previous: SheetHandle | null = null;

  return (id: string, spec: PortraitSpec) => {
    if (renderer.getContext().isContextLost()) throw new Error("WebGL context lost");
    const S = new (Sheet as unknown as new (seed: string, o: { capacity: number }) => SheetHandle)(`art:${id}`, { capacity: 4096 });
    const soil = (cyl as (...args: unknown[]) => unknown)(0.36, 0.07, { y: -0.07 }, 20, 0.33);
    S.addStatic(soil, "bedsoil", { order: [0, 0.1] });
    drawFlower(S, spec, [0, 0, 0], 4, id);

    // Frame everything drawn, with a little sky above small plants.
    const points: number[][] = [[0, 0.7, 0], ...S.corners()];
    for (const set of [S.ink, S.chalk]) {
      if (!set.n) continue;
      for (const x of [set.min[0]!, set.max[0]!])
        for (const y of [set.min[1]!, set.max[1]!])
          for (const z of [set.min[2]!, set.max[2]!]) points.push([x, y, z]);
    }
    S.finish();
    S.setReveal(1);
    scene.add(S.group);
    let r0 = Infinity, r1 = -Infinity, u0 = Infinity, u1 = -Infinity;
    for (const [x, y, z] of points) {
      const [right, up] = toPic(x, y, z) as [number, number];
      r0 = Math.min(r0, right);
      r1 = Math.max(r1, right);
      u0 = Math.min(u0, up);
      u1 = Math.max(u1, up);
    }
    const ppm = Math.min(W / ((r1 - r0 + 0.1) * 1.18), H / ((u1 - u0 + 0.09) * 1.14));
    const target = new THREE.Vector3()
      .addScaledVector(VIEW_R, (r0 + r1) / 2)
      .addScaledVector(VIEW_U, (u0 + u1) / 2 + 0.005);
    camera.left = -W / ppm / 2;
    camera.right = W / ppm / 2;
    camera.top = H / ppm / 2;
    camera.bottom = -H / ppm / 2;
    camera.position.copy(target).addScaledVector(VIEW_F, -DIST);
    camera.up.copy(VIEW_U);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    // Stroke widths follow the picture's own scale; the garden's are put back.
    const upp = uniforms.uUpp.value, dpr = uniforms.uDpr.value;
    uniforms.uUpp.value = 1 / ppm;
    uniforms.uDpr.value = 2;
    // Portraits sit on white cards: always by daylight.
    const mood = setLighting(MOODS.day);
    renderer.render(scene, camera);
    setLighting(mood);
    uniforms.uUpp.value = upp;
    uniforms.uDpr.value = dpr;
    // Must be read in the same task as the render.
    const url = renderer.domElement.toDataURL();
    scene.remove(S.group);
    previous?.dispose();
    previous = S;
    return url;
  };
}

/** The portrait as a data URL, cached by kudos id; null when it cannot be drawn. */
export function flowerPortrait(id: string, spec: PortraitSpec): Promise<string | null> {
  const key = portraitKey(id, spec);
  const done = cache.get(key);
  if (done) return Promise.resolve(done);
  // One at a time, a frame apart, so opening a full plot never stalls the garden.
  const next = queue.then(async () => {
    rig ??= createRig().catch((error) => {
      console.warn("flower portraits", error);
      return null;
    });
    const draw = await rig;
    if (!draw) return null;
    await new Promise(requestAnimationFrame);
    try {
      const url = cache.get(key) ?? draw(id, spec);
      cache.set(key, url);
      return url;
    } catch (error) {
      console.warn("flower portrait", id, error);
      return null;
    }
  });
  queue = next;
  return next;
}
