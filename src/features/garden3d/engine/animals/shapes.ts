import type { BufferGeometry } from "three";
import { Builder } from "../builder";
import { turn } from "../critters";
import { rgb } from "../palette";

export function painter(quality = 0.8) {
  const b = new Builder(quality) as Builder & {
    xf: ((vertex: number[]) => number[]) | null;
    outline: number;
  };
  const egg = (color: string, x: number, y: number, z: number, rx: number, ry: number, rz: number, tilt = 0) => {
    b.xf = tilt ? turn(x, y, z, tilt) : null;
    b.ball(x, y, z, rx, ry, rz, 0, rgb(color), {});
    b.xf = null;
  };
  return { b, egg, finish: (): BufferGeometry => b.geometry() };
}

type Painter = ReturnType<typeof painter>;

function eyes({ b, egg }: Painter, x: number, y: number, z: number, size: number) {
  b.outline = 0;
  for (const side of [-1, 1]) {
    egg("graphite", x, y, z * side, size, size, size / 2);
    egg("chalk", x + size * 0.2, y + size * 0.25, (z + size * 0.43) * side, size * 0.28, size * 0.28, size * 0.15);
  }
  b.outline = 1;
}

export function beeBody() {
  const p = painter(0.65);
  const { b, egg, finish } = p;
  // Alternating rings are painted face by face so the stripes hug the abdomen.
  b.xf = (v: number[]) => [v[1], -v[0], v[2], 0];
  b.tube(
    [
      [-0.14, 0.008],
      [-0.11, 0.048],
      [-0.077, 0.062],
      [-0.046, 0.066],
      [-0.016, 0.06],
      [0.022, 0.045],
      [0.057, 0.025],
    ].map(([y, r]) => ({ y, rx: r, rz: r, b0: 0 })),
    10,
    (x: number) => rgb((x > -0.075 && x < -0.046) || (x > -0.016 && x < 0.022) ? "graphite" : "mustard"),
  );
  b.xf = null;
  egg("graphite", 0.062, 0, 0, 0.043, 0.04, 0.044);
  for (const side of [-1, 1]) egg("graphite", 0.094, 0.038, side * 0.023, 0.025, 0.008, 0.008, 0.85);
  return finish();
}

export function wing(side: number, bee: boolean, blue = false) {
  const { egg, finish } = painter(0.7);
  if (bee) {
    egg("mist", -0.035, 0, side * 0.065, 0.055, 0.013, 0.077);
    egg("card", -0.019, 0.008, side * 0.067, 0.026, 0.009, 0.059);
  } else {
    egg(blue ? "bay" : "skinD", -0.061, 0, side * 0.132, 0.125, 0.037, 0.157);
    egg(blue ? "mist" : "oat", -0.059, 0.03, side * 0.128, 0.029, 0.012, 0.09);
  }
  return finish();
}

export function birdBody(blue: boolean) {
  const p = painter();
  const { egg, finish } = p;
  egg(blue ? "olive" : "skinD", -0.034, 0.22, 0, 0.235, 0.15, 0.124, 0.2);
  egg(blue ? "butter" : "oat", 0.052, 0.185, 0, 0.17, 0.131, 0.117, 0.2);
  egg(blue ? "bay" : "skinC", 0.141, 0.342, 0, 0.116, 0.102, 0.094);
  egg(blue ? "card" : "kraft", 0.17, 0.314, 0, 0.095, 0.056, 0.094);
  egg(blue ? "ink" : "skinD", -0.269, 0.183, 0, 0.16, 0.03, 0.07, 0.17);
  egg("graphite", 0.252, 0.325, 0, 0.059, 0.025, 0.027);
  for (const side of [-1, 1]) {
    egg("skinD", 0.025, 0.054, side * 0.048, 0.014, 0.056, 0.013);
    egg("skinD", 0.046, 0.007, side * 0.048, 0.047, 0.009, 0.015);
  }
  eyes(p, 0.194, 0.346, 0.078, 0.023);
  return finish();
}

