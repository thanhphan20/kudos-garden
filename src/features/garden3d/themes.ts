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
  sides: string[][];
  /** A hex tint for the island's grass; null leaves the grass as it is. */
  ground: string | null;
  /** Six cliff strata colours, top to bottom; null keeps the earth-brown cliff. */
  cliff: string[] | null;
  /** Inner garden path and outer countryside track; null keeps the farm's paths. */
  path: [string, string] | null;
  /** Only these islands have a river cutting across them. */
  river?: true;
};

export const THEMES: Record<ThemeId, Theme> = {
  farm: {
    label: "Nông trại",
    emoji: "🌾",
    colour: "#d9623b",
    sides: [["hives", "flowers"], ["shed", "well"], ["fairy", "woods"], ["pond", "rocks"]],
    ground: null,
    cliff: null,
    path: null,
    river: true,
  },
  orchard: {
    label: "Vườn cây ăn trái",
    emoji: "🍎",
    colour: "#e0aa3c",
    sides: [["appleGrove", "hives"], ["vineyard", "ciderBarn"], ["pumpkinField", "orchard"], ["ciderBarn", "vineyard", "picnic"]],
    ground: "#b7cf6e",
    cliff: ["#d9bb83", "#bc925f", "#c9a36b", "#a77c50", "#8d6745", "#70533d"],
    path: ["#e5d1a5", "#c9aa79"],
  },
  fairy: {
    label: "Rừng tiên",
    emoji: "🍄",
    colour: "#c9668a",
    sides: [["mushroomForest", "fairyVillage", "woods"], ["moonGlade", "giantMeadow", "fairy"], ["fairyVillage", "mushroomForest", "moonGlade"], ["giantMeadow", "moonGlade", "rocks"]],
    ground: "#7fa58a",
    cliff: ["#a99abb", "#8c7c9f", "#9382aa", "#746887", "#615b78", "#4e4c66"],
    path: ["#c9b9d1", "#a895b4"],
  },
  lake: {
    label: "Hồ nước",
    emoji: "🦆",
    colour: "#4f7fb0",
    sides: [["cove", "marsh", "rocks"], ["gazeboIsland", "lagoon", "marsh"], ["marsh", "cove", "flowers"], ["lagoon", "gazeboIsland", "picnic"]],
    ground: "#8fc0a0",
    cliff: ["#a8bec2", "#819da9", "#91aeb6", "#6f8d9b", "#587786", "#42616f"],
    path: ["#cedbd2", "#a9c2bb"],
    river: true,
  },
  meadow: {
    label: "Đồng hoa",
    emoji: "🌼",
    colour: "#7c9150",
    sides: [["sunflowerField", "hives"], ["lavenderRows", "pondMeadow"], ["hillTree", "flowers"], ["pondMeadow", "picnic", "sunflowerField"]],
    ground: "#c6d77a",
    cliff: ["#dfc893", "#c6aa74", "#d4b985", "#b99a68", "#a58457", "#846b49"],
    path: ["#eee1b4", "#d8c18c"],
  },
  camp: {
    label: "Trại rừng",
    emoji: "🔥",
    colour: "#b9482c",
    sides: [["pineForestTents", "shed"], ["lakeShore", "rocks"], ["ropeCourse", "woods"], ["lookoutRock", "pineForestTents"]],
    ground: "#8a9a5b",
    cliff: ["#929879", "#71785f", "#81896c", "#5d6853", "#4c594a", "#3c493d"],
    path: ["#b5ac88", "#8b896c"],
  },
  zen: {
    label: "Vườn thiền",
    emoji: "🌸",
    colour: "#e9a9b4",
    sides: [["bambooForest", "shrineHill", "karesansui"], ["riceTerrace", "rocks", "shrineHill"], ["karesansui", "bambooForest", "flowers"], ["shrineHill", "riceTerrace", "karesansui"]],
    ground: "#6f9a5a",
    cliff: ["#9aa08f", "#848a7b", "#8f9585", "#747a6c", "#666b5f", "#575c52"],
    path: ["#c8c6ad", "#aaa98e"],
  },
  tropical: {
    label: "Đảo nhiệt đới",
    emoji: "🏝️",
    colour: "#4d9a7c",
    sides: [["jungle", "cove"], ["bananaGrove", "lavaField"], ["cove", "bananaGrove"], ["lavaField", "jungle"]],
    ground: "#efd98f",
    cliff: ["#efe0b5", "#dccb98", "#e6d6a6", "#c9b583", "#b39f72", "#9a8862"],
    path: ["#f4dfb0", "#dfc991"],
  },
  lighthouse: {
    label: "Hải đăng",
    emoji: "🗼",
    colour: "#3d4a63",
    sides: [["harbour", "headland", "rocks"], ["netField", "shipwreck", "flowers"], ["headland", "harbour", "netField"], ["shipwreck", "netField", "rocks"]],
    ground: "#8fa6a0",
    cliff: ["#6b6e74", "#55585f", "#62656b", "#45474d", "#3a3c42", "#2f3136"],
    path: ["#b9b9af", "#969f9b"],
  },
  greenhouse: {
    label: "Nhà kính",
    emoji: "🪴",
    colour: "#8fa95e",
    sides: [["glasshouse", "allotments", "shed"], ["sunflowerField", "dwarfOrchard", "flowers"], ["allotments", "glasshouse", "well"], ["dwarfOrchard", "sunflowerField", "flowers"]],
    ground: "#b9dd7c",
    cliff: ["#b8664a", "#9a4d34", "#a85a3f", "#87422e", "#743a29", "#5f3022"],
    path: ["#dcc9a3", "#b8ae83"],
  },
  snow: {
    label: "Đảo tuyết",
    emoji: "⛄",
    colour: "#a4c9e6",
    sides: [["pineCabin", "woods", "frozenLake"], ["skiSlope", "rocks", "iceCave"], ["frozenLake", "pineCabin", "woods"], ["iceCave", "skiSlope", "rocks"]],
    ground: "#f2f6fa",
    cliff: ["#e8f1f8", "#b9d4ea", "#9cc1e0", "#86aed3", "#7397c0", "#5f7fa8"],
    path: ["#e4edf3", "#c7dce9"],
  },
  oasis: {
    label: "Ốc đảo",
    emoji: "🌴",
    colour: "#c99872",
    sides: [["dateOasis", "duneSea"], ["caravanCamp", "dateOasis"], ["saltLagoon", "caravanCamp"], ["duneSea", "saltLagoon"]],
    ground: "#e4b46a",
    cliff: ["#e0a56a", "#c97f4f", "#d8935e", "#b5603a", "#9c4f33", "#7d3f2b"],
    path: ["#f3d392", "#dba76a"],
  },
};

/** The theme for a value read from outside (the database, a URL): anything unknown is the farm. */
export function themeOf(x: unknown): ThemeId {
  return typeof x === "string" && (THEME_IDS as readonly string[]).includes(x) ? (x as ThemeId) : "farm";
}
