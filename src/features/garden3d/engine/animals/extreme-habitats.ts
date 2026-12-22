import { RIM } from "../../layout";
import { WATER_Y } from "../../river";
import { eyes, point } from "../farm";
import { rgb } from "../palette";
import type { RimHabitat } from "./rim-habitat";
import { birdBody, painter, sandCrab } from "./shapes";

type Animal = ReturnType<RimHabitat["animal"]>;
const TAU = Math.PI * 2;

function fox(fennec: boolean) {
  const { b, egg, finish } = painter();
  const coat = fennec ? "#dfc38b" : "#e0e5e1";
  egg(coat, -0.08, 0.40, 0, 0.42, 0.22, 0.20);
  egg(fennec ? "butter" : "card", 0.16, 0.36, 0, 0.23, 0.19, 0.18);
  egg(coat, 0.30, 0.60, 0, 0.20, 0.18, 0.16);
  egg("oat", 0.48, 0.54, 0, 0.18, 0.075, 0.095);
  egg("graphite", 0.63, 0.55, 0, 0.034, 0.032, 0.04);
  for (const s of [-1, 1]) {
    point(b, 0.25, 0.71, s * 0.12, fennec ? 0.40 : 0.18, fennec ? 0.11 : 0.075, rgb(coat), -0.05, s * 0.05);
    point(b, 0.28, 0.72, s * 0.12, fennec ? 0.29 : 0.11, fennec ? 0.064 : 0.038, rgb("skinC"), -0.05, s * 0.04);
  }
  eyes(b, 0.42, 0.64, 0.13, 0.026);
  return finish();
}

function foxTail(fennec: boolean) {
  const { egg, finish } = painter();
  egg(fennec ? "#dfc38b" : "#d6dfdf", -0.23, 0, 0, 0.34, 0.14, 0.14, -0.24);
  egg(fennec ? "skinD" : "card", -0.49, 0.06, 0, 0.14, 0.11, 0.11, -0.24);
  return finish();
}

function ungulate(camel: boolean, head: boolean) {
  const { b, egg, finish } = painter();
  const coat = camel ? "#c9a16c" : "#8b7767";
  if (!head) {
    egg(coat, -0.12, 1.0, 0, 0.73, 0.40, 0.33);
    if (camel) {
      egg("#b48d5e", -0.23, 1.42, 0, 0.35, 0.42, 0.28);
      egg(coat, -0.18, 1.52, 0, 0.29, 0.30, 0.24);
    } else {
      egg("oat", 0.36, 1.04, 0, 0.25, 0.38, 0.29, -0.2);
      egg("card", -0.78, 1.05, 0, 0.17, 0.13, 0.17, 0.25);
    }
    egg(coat, -0.80, 0.86, 0, 0.20, 0.052, 0.06, 0.8);
  } else {
    egg(coat, 0.08, 0.26, 0, 0.17, camel ? 0.56 : 0.35, 0.17, -0.35);
    const y = camel ? 0.76 : 0.56;
    egg(coat, 0.27, y, 0, 0.24, 0.16, 0.16);
    egg(camel ? "#e0bd8a" : "skinD", 0.47, y - 0.07, 0, 0.21, 0.11, 0.14);
    for (const s of [-1, 1]) {
      egg(coat, 0.14, y + 0.12, s * 0.18, 0.13, 0.055, 0.09, -0.45);
      if (!camel) {
        // Branched antlers have a broad silhouette even at overview scale.
        point(b, 0.15, y + 0.12, s * 0.13, 0.57, 0.035, rgb("kraft"), -0.26, s * 0.20);
        for (let j = 0; j < 3; j++) point(b, 0.08 - j * 0.07, y + 0.28 + j * 0.13, s * (0.17 + j * 0.05), 0.20, 0.024, rgb("kraft"), 0.17, s * 0.035);
      }
    }
    eyes(b, 0.37, y + 0.04, 0.14, 0.026);
  }
  return finish();
}