export function frogBody() {
  const p = painter();
  const { egg, finish } = p;
  egg("olive", -0.052, 0.127, 0, 0.213, 0.135, 0.148);
  egg("sage", 0.104, 0.108, 0, 0.134, 0.099, 0.135);
  egg("moss", 0.124, 0.193, 0, 0.149, 0.073, 0.135);
  for (const side of [-1, 1]) {
    egg("olive", 0.104, 0.244, side * 0.092, 0.066, 0.073, 0.062);
    egg("butter", 0.133, 0.275, side * 0.119, 0.045, 0.04, 0.032);
    egg("moss", -0.117, 0.092, side * 0.133, 0.126, 0.074, 0.065, -0.17);
    egg("olive", 0.14, 0.044, side * 0.119, 0.077, 0.03, 0.039);
  }
  eyes(p, 0.145, 0.277, 0.141, 0.025);
  return finish();
}

export function shoreBird(parrot: boolean) {
  const p = painter(), { egg, finish } = p;
  if (parrot) {
    egg("#d8423d", 0, 0, 0, 0.4, 0.22, 0.22);
    egg("#d92734", 0.29, 0.19, 0, 0.23, 0.22, 0.20);
    egg("card", 0.42, 0.17, 0, 0.12, 0.12, 0.17);
    egg("graphite", 0.52, 0.11, 0, 0.10, 0.13, 0.095, -0.65);
    egg("#406db4", -0.53, -0.08, 0, 0.40, 0.05, 0.13, 0.22);
    eyes(p, 0.42, 0.23, 0.15, 0.027);
  } else {
    egg("#647b8a", -0.12, 0.89, 0, 0.48, 0.22, 0.23, 0.14);
    egg("#415969", -0.28, 0.94, 0, 0.31, 0.14, 0.25, 0.18);
    egg("#d6e0d9", 0.25, 1.13, 0, 0.13, 0.37, 0.11, 0.26);
    egg("#e8e8d9", 0.25, 1.48, 0, 0.10, 0.28, 0.10, -0.24);
    egg("card", 0.34, 1.71, 0, 0.19, 0.12, 0.11);
    egg("graphite", 0.24, 1.80, 0, 0.25, 0.035, 0.072, 0.10);
    egg("mustard", 0.57, 1.68, 0, 0.25, 0.041, 0.049, -0.09);
    for (const side of [-1, 1]) {
      egg("#ad865a", -0.08, 0.47, side * 0.09, 0.031, 0.48, 0.030, 0.10);
      egg("#ad865a", 0.03, 0.02, side * 0.09, 0.14, 0.028, 0.034);
    }
    eyes(p, 0.41, 1.74, 0.096, 0.025);
  }
  return finish();
}

export function shoreWing(side: number, dragonfly: boolean) {
  const { egg, finish } = painter(0.65);
  if (dragonfly) {
    egg("#adddd9", 0.09, 0, side * 0.21, 0.065, 0.014, 0.26);
    egg("#d6ece3", -0.09, 0, side * 0.17, 0.075, 0.013, 0.22);
  } else {
    egg("#d9533c", 0, 0, side * 0.16, 0.28, 0.085, 0.26);
    egg("#edc44c", -0.075, 0.005, side * 0.36, 0.245, 0.06, 0.18);
    egg("#437aac", -0.16, 0, side * 0.54, 0.23, 0.052, 0.24);
  }
  return finish();
}

export function dragonflyBody() {
  const { egg, finish } = painter(0.6);
  egg("#2d839a", -0.16, 0, 0, 0.32, 0.043, 0.042);
  egg("#236d78", 0.08, 0, 0, 0.09, 0.07, 0.07);
  for (const side of [-1, 1]) egg("#163e50", 0.17, 0.025, side * 0.048, 0.059, 0.054, 0.047);
  return finish();
}

