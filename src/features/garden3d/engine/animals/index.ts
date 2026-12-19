import * as THREE from "three";
import { windmillSpot } from "../../placement";
import { ANIMALS, type Animal } from "../../unlocks";
import { Batches } from "../batches";
import { personMat } from "../kit";
import { gouacheMaterial } from "../look";
import { LOT } from "../plot";
import { hashStr, RNG } from "../rng";
import { fencePerches, findHabitats, topOf, type IslandModel, type Nav, type Scenery } from "./habitats";
import {
  chooseFlower,
  extendTrail,
  followTrail,
  koiCurve,
  spawnCounts,
  type Ground,
  type Point,
  type Trail,
} from "./placement";
import { eagle, face, owl } from "./raptors";
import {
  beeBody,
  birdBody,
  fowlBody,
  fowlFoot,
  frogBody,
  hedgehogBody,
  koiBody,
  koiTail,
  snailBody,
  wing,
} from "./shapes";

export type View = { ppm: number; target: THREE.Vector3 };
type Tick = (dt: number, time: number, view: View) => void;
type FlowerPlots = () => Point[][];
type Actor = { body: THREE.Object3D; tick: Tick };
type Habitat = ReturnType<typeof findHabitats>;
const TAU = 2 * Math.PI;
const SPEED = [0, 1, 1];
// The ported factory infers its nullable options from their defaults.
const animalMaterial = gouacheMaterial as unknown as (options: {
  vertexColors: boolean;
  lit: number;
  deep: number;
  shade: number;
  key: string;
  shell: { color: string; width: number };
}) => THREE.ShaderMaterial;

export class Population {
  readonly group = new THREE.Group();
  readonly actors: Actor[] = [];
  private readonly batches: Batches;
  private time = 0;

  constructor(root: THREE.Group, capacity: number, water = false) {
    const material = water
      ? () =>
          animalMaterial({
            vertexColors: true,
            lit: 1,
            deep: 0,
            shade: 0,
            key: "pond-koi",
            shell: { color: "bay", width: 0.009 },
          })
      : personMat;
    this.batches = new Batches(this.group, material, capacity);
    root.add(this.group);
  }

  part(parent: THREE.Object3D, key: string, shape: () => THREE.BufferGeometry) {
    return this.batches.part(parent, key, shape);
  }

  body(key: string, shape: () => THREE.BufferGeometry) {
    const body = new THREE.Object3D();
    this.part(body, key, shape);
    return body;
  }

  paint() {
    this.batches.paint(this.actors.map((actor) => actor.body));
  }

  update(dt: number, view: View) {
    this.time += dt;
    for (const actor of this.actors) actor.tick(dt, this.time, view);
    this.paint();
  }

  dispose() {
    this.batches.dispose();
    this.group.removeFromParent();
  }
}

function bee(pop: Population, rnd: RNG, home: Point, flowers: FlowerPlots, ox: number, oz: number, oy: number, angle: number) {
  const body = pop.body("bee", beeBody);
  const wings = [-1, 1].map((side) => {
    const part = pop.part(body, `wing:${side}`, () => wing(side, true));
    part.position.set(0, 0.042, side * 0.025);
    return part;
  });
  const start = new THREE.Vector3().fromArray(home),
    from = start.clone(),
    to = start.clone();
  body.position.copy(start);
  body.position.x += rnd.range(-0.34, 0.34);
  body.position.z += rnd.range(-0.23, 0.23);
  start.copy(body.position);
  let phase = "home",
    elapsed = 0,
    duration = rnd.range(0.5, 3.9);
  const seed = rnd.f() * TAU;

  function fly(destination: THREE.Vector3, next: string) {
    from.copy(body.position);
    to.copy(destination);
    face(body, to.x - from.x, to.z - from.z);
    elapsed = 0;
    duration = Math.max(0.5, from.distanceTo(to) / 7.2);
    phase = next;
  }

  pop.actors.push({
    body,
    tick(dt, t) {
      elapsed += dt;
      if (phase === "home" && elapsed >= duration) {
        const bloom = chooseFlower(flowers(), () => rnd.f());
        if (!bloom) {
          elapsed = 0;
          duration = 2;
          return;
        }
        const dx = bloom[0] - ox, dz = bloom[2] - oz, c = Math.cos(angle), s = Math.sin(angle);
        fly(new THREE.Vector3(c * dx - s * dz, bloom[1] - oy + 0.23, s * dx + c * dz), "outbound");
      }
      if (phase === "outbound" || phase === "inbound") {
        const u = Math.min(1, elapsed / duration);
        body.position.lerpVectors(from, to, u);
        body.position.y += Math.sin(u * Math.PI) * Math.min(3.8, duration * 2.8);
        if (u === 1) {
          duration = phase === "outbound" ? rnd.range(1.7, 3.9) : rnd.range(0.6, 2.4);
          elapsed = 0;
          phase = phase === "outbound" ? "hover" : "home";
        }
      }
      if (phase === "hover") {
        const a = elapsed * 5 + seed;
        body.position.set(to.x + Math.sin(a) * 0.16, to.y + Math.sin(a * 1.6) * 0.07, to.z + Math.cos(a) * 0.16);
        face(body, Math.cos(a), -Math.sin(a));
        if (elapsed >= duration) fly(start, "inbound");
      }
      const flap = phase === "home" ? 0.27 : Math.sin(t * 71 + seed) * 0.78;
      wings[0]!.rotation.x = flap;
      wings[1]!.rotation.x = -flap;
    },
  });
}

