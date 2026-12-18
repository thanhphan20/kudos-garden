/**
 * Our data -> the garden model the ported World draws (the prototype's
 * buildModel, without its saved-document and Slack handling). Pure.
 */
import { FlowerSchema, type Flower } from "../../lib/ai/flower";
import type { GardenKudos, GardenMember } from "../garden2d/data";
import { CENTRE_HEX, CENTRES, CROPS, FLOWER_HEX, KINDS, PETALS } from "./crayons";
import { assignSlots, islandHalf, lotCells, ringFor, MAX_PLOTS, WILD } from "./layout";
import { hashStr } from "./engine/rng";
import { corralLot } from "./placement";
import { THEMES, type ThemeId } from "./themes";

type Kind = (typeof KINDS)[number] | Flower["species"];
export type PlantSpec = {
  kind: Kind;
  petal: keyof typeof FLOWER_HEX;
  accent: keyof typeof FLOWER_HEX;
  center: keyof typeof CENTRE_HEX;
  /** 1 short .. 3 tall */
  height: number;
  leaves: "long" | "round";
  variant: number;
};

/** Which of the prototype's plants a species may grow as. */
const FAMILIES = {
  daisy: ["daisy", "daisy", "aster", "forgetmenot"],
  tulip: ["tulip", "tulip", "lily", "bell"],
  poppy: ["poppy", "poppy", "marigold", "rose"],
  cosmos: ["cosmos", "cosmos", "lavender", "hollyhock", "allium"],
  anemone: ["peony", "hydrangea", "rose", "starflower"],
} as const;
const CROP_KINDS = [...CROPS] as (typeof KINDS)[number][];

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function nearest<Name extends string>(hex: string, names: readonly Name[], table: Record<Name, string>): Name {
  const from = channels(hex);
  const distance = (name: Name) => channels(table[name]).reduce((sum, c, i) => sum + (c - from[i]!) ** 2, 0);
  return names.reduce((best, name) => (distance(name) < distance(best) ? name : best));
}

export function flowerSpec(json: unknown): PlantSpec | null {
  const parsed = FlowerSchema.safeParse(json);
  if (!parsed.success) return null;
  const f = parsed.data;
  const pick = hashStr(`plant:${f.seed}`);
  let kind: Kind;
  if (f.species === "sunflower" || f.species === "beanstalk") kind = f.species;
  else if (pick % 5 === 0) kind = CROP_KINDS[(pick >>> 3) % CROP_KINDS.length]!;
  else {
    const family = FAMILIES[f.species];
    kind = family[(pick >>> 3) % family.length]!;
  }
  const petal = nearest(f.colors[0]!, PETALS, FLOWER_HEX);
  return {
    kind,
    petal,
    accent: f.colors[1] ? nearest(f.colors[1], PETALS, FLOWER_HEX) : petal,
    center: f.colors[2]
      ? nearest(f.colors[2], CENTRES, CENTRE_HEX)
      : ({ dotted: "amber", solid: "brown", ring: "cream" } as const)[f.center],
    height: f.height < 0.7 ? 1 : f.height < 1.1 ? 2 : 3,
    leaves: f.petalShape === "round" || f.petalShape === "heart" ? "round" : "long",
    variant: f.petals % 3,
  };
}

/** Four beds of 36; no more than this can ever be planted. */
const CAPACITY = MAX_PLOTS * 36;
const TEAM = { tid: "main", name: "Our team", colour: "#d9623b" };

/** What a lot of countryside holds. The corners are the same on every island; the sides follow its theme. */
export function wildFeature(a: number, b: number, ring: number, theme: ThemeId) {
  // the front and left corners are the small farm (see placement.ts)
  if (b === ring && Math.abs(a) === ring) return a > 0 ? "paddock" : "farmyard";
  if (Math.abs(a) === ring && Math.abs(b) === ring) return "flowers";
  if (a === ring && b === 0) return "pond";
  if (b === ring && a === 0) return "picnic";
  if (a === -ring && b === 0) return "orchard";
  if (b === -ring && a === 0) return "woods";
  const side = a === ring ? 0 : b === ring ? 1 : a === -ring ? 2 : 3;
  const along = [b, -a, -b, a][side]!;
  const list = THEMES[theme].sides[side]!;
  return list[(Math.abs(along) + (along < 0 ? 1 : 0)) % list.length]!;
}

