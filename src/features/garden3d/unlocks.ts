export const ANIMALS = ["bees", "birds", "frogs", "koi", "hens", "hedgehog", "snail", "owls", "eagle"] as const;
export type Animal = (typeof ANIMALS)[number];

// Kept temporarily for the admin page while its progress section is removed.
export const ANIMAL_STEP = 20;

// Kept temporarily for the admin page while its progress section is removed.
export const GARDEN_DECOR = [
  { id: "tools", at: 0 }, // wheelbarrow, watering cans, baskets, pots, little fences, name signs
  { id: "lanterns", at: 30 }, // lantern strings + wind chime at the centre gazebo
  { id: "windmill", at: 60 },
  { id: "watermill", at: 100 },
] as const;
export type GardenDecor = (typeof GARDEN_DECOR)[number]["id"];

export const PLOT_MILESTONES = ["scarecrow", "roseArch", "greenhouse"] as const;
export type PlotMilestone = (typeof PLOT_MILESTONES)[number];