export function seaTurtle() {
  const p = painter(), { egg, finish } = p;
  egg("#49634d", 0, 0.24, 0, 0.79, 0.30, 0.51);
  egg("#9b8455", 0, 0.42, 0, 0.69, 0.22, 0.46);
  for (let i = 0; i < 5; i++) {
    const x = 0.41 * Math.cos(i * Math.PI * 0.4);
    const z = 0.27 * Math.sin(i * Math.PI * 0.4);
    egg("#736b48", x, 0.555, z, 0.18, 0.047, 0.14);
  }
  egg("#557d65", 0.76, 0.23, 0, 0.21, 0.11, 0.13);
  egg("#6b9470", 0.93, 0.28, 0, 0.23, 0.16, 0.16);
  egg("#557d65", -0.8, 0.19, 0, 0.20, 0.06, 0.066);
  eyes(p, 0.96, 0.32, 0.136, 0.037);
  return finish();
}

export function turtleFin(side: number) {
  const { egg, finish } = painter(0.65);
  egg("#49795f", -0.14, 0, side * 0.20, 0.23, 0.068, 0.37);
  return finish();
}

export function sandCrab() {
  const { egg, finish } = painter(0.65);
  egg("#b84c36", 0, 0.19, 0, 0.23, 0.14, 0.30);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) egg("#c26347", -0.14 + i * 0.11, 0.08, side * 0.31, 0.042, 0.05, 0.15);
    egg("#d85e40", 0.25, 0.19, side * 0.28, 0.17, 0.087, 0.10, 0.25);
    egg("#e58457", 0.38, 0.22, side * 0.34, 0.086, 0.045, 0.039);
    egg("graphite", 0.12, 0.33, side * 0.10, 0.041, 0.055, 0.044);
  }
  return finish();
}

export function coastalFish(tropical: boolean) {
  const { egg, finish } = painter(0.65);
  const back = tropical ? "#137c9b" : "#315a72";
  const flank = tropical ? "#f2ba50" : "#90bcc0";
  egg(back, 0, 0, 0, 0.36, 0.16, 0.097);
  egg(flank, 0.06, -0.04, 0, 0.29, 0.10, 0.105);
  for (const side of [-1, 1]) egg("graphite", 0.24, 0.037, side * 0.066, 0.031, 0.037, 0.03);
  return finish();
}

export function coastalFishTail(tropical: boolean) {
  const { egg, finish } = painter(0.65);
  const color = tropical ? "#ee9c48" : "#638d9d";
  for (const side of [-1, 1]) egg(color, -0.16, side * 0.068, 0, 0.18, 0.057, 0.025, -side * 0.55);
  return finish();
}

const soaked = (color: string) => {
  const water = rgb("aqua");
  const hex = rgb(color).map((channel: number, i: number) =>
    Math.round(255 * (channel * 0.64 + water[i] * 0.36))
      .toString(16)
      .padStart(2, "0"),
  );
  return "#" + hex.join("");
};

export function koiBody(reverse: boolean) {
  const p = painter();
  const { b, egg, finish } = p;
  const cream = rgb(soaked("card")),
    orange = rgb(soaked("clay"));
  b.ball(
    0,
    0,
    0,
    0.39,
    0.1,
    0.14,
    0,
    (y: number, a: number) => {
      const mark = Math.cos(a * 2 + (reverse ? 1.9 : 0.4)) - Math.sin(a * 3) * 0.42;
      return mark < y * 3.9 ? orange : cream;
    },
    { nLon: 18, nLat: 8 },
  );
  egg(soaked("card"), 0.322, 0.014, 0, 0.111, 0.049, 0.087);
  for (const side of [-1, 1]) egg(soaked("butter"), 0.063, -0.047, side * 0.154, 0.096, 0.025, 0.072);
  eyes(p, 0.3, 0.041, 0.082, 0.023);
  return finish();
}

export function koiTail() {
  const { egg, finish } = painter();
  egg(soaked("clay"), -0.036, 0, 0, 0.101, 0.038, 0.047);
  for (const side of [-1, 1]) egg(soaked("card"), -0.14, 0, side * 0.048, 0.126, 0.027, 0.056);
  return finish();
}