function foot(length: number, color: string, hoof = false) {
  const { egg, finish } = painter(0.7);
  egg(color, 0, -length / 2, 0, 0.055, length / 2, 0.05);
  egg(hoof ? "skinD" : color, 0.035, -length + 0.035, 0, 0.095, 0.045, 0.07);
  return finish();
}

/** Ellipses stay on the flat land; the eased clock gives each walk a browsing pause. */
function roam(h: RimHabitat, animal: Animal, x: number, across: number, speed: number, span = 2.3, hop = false) {
  const phase = h.rng.range(0, TAU);
  animal.animate(t => {
    const clock = t * speed + phase;
    const u = clock + 0.85 * Math.sin(clock);
    const activity = (1 + 0.85 * Math.cos(clock)) / 1.85;
    const bounce = hop ? Math.max(0, Math.sin(t * 5 + phase)) ** 2 * 0.18 * activity : 0;
    h.place(animal.body, x + Math.sin(u) * span, across + Math.cos(u) * 0.048, bounce,
      Math.cos(u) * span, -Math.sin(u) * 0.048 * RIM);
  });
  return phase;
}

function walkingFox(h: RimHabitat, fennec: boolean, x: number, across: number) {
  const key = fennec ? "extreme-fennec" : "extreme-arctic-fox";
  const animal = h.animal(key, () => fox(fennec), fennec ? 1.1 : 1.35);
  animal.body.name = fennec ? "Fennec fox foraging in sand" : "Arctic fox patrolling the snow";
  const speed = 0.29;
  const phase = roam(h, animal, x, across, speed, 4.2);
  const tail = animal.part("tail", () => foxTail(fennec));
  tail.position.set(-0.40, 0.42, 0);
  const legs = [-1, 1].flatMap(s => [-0.29, 0.23].map((x, i) => {
    const leg = animal.part("leg", () => foot(0.28, fennec ? "#dfc38b" : "#e0e5e1"));
    leg.position.set(x, 0.28, s * 0.13);
    return { leg, offset: (i + (s > 0 ? 1 : 0)) * Math.PI };
  }));
  animal.animate(t => {
    const activity = (1 + 0.85 * Math.cos(t * speed + phase)) / 1.85;
    legs.forEach(({ leg, offset }) => { leg.rotation.z = Math.sin(t * 5 + phase + offset) * 0.4 * activity; });
    tail.rotation.y = Math.sin(t * 2 + phase) * 0.22;
  });
}

function browsingHerd(h: RimHabitat, camel: boolean) {
  for (let i = 0; i < 2; i++) {
    const a = h.animal(camel ? "extreme-camel" : "extreme-reindeer", () => ungulate(camel, false), i ? 1.0 : 1.3);
    a.body.name = camel ? "Dromedary browsing the oasis margin" : "Reindeer grazing on tundra";
    const speed = camel ? 0.18 : 0.24;
    const phase = roam(h, a, -2.2 + i * 4.4, 0.21 + i * 0.12, speed, 3.5);
    const head = a.part("head", () => ungulate(camel, true));
    head.position.set(0.40, 1.03, 0);
    const legs = [-1, 1].flatMap(s => [-0.57, 0.35].map((x, j) => {
      const leg = a.part("leg", () => foot(0.8, camel ? "#c9a16c" : "#8b7767", true));
      leg.position.set(x, 0.8, s * 0.23);
      return { leg, offset: (j + (s > 0 ? 1 : 0)) * Math.PI };
    }));
    a.animate(t => {
      const activity = (1 + 0.85 * Math.cos(t * speed + phase)) / 1.85;
      head.rotation.z = -0.12 - (1 - activity) * (camel ? 1.0 : 1.35);
      head.rotation.y = Math.sin(t * 0.4 + phase) * 0.1;
      legs.forEach(({ leg, offset }) => { leg.rotation.z = Math.sin(t * 2 + phase + offset) * 0.23 * activity; });
    });
  }
}

