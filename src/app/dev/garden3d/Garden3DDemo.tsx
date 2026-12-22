"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  groupKudosByMember,
  type GardenIsland,
  type GardenKudos,
  type GardenMember,
} from "../../../features/garden2d/data";
import { RNG } from "../../../features/garden3d/engine/rng";
import {
  BANNER_MATERIAL_LABELS,
  BANNER_MATERIALS,
  type BannerMaterial,
} from "../../../features/garden2d/banner";
import type { GardenBannerData } from "../../../features/garden2d/data";
import type { AnimalPreview } from "../../../features/garden3d/stage";
import { MOOD_NAMES } from "../../../features/garden3d/engine/moods";
import { setMood, useGarden3DStore } from "../../../features/garden3d/store";
import { ANIMALS } from "../../../features/garden3d/unlocks";
import { THEMES, themeOf, type ThemeId } from "../../../features/garden3d/themes";
import { PlotPanel } from "../../../features/plots/PlotPanel";
import { randomFlower } from "../../../lib/ai/flower";
import { GardenZoomControls } from "../../../components/ui/GardenOverlays";

const Garden3D = dynamic(() => import("../../../features/garden3d/Garden3D"), {
  ssr: false,
  loading: () => <p className="p-6">Loading garden…</p>,
});

const PALETTES = [
  ["#f2c14e", "#d9623b", "#a8411f"],
  ["#e8839c", "#b83b5e", "#f2c14e"],
  ["#8c7ae6", "#5b4bb5", "#f4d35e"],
  ["#ffffff", "#f2c14e", "#d9623b"],
  ["#4f8fc0", "#2d5f8b", "#f7e3a1"],
  ["#d9623b", "#f7b267", "#5c2c17"],
];
const NAMES = [
  "An",
  "Binh",
  "Chi",
  "Dung",
  "Giang",
  "Ha",
  "Khoa",
  "Lan",
  "Minh",
  "Nga",
  "Phuc",
  "Quan",
  "Son",
  "Thu",
  "Vy",
];

const person = (i: number): GardenMember => ({
  id: `person-${i}`,
  display_name: `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`,
  palette: PALETTES[i % PALETTES.length]!,
  hidden: false,
  island_id: "main",
});

const TOTALS = [0, 500];

/** 30 visible people, plus a hidden one whose spot stays lawn. */
const fakeMembers = () =>
  Array.from({ length: 31 }, (_, i) => ({ ...person(i), hidden: i === 7 }));

/**
 * `?islands=N` draws N team islands, one per theme, with 8 people on each (the budget case of the team
 * islands plan). `?thanks=M` starts with M thank-yous. Without them the demo is the one-island garden.
 */
const DEMO_THEMES: ThemeId[] = ["zen", "snow", "tropical", "oasis", "lighthouse", "greenhouse", "farm", "orchard"];
const WILDLIFE_GROUPS = [
  { label: "Hồ và nhiệt đới", themes: ["zen", "lake", "tropical"] },
  { label: "Nông trại và vườn", themes: ["zen", "farm", "orchard", "meadow", "greenhouse"] },
  { label: "Rừng và vườn thiền", themes: ["zen", "camp", "fairy", "zen"] },
  { label: "Tuyết, ốc đảo và hải đăng", themes: ["zen", "snow", "oasis", "lighthouse"] },
] as const satisfies readonly { label: string; themes: readonly ThemeId[] }[];
const demoIslands = (count: number, themes: readonly ThemeId[]): GardenIsland[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `isle-${i}`,
    name: `Team ${i + 1}`,
    colour: "#d9623b",
    theme: themes[i % themes.length]!,
    created_at: new Date(Date.UTC(2026, 0, 1, i)).toISOString(),
  }));
const demoTeams = (islands: GardenIsland[]) =>
  Array.from({ length: islands.length * 8 }, (_, i) => ({
    ...person(i),
    island_id: islands[i % islands.length]!.id,
  }));
const demoParam = (name: string) => {
  if (typeof window === "undefined") return 0;
  return Math.max(0, Number(new URLSearchParams(window.location.search).get(name)) || 0);
};

