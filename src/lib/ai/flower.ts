import { z } from "zod";

// Zod's JIT support check uses dynamic code evaluation, which the production CSP blocks.
if (typeof window !== "undefined") z.config({ jitless: true });

const species = [
  "daisy",
  "tulip",
  "poppy",
  "cosmos",
  "anemone",
  "sunflower",
  "beanstalk",
] as const;

const hexColor = /^#[0-9a-fA-F]{6}$/;

export const FlowerSchema = z.object({
  species: z.enum(species),
  petals: z.number().int().min(3).max(24),
  petalShape: z.enum(["round", "pointed", "heart", "long"]),
  colors: z.array(z.string().regex(hexColor)).min(1).max(3),
  height: z.number().min(0.3).max(1.5),
  center: z.enum(["dotted", "solid", "ring"]),
  seed: z.number().int().min(0),
});

export type Flower = z.infer<typeof FlowerSchema>;
export type FlowerKind = "thanks" | "kudos" | "shout";

const defaultPalette = ["#f2c14e", "#d9623b", "#4f6a33"];
const nonShoutSpecies = species.filter(
  (name) => name !== "sunflower" && name !== "beanstalk",
);

/** Generate a repeatable flower from an integer seed. */
export function randomFlower({
  seed,
  kind,
  palette,
}: {
  seed: number;
  kind: FlowerKind;
  palette?: string[];
}): Flower {
  const normalizedSeed = Number.isFinite(seed)
    ? Math.abs(Math.trunc(seed)) >>> 0
    : 0;
  const random = mulberry32(normalizedSeed);
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)]!;

  const flowerSpecies =
    kind === "shout"
      ? pick(["sunflower", "beanstalk"] as const)
      : pick(nonShoutSpecies);
  const petals =
    kind === "kudos"
      ? 10 + Math.floor(random() * 15)
      : 3 + Math.floor(random() * 22);
  const height = kind === "kudos" ? 0.9 + random() * 0.6 : 0.3 + random() * 1.2;
  const validPalette = palette?.filter((color) => hexColor.test(color)) ?? [];
  const availableColors =
    validPalette.length > 0 ? validPalette : defaultPalette;
  const colorCount =
    1 + Math.floor(random() * Math.min(3, availableColors.length));
  const shuffledColors = [...availableColors];
  for (let index = shuffledColors.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffledColors[index], shuffledColors[swapIndex]] = [
      shuffledColors[swapIndex]!,
      shuffledColors[index]!,
    ];
  }
  const colors = shuffledColors.slice(0, colorCount);

  return FlowerSchema.parse({
    species: flowerSpecies,
    petals,
    petalShape: pick(["round", "pointed", "heart", "long"] as const),
    colors,
    height,
    center: pick(["dotted", "solid", "ring"] as const),
    seed: normalizedSeed,
  });
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
