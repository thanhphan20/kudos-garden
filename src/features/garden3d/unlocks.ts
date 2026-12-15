export const ANIMALS = ["bees", "birds", "frogs", "koi", "hens", "hedgehog", "snail", "owls", "eagle"] as const;
export type Animal = (typeof ANIMALS)[number];

export const GARDEN_DECOR = ["tools", "lanterns", "windmill", "watermill"] as const;
export type GardenDecor = (typeof GARDEN_DECOR)[number];

export const PLOT_MILESTONES = ["scarecrow", "roseArch", "greenhouse"] as const;
export type PlotMilestone = (typeof PLOT_MILESTONES)[number];