function bird(pop: Population, rnd: RNG, index: number, perches: Point[], start: Point, ox: number, oz: number) {
  const blue = index % 2 === 0;
  const body = pop.body(`bird:${blue}`, () => birdBody(blue));
  const wings = [-1, 1].map((side) => {
    const part = pop.part(body, `wing:${blue}:${side}`, () => wing(side, false, blue));
    part.position.set(-0.014, 0.247, 0.094 * side);
    return part;
  });
  const restWings = () => {
    wings[0]!.rotation.x = -1.34;
    wings[1]!.rotation.x = 1.34;
  };
  restWings();
  const from = new THREE.Vector3().fromArray(start),
    to = from.clone();
  body.position.copy(from);
  body.rotation.y = rnd.range(-0.9, 0.65);
  let perched = start,
    elapsed = 0,
    duration = 0,
    rest = 0.3;
  pop.actors.push({
    body,
    tick(dt, t, view) {
      if (!duration) {
        rest -= dt;
        const close = view.ppm >= 44 && Math.hypot(view.target.x - ox - from.x, view.target.z - oz - from.z) < 7;
        if (rest > 0 || !close) return;
        const other = perches.filter((p) => p !== perched && Math.hypot(p[0] - from.x, p[2] - from.z) > 6);
        const next = rnd.pick(other) as Point | undefined;
        if (!next) return;
        perched = next;
        to.fromArray(next);
        duration = Math.max(1.4, from.distanceTo(to) / 7);
        elapsed = 0;
        face(body, to.x - from.x, to.z - from.z);
      }
      elapsed += dt;
      const u = Math.min(1, elapsed / duration);
      body.position.lerpVectors(from, to, u);
      body.position.y += Math.sin(Math.PI * u) ** 0.65 * 4.3;
      wings[0]!.rotation.x = Math.sin(t * 27 + index) * 0.92;
      wings[1]!.rotation.x = -wings[0]!.rotation.x;
      body.rotation.z = (0.5 - u) * 0.42;
      if (u >= 1) {
        from.copy(to);
        duration = 0;
        rest = rnd.range(4, 8);
        body.rotation.z = 0;
        restWings();
      }
    },
  });
}

function frog(pop: Population, rnd: RNG, pads: Point[], index: number) {
  const body = pop.body("frog", frogBody);
  let at = index % pads.length,
    next = at,
    wait = rnd.range(3.5, 10),
    jump = 0;
  body.position.fromArray(pads[at]!);
  body.rotation.y = rnd.range(-0.8, 0.8);
  pop.actors.push({
    body,
    tick(dt) {
      if (!jump) {
        wait -= dt;
        if (wait > 0) return;
        next = (at + 1 + rnd.int(pads.length - 1)) % pads.length;
      }
      jump += dt;
      const [ax, ay, az] = pads[at]!,
        [bx, by, bz] = pads[next]!;
      const u = Math.min(1, jump / 0.55);
      const arc = Math.sin(Math.PI * u);
      body.position.set(ax + (bx - ax) * u, ay + (by - ay) * u + arc * 0.53, az + (bz - az) * u);
      face(body, bx - ax, bz - az);
      body.rotation.z = arc * (0.28 - u * 0.44);
      if (u >= 1) {
        at = next;
        jump = 0;
        wait = rnd.range(4, 11);
      }
    },
  });
}

