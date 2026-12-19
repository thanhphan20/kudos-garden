import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { MOODS } from "./moods";
import { VIEW_F, VIEW_R, VIEW_U } from "./shared";
import {
  BANK_DRIFT,
  cloudWrap,
  lowerClouds,
  shootingStarSchedule,
  skyPose,
} from "./sky-motion";
import { cloudShape } from "./sky-shapes";

describe("sky poses", () => {
  it("raises the sun in the day, then enlarges and lowers it at dusk", () => {
    const morning = skyPose(MOODS.morning.sky);
    const day = skyPose(MOODS.day.sky);
    const dusk = skyPose(MOODS.dusk.sky);
    const night = skyPose(MOODS.night.sky);
    expect(day.sun.y).toBeGreaterThan(morning.sun.y);
    expect(dusk.sun.y).toBeLessThan(morning.sun.y);
    expect(dusk.sun.size).toBeGreaterThan(day.sun.size);
    expect(night.sun.opacity).toBe(0);
    expect(night.moon.y).toBeGreaterThan(dusk.moon.y);
    expect(night.moon.opacity).toBeGreaterThan(dusk.moon.opacity);
    expect(day.moon.opacity).toBe(0);
  });

  it("moves both bodies and cross-fades during an ongoing transition", () => {
    const dusk = skyPose(MOODS.dusk.sky);
    const night = skyPose(MOODS.night.sky);
    const halfway = skyPose([0, 0.5, 0.5]);
    expect(halfway.sun.y).toBeCloseTo((dusk.sun.y + night.sun.y) / 2);
    expect(halfway.moon.y).toBeCloseTo((dusk.moon.y + night.moon.y) / 2);
    expect(halfway.sun.opacity).toBe(0.5);
    expect(halfway.moon.opacity).toBeCloseTo(0.675);
  });
});

it("wraps clouds in either direction with a continuous fade at the seam", () => {
  expect(cloudWrap(0).opacity).toBe(1);
  expect(cloudWrap(1.36).opacity).toBe(0);
  expect(cloudWrap(-1.36).opacity).toBe(0);
  expect(cloudWrap(1.359).opacity).toBeLessThan(0.001);
  expect(cloudWrap(1.361).opacity).toBeLessThan(0.001);
  expect(cloudWrap(1.45).x).toBeCloseTo(-1.27);
  expect(cloudWrap(-1.45).x).toBeCloseTo(1.27);
});

it("schedules reproducible, short bursts 20 to 40 seconds apart", () => {
  const schedule = shootingStarSchedule("sample");
  const replay = shootingStarSchedule("sample");
  let last = 0;
  let count = 0;
  for (let t = 0; t < 180; t += 0.25) {
    const track = schedule(t);
    expect(track).toEqual(replay(t));
    if (!track) continue;
    expect(t - track.start).toBeLessThan(1);
    if (track.start === last) continue;
    expect(track.start - last).toBeGreaterThanOrEqual(20);
    expect(track.start - last).toBeLessThanOrEqual(40);
    last = track.start;
    count++;
  }
  expect(count).toBeGreaterThanOrEqual(4);
});

it("keeps the lower banks under the lawn, however far they drift", () => {
  const cloud = cloudShape();
  cloud.computeBoundingBox();
  const { min, max } = cloud.boundingBox!;
  const facing = new THREE.Matrix4().makeBasis(
    VIEW_R,
    VIEW_U,
    VIEW_F.clone().negate(),
  );
  for (const half of [15, 30, 60, 120]) {
    for (const hub of [false, true]) {
      const island = {
        ox: 0,
        oz: 0,
        half,
        exit: { x: half, z: -half / 2 },
        hub,
      };
      for (const bank of lowerClouds(
        island,
        3 + half * 0.92,
      ) /* cliffDepth */) {
        // The shape's top and sides, rocked and lifted as far as the drift goes.
        const roll = Math.sin(BANK_DRIFT.roll) * Math.max(-min.x, max.x);
        const up = (max.y + BANK_DRIFT.y) * bank.scale.y + roll * bank.scale.x;
        const near = Math.max(-min.z, max.z) * bank.scale.z;
        const top = new THREE.Vector3(0, up, near).applyMatrix4(facing).y;
        expect(bank.center.y + top).toBeLessThan(0);
      }
    }
  }
});
