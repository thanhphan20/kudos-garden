/**
 * The island themes: what each team's island is called, what colour it wears, which countryside
 * features its sides carry (its landmark, if any, is in engine/themes). Pure, no three.js.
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
  /** A hex tint for the island's grass; null leaves the grass as it is. */
  ground: string | null;
};

export const THEMES: Record<ThemeId, Theme> = {
  farm: {
    label: "Nông trại",
    emoji: "🌾",
    colour: "#d9623b",
    sides: [["hives", "flowers"], ["shed", "well"], ["fairy", "woods"], ["pond", "rocks"]],
    ground: null,
  },
  orchard: {
    label: "Vườn cây ăn trái",
    emoji: "🍎",
    colour: "#e0aa3c",
    sides: [["orchard", "hives"], ["flowers", "picnic"], ["hives", "orchard"], ["picnic", "flowers"]],
    ground: null,
  },
  fairy: {
    label: "Rừng tiên",
    emoji: "🍄",
    colour: "#c9668a",
    sides: [["fairy", "woods"], ["woods", "fairy"], ["fairy", "pond"], ["rocks", "fairy"]],
    ground: null,
  },
  lake: {
    label: "Hồ nước",
    emoji: "🦆",
    colour: "#4f7fb0",
    sides: [["pond", "rocks"], ["rocks", "pond"], ["pond", "flowers"], ["pond", "picnic"]],
    ground: null,
  },
  meadow: {
    label: "Đồng hoa",
    emoji: "🌼",
    colour: "#7c9150",
    sides: [["flowers", "picnic"], ["flowers", "flowers"], ["flowers", "hives"], ["picnic", "flowers"]],
    ground: null,
  },
  camp: {
    label: "Trại rừng",
    emoji: "🔥",
    colour: "#b9482c",
    sides: [["woods", "shed"], ["woods", "rocks"], ["shed", "woods"], ["rocks", "woods"]],
    ground: null,
  },
  zen: {
    label: "Vườn thiền",
    emoji: "🌸",
    colour: "#e9a9b4",
    sides: [["pond", "rocks"], ["rocks", "pond"], ["pond", "flowers"], ["rocks", "flowers"]],
    ground: "#cfd8a8",
  },
  tropical: {
    label: "Đảo nhiệt đới",
    emoji: "🏝️",
    colour: "#4d9a7c",
    sides: [["rocks", "pond"], ["pond", "rocks"], ["rocks", "pond"], ["pond", "rocks"]],
    ground: "#e6d6a0",
  },
  lighthouse: {
    label: "Hải đăng",
    emoji: "🗼",
    colour: "#3d4a63",
    sides: [["rocks", "rocks"], ["rocks", "pond"], ["rocks", "rocks"], ["rocks", "pond"]],
    ground: null,
  },
  greenhouse: {
    label: "Nhà kính",
    emoji: "🪴",
    colour: "#8fa95e",
    sides: [["shed", "flowers"], ["flowers", "shed"], ["shed", "flowers"], ["flowers", "shed"]],
    ground: null,
  },
  snow: {
    label: "Đảo tuyết",
    emoji: "⛄",
    colour: "#a4c9e6",
    sides: [["woods", "woods"], ["woods", "rocks"], ["woods", "woods"], ["woods", "rocks"]],
    ground: "#eef2f4",
  },
  oasis: {
    label: "Ốc đảo",
    emoji: "🌴",
    colour: "#c99872",
    sides: [["pond", "pond"], ["pond", "flowers"], ["pond", "pond"], ["pond", "flowers"]],
    ground: "#e8cf94",
  },
};

/** The theme for a value read from outside (the database, a URL): anything unknown is the farm. */
export function themeOf(x: unknown): ThemeId {
  return typeof x === "string" && (THEME_IDS as readonly string[]).includes(x) ? (x as ThemeId) : "farm";
}
