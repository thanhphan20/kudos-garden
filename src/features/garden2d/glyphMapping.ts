import { FlowerSchema, randomFlower } from "../../lib/ai/flower";

const speciesProfiles = {
  daisy: { scaleX: 0.8, scaleY: 1.15, centerRadius: 3.3 },
  tulip: { scaleX: 1.15, scaleY: 1, centerRadius: 2.2 },
  poppy: { scaleX: 1.65, scaleY: 0.95, centerRadius: 3.2 },
  cosmos: { scaleX: 1.05, scaleY: 1.2, centerRadius: 2.5 },
  anemone: { scaleX: 1.2, scaleY: 0.95, centerRadius: 4 },
  sunflower: { scaleX: 0.9, scaleY: 1.35, centerRadius: 4.6 },
  beanstalk: { scaleX: 0.7, scaleY: 1.2, centerRadius: 2 },
};

const petalPaths = {
  round: "M0 0C-8-6-5-13 0-13S8-6 0 0Z",
  pointed: "M0 0Q-8-6 0-14Q8-6 0 0Z",
  heart: "M0 0C-9-7-5-15 0-10C5-15 9-7 0 0Z",
  long: "M0 0C-5-5-3-15 0-15S5-5 0 0Z",
};

// The database stores JSON, so older or invalid rows still get a glyph.
const fallback = randomFlower({ seed: 0, kind: "thanks" });

export function mapFlowerGlyph(value: unknown) {
  const parsed = FlowerSchema.safeParse(value);
  const flower = parsed.success ? parsed.data : fallback;
  const { scaleX, scaleY, centerRadius } = speciesProfiles[flower.species];
  const petalColors =
    flower.colors.length > 2
      ? flower.colors.slice(0, 2)
      : flower.colors.slice(0, 1);
  const centerColor =
    flower.colors.length > 1 ? flower.colors.at(-1)! : "var(--rust)";

  return {
    species: flower.species,
    center: flower.center,
    centerColor,
    centerRadius,
    centerY: 24 - flower.height * 2,
    petalPath: petalPaths[flower.petalShape],
    petals: Array.from({ length: flower.petals }, (_, index) => ({
      angle: (flower.seed % 360) + (index * 360) / flower.petals,
      color: petalColors[index % petalColors.length]!,
    })),
    scaleX,
    scaleY,
  };
}