function koi(pop: Population, rnd: RNG, { pond }: Habitat["ponds"][number], index: number) {
  const body = pop.body(`koi:${index % 2}`, () => koiBody(index % 2 === 1));
  const tail = pop.part(body, "tail", koiTail);
  tail.position.x = -0.35;
  const a = rnd.f() * TAU,
    phase = rnd.f() * TAU,
    speed = rnd.range(0.34, 0.49) * rnd.sign();
  // The painted pond is opaque. Flatten the fish into its surface and tint the
  // paint with the pond colour so only the submerged silhouette shows.
  body.scale.y = 0.15;
  const pose = (t: number) => {
    const s = a + t * speed;
    const [x, z] = koiCurve(pond, s, phase);
    const [nx, nz] = koiCurve(pond, s + Math.sign(speed) * 0.01, phase);
    body.position.set(x, 0.078 + 0.002 * Math.sin(t * 2 + phase), z);
    face(body, nx - x, nz - z);
    tail.rotation.y = Math.sin(t * 8 + phase) * 0.35;
  };
  pose(0);
  pop.actors.push({
    body,
    tick(_, t) {
      pose(t);
    },
  });
}

function hens(pop: Population, rnd: RNG, nav: Nav, count: number) {
  const trail: Trail = [];
  let route: Ground[] | null = null,
    at: Ground = [0, 0],
    cursor = 0,
    wait = 0;
  const pace = 0.72,
    spacing = 0.38;
  for (let i = 0; i < 40 && !route; i++) {
    const x = (rnd.int(3) - 1.5) * LOT;
    const z = rnd.range(-LOT * 0.9, LOT * 0.9);
    const start: Ground = [x, z],
      end: Ground = [x, z + rnd.sign() * (count * spacing + 1.5)];
    route = nav.route(...start, ...end, SPEED, 2);
    if (route) at = start;
  }
  if (!route) return;
  extendTrail(trail, at);

  function advance(step: number) {
    while (route && step > 1e-6) {
      const next: Ground | undefined = route[cursor + 1];
      if (!next) {
        route = null;
        wait = rnd.range(0.35, 0.9);
        break;
      }
      const dx = next[0] - at[0],
        dz = next[1] - at[1],
        d = Math.hypot(dx, dz);
      if (step >= d) {
        at = next;
        cursor++;
        step -= d;
      } else {
        at = [at[0] + (dx * step) / d, at[1] + (dz * step) / d];
        step = 0;
      }
      extendTrail(trail, at);
    }
  }

  advance(count * spacing);
  const flock = Array.from({ length: count }, (_, i) => {
    const chick = i > 0;
    const body = pop.body(chick ? "chick" : "hen", () => fowlBody(chick));
    if (chick) body.scale.setScalar(0.52 + rnd.f() * 0.1);
    const feet = [-1, 1].map((side) => {
      const foot = pop.part(body, `foot:${side}`, fowlFoot);
      foot.position.set(0.031, 0.199, 0.073 * side);
      return foot;
    });
    return { body, feet };
  });
  function pose(t: number, walking: boolean) {
    const length = trail.at(-1)!.distance;
    while (trail.length > 2 && trail[1]!.distance < length - count * spacing) trail.shift();
    flock.forEach(({ body, feet }, i) => {
      const pos = followTrail(trail, length - i * spacing);
      const stride = walking ? Math.sin(t * (i ? 20 : 13) - i * 1.7) : 0;
      body.position.set(pos.x, 0.031 + Math.abs(stride) * 0.024 + (nav.deckHeight?.(pos.x, pos.z) ?? 0), pos.z);
      body.rotation.y = pos.heading;
      feet[0]!.rotation.z = stride * 0.48;
      feet[1]!.rotation.z = -stride * 0.48;
    });
  }
  pose(0, false);
  flock.forEach(({ body }, i) =>
    pop.actors.push({
      body,
      tick(dt, t) {
        if (i) return;
        wait -= dt;
        if (!route && wait <= 0) {
          const goal = nav.pick(...at, 4, 11, () => rnd.f(), 2);
          route = goal && nav.route(...at, ...goal, SPEED, 2);
          cursor = 0;
          if (!route) wait = 1;
        }
        const walking = !!route;
        advance(dt * pace);
        pose(t, walking);
      },
    }),
  );
}

