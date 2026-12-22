import type { BufferGeometry } from "three";
import type { ThemeId } from "../../themes";
import { duckGeometries } from "../critters";
import type { RimHabitat } from "./rim-habitat";
import { beeBody, birdBody, fowlBody, fowlFoot, hedgehogBody, painter, snailBody, wing } from "./shapes";

// Small animals share the open front of the belt with the larger silhouettes.
const overview = new Set(["garden-sheep", "garden-hen", "garden-squirrel", "garden-rabbit", "garden-fruit-bird"]);

function mammal(kind: "sheep" | "rabbit" | "squirrel") {
  const { egg, finish } = painter(0.8);
  const sheep = kind === "sheep", rabbit = kind === "rabbit";
  const coat = sheep ? "oat" : rabbit ? "kraft" : "rust";
  egg(coat, -0.08, 0.35, 0, 0.38, 0.26, 0.23);
  if (sheep) {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      egg(i % 2 ? "card" : "oat", Math.cos(a) * 0.25 - 0.08, 0.43 + Math.sin(a) * 0.13, Math.sin(i * 1.8) * 0.16, 0.15, 0.14, 0.14);
    }
  }
  egg(sheep ? "skinD" : coat, 0.28, 0.46, 0, 0.19, 0.17, 0.15);
  egg(sheep ? "skinD" : "oat", 0.39, 0.4, 0, 0.13, 0.09, 0.10);
  for (const s of [-1, 1]) {
    egg(coat, 0.23, rabbit ? 0.76 : 0.61, s * 0.10, rabbit ? 0.065 : 0.09, rabbit ? 0.27 : 0.08, 0.045, rabbit ? -0.18 : 0.2);
    if (rabbit) egg("skinC", 0.24, 0.78, s * 0.105, 0.027, 0.19, 0.047, -0.18);
    egg("graphite", 0.37, 0.5, s * 0.123, 0.025, 0.026, 0.015);
    for (const x of [-0.28, 0.19]) egg(sheep ? "skinD" : coat, x, 0.105, s * 0.14, 0.07, 0.13, 0.06);
  }
  egg(rabbit ? "card" : coat, -0.43, rabbit ? 0.35 : 0.52, 0, rabbit ? 0.12 : 0.19, rabbit ? 0.12 : 0.36, 0.13, -0.35);
  if (kind === "squirrel") egg("rust", -0.41, 0.8, 0, 0.19, 0.23, 0.16, -0.35);
  return finish();
}

function ladybug() {
  const { egg, finish } = painter(0.65);
  egg("graphite", 0, 0.045, 0, 0.13, 0.045, 0.09);
  egg("red", -0.015, 0.08, 0, 0.12, 0.07, 0.09);
  egg("graphite", 0.11, 0.06, 0, 0.06, 0.05, 0.06);
  for (const s of [-1, 1]) for (const x of [-0.075, 0.015]) egg("graphite", x, 0.132, s * 0.044, 0.025, 0.012, 0.019);
  egg("graphite", -0.02, 0.145, 0, 0.105, 0.008, 0.006);
  return finish();
}

function ground(h: RimHabitat, key: string, geo: () => BufferGeometry, x: number, z: number, size: number, speed = 0.15, hop = false) {
  const a = h.animal(key, geo, size, !overview.has(key));
  const phase = h.rng.range(0, Math.PI * 2);
  const span = key === "garden-snail" || key === "garden-ladybug" ? 0.9 : 2.1;
  a.animate(t => {
    const u = t * speed * 2 + phase, walk = Math.sin(u);
    const y = hop ? Math.pow(Math.max(0, Math.sin(t * 3 + phase)), 2) * 0.17 * Math.abs(Math.cos(u)) : 0;
    h.place(a.body, x + walk * span, z + Math.cos(u) * 0.055, y, Math.cos(u) * span, -Math.sin(u) * 0.74);
    a.body.rotation.z = hop ? 0 : Math.sin(t * 2 + phase) * 0.025;
  });
  return a;
}

function pollinators(h: RimHabitat, butterfly: boolean, count: number, offset = 0, detail = true) {
  for (let i = 0; i < count; i++) {
    const phase = h.rng.range(0, Math.PI * 2), x = offset + (i - (count - 1) / 2) * 1.7;
    const insect = h.animal(butterfly ? "garden-butterfly" : "garden-bee", butterfly ? () => {
      const { egg, finish } = painter(0.6);
      egg("graphite", 0, 0, 0, 0.13, 0.026, 0.028);
      return finish();
    } : beeBody, butterfly ? 1.8 : 1.6, detail);
    const wings = [-1, 1].map(s => insect.part(`garden-${butterfly ? "butterfly" : "bee"}-wing-${s}`, () => wing(s, !butterfly, butterfly)));
    insect.animate(t => {
      const u = t * (butterfly ? 0.58 : 0.8) + phase;
      h.place(insect.body, x + Math.cos(u) * 2.4, 0.27 + Math.sin(u) * 0.10, 0.95 + Math.sin(u * 2) * 0.35, -Math.sin(u) * 2.4, Math.cos(u) * 1.34);
      wings.forEach((w, j) => { w.rotation.x = (j ? 1 : -1) * Math.sin(t * (butterfly ? 15 : 43) + phase) * 0.9; });
    });
  }
}

