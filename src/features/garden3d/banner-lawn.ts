/** The front shoreline between the farm lots, clear of the rounded island corners. */
export function bannerLawn(half: number) {
  const right = half - 28;
  const left = Math.max(-half + 15, right - 64);
  return { left, right, back: half - 6.2, front: half - 1.25 };
}
