import { MathUtils, Group, type Object3D, type BufferGeometry } from "three";
import { RIM } from "../../layout";
import { WATER_Y } from "../../river";
import { Builder } from "../builder";
import { duckGeometries } from "../critters";
import { rgb } from "../palette";
import { lakePadCenter } from "../rim-lake";
import { WATER_SHORE, type RimForm, type RimGap } from "../rim-plan";
import { FLAT_BEACH } from "../rim-water";
import { RNG } from "../rng";
import { face } from "./raptors";
import { wildlifeCast, wildlifeScene, wildlifeSites } from "./rim-habitat";
import {
  coastalFish, coastalFishTail, dragonflyBody, frogBody, sandCrab, seaTurtle,
  shoreBird, shoreWing, turtleFin,
} from "./shapes";

const { clamp, lerp } = MathUtils;
const TAU = Math.PI * 2;
type Cast = ReturnType<typeof wildlifeCast>;
type Sites = ReturnType<typeof wildlifeSites>;
type Coast = ReturnType<Sites["add"]>;

function loop(coast: Coast, body: Object3D, phase: number, span: number, band: number, width: number, y: number) {
  coast.place(body, span * Math.sin(phase), band + width * Math.cos(phase), y, span * Math.cos(phase), -RIM * width * Math.sin(phase));
}

function wakeGeometry() {
  const builder = new Builder(0.55) as Builder & { xf: (vertex: number[]) => number[] };
  for (const side of [-1, 1]) {
    builder.xf = v => {
      const x = v[0] + 0.17, z = v[2] - side * 0.10;
      return [-0.17 + x * 0.94 + z * side * 0.34, v[1], side * 0.10 + z * 0.94 - x * side * 0.34, 0];
    };
    builder.ball(-0.17, 0, side * 0.10, 0.16, 0.008, 0.022, 0, rgb("#c0e2e5"), { nLon: 7, nLat: 4 });
  }
  return builder.geometry() as BufferGeometry;
}

function ducks(wildlife: Cast, coast: Coast, phase: number) {
  for (let i = 0; i < 4; i++) {
    const chick = i > 0;
    const size = chick ? 2.1 - i * 0.12 : 4.2;
    const body = wildlife.body(chick ? "duckling" : "mallard", () => duckGeometries(chick
      ? { body: "#e2b85d", head: "#f4cb68", wing: "#bd8848" }
      : { body: "#b6a993", head: "#208568", wing: "#436888" }).body);
    const wake = wildlife.part(body, "duck wake", wakeGeometry);
    wake.position.y = -0.012;
    body.scale.setScalar(size);
    wildlife.poses.push(t => {
      const a = phase + t * 0.34 - i * 0.22;
      loop(coast, body, a, 6.7, 0.83, 0.057, WATER_Y + 0.032 + Math.sin(t * 5 - i) * 0.014);
      wake.scale.z = 0.85 + 0.14 * Math.sin(t * 5 - i);
    });
  }
}

function fish(wildlife: Cast, coast: Coast, tropical: boolean, phase: number) {
  for (let i = 0; i < 5; i++) {
    const body = wildlife.body("school fish", () => coastalFish(tropical));
    const tail = wildlife.part(body, "school tail", () => coastalFishTail(tropical));
    tail.position.x = -0.30;
    const size = 1 + (i % 3) * 0.15;
    // The ring water is opaque, so the tinted silhouette rides just above its surface.
    body.scale.set(size, 0.18, size * 1.1);
    wildlife.poses.push(t => {
      const a = t * 0.54 + phase + i * 0.16;
      loop(coast, body, a, 4.1, 0.75 + (i % 2) * 0.055, 0.027, WATER_Y + 0.024);
      tail.rotation.y = Math.sin(t * 11 - i) * 0.42;
    });
  }
}

function flying(wildlife: Cast, coast: Coast, parrot: boolean, phase: number) {
  for (let i = 0; i < (parrot ? 2 : 3); i++) {
    const body = wildlife.body("flying body", parrot ? () => shoreBird(true) : dragonflyBody);
    const left = wildlife.part(body, "left wing", () => shoreWing(-1, !parrot));
    const right = wildlife.part(body, "right wing", () => shoreWing(1, !parrot));
    body.scale.setScalar(parrot ? 1.8 : 1.35);
    wildlife.poses.push(t => {
      const a = t * (parrot ? 0.64 : 1.65) + phase + i * (parrot ? 0.7 : 1.9);
      loop(coast, body, a, parrot ? 6.4 : 4.3, parrot ? 0.36 : 0.57, 0.13, (parrot ? 6 : 1.06) + Math.sin(a * 2) * (parrot ? 0.95 : 0.35) + i * 0.35);
      const swing = Math.sin(t * (parrot ? 12 : 25) + i) * (parrot ? 0.72 : 0.42);
      left.rotation.x = swing;
      right.rotation.x = -swing;
      body.rotation.z = Math.sin(a) * 0.10;
    });
  }
}