function birds(h: RimHabitat, airborne = false) {
  for (let i = 0; i < 3; i++) {
    if (!airborne) {
      const bird = ground(h, "garden-fruit-bird", () => birdBody(true), -3 + i * 2.7, 0.28, 1.25, 0.34, true);
      bird.body.name = "Foraging fruit bird";
      continue;
    }
    const bird = h.animal("garden-swallow", () => birdBody(false), 1.25, true);
    const wings = [-1, 1].map(s => bird.part(`swallow-wing-${s}`, () => wing(s, false, true)));
    bird.animate(t => {
      const u = t * 0.48 + i * 1.7;
      h.place(bird.body, Math.cos(u) * 4.6, 0.32 + Math.sin(u) * 0.13, 2.6 + Math.sin(u * 2) * 0.45, -Math.sin(u) * 4.6, Math.cos(u) * 1.74);
      wings.forEach((w, j) => { w.position.y = 0.23; w.rotation.x = (j ? 1 : -1) * (0.25 + Math.sin(t * 9 + i) * 0.65); });
    });
  }
}

export const GARDEN_HABITATS = {
  farm(h: RimHabitat) {
    const yard = h.zone(["hayBale", "hedge"]);
    const pasture = h.zone(["fieldHill"]);
    for (let i = 0; i < 5; i++) {
      const chick = i > 1;
      const bird = ground(yard, chick ? "garden-chick" : "garden-hen", () => fowlBody(chick), -2.7 + i * 1.15, 0.19 + (i % 2) * 0.055, chick ? 1.25 : 1.6, 0.2);
      const feet = [-1, 1].map(s => {
        const foot = bird.part("garden-fowl-foot", fowlFoot);
        foot.position.set(0, 0.18, s * 0.085);
        if (chick) foot.scale.setScalar(0.65);
        return foot;
      });
      bird.animate(t => feet.forEach((f, j) => { f.rotation.z = Math.sin(t * 5 + i + j * Math.PI) * 0.28; }));
    }
    for (let i = 0; i < 2; i++) ground(pasture, "garden-sheep", () => mammal("sheep"), -1.9 + i * 3.8, 0.28, 1.8, 0.17);
    const pond = h.ponds[0];
    if (pond) for (let i = 0; i < 3; i++) {
      const duck = h.animal("garden-mallard", () => duckGeometries({ body: "oat", head: "moss", wing: "skinD" }).body, 1.8, true);
      duck.animate(t => {
        const u = t * 0.19 - i * 0.65;
        duck.body.position.set(pond.x + Math.cos(u) * pond.a * 0.45, (pond.lift ?? 0) + 0.06 + Math.sin(t * 2 + i) * 0.008, pond.z + Math.sin(u) * pond.b * 0.45);
        duck.body.rotation.y = -Math.atan2(Math.cos(u) * pond.b, -Math.sin(u) * pond.a);
      });
    }
    birds(h.zone(["hedge"]), true);
  },
  orchard(h: RimHabitat) {
    const trees = h.zone(["fruitTree", "autumnTree"]);
    for (let i = 0; i < 2; i++) ground(trees, "garden-squirrel", () => mammal("squirrel"), -2.8 + i * 4.4, 0.3, 1.25, 0.36, true);
    birds(h.zone(["autumnTree", "fruitTree"]));
    pollinators(h.zone(["orchardHill"]), false, 3);
    for (let i = 0; i < 2; i++) ground(h, "garden-hedgehog", hedgehogBody, -4 + i * 8, 0.17, 1.5, 0.055);
  },
  meadow(h: RimHabitat) {
    pollinators(h.zone(["flowerHill"]), true, 4, 0, false);
    pollinators(h.zone(["flowerHill"]), false, 3, 0.8);
    for (let i = 0; i < 3; i++) ground(h, "garden-rabbit", () => mammal("rabbit"), -3 + i * 2.8, 0.19, 1.35, 0.24, true);
    birds(h.zone(["loneTree"]), true);
  },
  greenhouse(h: RimHabitat) {
    const rows = h.zone(["cropRows"]);
    for (let i = 0; i < 3; i++) ground(rows, "garden-ladybug", ladybug, -3 + i * 2.8, 0.18, 1.8, 0.09);
    pollinators(h.zone(["cropRows", "terrace"]), false, 3);
    pollinators(h.zone(["terrace"]), true, 3, 0.5, false);
    for (let i = 0; i < 2; i++) ground(h, "garden-snail", snailBody, -2 + i * 4.7, 0.15, 1.6, 0.022);
  },
} satisfies Partial<Record<ThemeId, (habitat: RimHabitat) => void>>;