export function buildModel(members: readonly GardenMember[], kudos: readonly GardenKudos[], now: number) {
  // Oldest first; invalid flowers are skipped.
  const received = new Map<string, { id: string; from: string; at: number; spec: PlantSpec; big: boolean }[]>();
  const oldestFirst = [...kudos].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || (a.id < b.id ? -1 : 1));
  for (const row of oldestFirst) {
    const spec = flowerSpec(row.flower);
    if (!spec) continue;
    const big = spec.kind === "sunflower" || spec.kind === "beanstalk";
    const entry = { id: row.id, from: row.from_member, at: Date.parse(row.created_at), spec, big };
    const list = received.get(row.to_member);
    if (list) list.push(entry);
    else received.set(row.to_member, [entry]);
  }

  const ring = ringFor(members.length);
  const wild = ring + WILD;
  const cells = lotCells(ring);
  const lots: { a: number; b: number; kind: string; pid?: string; beds?: number; pond?: boolean; feature?: string }[] = [
    { a: 0, b: 0, kind: "plaza" },
  ];
  const plots = [];
  const flowers: {
    id: string;
    pid: string;
    tid: string;
    bed: number;
    qx: number;
    qy: number;
    at: number;
    big: boolean;
    spec: PlantSpec & { golden: boolean };
  }[] = [];
  const month = new Date(now).toISOString().slice(0, 7);
  let thanks = 0;

  for (const [i, member] of members.entries()) {
    const { a, b } = cells[i]!;
    if (member.hidden) {
      lots.push({ a, b, kind: "meadow" });
      continue;
    }
    // Newest visible: when a patch is full the oldest go.
    let all = received.get(member.id) ?? [];
    let slots = assignSlots(member.id, (all = all.slice(-CAPACITY)));
    while (slots.includes(null)) slots = assignSlots(member.id, (all = all.slice(slots.filter((s) => !s).length)));

    // As in the prototype, every tenth thank-you of a month grows gold.
    const perMonth = new Map<string, number>();
    const seeds = all.map((entry) => {
      const key = new Date(entry.at).toISOString().slice(0, 7);
      const count = (perMonth.get(key) ?? 0) + 1;
      perMonth.set(key, count);
      if (key === month) thanks++;
      return { ...entry, golden: count % 10 === 0 };
    });
    const beds = Math.max(1, ...slots.map((s) => s!.bed + 1));
    plots.push({
      pid: member.id,
      tid: TEAM.tid,
      name: member.display_name,
      count: received.get(member.id)?.length ?? 0,
      a,
      b,
      beds,
      seeds: [...seeds].reverse(),
      theme: null,
    });
    lots.push({ a, b, kind: "plot", pid: member.id, beds });
    seeds.forEach((seed, j) => {
      const { bed, qx, qy } = slots[j]!;
      flowers.push({
        id: seed.id,
        pid: member.id,
        tid: TEAM.tid,
        bed,
        qx,
        qy,
        at: seed.at,
        big: seed.big,
        spec: { ...seed.spec, golden: seed.golden },
      });
    });
  }

  // Lots nobody has yet are meadow, some with a pond; then the countryside.
  const used = new Set(lots.map((l) => `${l.a},${l.b}`));
  for (const { a, b } of cells) {
    if (!used.has(`${a},${b}`)) lots.push({ a, b, kind: "meadow", pond: hashStr(`pond:${a},${b}`) % 10 < 3 });
  }
  for (const cell of lotCells(wild)) {
    if (cell.ring > ring) lots.push({ a: cell.a, b: cell.b, kind: "wild", feature: wildFeature(cell.a, cell.b, cell.ring, "farm") });
  }

  const corral = corralLot(TEAM.tid, wild, lots);
  if (corral) corral.feature = "corral";

  const island = {
    ...TEAM,
    virtual: true,
    since: 0,
    members: members.map((m) => m.id),
    lots,
    plots,
    thanks,
    flowers: flowers.length,
    ring,
    wild,
    ox: 0,
    oz: 0,
    half: islandHalf(ring),
  };
  return {
    islands: [island],
    isle: new Map([[TEAM.tid, island]]),
    bridges: [],
    plots,
    flowers,
    flowerById: new Map(flowers.map((f) => [f.id, f])),
  };
}