export function fowlBody(chick: boolean) {
  const p = painter();
  const { egg, finish } = p;
  if (chick) {
    egg("butter", -0.022, 0.28, 0, 0.19, 0.17, 0.139);
    egg("mustard", -0.083, 0.27, 0.1, 0.109, 0.076, 0.053);
    egg("butter", 0.105, 0.428, 0, 0.121, 0.113, 0.104);
    egg("clay", 0.224, 0.404, 0, 0.052, 0.025, 0.036);
    eyes(p, 0.155, 0.454, 0.085, 0.022);
  } else {
    egg("skinC", -0.058, 0.355, 0, 0.307, 0.2, 0.196, 0.15);
    egg("kraft", 0.119, 0.405, 0, 0.19, 0.207, 0.153, 0.35);
    egg("skinD", -0.326, 0.434, 0, 0.195, 0.049, 0.125, -0.64);
    egg("rust", -0.336, 0.49, 0, 0.179, 0.048, 0.09, -0.95);
    egg("kraft", 0.235, 0.643, 0, 0.123, 0.106, 0.094);
    egg("mustard", 0.361, 0.625, 0, 0.092, 0.029, 0.043);
    egg("red", 0.3, 0.56, 0, 0.05, 0.062, 0.055);
    for (let i = 0; i < 3; i++) egg("red", 0.16 + i * 0.06, 0.741, 0, 0.036, 0.049 + i * 0.009, 0.027);
    for (const side of [-1, 1]) egg("skinD", -0.116, 0.366, side * 0.155, 0.201, 0.107, 0.055, 0.19);
    eyes(p, 0.278, 0.667, 0.077, 0.026);
  }
  return finish();
}

export function fowlFoot() {
  const { egg, finish } = painter(0.68);
  egg("mustard", 0, -0.092, 0, 0.018, 0.097, 0.018);
  egg("mustard", 0.034, -0.182, 0, 0.062, 0.018, 0.027);
  return finish();
}

export function hedgehogBody() {
  const p = painter();
  const { b, egg, finish } = p;
  egg("skinD", -0.091, 0.182, 0, 0.307, 0.179, 0.177);
  egg("oat", 0.147, 0.125, 0, 0.181, 0.121, 0.105, -0.31);
  egg("graphite", 0.316, 0.094, 0, 0.034, 0.035, 0.034);
  for (const side of [-1, 1]) {
    egg("kraft", 0.104, 0.225, side * 0.103, 0.047, 0.056, 0.021);
    for (const x of [-0.19, 0.13]) egg("skinD", x, 0.027, side * 0.108, 0.063, 0.036, 0.037);
  }
  b.outline = 0;
  for (let row = -2; row <= 2; row++) {
    for (let i = 0; i < 6; i++) {
      const x = 0.095 - i * 0.073 + (Math.abs(row) % 2) * 0.029;
      const y = 0.335 - Math.abs(row) * 0.041 - Math.abs(i - 2) * 0.012;
      const z = row * (0.058 - Math.abs(i - 2) * 0.004);
      egg(i % 3 === 0 ? "oat" : "kraft", x, y, z, 0.087, 0.016, 0.016, -0.55);
    }
  }
  eyes(p, 0.221, 0.168, 0.077, 0.022);
  return finish();
}

export function snailBody() {
  const p = painter();
  const { b, egg, finish } = p;
  egg("olive", 0.012, 0.037, 0, 0.239, 0.041, 0.072);
  egg("sage", 0.167, 0.088, 0, 0.09, 0.063, 0.054, 0.53);
  egg("kraft", -0.052, 0.144, 0, 0.137, 0.128, 0.095);
  for (const side of [-1, 1]) {
    egg("moss", 0.205, 0.166, 0.038 * side, 0.072, 0.009, 0.011, 1.06);
    egg("graphite", 0.24, 0.221, 0.038 * side, 0.017, 0.017, 0.017);
  }
  b.outline = 0;
  // A painted spiral lies against the shell on both sides.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const a = i * 0.43,
        radius = 0.006 + i * 0.0039;
      egg(
        "skinD",
        -0.052 + Math.cos(a) * radius,
        0.144 + Math.sin(a) * radius,
        side * 0.096 * Math.sqrt(1 - (radius / 0.133) ** 2),
        0.024,
        0.009,
        0.006,
        a + Math.PI / 2,
      );
    }
  }
  return finish();
}

