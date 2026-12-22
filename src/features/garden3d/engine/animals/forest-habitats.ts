import { goatGeometries } from "../farm";
import { face } from "./raptors";
import type { RimHabitat } from "./rim-habitat";
import {
  birdBody, dragonflyBody, frogBody, koiBody, koiTail, owlBody, owlHead,
  owlLids, painter, shoreWing, snailBody, wing,
} from "./shapes";

const TAU = Math.PI * 2;

function deerBody(fairy: boolean) {
  const { b, egg, finish } = painter();
  egg(fairy ? "#92b6ab" : "kraft", -0.08, 0.86, 0, 0.56, 0.29, 0.23);
  egg(fairy ? "#dcebd1" : "oat", 0.10, 0.76, 0, 0.36, 0.19, 0.20);
  egg(fairy ? "#bed6bf" : "kraft", 0.35, 1.09, 0, 0.15, 0.37, 0.15, -0.30);
  egg("card", -0.62, 0.96, 0, 0.14, 0.085, 0.095, -0.4);
  b.outline = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    egg(fairy ? "#f3f8bd" : "card", -0.43 + (i % 4) * 0.21,
      0.91 + Math.floor(i / 4) * 0.14, side * (i < 4 ? 0.223 : 0.176), 0.038, 0.029, 0.012);
  }
  return finish();
}

function deerHead(fairy: boolean) {
  const { egg, finish } = painter();
  const coat = fairy ? "#c5ddc9" : "kraft";
  egg(coat, 0.06, 0.05, 0, 0.20, 0.14, 0.13);
  egg(fairy ? "#edf0cb" : "oat", 0.23, -0.015, 0, 0.17, 0.08, 0.09);
  egg("graphite", 0.37, 0.005, 0, 0.038, 0.035, 0.059);
  for (const side of [-1, 1]) {
    egg(coat, -0.015, 0.22, side * 0.14, 0.065, 0.19, 0.059, -0.36);
    egg("skinC", 0, 0.23, side * 0.15, 0.028, 0.13, 0.043, -0.36);
    egg("graphite", 0.14, 0.09, side * 0.113, 0.025, 0.028, 0.015);
    egg("chalk", 0.15, 0.102, side * 0.125, 0.008, 0.009, 0.006);
    // Branched antlers retain a clear silhouette at overview zoom.
    egg(fairy ? "#ebedb8" : "skinD", -0.08, 0.32, side * 0.07, 0.025, 0.27, 0.028, 0.32);
    egg(fairy ? "#ebedb8" : "skinD", -0.08, 0.40, side * 0.07, 0.12, 0.023, 0.025, -0.62);
  }
  return finish();
}

