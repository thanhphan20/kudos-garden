/** The owls, perched and turning their heads, and the eagle soaring over the island. */
import * as THREE from "three";
import { clock } from "../moods";
import type { RNG } from "../rng";
import type { Point } from "./placement";
import type { Population } from "./index";
import { eagleFlying, eagleHead, eagleSitting, eagleWing, owlBody, owlHead, owlLids, owlWing } from "./shapes";

const TAU = 2 * Math.PI;

export function face(body: THREE.Object3D, dx: number, dz: number) {
  if (dx || dz) body.rotation.y = Math.atan2(-dz, dx);
}

/**
 * A little owl stays where it is; a barn owl glides to another perch now and
 * then. Both look slowly about and blink. At night they are wide awake: their
 * clocks run three times as fast.
 */
export function owl(pop: Population, rnd: RNG, barn: boolean, perches: Point[], start: Point, taken: Set<Point>) {
  taken.add(start);
  const kind = barn ? "barn" : "little";
  const body = pop.body(`owl:${kind}`, () => owlBody(barn));
  body.scale.setScalar(barn ? 1.6 : 1.45);
  body.position.fromArray(start);
  const head = pop.part(body, `owlHead:${kind}`, () => owlHead(barn));
  head.position.set(0.012, 0.31, 0);
  const lids = pop.part(head, `owlLids:${kind}`, () => owlLids(barn));
  lids.visible = false;
  const wings = barn
    ? [-1, 1].map((side) => {
        const wing = pop.part(body, `owlWing:${side}`, () => owlWing(side));
        wing.position.set(0, 0.24, side * 0.09);
        wing.visible = false;
        return wing;
      })
    : [];
  // facing roughly towards us
  const home = -Math.PI / 4 + rnd.range(-0.5, 0.5);
  body.rotation.y = home;

  const from = new THREE.Vector3(),
    to = new THREE.Vector3();
  let perched = start,
    rest = rnd.range(6, 16),
    elapsed = 0,
    duration = 0,
    look = 0,
    lookIn = rnd.range(1, 3),
    blink = rnd.range(1, 4);

  pop.actors.push({
    body,
    tick(dt, t) {
      const pace = clock.night ? 3 : 1;
      lookIn -= dt * pace;
      if (lookIn <= 0) {
        lookIn = rnd.range(2.5, 6);
        look = rnd.range(-1.7, 1.7);
      }
      head.rotation.y += (look - head.rotation.y) * Math.min(1, dt * 2);
      blink -= dt;
      lids.visible = blink < 0;
      if (blink < -0.18) blink = rnd.range(2, 5);
      if (!barn) return;

      if (!duration) {
        rest -= dt * pace;
        if (rest > 0) return;
        // somewhere no other owl is sitting, a fair glide away
        const next = rnd.pick(
          [...perches, start].filter((p) => !taken.has(p) && Math.hypot(p[0] - body.position.x, p[2] - body.position.z) > 6),
        ) as Point | undefined;
        if (!next) {
          rest = 8;
          return;
        }
        taken.delete(perched);
        taken.add((perched = next));
        from.copy(body.position);
        to.fromArray(next);
        duration = Math.max(2, from.distanceTo(to) / 4.5);
        elapsed = 0;
        face(body, to.x - from.x, to.z - from.z);
        look = 0;
      }
      elapsed += dt;
      const u = Math.min(1, elapsed / duration);
      const open = Math.min(1, u * 6, (1 - u) * 6);
      body.position.lerpVectors(from, to, u);
      body.position.y += Math.sin(Math.PI * u) * 2.6;
      // leaning into the glide, wings level, face forward
      body.rotation.z = -1.05 * open;
      head.rotation.z = 1.0 * open;
      wings.forEach((wing, i) => {
        wing.visible = u < 1;
        // slow, soft beats with long glides between
        const beat = Math.sin(t * 6.5) * 0.65 * Math.max(0.15, Math.sin(t * 1.3));
        wing.rotation.set((i ? -1 : 1) * beat, 0, 1.05 * open);
      });
      if (u >= 1) {
        duration = 0;
        rest = rnd.range(12, 30);
        body.rotation.y = home;
      }
    },
  });
}

