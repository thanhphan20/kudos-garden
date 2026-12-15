export const BANNER_MATERIALS = ["straw", "wood", "hedge", "flowers"] as const;
export type BannerMaterial = (typeof BANNER_MATERIALS)[number];

export const BANNER_MATERIAL_LABELS: Record<BannerMaterial, string> = {
  straw: "Straw",
  wood: "Wood",
  hedge: "Hedge",
  flowers: "Flowers",
};

export const BANNER_LIMIT = 24;
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function bannerGraphemes(message: string) {
  return Array.from(
    segmenter.segment(message.normalize("NFC")),
    ({ segment }) => segment,
  );
}

export function bannerMaterial(value: unknown): BannerMaterial {
  return BANNER_MATERIALS.find((material) => material === value) ?? "straw";
}
