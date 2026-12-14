/** The prototype's crayon box and plant names (kudos-garden.html, 10-kit.js). Pure data. */
export const FLOWER_HEX = {
  coral: "#f46c48", rose: "#e8466f", blush: "#f79cb3", magenta: "#d4369a", plum: "#9a3d92", lilac: "#b590ec",
  violet: "#7b55dc", cornflower: "#4b80e6", sky: "#4fb2ee", butter: "#ffd640", marigold: "#ff9e1c", tangerine: "#ff742a",
  poppy: "#ee3a2b", peach: "#ffab87", cream: "#fff4d8", white: "#ffffff", mint: "#4fcfac", gold: "#f6b81c",
} as const;
export const CENTRE_HEX = {
  sun: "#ffc928", amber: "#e98a12", brown: "#5e3820", wine: "#5a1e3e", olive: "#6f8a2a", cream: "#f7e6bd",
} as const;
export const PETALS = [
  "coral", "rose", "blush", "magenta", "plum", "lilac", "violet", "cornflower", "sky", "mint", "butter",
  "marigold", "tangerine", "poppy", "peach", "cream", "white",
] as const;
export const CENTRES = Object.keys(CENTRE_HEX) as (keyof typeof CENTRE_HEX)[];
export const KINDS = [
  "forgetmenot", "marigold", "daisy", "tulip", "aster", "poppy", "rose", "lavender", "peony", "hydrangea",
  "cosmos", "lily", "allium", "bell", "hollyhock",
  "strawberry", "carrot", "pumpkin", "tomato", "corn", "cabbage", "watermelon", "aubergine", "pepper",
  "blueberry", "pineapple",
  "starflower", "crystal", "lantern", "moonflower",
] as const;
/** The kitchen garden: fruit and vegetables, grown big. */
export const CROPS = new Set([
  "strawberry", "carrot", "pumpkin", "tomato", "corn", "cabbage", "watermelon", "aubergine", "pepper",
  "blueberry", "pineapple",
]);
export const BIG_KINDS = ["sunflower", "beanstalk"] as const;