function lakeShore(wildlife: Cast, detail: Cast, sites: Sites, forms: RimForm[], phase: number) {
  ducks(wildlife, sites.add(["reeds"], 0.83), phase);
  const bank = sites.add(["reeds", "willow"], 0.65);
  const lilies = sites.add(["lilyPads"], 0.75);
  const heron = wildlife.body("heron", () => shoreBird(false));
  heron.scale.setScalar(1.55);
  wildlife.poses.push(t => {
    const step = t * 0.40 + phase;
    bank.place(heron, -2 + 2.3 * Math.sin(step), 0.707 + 0.039 * Math.cos(step), WATER_Y + 0.012, 2.3 * Math.cos(step), -0.52 * Math.sin(step));
    heron.rotation.z = -Math.pow((1 + Math.sin(step)) * 0.5, 8) * 0.67;
  });
  const pads = forms.filter(form => form.kind === "lilyPads")
    .sort((a, b) => lilies.distance(a.x, a.z) - lilies.distance(b.x, b.z)).slice(0, 2);
  for (const [i, pad] of pads.entries()) {
    const frog = detail.body("frog", frogBody);
    const [ax, az] = lakePadCenter(pad, 0), [bx, bz] = lakePadCenter(pad, 1);
    frog.scale.setScalar(1.75);
    detail.poses.push(t => {
      const cycle = (t + i * 3 + phase) % 8;
      const back = cycle >= 4;
      const jump = clamp((cycle % 4 - 3.45) / 0.55, 0, 1);
      const u = back ? 1 - jump : jump;
      frog.position.set(lerp(ax, bx, u), WATER_Y + 0.044 + Math.sin(jump * Math.PI) * 0.43, lerp(az, bz, u));
      face(frog, (bx - ax) * (back ? -1 : 1), (bz - az) * (back ? -1 : 1));
    });
  }
  flying(detail, lilies, false, phase);
}

function tropicalShore(wildlife: Cast, detail: Cast, sites: Sites, phase: number) {
  const beach = sites.add([], 0.56);
  const tide = sites.add(["rock"], 0.47);
  const palms = sites.add(["palm"], 0.3);
  const turtle = wildlife.body("sea turtle", seaTurtle);
  turtle.scale.setScalar(1.36);
  const fins = [-1, 1].flatMap(side => [0.40, -0.52].map(x => {
    const fin = wildlife.part(turtle, side < 0 ? "turtle left flipper" : "turtle right flipper", () => turtleFin(side));
    fin.position.set(x, 0.14, side * 0.33);
    if (x < 0) fin.scale.setScalar(0.73);
    return { fin, side, back: x < 0 };
  }));
  wildlife.poses.push(t => {
    const a = t * 0.29 + phase;
    const across = 0.56 + Math.sin(a) * 0.285;
    const swim = clamp((across - WATER_SHORE) / 0.13, 0, 1);
    const y = WATER_Y * clamp((across - FLAT_BEACH) / (WATER_SHORE - FLAT_BEACH), 0, 1);
    beach.place(turtle, 4.5 * Math.cos(a), across, y - swim * 0.28, -4.5 * Math.sin(a), RIM * 0.285 * Math.cos(a));
    for (const { fin, side, back } of fins) {
      const stroke = Math.sin(t * 4 + (back ? Math.PI : 0) + side * (1 - swim));
      fin.rotation.y = side * (0.32 + 0.36 * stroke);
      fin.rotation.x = side * swim * stroke * 0.48;
    }
  });
  for (let i = 0; i < 3; i++) {
    const crab = detail.body("sand crab", sandCrab);
    crab.scale.setScalar(1.45);
    detail.poses.push(t => {
      const a = t * 1.30 + phase + i * 1.9;
      const along = -4 + i * 3.6 + Math.sin(a) * 1.55;
      tide.place(crab, along, 0.46 + i * 0.045, -0.028 - i * 0.022, 0, 1);
      crab.rotation.z = Math.sin(t * 15 + i) * 0.07;
    });
  }
  flying(wildlife, palms, true, phase);
}

export function buildCoastalWildlife(tid: string, theme: "lake" | "tropical", half: number, radius: number, gaps: RimGap[], forms: RimForm[]) {
  const group = new Group();
  group.name = "coastal wildlife";
  const wildlife = wildlifeCast(group, "large wildlife");
  const detail = wildlifeCast(group, "small wildlife");
  const sites = wildlifeSites(tid, half, radius, gaps, forms, true);
  const phase = new RNG("coastal wildlife:" + tid).range(0, TAU);
  if (theme === "lake") lakeShore(wildlife, detail, sites, forms, phase);
  else tropicalShore(wildlife, detail, sites, phase);
  fish(detail, sites.add([], 0.8), theme === "tropical", phase);
  return wildlifeScene(group, wildlife, detail, sites.anchors);
}
