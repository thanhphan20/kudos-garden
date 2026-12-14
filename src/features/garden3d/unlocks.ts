// The garden grows with gratitude: decor and animals unlock from flower counts.
// Tune the numbers here; the scene reads only these functions.

export const ANIMALS = ["bees", "birds", "frogs", "koi", "hens", "hedgehog", "snail", "owls", "eagle"] as const;
export type Animal = (typeof ANIMALS)[number];

/** One more animal species for every ANIMAL_STEP flowers in the whole garden. */
export const ANIMAL_STEP = 20;

export const GARDEN_DECOR = [
  { id: "tools", at: 0 }, // wheelbarrow, watering cans, baskets, pots, little fences, name signs
  { id: "lanterns", at: 30 }, // lantern strings + wind chime at the centre gazebo
  { id: "windmill", at: 60 },
  { id: "stream", at: 100 }, // small stream with a curved wooden bridge
] as const;
export type GardenDecor = (typeof GARDEN_DECOR)[number]["id"];

export const PLOT_MILESTONES = [
  { id: "scarecrow", at: 10 },
  { id: "roseArch", at: 25 },
  { id: "greenhouse", at: 50 },
] as const;
export type PlotMilestone = (typeof PLOT_MILESTONES)[number]["id"];

export function unlockedAnimals(totalFlowers: number): Animal[] {
  return ANIMALS.slice(0, Math.floor(Math.max(0, totalFlowers) / ANIMAL_STEP));
}

export function unlockedDecor(totalFlowers: number): GardenDecor[] {
  return GARDEN_DECOR.filter((d) => totalFlowers >= d.at).map((d) => d.id);
}

export function plotMilestones(plotFlowers: number): PlotMilestone[] {
  return PLOT_MILESTONES.filter((m) => plotFlowers >= m.at).map((m) => m.id);
}