function hare() {
  const { b, egg, finish } = painter();
  egg("#dce3e2", -0.12, 0.28, 0, 0.29, 0.24, 0.19);
  egg("card", 0.17, 0.43, 0, 0.16, 0.16, 0.13);
  for (const s of [-1, 1]) {
    egg("card", 0.13, 0.71, s * 0.075, 0.057, 0.25, 0.04, -0.2);
    egg("skinD", 0.09, 0.91, s * 0.075, 0.045, 0.052, 0.035, -0.2);
    egg("#dce3e2", -0.20, 0.11, s * 0.15, 0.18, 0.12, 0.11);
    egg("card", 0.15, 0.04, s * 0.11, 0.15, 0.045, 0.053);
  }
  egg("card", -0.40, 0.30, 0, 0.10, 0.10, 0.10);
  egg("skinD", 0.32, 0.41, 0, 0.024, 0.02, 0.025);
  eyes(b, 0.24, 0.48, 0.10, 0.026);
  return finish();
}

function snowyOwl(head: boolean) {
  const { b, egg, finish } = painter();
  if (head) {
    egg("card", 0, 0.06, 0, 0.20, 0.18, 0.20);
    for (const s of [-1, 1]) {
      egg("oat", 0.14, 0.08, s * 0.095, 0.07, 0.095, 0.09);
      egg("mustard", 0.20, 0.09, s * 0.095, 0.025, 0.044, 0.042);
      egg("graphite", 0.22, 0.09, s * 0.095, 0.014, 0.03, 0.025);
    }
    egg("graphite", 0.22, 0.01, 0, 0.035, 0.053, 0.03);
  } else {
    egg("#dce3e2", -0.03, 0.30, 0, 0.20, 0.29, 0.20);
    for (const s of [-1, 1]) {
      egg("card", -0.08, 0.28, s * 0.17, 0.14, 0.24, 0.07, -0.18);
      egg("oat", 0.07, 0.025, s * 0.09, 0.09, 0.03, 0.05);
      b.outline = 0;
      for (let j = 0; j < 5; j++) egg("#89979a", -0.08 + (j % 2) * 0.065, 0.17 + j * 0.06, s * 0.227, 0.045, 0.012, 0.009);
      b.outline = 1;
    }
  }
  return finish();
}

function sandLizard() {
  const { b, egg, finish } = painter(0.7);
  egg("#b7a065", 0, 0.10, 0, 0.28, 0.08, 0.10);
  egg("#cdb67c", 0.27, 0.12, 0, 0.14, 0.08, 0.10);
  egg("#b7a065", -0.42, 0.07, 0, 0.33, 0.043, 0.047, -0.07);
  for (const s of [-1, 1]) for (const x of [-0.15, 0.15]) {
    egg("#b7a065", x - 0.05, 0.06, s * 0.14, 0.10, 0.04, 0.09, 0.5);
    egg("#cdb67c", x, 0.026, s * 0.23, 0.11, 0.024, 0.03);
  }
  eyes(b, 0.32, 0.16, 0.075, 0.018);
  return finish();
}

function seaBird(cormorant: boolean) {
  const { b, egg, finish } = painter();
  const coat = cormorant ? "#354b50" : "card";
  egg(coat, -0.06, 0.22, 0, 0.33, 0.18, 0.17);
  egg(coat, cormorant ? 0.20 : 0.24, cormorant ? 0.49 : 0.31, 0, 0.10, cormorant ? 0.29 : 0.12, 0.10, -0.2);
  const y = cormorant ? 0.74 : 0.38;
  egg(coat, 0.28, y, 0, 0.14, 0.11, 0.10);
  egg("mustard", 0.44, y - 0.03, 0, 0.12, 0.031, 0.035);
  egg(cormorant ? "graphite" : "#9aa9ad", -0.40, 0.20, 0, 0.19, 0.035, 0.11, 0.15);
  if (cormorant) for (const s of [-1, 1]) egg("graphite", 0, 0.06, s * 0.10, 0.025, 0.09, 0.025);
  eyes(b, 0.33, y + 0.03, 0.083, 0.021);
  return finish();
}