function hedgehog(pop: Population, rnd: RNG, nav: Nav, bushes: Habitat["bushes"]) {
  const body = pop.body("hedgehog", hedgehogBody);
  let next = rnd.int(bushes.length);
  const start = bushes[next]!.approach;
  let route: Ground[] = [],
    wait = 2,
    hidden = false,
    seekingShelter = false;
  body.position.set(start[0], 0.034, start[1]);
  pop.actors.push({
    body,
    tick(dt, t) {
      if (!route.length) {
        wait -= dt;
        if (wait > 0) {
          if (hidden) body.position.y = Math.max(-0.37, body.position.y - dt * 0.8);
          return;
        }
        const x = body.position.x,
          z = body.position.z;
        next = (next + 1 + rnd.int(Math.max(1, bushes.length - 1))) % bushes.length;
        const shelter = bushes[next]!.hide;
        const goal =
          Math.hypot(shelter[0] - x, shelter[1] - z) > 1 ? shelter : nav.pick(x, z, 1.3, 4, () => rnd.f());
        seekingShelter = goal === shelter;
        route = goal ? (nav.route(x, z, ...goal, SPEED) ?? []).slice(1) : [];
        if (!route.length) wait = 1;
      }
      const point = route[0];
      if (!point) return;
      const dx = point[0] - body.position.x,
        dz = point[1] - body.position.z,
        d = Math.hypot(dx, dz);
      const step = dt * 0.62;
      face(body, dx, dz);
      if (d <= step) {
        body.position.x = point[0];
        body.position.z = point[1];
        route.shift();
        if (!route.length) {
          hidden = seekingShelter;
          wait = hidden ? rnd.range(2, 5) : rnd.range(0.5, 1.2);
        }
      } else {
        body.position.x += (dx * step) / d;
        body.position.z += (dz * step) / d;
      }
      const floor = 0.036 + (nav.deckHeight?.(body.position.x, body.position.z) ?? 0);
      body.position.y = Math.min(floor + Math.abs(Math.sin(t * 10)) * 0.035, body.position.y + dt * 1.5);
    },
  });
}

function snail(pop: Population, rnd: RNG, stone: NonNullable<Habitat["stone"]>) {
  const body = pop.body("snail", snailBody);
  const heading = rnd.range(-0.7, 0.3);
  const pose = (t: number) => {
    const offset = Math.sin(t * 0.13 + 0.2) * stone.radius * 0.37;
    body.position.set(
      stone.x + offset * Math.cos(heading),
      stone.height - (0.52 * offset * offset) / stone.radius + 0.004,
      stone.z - offset * Math.sin(heading),
    );
    body.rotation.y = Math.cos(t * 0.13 + 0.2) >= 0 ? heading : heading + Math.PI;
    body.rotation.z = (-offset / stone.radius) * 0.43;
  };
  pose(0);
  pop.actors.push({
    body,
    tick(_, t) {
      pose(t);
    },
  });
}

export class GardenAnimals {
  private readonly islands = new Map<
    string,
    {
      scenery: Scenery;
      nav: Nav;
      ox: number;
      oz: number;
      oy: number;
      habitat: Habitat;
      fences: Point[];
      plots: IslandModel["plots"];
      island: IslandModel;
      /** The team's great tree, rebuilt as it grows. */
      tree: () => THREE.Mesh | undefined;
      population: Map<Animal, Population>;
    }
  >();

  constructor(private root: THREE.Group) {}

