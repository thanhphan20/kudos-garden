import { Group, Object3D, type BufferGeometry } from "three";
import { RIM } from "../../layout";
import { Batches } from "../batches";
import { islandAngle } from "../island-transform";
import { personMat } from "../kit";
import { gapFalloff, WATER_SHORE, type RimForm, type RimGap, type RimKind } from "../rim-plan";
import { LAWN_LIFT, TUCK } from "../rim-water";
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
  occupied: readonly Object3D[] = [], near: readonly RimKind[] = [], band = water ? 0.63 : 0.23,
) {
  const bound = half - radius;
  const yaw = islandAngle(tid);
  const samples = water
    ? band >= WATER_SHORE ? [0.69, 0.79, 0.89] : [0.27, 0.47, 0.64]
    : [0.17, 0.30, 0.43];
  const landmarks = forms.filter(form => near.includes(form.kind));
  let best = -Infinity;
  let coast = { angle: 0, along: 0 };
  for (let side = 0; side < 4; side++) {
    const angle = side * Math.PI / 2;
    const nx = Math.cos(angle), nz = Math.sin(angle);
    for (const along of [-0.94, -0.63, -0.31, 0, 0.31, 0.63, 0.94].map(value => value * Math.max(0, bound - 8))) {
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
      const x = (half + RIM * band) * nx - along * nz, z = (half + RIM * band) * nz + along * nx;
      const landmarkDistance = landmarks.length ? Math.min(...landmarks.map(form => Math.hypot(form.x - x, form.z - z)), 40) : 0;
      const crowding = occupied.reduce((sum, { position }) => sum + Math.max(0, 20 - Math.hypot(position.x - x, position.z - z)), 0);
      const score = clearance * 18 + front * 1.6 - obstacles * 0.7 - landmarkDistance * 0.25 - crowding * 1.5;
      if (score > best) { best = score; coast = { angle, along }; }
    }
  }
  const nx = Math.cos(coast.angle), nz = Math.sin(coast.angle);
  return {
    place(body: Object3D, along: number, across: number, y: number, du: number, dv: number) {
      const distance = half + RIM * across, tangential = coast.along + along;
      const ground = water ? 0 : LAWN_LIFT * (1 - across) / (1 + TUCK);
      body.position.set(distance * nx - tangential * nz, y + ground, distance * nz + tangential * nx);
      face(body, dv * nx - du * nz, dv * nz + du * nx);
    },
    distance(x: number, z: number) {
      return Math.hypot(x - (half + RIM * 0.8) * nx + coast.along * nz, z - (half + RIM * 0.8) * nz - coast.along * nx);
    },
  };
}

export function wildlifeSites(tid: string, half: number, radius: number, gaps: RimGap[], forms: RimForm[], water: boolean) {
  const anchors: Object3D[] = [];
  return {
    add(near: readonly RimKind[] = [], band = water ? 0.63 : 0.23) {
      const site = rimHabitatSite(tid, half, radius, gaps, forms, water, anchors, near, band);
      const anchor = new Object3D();
      site.place(anchor, 0, band, 0, 1, 0);
      anchors.push(anchor);
      return site;
    },
    anchors,
  };
}

export function wildlifeScene(group: Group, wildlife: ReturnType<typeof wildlifeCast>, detail: ReturnType<typeof wildlifeCast>, anchors: readonly Object3D[]) {
  wildlife.paint(0);
  detail.paint(0);
  let time = 0;
  detail.layer.visible = false;
  return {
    group,
    focus: anchors[0]!.position,
    anchors: anchors.map(anchor => anchor.position),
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
  zone(near: readonly RimKind[], band?: number): RimHabitat;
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
  const sites = wildlifeSites(tid, half, radius, gaps, forms, water);
  const site = sites.add();
  const focus = sites.anchors[0]!;
  const habitatPonds = makePond ? [makePond(focus.position.x, focus.position.z), ...ponds] : ponds;
  const habitat: RimHabitat = {
    rng: new RNG("rim wildlife:" + tid),
    ponds: habitatPonds,
    place: site.place,
    zone(near, band) {
      return { ...habitat, place: sites.add(near, band).place };
    },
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
  };
  populate(habitat);
  return wildlifeScene(group, wildlife, detail, sites.anchors);
}