/** `total` thank-yous shared round. */
function fakeKudos(members: GardenMember[], total: number): GardenKudos[] {
  const visible = members.filter((member) => !member.hidden);
  const rng = new RNG(42);
  return Array.from({ length: total }, (_, i) => {
    const to = visible[i % visible.length]!;
    return {
      id: `kudos-${i}`,
      to_member: to.id,
      from_member: visible[Math.floor(rng.f() * visible.length)]!.id,
      note: `Thank you #${i + 1}`,
      flower: randomFlower({
        seed: i * 7919 + 1,
        kind: i % 13 === 0 ? "shout" : "thanks",
        palette: to.palette,
      }),
      created_at: new Date(Date.UTC(2026, 0, 1) + i * 3_600_000).toISOString(),
    };
  });
}

/** Cross-island thank-yous, so all three bridge tiers show: 2 (rope), 7 (plank) and 14 (festival) from the first island. */
function bridgeKudos(members: GardenMember[], islands: GardenIsland[]): GardenKudos[] {
  const first = members.find((m) => m.island_id === islands[0]?.id);
  if (!first) return [];
  return [2, 7, 14].flatMap((n, tier) => {
    const to = members.find((m) => m.island_id === islands[tier + 1]?.id);
    if (!to) return [];
    return Array.from({ length: n }, (_, i) => ({
      id: `bridge-${tier}-${i}`,
      to_member: i % 2 ? first.id : to.id,
      from_member: i % 2 ? to.id : first.id,
      note: `Bridge thanks #${i + 1}`,
      flower: randomFlower({ seed: tier * 1000 + i + 1, kind: "thanks", palette: to.palette }),
      created_at: new Date(Date.UTC(2026, 1, 1) + (tier * 20 + i) * 3_600_000).toISOString(),
    }));
  });
}

/** Stand-in for the real flower tooltip, to check the position in the store. */
function Tip({ kudos }: { kudos: GardenKudos[] }) {
  const hovered = useGarden3DStore((state) => state.hovered);
  const note = kudos.find((row) => row.id === hovered?.kudosId);
  if (!hovered || !note) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-[150%] bg-ink px-2 py-1 text-xs whitespace-nowrap text-white"
      style={{ left: hovered.x, top: hovered.y }}
    >
      {note.note}
    </span>
  );
}

const button = "border border-ink bg-white/85 px-3 py-2";

