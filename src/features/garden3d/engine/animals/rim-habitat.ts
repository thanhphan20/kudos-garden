import { Group, Object3D, type BufferGeometry } from "three";
import { RIM } from "../../layout";
import { Batches } from "../batches";
import { islandAngle } from "../island-transform";
import { personMat } from "../kit";
import { gapFalloff, WATER_SHORE, type RimForm, type RimGap } from "../rim-plan";
import { RNG } from "../rng";
import { face } from "./raptors";

type Pose = (time: number) => void;
export type RimPond = { x: number; z: number; a: number; b: number; lift?: number };

export function wildlifeCast(group: Group, name: string) {
  const layer = new Group();
  layer.name = name;
  group.add(layer);
  const batches = new Batches(layer, personMat, 8);
  const roots: Object3D[] = [], poses: Pose[] = [];
  return {
    layer, poses,
    part: batches.part.bind(batches),
    body(key: string, geometry: () => BufferGeometry) {
      const body = new Object3D();
      roots.push(body);
      batches.part(body, key, geometry);
      return body;
    },
    paint(time: number) {
      for (const pose of poses) pose(time);
      batches.paint(roots);
    },
    dispose() { batches.dispose(); },
  };
}

/** Find a front-facing straight edge with space for routes between the scenery and crossings. */
export function rimHabitatSite(
  tid: string, half: number, radius: number, gaps: RimGap[], forms: RimForm[], water: boolean,
) {
  const bound = half - radius;
  const yaw = islandAngle(tid);
  const samples = water ? [0.24, 0.64, 0.83] : [0.17, 0.30, 0.43];
  let best = -Infinity;
  let coast = { angle: 0, along: 0 };
  for (let side = 0; side < 4; side++) {
    const angle = side * Math.PI / 2;
    const nx = Math.cos(angle), nz = Math.sin(angle);
    for (const along of [-0.55, -0.28, 0, 0.28, 0.55].map(value => value * Math.max(0, bound - 7))) {
      let clearance = 1;
      let obstacles = 0;
      for (const offset of [-6.5, -3, 0, 3, 6.5]) {
        for (const across of samples) {
          const distance = half + RIM * across;
          const x = distance * nx - (along + offset) * nz;
          const z = distance * nz + (along + offset) * nx;
          clearance = Math.min(clearance, gapFalloff(Math.atan2(z, x), gaps));
          obstacles += forms.filter(form => Math.hypot(form.x - x, form.z - z) < form.r + 0.65).length;
        }
      }
      const front = Math.cos(angle - yaw) + Math.sin(angle - yaw);
      const score = clearance * 8 + front * 1.5 - obstacles * 0.48;
      if (score > best) { best = score; coast = { angle, along }; }
    }
  }
  const nx = Math.cos(coast.angle), nz = Math.sin(coast.angle);
  return {
    place(body: Object3D, along: number, across: number, y: number, du: number, dv: number) {
      const distance = half + RIM * across, tangential = coast.along + along;
      body.position.set(distance * nx - tangential * nz, y, distance * nz + tangential * nx);
      face(body, dv * nx - du * nz, dv * nz + du * nx);
    },
    distance(x: number, z: number) {
      return Math.hypot(x - (half + RIM * 0.8) * nx + coast.along * nz, z - (half + RIM * 0.8) * nz - coast.along * nx);
    },
  };
}

export function wildlifeScene(group: Group, wildlife: ReturnType<typeof wildlifeCast>, detail: ReturnType<typeof wildlifeCast>, focus: Object3D) {
  wildlife.paint(0);
  detail.paint(0);
  let time = 0;
  detail.layer.visible = false;
  return {
    group,
    focus: focus.position,
    update(dt: number, pixelsPerMeter: number) {
      time += dt;
      if (dt) wildlife.paint(time);
      const close = pixelsPerMeter >= 8;
      if (close && (dt || !detail.layer.visible)) detail.paint(time);
      detail.layer.visible = close;
    },
    dispose() {
      wildlife.dispose();
      detail.dispose();
      group.removeFromParent();
    },
  };
}

export type RimHabitat = {
  rng: RNG;
  ponds: readonly RimPond[];
  place: ReturnType<typeof rimHabitatSite>["place"];
  animal(key: string, geometry: () => BufferGeometry, size?: number, detail?: boolean): {
    body: Object3D;
    part(key: string, geometry: () => BufferGeometry): Object3D;
    animate(pose: Pose): void;
  };
};

export function buildRimHabitat(
  tid: string, half: number, radius: number, gaps: RimGap[], forms: RimForm[],
  water: boolean, ponds: readonly RimPond[], populate: (habitat: RimHabitat) => void,
  makePond?: (x: number, z: number) => RimPond,
) {
  const group = new Group();
  group.name = "rim wildlife";
  const wildlife = wildlifeCast(group, "large wildlife");
  const detail = wildlifeCast(group, "small wildlife");
  const site = rimHabitatSite(tid, half, radius, gaps, forms, water);
  const focus = new Object3D();
  site.place(focus, 0, water ? WATER_SHORE : 0.23, 0, 1, 0);
  const habitatPonds = makePond ? [makePond(focus.position.x, focus.position.z), ...ponds] : ponds;
  populate({
    rng: new RNG("rim wildlife:" + tid),
    ponds: habitatPonds,
    place: site.place,
    animal(key, geometry, size = 1, small = false) {
      const cast = small ? detail : wildlife;
      const body = cast.body(key, geometry);
      body.scale.setScalar(size);
      return {
        body,
        part: (name, partGeometry) => cast.part(body, key + ":" + name, partGeometry),
        animate(pose) { cast.poses.push(pose); },
      };
    },
  });
  return wildlifeScene(group, wildlife, detail, focus);
}
