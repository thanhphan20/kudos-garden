/**
 * The island themes: what each team's island is called, what colour it wears, which countryside
 * features its sides carry, and which landmark stands in place of the windmill. Pure, no three.js.
 */

export const THEME_IDS = [
  "farm",
  "orchard",
  "fairy",
  "lake",
  "meadow",
  "camp",
  "zen",
  "tropical",
  "lighthouse",
  "greenhouse",
  "snow",
  "oasis",
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export type Theme = {
  label: string;
  emoji: string;
  colour: string;
  /** Pairs of countryside features for the four sides of the ring (see wildFeature). */
  sides: [string, string][];
  /** "windmill" | "watermill" for the first wave; the theme's own id once it has a landmark of its own. */
  landmark: "windmill" | "watermill" | ThemeId | null;
  /** A hex tint for the island's grass; null leaves the grass as it is. */
  ground: string | null;
};

export const THEMES: Record<ThemeId, Theme> = {
  farm: {
    label: "Nông trại",
    emoji: "🌾",
    colour: "#d9623b",
    sides: [["hives", "flowers"], ["shed", "well"], ["fairy", "woods"], ["pond", "rocks"]],
    landmark: "windmill",
    ground: null,
  },
  orchard: {
    label: "Vườn cây ăn trái",
    emoji: "🍎",
    colour: "#e0aa3c",
    sides: [["orchard", "hives"], ["flowers", "picnic"], ["hives", "orchard"], ["picnic", "flowers"]],
    landmark: "windmill",
    ground: null,
  },
  fairy: {
    label: "Rừng tiên",
    emoji: "🍄",
    colour: "#c9668a",
    sides: [["fairy", "woods"], ["woods", "fairy"], ["fairy", "pond"], ["rocks", "fairy"]],
    landmark: "windmill",
    ground: null,
  },
  lake: {
    label: "Hồ nước",
    emoji: "🦆",
    colour: "#4f7fb0",
    sides: [["pond", "rocks"], ["rocks", "pond"], ["pond", "flowers"], ["pond", "picnic"]],
    landmark: "watermill",
    ground: null,
  },
  meadow: {
    label: "Đồng hoa",
    emoji: "🌼",
    colour: "#7c9150",
    sides: [["flowers", "picnic"], ["flowers", "flowers"], ["flowers", "hives"], ["picnic", "flowers"]],
    landmark: "windmill",
    ground: null,
  },
  camp: {
    label: "Trại rừng",
    emoji: "🔥",
    colour: "#b9482c",
    sides: [["woods", "shed"], ["woods", "rocks"], ["shed", "woods"], ["rocks", "woods"]],
    landmark: "windmill",
    ground: null,
  },
  zen: {
    label: "Vườn thiền",
    emoji: "🌸",
    colour: "#e9a9b4",
    sides: [["pond", "rocks"], ["rocks", "pond"], ["pond", "flowers"], ["rocks", "flowers"]],
    landmark: "zen",
    ground: "#cfd8a8",
  },
  tropical: {
    label: "Đảo nhiệt đới",
    emoji: "🏝️",
    colour: "#4d9a7c",
    sides: [["rocks", "pond"], ["pond", "rocks"], ["rocks", "pond"], ["pond", "rocks"]],
    landmark: "tropical",
    ground: "#e6d6a0",
  },
  lighthouse: {
    label: "Hải đăng",
    emoji: "🗼",
    colour: "#3d4a63",
    sides: [["rocks", "rocks"], ["rocks", "pond"], ["rocks", "rocks"], ["rocks", "pond"]],
    landmark: "lighthouse",
    ground: null,
  },
  greenhouse: {
    label: "Nhà kính",
    emoji: "🪴",
    colour: "#8fa95e",
    sides: [["shed", "flowers"], ["flowers", "shed"], ["shed", "flowers"], ["flowers", "shed"]],
    landmark: "greenhouse",
    ground: null,
  },
  snow: {
    label: "Đảo tuyết",
    emoji: "⛄",
    colour: "#a4c9e6",
    sides: [["woods", "woods"], ["woods", "rocks"], ["woods", "woods"], ["woods", "rocks"]],
    landmark: "snow",
    ground: "#eef2f4",
  },
  oasis: {
    label: "Ốc đảo",
    emoji: "🌴",
    colour: "#c99872",
    sides: [["pond", "pond"], ["pond", "flowers"], ["pond", "pond"], ["pond", "flowers"]],
    landmark: "oasis",
    ground: "#e8cf94",
  },
};

/** The theme for a value read from outside (the database, a URL): anything unknown is the farm. */
export function themeOf(x: unknown): ThemeId {
  return typeof x === "string" && (THEME_IDS as readonly string[]).includes(x) ? (x as ThemeId) : "farm";
}