function Demo() {
  const [wildlife] = useState(() => demoParam("wildlife"));
  const themes = WILDLIFE_GROUPS[wildlife - 1]?.themes;
  const [islandCount] = useState(() => themes?.length ?? Math.min(8, demoParam("islands")));
  const islands = useMemo(() => demoIslands(islandCount, themes ?? DEMO_THEMES), [islandCount, themes]);
  const [members, setMembers] = useState<GardenMember[]>(() =>
    islandCount ? demoTeams(islands) : fakeMembers(),
  );
  const [total, setTotal] = useState(() => demoParam("thanks"));
  const kudos = useMemo(
    () => [...fakeKudos(members, total), ...(islandCount ? bridgeKudos(members, islands) : [])],
    [members, total, islandCount, islands],
  );
  const [selectedId, setSelectedId] = useState<string>();
  const [paused, setPaused] = useState(false);
  const [bannerMaterial, setBannerMaterial] = useState<BannerMaterial | "">("");
  const banner = useMemo<GardenBannerData | null>(
    () =>
      bannerMaterial
        ? {
            id: "demo-banner",
            message: "VƯỜN HOA ĐẸP QUÁ CẢ NHÀ!",
            tone: "info",
            material: bannerMaterial,
            link_url: "https://example.com/",
            updated_at: "",
          }
        : null,
    [bannerMaterial],
  );
  const [plotOpen, setPlotOpen] = useState(false);
  const plotMember = members.find((member) => member.id === selectedId);
  const garden = useRef<HTMLElement>(null);
  const mood = useGarden3DStore((state) => state.mood);

  function preview(detail: AnimalPreview) {
    garden.current
      ?.querySelector("canvas")
      ?.dispatchEvent(
        new CustomEvent<AnimalPreview>("garden-animal-preview", { detail }),
      );
  }

  return (
    <main ref={garden} className="fixed inset-0">
      <Garden3D
        islands={islandCount ? islands : undefined}
        members={members}
        kudos={kudos}
        banner={banner}
        selectedId={selectedId}
        onSelectPlot={setSelectedId}
        paused={paused}
      />
      <Tip kudos={kudos} />
      <GardenZoomControls
        paused={paused}
        onToggleMotion={() => setPaused((p) => !p)}
      />
      <div className="absolute right-20 bottom-4 left-4 flex flex-wrap items-center justify-end gap-2 text-sm">
        {themes && <select
          aria-label="Nhóm đảo"
          className={button}
          value={wildlife}
          onChange={event => {
            const url = new URL(window.location.href);
            url.searchParams.set("wildlife", event.target.value);
            window.location.assign(url);
          }}
        >
          {WILDLIFE_GROUPS.map(({ label }, i) => <option key={label} value={i + 1}>{label}</option>)}
        </select>}
        {themes && islands.slice(1).map(island => (
          <button key={island.id} type="button" className={button} onClick={() => preview({ wildlife: island.id })}>
            {THEMES[themeOf(island.theme)].label}
          </button>
        ))}
        <span className="bg-white/85 px-2 py-1">
          {members.filter((m) => !m.hidden).length} people, {kudos.length}{" "}
          flowers
        </span>
        <div role="group" aria-label="Garden size" className="flex gap-1">
          {TOTALS.map((n) => (
            <button
              key={n}
              type="button"
              className={`${button} aria-pressed:bg-ink aria-pressed:text-white`}
              aria-pressed={total === n}
              onClick={() => setTotal(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Mood" className="flex gap-1">
          {(["auto", ...MOOD_NAMES] as const).map((name) => (
            <button
              key={name}
              type="button"
              className={`${button} capitalize aria-pressed:bg-ink aria-pressed:text-white`}
              aria-pressed={mood === name}
              onClick={() => setMood(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={button}
          onClick={() => useGarden3DStore.getState().pulseLanterns()}
        >
          Pulse lanterns
        </button>
        <label className={button}>
          Banner{" "}
          <select
            value={bannerMaterial}
            onChange={(event) =>
              setBannerMaterial(event.target.value as BannerMaterial | "")
            }
          >
            <option value="">None</option>
            {BANNER_MATERIALS.map((material) => (
              <option key={material} value={material}>
                {BANNER_MATERIAL_LABELS[material]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={button}
          onClick={() => setMembers((list) => [...list, person(list.length)])}
        >
          Add person
        </button>
        <label className={button}>
          Find animal{" "}
          <select
            className="capitalize"
            value=""
            onChange={(event) => {
              const focus = ANIMALS.find(
                (animal) => animal === event.target.value,
              );
              if (focus) preview({ focus });
            }}
          >
            <option value="" disabled>
              Choose a species
            </option>
            {ANIMALS.map((animal) => (
              <option key={animal} value={animal}>
                {animal}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={button}
          disabled={!selectedId}
          onClick={() => setPlotOpen(true)}
        >
          Open plot panel
        </button>
        <button
          type="button"
          className={button}
          onClick={() => {
            if (selectedId) setSelectedId(undefined);
            else preview({ focus: "island" });
          }}
        >
          Whole island
        </button>
        <button
          type="button"
          className={button}
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? "Play motion" : "Pause motion"}
        </button>
      </div>
      {plotOpen && plotMember && (
        <PlotPanel
          key={plotMember.id}
          member={plotMember}
          flowers={groupKudosByMember(kudos).get(plotMember.id) ?? []}
          namesById={new Map(members.map((m) => [m.id, m.display_name]))}
          weekStart={0}
          onClose={() => setPlotOpen(false)}
          onCloseAutoFocus={() => {}}
        />
      )}
    </main>
  );
}

// The demo reads ?islands= and ?thanks= from the URL, so it only renders on the client (else hydration mismatches).
const never = () => () => {};
export default function Garden3DDemo() {
  const client = useSyncExternalStore(never, () => true, () => false);
  return client ? <Demo /> : null;
}