  sync(
    model: { islands: IslandModel[] },
    sources: Map<string, { scenery: Scenery; nav: Nav; lift?: THREE.Group; centre?: { solidMesh?: THREE.Mesh } | null }>,
    heads: Map<string, Point[]>,
  ) {
    for (const [tid, site] of this.islands) {
      const source = sources.get(tid),
        island = model.islands.find((i) => i.tid === tid);
      if (
        source &&
        island &&
        source.scenery === site.scenery &&
        source.nav === site.nav &&
        island.ox === site.ox &&
        island.oz === site.oz &&
        island.oy === site.oy
      )
        continue;
      for (const pop of site.population.values()) pop.dispose();
      this.islands.delete(tid);
    }
    for (const island of model.islands) {
      const { tid, ox, oz, oy } = island;
      const seed = `island:${island.ring}:${island.wild}:${tid}`;
      const counts = spawnCounts(seed);
      const source = sources.get(tid);
      if (!source) continue;
      let site = this.islands.get(tid);
      const fences = fencePerches(island);
      if (!site) {
        const { scenery, nav } = source;
        site = {
          scenery,
          nav,
          ox,
          oz,
          oy,
          habitat: findHabitats(island, scenery, nav),
          fences,
          plots: island.plots,
          island,
          tree: () => sources.get(tid)?.centre?.solidMesh,
          population: new Map(),
        };
        this.islands.set(tid, site);
      }
      site.plots = island.plots;
      site.island = island;
      const { habitat, population, nav } = site;
      if (JSON.stringify(site.fences) !== JSON.stringify(fences)) {
        for (const species of ["birds", "owls"] as const) {
          population.get(species)?.dispose();
          population.delete(species);
        }
        site.fences = fences;
      }
      const flowers = () =>
        site.plots.flatMap(({ pid }) => {
          const plot = heads.get(pid);
          return plot ? [plot] : [];
        });
      // the owls keep a fence post (one of the farm's) and the trees the birds do not start on
      const homes = [site.fences.at(-1), ...habitat.trees.slice(2).reverse()].filter((p): p is Point => !!p);
      const perches = [...site.fences, ...habitat.trees];
      const open = perches.filter((p) => !homes.slice(0, counts.owls).includes(p));
      const lookout = site;
      // the windmill and the tallest tree there is
      const eaglePerches = () => {
        const out: Point[] = [];
        const { x, z } = windmillSpot(tid, lookout.island.wild);
        out.push([x, 5.35, z]);
        const top = topOf(lookout.tree(), ox, oz, -0.3, 0.2);
        if (top) out.push([-0.3, top - 0.08, 0.2]);
        return out;
      };
      for (const species of ANIMALS) {
        const count = counts[species],
          existing = population.get(species);
        if (!count) {
          existing?.dispose();
          population.delete(species);
          continue;
        }
        if (existing) continue;
        // on the island's lift, so they keep to its height and bob with it
        const pop = new Population(source.lift ?? this.root, count, species === "koi");
        pop.group.position.set(ox, 0, oz);
        const rnd = new RNG(hashStr(`${seed}:${species}`));
        const taken = new Set<Point>();
        for (let i = 0; i < count; i++) {
          const habitatIndex = i % Math.max(1, habitat.ponds.length);
          const water = habitat.ponds[habitatIndex];
          switch (species) {
            case "bees":
              if (habitat.hives.length) bee(pop, rnd, habitat.hives[i % habitat.hives.length]!, flowers, ox, oz, oy, source.lift?.rotation.y ?? 0);
              break;
            case "birds": {
              const perch =
                i % 2 === 0 && site.fences.length
                  ? site.fences[(i / 2) % site.fences.length]
                  : habitat.trees[Math.floor(i / 2) % habitat.trees.length];
              if (perch) bird(pop, rnd, i, open, perch, ox, oz);
              break;
            }
            case "frogs":
              if (i === 0 && habitat.frogPads.length) frog(pop, rnd, habitat.frogPads, 0);
              else if (water) frog(pop, rnd, water.pads, Math.floor(i / habitat.ponds.length));
              break;
            case "koi":
              if (water) koi(pop, rnd, water, i);
              break;
            case "hens":
              if (i === 0) hens(pop, rnd, nav, count);
              break;
            case "hedgehog":
              if (habitat.bushes.length) hedgehog(pop, rnd, nav, habitat.bushes);
              break;
            case "snail":
              if (habitat.stone) snail(pop, rnd, habitat.stone);
              break;
            case "owls":
              if (homes[i]) owl(pop, rnd, i % 2 === 1, open, homes[i]!, taken);
              break;
            case "eagle":
              eagle(pop, rnd, island.half * 0.45, eaglePerches);
              break;
          }
        }
        pop.paint();
        population.set(species, pop);
      }
    }
  }

  update(dt: number, view: View, moving: boolean, visible: boolean) {
    for (const { population } of this.islands.values())
      for (const pop of population.values()) {
        pop.group.visible = visible;
        if (moving && visible) pop.update(dt, view);
      }
  }

  subject(species: Animal) {
    for (const site of this.islands.values()) {
      const pop = site.population.get(species);
      const body = pop?.actors[0]?.body;
      if (body)
        return body.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.15, 0));
    }
  }

  dispose() {
    for (const { population } of this.islands.values()) for (const pop of population.values()) pop.dispose();
    this.islands.clear();
  }
}
