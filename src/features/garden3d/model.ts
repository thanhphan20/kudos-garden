/**
 * Our data -> the garden model the ported World draws (the prototype's
 * buildModel, without its saved-document and Slack handling). Pure.
 */
import { FlowerSchema, type Flower } from "../../lib/ai/flower";
import type { GardenIsland, GardenKudos, GardenMember } from "../garden2d/data";
import { CENTRE_HEX, CENTRES, CROPS, FLOWER_HEX, KINDS, PETALS } from "./crayons";
import { assignSlots, islandHalf, layoutIslands, lotCells, ringFor, MAX_PLOTS, WILD } from "./layout";
import { hashStr } from "./engine/rng";
import { corralLot } from "./placement";
import { THEMES, themeOf, type ThemeId } from "./themes";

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
/** The team when there are no islands yet (the dev demo, old callers): one island, the farm. */
const TEAM = { tid: "main", name: "Our team", colour: "#d9623b", theme: "farm" as ThemeId, ground: null as string | null, cliff: null as string[] | null, river: true };

/**
 * What a lot of countryside holds. The farm keeps its fixed corners and mid-sides (the small farm, see
 * placement.ts); any other theme fills its whole countryside from its own sides, so no two look alike.
 */
export function wildFeature(a: number, b: number, ring: number, theme: ThemeId) {
  const side = a === ring ? 0 : b === ring ? 1 : a === -ring ? 2 : 3;
  const along = [b, -a, -b, a][side]!;
  const list = THEMES[theme].sides[side]!;
  const own = list[(Math.abs(along) + (along < 0 ? 1 : 0)) % list.length]!;
  if (theme !== "farm") return own;
  // the front and left corners are the small farm (see placement.ts)
  if (b === ring && Math.abs(a) === ring) return a > 0 ? "paddock" : "farmyard";
  if (Math.abs(a) === ring && Math.abs(b) === ring) return "flowers";
  if (a === ring && b === 0) return "pond";
  if (b === ring && a === 0) return "picnic";
  if (a === -ring && b === 0) return "orchard";
  if (b === -ring && a === 0) return "woods";
  return own;
}

type Team = { tid: string; name: string; colour: string; theme: ThemeId; ground: string | null; cliff: string[] | null; river: boolean; members: GardenMember[] };

/**
 * The islands to draw, main first. The first island made is the main one (tid "main"); each other island
 * is keyed by its id. An island with no members is not drawn; a member on an unknown island joins the main one.
 */
function teamsOf(members: readonly GardenMember[], islands: readonly GardenIsland[]): Team[] {
  if (!islands.length) return [{ ...TEAM, members: [...members] }];
  const ordered = [...islands].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1));
  const teams: Team[] = ordered.map((island, i) => {
    const theme = themeOf(island.theme);
    return {
      tid: i === 0 ? TEAM.tid : island.id,
      name: island.name,
      colour: island.colour,
      theme,
      ground: THEMES[theme].ground,
      cliff: THEMES[theme].cliff,
      river: !!THEMES[theme].river,
      members: [],
    };
  });
  const byIsland = new Map(teams.map((team, i) => [ordered[i]!.id, team]));
  for (const member of members) (byIsland.get(member.island_id) ?? teams[0]!).members.push(member);
  return teams.filter((team, i) => i === 0 || team.members.length > 0);
}

type ReceivedFlower = { id: string; from: string; at: number; spec: PlantSpec; big: boolean };

/** One island: its lots, plots and flowers. Positions are set later, by layoutIslands. */
function buildTeam(team: Team, received: Map<string, ReceivedFlower[]>, month: string) {
  const { members } = team;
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
      tid: team.tid,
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
        tid: team.tid,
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
    if (cell.ring > ring) lots.push({ a: cell.a, b: cell.b, kind: "wild", feature: wildFeature(cell.a, cell.b, cell.ring, team.theme) });
  }

  // the horses' corral belongs to the farm
  const corral = team.theme === "farm" ? corralLot(team.tid, wild, lots) : null;
  if (corral) corral.feature = "corral";

  const island = {
    tid: team.tid,
    name: team.name,
    colour: team.colour,
    theme: team.theme,
    ground: team.ground,
    cliff: team.cliff,
    river: team.river,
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
    oy: 0,
    half: islandHalf(ring),
  };
  return { island, plots, flowers };
}

export function buildModel(
  members: readonly GardenMember[],
  kudos: readonly GardenKudos[],
  now: number,
  islands: readonly GardenIsland[] = [],
) {
  // Oldest first; invalid flowers are skipped.
  const received = new Map<string, ReceivedFlower[]>();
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

  const month = new Date(now).toISOString().slice(0, 7);
  const teams = teamsOf(members, islands);
  const built = teams.map((team) => buildTeam(team, received, month));
  const offsets = layoutIslands(
    built.map(({ island }) => island.half),
    built.map(({ island }) => island.tid),
  );
  const drawn = built.map(({ island }, i) => Object.assign(island, offsets[i]!));

  // A hub: each other island has one bridge to the main one, as sturdy as all its thank-yous with other islands
  // (both ways, whether or not the flower is valid). An island with none still hangs on a rope bridge.
  const teamOf = new Map<string, string>();
  for (const team of teams) for (const member of team.members) teamOf.set(member.id, team.tid);
  const thanks = new Map(drawn.filter((island) => island.tid !== TEAM.tid).map((island) => [island.tid, 0]));
  for (const row of kudos) {
    const from = teamOf.get(row.from_member), to = teamOf.get(row.to_member);
    if (!from || !to || from === to) continue;
    for (const tid of [from, to]) if (thanks.has(tid)) thanks.set(tid, thanks.get(tid)! + 1);
  }

  const plots = built.flatMap(({ plots }) => plots);
  const flowers = built.flatMap(({ flowers }) => flowers);
  return {
    islands: drawn,
    isle: new Map(drawn.map((island) => [island.tid, island])),
    bridges: [...thanks].map(([b, n]) => ({ a: TEAM.tid, b, n })),
    plots,
    flowers,
    flowerById: new Map(flowers.map((f) => [f.id, f])),
  };
}