function seaWing(side: number, cormorant: boolean) {
  const { egg, finish } = painter(0.75);
  egg(cormorant ? "#354b50" : "#c5d0d2", -0.06, 0, side * 0.33, 0.20, 0.035, 0.35);
  egg(cormorant ? "graphite" : "#596b75", -0.19, 0, side * 0.65, 0.12, 0.023, 0.25);
  return finish();
}

function seal() {
  const { b, egg, finish } = painter();
  egg("#899e9f", -0.12, 0.23, 0, 0.66, 0.28, 0.31);
  egg("#b6c4be", 0.09, 0.17, 0, 0.44, 0.17, 0.29);
  egg("#899e9f", 0.47, 0.39, 0, 0.25, 0.25, 0.24);
  for (const s of [-1, 1]) {
    egg("#b6c4be", 0.65, 0.31, s * 0.08, 0.12, 0.085, 0.10);
    egg("#657f85", -0.78, 0.09, s * 0.13, 0.23, 0.047, 0.13, -0.15);
  }
  egg("graphite", 0.73, 0.38, 0, 0.045, 0.035, 0.045);
  eyes(b, 0.60, 0.47, 0.18, 0.033);
  b.outline = 0;
  for (let i = 0; i < 12; i++) egg("#657f85", -0.53 + (i % 4) * 0.23, 0.43 + Math.sin(i * 2) * 0.05, Math.cos(i * 2) * 0.19, 0.052, 0.016, 0.033);
  return finish();
}