function deer(h: RimHabitat, fairy: boolean, along: number, across: number, size: number) {
  const key = fairy ? "fairy-spotted-deer" : "camp-deer";
  const animal = h.animal(key, () => deerBody(fairy), size);
  const head = animal.part("head", () => deerHead(fairy));
  head.position.set(0.41, 1.32, 0);
  const legs = [-1, 1].flatMap(side => [-0.39, 0.29].map(x => {
    const leg = animal.part("leg", () => {
      const { egg, finish } = painter();
      egg(fairy ? "#91afa5" : "kraft", 0, -0.28, 0, 0.045, 0.30, 0.041);
      egg("skinD", 0.015, -0.57, 0, 0.058, 0.045, 0.048);
      return finish();
    });
    leg.position.set(x, 0.61, side * 0.14);
    return leg;
  }));
  const phase = h.rng.range(0, TAU);
  animal.animate(t => {
    const u = t * 0.27 + phase;
    // Slow strolls alternate with grazing; phase speed eases to zero at each stop.
    const motion = u + 0.85 * Math.sin(u);
    const walking = (1 + Math.cos(u)) / 2;
    h.place(animal.body, along + Math.sin(motion) * 3.3, across + Math.cos(motion) * 0.065,
      0.015, Math.cos(motion) * 3.3, -Math.sin(motion) * 0.87);
    head.rotation.z = -0.72 * (1 - walking);
    head.rotation.y = Math.sin(t * 0.37 + phase) * 0.13;
    legs.forEach((leg, i) => { leg.rotation.z = Math.sin(t * 3.6 + phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.23 * walking; });
  });
}

function camp(h: RimHabitat) {
  const rocks = h.zone(["granitePeak", "rock"]);
  const pines = h.zone(["pine"]);
  // Use the existing painted goat kit; its body is authored about the rear hip.
  const geometry = goatGeometries({ fur: "oat", patch: "skinD", horns: true });
  geometry.body.translate(-0.2, 0.42, 0);
  for (let i = 0; i < 2; i++) {
    const along = -3.8 + i * 1.9;
    const rock = h.animal("camp-goat-rock", () => {
      const { egg, finish } = painter(0.6);
      egg("stone", 0, 0.12, 0, 0.85, 0.30, 0.63);
      egg("soft", -0.47, 0.06, 0.35, 0.36, 0.19, 0.32);
      return finish();
    });
    rocks.place(rock.body, along, 0.32, 0, 1, 0);
    const goat = h.animal("camp-goat", () => geometry.body, 1.8);
    const head = goat.part("head", () => geometry.head);
    head.position.set(0.27, 0.62, 0);
    const tail = goat.part("tail", () => geometry.tail);
    tail.position.set(-0.3, 0.6, 0);
    for (const side of [-1, 1]) for (const x of [-0.19, 0.18]) {
      const leg = goat.part("leg", () => geometry.leg);
      leg.position.set(x, 0.40, side * 0.085);
    }
    goat.animate(t => {
      const step = t * 0.85 + i;
      rocks.place(goat.body, along + Math.sin(step) * 0.45, 0.32, 0.40, Math.cos(step), 0);
      head.rotation.z = -0.22 + Math.sin(t * 0.65 + i * 2) * 0.23;
      head.rotation.y = Math.sin(t * 0.34 + i) * 0.25;
      tail.rotation.z = Math.sin(t * 2.5 + i) * 0.16;
    });
  }
  deer(h, false, 2.2, 0.19, 1.65);
  for (let i = 0; i < 2; i++) {
    const squirrel = h.animal("camp-squirrel", () => {
      const { egg, finish } = painter();
      egg("rust", 0, 0.22, 0, 0.22, 0.19, 0.12);
      egg("oat", 0.13, 0.26, 0, 0.10, 0.14, 0.10);
      egg("rust", 0.17, 0.43, 0, 0.12, 0.11, 0.10);
      egg("rust", -0.26, 0.39, 0, 0.14, 0.32, 0.14, -0.35);
      egg("kraft", -0.23, 0.65, 0, 0.15, 0.17, 0.13);
      for (const side of [-1, 1]) {
        egg("rust", 0.12, 0.55, side * 0.065, 0.035, 0.09, 0.03);
        egg("graphite", 0.23, 0.45, side * 0.081, 0.02, 0.025, 0.014);
        egg("skinD", 0.05, 0.04, side * 0.08, 0.12, 0.035, 0.04);
      }
      return finish();
    }, 1.2, true);
    const phase = h.rng.range(0, TAU);
    squirrel.animate(t => {
      const u = t * 0.42 + phase, scurry = Math.max(0, Math.sin(u));
      pines.place(squirrel.body, -2 + i * 4.5 + Math.sin(u) * 2.4, 0.35 + Math.cos(u) * 0.06,
        Math.abs(Math.sin(t * 8 + phase)) * 0.09 * scurry, 2.4 * Math.cos(u), -0.8 * Math.sin(u));
      squirrel.body.rotation.z = Math.sin(t * 7 + phase) * 0.07 * scurry;
    });
  }
  const owl = h.animal("camp-scops-owl", () => owlBody(false), 1.7, true);
  const head = owl.part("head", () => owlHead(false));
  head.position.y = 0.31;
  const lids = owl.part("lids", () => owlLids(false));
  lids.position.y = 0.31;
  owl.part("stump", () => {
    const { egg, finish } = painter();
    egg("skinD", 0, -0.40, 0, 0.15, 0.4, 0.14);
    egg("kraft", 0, -0.025, 0, 0.17, 0.035, 0.15);
    return finish();
  });
  h.zone(["pine"]).place(owl.body, -0.3, 0.39, 1.36, 1, 0);
  owl.animate(t => {
    head.rotation.y = lids.rotation.y = Math.sin(t * 0.48) * 0.65;
    lids.visible = t % 5.7 > 5.48;
  });
}

function fairy(h: RimHabitat) {
  const groves = h.zone(["giantMushroom", "mossMound"]);
  const crystals = h.zone(["crystal"]);
  deer(h, true, -2.3, 0.22, 1.75);
  deer(groves, true, 2.7, 0.32, 1.3);
  for (let i = 0; i < 4; i++) {
    const moth = h.animal("fairy-moth", () => {
      const { egg, finish } = painter(0.65);
      egg("oat", 0, 0, 0, 0.12, 0.035, 0.04);
      for (const s of [-1, 1]) egg("kraft", 0.12, 0.035, s * 0.04, 0.055, 0.008, 0.011, 0.4);
      return finish();
    }, 1.5, true);
    const wings = [-1, 1].map(s => moth.part(`wing:${s}`, () => wing(s, false)));
    const phase = h.rng.range(0, TAU);
    moth.animate(t => {
      const u = t * 0.55 + phase;
      groves.place(moth.body, -4 + i * 2.6 + Math.cos(u) * 2.5, 0.27 + Math.sin(u) * 0.11,
        1.05 + Math.sin(u * 2) * 0.35, -2.5 * Math.sin(u), 1.47 * Math.cos(u));
      wings.forEach((w, j) => { w.rotation.x = (j ? 1 : -1) * Math.sin(t * 16 + phase) * 0.8; });
    });
  }
  for (let i = 0; i < 7; i++) {
    const fly = h.animal("fairy-firefly", () => {
      const { egg, finish } = painter(0.6);
      egg("skinD", 0.025, 0, 0, 0.055, 0.028, 0.03);
      egg("#eff5a4", -0.04, 0, 0, 0.05, 0.037, 0.037);
      return finish();
    }, 1, true);
    const phase = h.rng.range(0, TAU);
    fly.animate(t => {
      const u = t * 0.36 + phase;
      crystals.place(fly.body, -4.3 + i * 1.4 + Math.sin(u) * 1.5, 0.30 + Math.cos(u * 1.3) * 0.08,
        0.6 + (i % 3) * 0.3 + Math.sin(u * 2) * 0.16, Math.cos(u), -Math.sin(u));
      fly.body.scale.setScalar(0.65 + 0.35 * (1 + Math.sin(t * 2.1 + phase)) / 2);
    });
  }
  for (let i = 0; i < 2; i++) {
    const snail = h.animal("fairy-snail", snailBody, 1.4, true);
    snail.animate(t => groves.place(snail.body, -1 + i * 3 + Math.sin(t * 0.05 + i) * 0.9, 0.15, 0.01, Math.cos(t * 0.05 + i), 0));
  }
}

function zen(h: RimHabitat) {
  // The owner supplies a miniature real pond if scenery has none. Never swim on land.
  const pond = h.ponds[0];
  if (pond) {
    const lift = pond.lift ?? 0;
    for (let i = 0; i < 4; i++) {
      const fish = h.animal(`zen-koi:${i % 2}`, () => koiBody(i % 2 === 1), 1.3);
      const tail = fish.part("tail", koiTail);
      tail.position.x = -0.35;
      // Match the opaque gouache water surface used by the existing koi provider.
      fish.body.scale.y *= 0.15;
      const phase = h.rng.range(0, TAU), radius = 0.28 + i * 0.07;
      fish.animate(t => {
        const u = t * 0.23 + phase;
        fish.body.position.set(pond.x + Math.cos(u) * pond.a * radius, lift + 0.08, pond.z + Math.sin(u) * pond.b * radius);
        face(fish.body, -Math.sin(u) * pond.a, Math.cos(u) * pond.b);
        tail.rotation.y = Math.sin(t * 7 + phase) * 0.35;
      });
    }
    for (let i = 0; i < 3; i++) {
      const frog = h.animal("zen-frog", frogBody, 1.25, true);
      const a = i * 2.3, x = pond.x + Math.cos(a) * (pond.a + 0.25), z = pond.z + Math.sin(a) * (pond.b + 0.25);
      frog.animate(t => {
        const hop = Math.max(0, Math.sin((t + i * 3) * 0.65)) ** 12;
        frog.body.position.set(x - Math.cos(a) * hop * 0.2, lift + 0.02 + hop * 0.18, z - Math.sin(a) * hop * 0.2);
        face(frog.body, -Math.cos(a), -Math.sin(a));
        frog.body.scale.y = 1.25 * (1 + Math.sin(t * 2 + i) * 0.025);
      });
    }
    for (let i = 0; i < 3; i++) {
      const fly = h.animal("zen-dragonfly", dragonflyBody, 1, true);
      const wings = [-1, 1].map(s => fly.part(`wing:${s}`, () => shoreWing(s, true)));
      const phase = h.rng.range(0, TAU);
      fly.animate(t => {
        const u = t * 0.65 + phase;
        fly.body.position.set(pond.x + Math.cos(u) * pond.a * 0.75, 0.75 + Math.sin(u * 3) * 0.15, pond.z + Math.sin(u) * pond.b * 0.75);
        face(fly.body, -Math.sin(u) * pond.a, Math.cos(u) * pond.b);
        wings.forEach((w, j) => { w.rotation.x = (j ? 1 : -1) * Math.sin(t * 45 + phase) * 0.35; });
      });
    }
  }
  const bamboo = h.zone(["bamboo", "karst"]);
  for (let i = 0; i < 3; i++) {
    const bird = h.animal("zen-sparrow", () => birdBody(false), 1.15, true);
    const phase = h.rng.range(0, TAU);
    bird.animate(t => {
      const u = t * 0.5 + phase, hop = Math.max(0, Math.sin(t * 4 + phase));
      bamboo.place(bird.body, -3.8 + i * 3.5 + Math.sin(u) * 2, 0.18 + i * 0.035 + Math.cos(u) * 0.035,
        hop * hop * 0.12, 2 * Math.cos(u), -0.47 * Math.sin(u));
      bird.body.rotation.z = hop < 0.05 ? -0.16 * Math.sin(t * 3 + phase) ** 2 : 0;
    });
  }
}

export const FOREST_HABITATS = { camp, fairy, zen } satisfies Record<
  "camp" | "fairy" | "zen", (habitat: RimHabitat) => void
>;