/**
 * Wide slow circles high over the island, then down onto the windmill or the
 * team's great tree (whichever `perches` offers) to sit a while. The sun casts
 * its soft shadow on the ground, as it does for the trees.
 */
export function eagle(pop: Population, rnd: RNG, radius: number, perches: () => Point[]) {
  const body = new THREE.Object3D();
  body.scale.setScalar(1.35);
  const sitting = pop.part(body, "eagleSitting", eagleSitting);
  const flying = pop.part(body, "eagleFlying", eagleFlying);
  const head = pop.part(body, "eagleHead", eagleHead);
  const wings = [-1, 1].map((side) => {
    const wing = pop.part(body, `eagleWing:${side}`, () => eagleWing(side));
    wing.position.set(0.04, 0.05, side * 0.11);
    return wing;
  });
  const circle = new THREE.Vector3(),
    from = new THREE.Vector3(),
    to = new THREE.Vector3();
  const speed = 3.6 / radius;
  let angle = rnd.f() * TAU,
    state: "soar" | "land" | "sit" | "rise" = "soar",
    elapsed = 0,
    duration = rnd.range(20, 34),
    visit = rnd.int(2),
    heading = 0;
  const around = (t: number) => circle.set(Math.cos(angle) * radius, 15 + Math.sin(t * 0.4) * 0.9, Math.sin(angle) * radius);

  function pose(t: number) {
    const sat = state === "sit";
    sitting.visible = sat;
    flying.visible = !sat;
    head.position.set(sat ? 0.07 : 0.33, sat ? 0.6 : 0.03, 0);
    // on its perch it looks about; in the air it looks where it is going
    head.rotation.y = sat ? Math.sin(t * 0.45) * 0.9 : 0;
    // mostly gliding, with a few strong beats now and then, and many of them on the way up or in
    const busy = state === "rise" || (state === "land" && elapsed > duration * 0.75) ? 1 : Math.max(0, Math.sin(t * 0.7) - 0.82) * 5;
    wings.forEach((wing, i) => {
      wing.visible = !sat;
      wing.rotation.x = (i ? -1 : 1) * (0.12 + Math.sin(t * 6) * 0.5 * busy);
    });
    body.rotation.set(state === "soar" ? 0.22 : 0, heading, 0);
  }

  function fly(destination: THREE.Vector3, seconds: number) {
    from.copy(body.position);
    to.copy(destination);
    duration = seconds;
    elapsed = 0;
    heading = Math.atan2(-(to.z - from.z), to.x - from.x);
  }

  body.position.copy(around(0));
  heading = Math.atan2(-Math.cos(angle), -Math.sin(angle));
  pose(0);
  pop.actors.push({
    body,
    tick(dt, t) {
      elapsed += dt;
      if (state === "soar") {
        angle += dt * speed;
        body.position.copy(around(t));
        heading = Math.atan2(-Math.cos(angle), -Math.sin(angle));
        const spots = elapsed >= duration ? perches() : [];
        const spot = spots[visit % Math.max(1, spots.length)];
        if (spot) {
          visit++;
          state = "land";
          to.fromArray(spot);
          fly(to.clone(), Math.max(4, body.position.distanceTo(to) / 6));
        } else if (elapsed >= duration) elapsed = 0; // nowhere to sit yet
      } else if (state === "sit") {
        if (elapsed >= duration) {
          state = "rise";
          // climb back to the circle a little further round
          angle += 0.9;
          fly(around(t), Math.max(5, body.position.distanceTo(circle) / 5));
        }
      } else {
        const u = Math.min(1, elapsed / duration);
        const ease = u * u * (3 - 2 * u);
        body.position.lerpVectors(from, to, ease);
        // stays high on the way in, and gains height early on the way out
        body.position.y += (state === "land" ? 1 : -0.4) * Math.sin(Math.PI * ease) * 2;
        if (u >= 1) {
          const landed = state === "land";
          state = landed ? "sit" : "soar";
          elapsed = 0;
          duration = landed ? rnd.range(14, 24) : rnd.range(24, 45);
          if (landed) heading = -Math.PI / 4;
        }
      }
      pose(t);
    },
  });
}