// An egg leaning sideways (about x), for ear tufts and the slants of a face.
function lean({ b }: Painter, color: string, x: number, y: number, z: number, rx: number, ry: number, rz: number, roll: number) {
  b.xf = turn(x, y, z, 0, roll);
  b.ball(x, y, z, rx, ry, rz, 0, rgb(color), {});
  b.xf = null;
}

// Two owls: the little scops owl with ear tufts (cu meo) and the barn owl with its
// white heart of a face. Body from the feet up; the head turns about the neck.
const OWL = {
  little: { back: "#8b6844", wing: "#6b4c30", front: "#dcc59e", face: "#dcc59e" },
  barn: { back: "#e2b56c", wing: "#cf9a52", front: "#f8f3e8", face: "#fdfaf3" },
};

export function owlBody(barn: boolean) {
  const p = painter();
  const { b, egg, finish } = p;
  const c = OWL[barn ? "barn" : "little"];
  egg(c.back, -0.02, 0.19, 0, 0.115, 0.17, 0.125, -0.12);
  egg(c.front, 0.045, 0.165, 0, 0.085, 0.13, 0.095, -0.1);
  egg(c.wing, -0.11, 0.06, 0, 0.085, 0.022, 0.06, 0.55);
  for (const side of [-1, 1]) {
    egg(c.wing, -0.035, 0.18, side * 0.108, 0.075, 0.14, 0.036, -0.3);
    egg("mustard", 0.035, 0.018, side * 0.045, 0.045, 0.018, 0.022);
  }
  b.outline = 0;
  // freckles down the front
  for (let i = 0; i < 7; i++) egg(barn ? "kraft" : c.wing, 0.128 - Math.abs(i - 3) * 0.004, 0.2 - (i % 3) * 0.045, (i - 3) * 0.022, 0.006, 0.014, 0.008);
  return finish();
}

export function owlHead(barn: boolean) {
  const p = painter();
  const { b, egg, finish } = p;
  const c = OWL[barn ? "barn" : "little"];
  egg(c.back, -0.012, 0.085, 0, 0.108, 0.112, 0.128);
  if (barn) {
    // the heart: two round cheeks over a point, rimmed in gold
    for (const side of [-1, 1]) egg(c.wing, 0.062, 0.108, side * 0.047, 0.04, 0.066, 0.064);
    egg(c.wing, 0.062, 0.05, 0, 0.036, 0.062, 0.058);
    b.outline = 0;
    for (const side of [-1, 1]) egg(c.face, 0.078, 0.107, side * 0.044, 0.034, 0.056, 0.053);
    egg(c.face, 0.078, 0.06, 0, 0.031, 0.052, 0.046);
    for (const side of [-1, 1]) {
      egg("graphite", 0.11, 0.105, side * 0.042, 0.01, 0.022, 0.019);
      egg("chalk", 0.119, 0.113, side * 0.038, 0.004, 0.006, 0.006);
    }
    egg("skinA", 0.116, 0.062, 0, 0.016, 0.034, 0.012);
  } else {
    for (const side of [-1, 1]) {
      lean(p, c.wing, -0.01, 0.205, side * 0.085, 0.028, 0.072, 0.024, side * 0.5);
      egg(c.face, 0.072, 0.09, side * 0.052, 0.04, 0.056, 0.055);
    }
    b.outline = 0;
    for (const side of [-1, 1]) {
      egg("mustard", 0.112, 0.098, side * 0.05, 0.012, 0.033, 0.033);
      egg("graphite", 0.123, 0.098, side * 0.05, 0.008, 0.019, 0.019);
      egg("chalk", 0.131, 0.107, side * 0.044, 0.003, 0.006, 0.006);
      lean(p, c.wing, 0.108, 0.137, side * 0.047, 0.014, 0.012, 0.05, side * -0.35);
    }
    b.outline = 1;
    egg("kraft", 0.122, 0.055, 0, 0.022, 0.032, 0.015);
  }
  return finish();
}