export const EXTREME_HABITATS = {
  snow(h: RimHabitat) {
    browsingHerd(h.zone(["pine", "drift"]), false);
    walkingFox(h.zone(["iceSpike", "snowPeak"]), false, 0.3, 0.37);
    for (let i = 0; i < 2; i++) {
      const a = h.animal("extreme-snow-hare", hare, 1.2, true);
      a.body.name = "Snow hare hopping and nibbling";
      roam(h, a, -3.5 + i * 7, 0.17, 0.31, 2.4, true);
    }
    const owl = h.animal("extreme-snowy-owl", () => snowyOwl(false), 1.5, true);
    owl.body.name = "Snowy owl watching the tundra";
    h.zone(["pine", "iceSpike"]).place(owl.body, 3.5, 0.40, 0, -1, 0);
    const head = owl.part("head", () => snowyOwl(true));
    head.position.y = 0.57;
    owl.animate(t => { head.rotation.y = Math.sin(t * 0.45) * 0.9; });
  },
  oasis(h: RimHabitat) {
    browsingHerd(h.zone(["palm", "dune"]), true);
    walkingFox(h.zone(["dune", "mesa"]), true, 0.2, 0.18);
    for (let i = 0; i < 2; i++) {
      const lizard = h.animal("extreme-sand-lizard", sandLizard, 1.1, true);
      lizard.body.name = "Sand lizard basking and darting";
      const phase = h.rng.range(0, TAU);
      lizard.animate(t => {
        const u = t * 0.38 + phase, dart = Math.sin(u) ** 7;
        h.place(lizard.body, -3.5 + i * 7 + dart * 2.2, 0.39, 0, Math.cos(u), 0);
        lizard.body.rotation.z = Math.sin(t * 13 + phase) * 0.025 * Math.abs(dart);
      });
    }
    const shade = h.zone(["palm", "cactus"]);
    for (let i = 0; i < 3; i++) {
      const bird = h.animal("extreme-oasis-bird", () => birdBody(false), 1.1, true);
      bird.body.name = "Desert bird pecking in palm shade";
      roam(shade, bird, -2 + i * 2, 0.31, 0.42, 1.7, true);
      bird.animate(t => { bird.body.rotation.z = Math.max(0, Math.sin(t * 2.3 + i)) * -0.3; });
    }
  },
  lighthouse(h: RimHabitat) {
    const tidePools = h.zone(["headland", "rock"], 0.42);
    const inlet = h.zone([], 0.81);
    for (let i = 0; i < 3; i++) {
      const gull = h.animal("extreme-gull", () => seaBird(false), 1.2);
      gull.body.name = "Gull circling above the coast";
      const phase = h.rng.range(0, TAU);
      const wings = [-1, 1].map(s => gull.part(`wing-${s}`, () => seaWing(s, false)));
      gull.animate(t => {
        const u = t * 0.23 + phase;
        h.place(gull.body, Math.sin(u) * 5.0, 0.48 + Math.cos(u) * 0.20, 3.4 + i * 0.48 + Math.sin(u * 2) * 0.25, 5 * Math.cos(u), -0.20 * RIM * Math.sin(u));
        gull.body.rotation.x = Math.sin(u) * 0.14;
        wings.forEach((w, j) => {
          w.position.y = 0.30;
          w.rotation.x = (j ? 1 : -1) * (0.10 + Math.sin(t * 5 + phase) * 0.30);
        });
      });
    }
    const bird = h.animal("extreme-cormorant", () => seaBird(true), 1.5, true);
    bird.body.name = "Cormorant drying its wings";
    tidePools.place(bird.body, -3.6, 0.40, 0.03, 1, 0.3);
    const wings = [-1, 1].map(s => bird.part(`wing-${s}`, () => seaWing(s, true)));
    bird.animate(t => wings.forEach((w, j) => {
      w.position.y = 0.4;
      w.rotation.x = (j ? 1 : -1) * (0.35 + Math.sin(t * 0.65) * 0.10);
    }));
    // Tide-pool crabs stay above the waterline; the swimmer stays beyond 0.65.
    for (let i = 0; i < 4; i++) {
      const crab = h.animal("extreme-tide-crab", sandCrab, 0.85, true);
      crab.body.name = "Tide-pool crab scuttling along the shore";
      const phase = h.rng.range(0, TAU);
      crab.animate(t => {
        tidePools.place(crab.body, -2.2 + i * 1.5 + Math.sin(t * 0.9 + phase) * 1.0, 0.40 + (i % 2) * 0.02, 0, 0, 1);
        crab.body.rotation.z = Math.sin(t * 12 + phase) * 0.035;
      });
    }
    for (let i = 0; i < 2; i++) {
      const a = h.animal("extreme-harbor-seal", seal, i ? 1.2 : 1.45);
      a.body.name = i ? "Harbor seal resting on the shore" : "Harbor seal swimming offshore";
      const fins = [-1, 1].map(s => {
        const fin = a.part(`flipper-${s}`, () => {
          const { egg, finish } = painter(0.7);
          egg("#657f85", -0.08, 0, s * 0.15, 0.22, 0.045, 0.19);
          return finish();
        });
        fin.position.set(0.15, 0.11, s * 0.20);
        return fin;
      });
      a.animate(t => {
        const u = t * 0.14;
        if (i) inlet.place(a.body, 3.7, 0.36, Math.sin(t * 1.3) * 0.012, -1, 0.2);
        else inlet.place(a.body, Math.sin(u) * 6.5, 0.80 + Math.cos(u) * 0.055, WATER_Y - 0.20 + Math.sin(t * 1.8) * 0.035, 6.5 * Math.cos(u), -0.055 * RIM * Math.sin(u));
        fins.forEach((fin, j) => { fin.rotation.x = (j ? 1 : -1) * Math.sin(t * (i ? 0.8 : 3)) * (i ? 0.08 : 0.35); });
      });
    }
  },
} satisfies Record<"snow" | "oasis" | "lighthouse", (habitat: RimHabitat) => void>;
