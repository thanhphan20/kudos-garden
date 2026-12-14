/**
 * The garden's four moods. No window or three here: shared.ts feeds a mood to
 * the shaders' shared uniforms, the stage picks one and fades between them.
 */
export type Vec3 = [number, number, number];
export type MoodName = "morning" | "day" | "dusk" | "night";
export type MoodChoice = MoodName | "auto";

export type Mood = {
  /** Toward the sun, or the moon. +x+z is where the camera looks from. */
  sun: Vec3;
  /** The light's colour; what everything is multiplied by, at `ambient`. */
  tint: Vec3;
  ambient: number;
  /** The further tint of sides turned away from the light, and of cast shadows. */
  shade: Vec3;
  /** How strong that shading is. */
  shadow: number;
  /** The sheet behind the island. */
  paper: Vec3;
  /** Weights for the morning, dusk and night paper treatments. */
  sky: Vec3;
  /** Lanterns and windows. */
  glow: number;
  /** Stars and fireflies. */
  night: number;
};

export const MOOD_NAMES = ["morning", "day", "dusk", "night"] as const;

export const MOODS: Record<MoodName, Mood> = {
  // a low sun from the east (the right of the page)
  morning: {
    sun: [0.72, 0.5, 0.24],
    tint: [1, 0.95, 0.88],
    ambient: 1,
    shade: [0.74, 0.72, 0.9],
    shadow: 0.85,
    paper: [1, 0.945, 0.88],
    sky: [1, 0, 0],
    glow: 0,
    night: 0,
  },
  day: {
    sun: [-0.45, 0.75, 0.48],
    tint: [1, 1, 1],
    ambient: 1,
    shade: [0.7, 0.71, 0.88],
    shadow: 1,
    paper: [1, 1, 1],
    sky: [0, 0, 0],
    glow: 0,
    night: 0,
  },
  // low in the west, so shadows run long
  dusk: {
    sun: [-0.74, 0.36, 0.52],
    tint: [1, 0.83, 0.61],
    ambient: 0.98,
    shade: [0.68, 0.57, 0.74],
    shadow: 1.1,
    paper: [1, 0.83, 0.61],
    sky: [0, 1, 0],
    glow: 0.6,
    night: 0,
  },
  night: {
    sun: [0.3, 0.75, 0.55],
    tint: [0.80, 0.89, 1.06],
    ambient: 0.89,
    shade: [0.76, 0.80, 0.96],
    shadow: 0.63,
    paper: [0.14, 0.17, 0.34],
    sky: [0, 0, 1],
    glow: 1,
    night: 1,
  },
};

/** The mood for the viewer's local clock. */
export function moodAt(date: Date): MoodName {
  const hour = date.getHours();
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}

export function parseMoodChoice(value: string | null): MoodChoice {
  return MOOD_NAMES.find((name) => name === value) ?? "auto";
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
  lerp(a[2], b[2], k),
];

/**
 * Part way (k, 0..1) from one mood to another. The colours fade; the sun jumps
 * half way, while the shading is faded right out, so the jump cannot be seen and
 * the shadows are drawn again only once.
 */
export function blendMoods(from: Mood, to: Mood, k: number): Mood {
  if (k <= 0) return from;
  if (k >= 1) return to;
  return {
    sun: k < 0.5 ? from.sun : to.sun,
    tint: mix(from.tint, to.tint, k),
    ambient: lerp(from.ambient, to.ambient, k),
    shade: mix(from.shade, to.shade, k),
    shadow: lerp(from.shadow, to.shadow, k) * Math.abs(1 - 2 * k),
    paper: mix(from.paper, to.paper, k),
    sky: mix(from.sky, to.sky, k),
    glow: lerp(from.glow, to.glow, k),
    night: lerp(from.night, to.night, k),
  };
}

/** Set by the stage; the animals keep their hours by it. */
export const clock = { night: false };