/** Shut eyes, laid over the open ones for a blink. */
export function owlLids(barn: boolean) {
  const { b, egg, finish } = painter();
  b.outline = 0;
  const [x, y, z] = barn ? [0.118, 0.106, 0.042] : [0.129, 0.099, 0.05];
  for (const side of [-1, 1]) {
    egg(barn ? OWL.barn.face : OWL.little.front, x, y, side * z, 0.008, barn ? 0.026 : 0.037, barn ? 0.024 : 0.037);
    egg("graphite", x + 0.008, y - 0.006, side * z, 0.004, 0.006, barn ? 0.022 : 0.032);
  }
  return finish();
}

/** A barn owl's open wing, from the shoulder outwards. */
export function owlWing(side: number) {
  const { egg, finish } = painter(0.75);
  egg(OWL.barn.back, -0.02, 0.008, side * 0.17, 0.095, 0.018, 0.18);
  egg(OWL.barn.front, -0.02, -0.012, side * 0.16, 0.075, 0.012, 0.155);
  egg(OWL.barn.wing, -0.05, 0, side * 0.34, 0.055, 0.012, 0.09);
  return finish();
}

// The eagle: dark brown, white head and tail, yellow hooked beak.
export function eagleSitting() {
  const p = painter();
  const { egg, finish } = p;
  egg("#4d3423", -0.04, 0.34, 0, 0.19, 0.3, 0.18, -0.5);
  egg("#5c402b", 0.04, 0.38, 0, 0.14, 0.2, 0.15, -0.35);
  for (const side of [-1, 1]) {
    egg("#35231a", -0.11, 0.31, side * 0.16, 0.11, 0.3, 0.06, -0.6);
    egg("#4d3423", 0.02, 0.15, side * 0.08, 0.06, 0.1, 0.06);
    egg("mustard", 0.05, 0.05, side * 0.08, 0.03, 0.06, 0.03);
    for (const toe of [-1, 0, 1]) egg("mustard", 0.1, 0.012, side * 0.08 + toe * 0.028, 0.055, 0.015, 0.013);
  }
  egg("#f7f3ea", -0.3, 0.12, 0, 0.07, 0.17, 0.09, -0.75);
  return finish();
}

export function eagleFlying() {
  const { egg, finish } = painter();
  egg("#4d3423", 0, 0, 0, 0.36, 0.15, 0.16);
  egg("#5c402b", 0.14, 0.01, 0, 0.19, 0.14, 0.15);
  egg("#f7f3ea", -0.42, 0, 0, 0.17, 0.028, 0.15);
  egg("#f7f3ea", -0.5, -0.004, 0, 0.11, 0.022, 0.19);
  for (const side of [-1, 1]) egg("mustard", -0.2, -0.12, side * 0.06, 0.09, 0.025, 0.028);
  return finish();
}

export function eagleHead() {
  const p = painter();
  const { b, egg, finish } = p;
  egg("#f7f3ea", -0.02, 0.01, 0, 0.11, 0.12, 0.11, -0.6);
  egg("#f7f3ea", 0.045, 0.075, 0, 0.12, 0.1, 0.095);
  egg("mustard", 0.175, 0.062, 0, 0.082, 0.042, 0.042);
  egg("mustard", 0.24, 0.035, 0, 0.026, 0.046, 0.028);
  eyes(p, 0.11, 0.11, 0.074, 0.02);
  b.outline = 0;
  for (const side of [-1, 1]) lean(p, "#35231a", 0.11, 0.138, side * 0.076, 0.045, 0.01, 0.022, side * -0.25);
  return finish();
}

/** One wide wing with its fingers, from the shoulder outwards. */
export function eagleWing(side: number) {
  const { egg, finish } = painter(0.8);
  egg("#4d3423", 0, 0, side * 0.42, 0.21, 0.035, 0.46);
  egg("#35231a", -0.05, -0.006, side * 0.84, 0.15, 0.024, 0.3);
  for (let i = 0; i < 4; i++) egg("#35231a", 0.07 - i * 0.075, -0.008, side * (1.13 - i * 0.035), 0.03, 0.012, 0.19);
  return finish();
}
