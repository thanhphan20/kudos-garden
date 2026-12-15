"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  groupKudosByMember,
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
import { ANIMALS, unlockedAnimals } from "../../../features/garden3d/unlocks";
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
});

/** Flower totals that show each level of unlocks (and the 500 we measure). */
const TOTALS = [0, 30, 60, 100, 500];
/** Flowers in the first person's plot, to show each milestone. */
const FIRST_PLOT = [10, 25, 50];

/** 30 visible people, plus a hidden one whose spot stays lawn. */
const fakeMembers = () =>
  Array.from({ length: 31 }, (_, i) => ({ ...person(i), hidden: i === 7 }));

/** `total` thank-yous shared round; `first` of them, if given, all go to the first person. */
function fakeKudos(
  members: GardenMember[],
  total: number,
  first: number | null,
): GardenKudos[] {
  const visible = members.filter((member) => !member.hidden);
  const rng = new RNG(42);
  return Array.from({ length: total }, (_, i) => {
    const to =
      first === null
        ? visible[i % visible.length]!
        : i < first
          ? visible[0]!
          : visible[1 + (i % (visible.length - 1))]!;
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

/** Frames the garden actually drew (each draws once to the screen); 0 = asleep. */
function Fps() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    // Count animation frames in which something cleared the canvas: every
    // render of the garden does.
    const proto = WebGL2RenderingContext.prototype;
    const clear = proto.clear;
    let drew = false;
    proto.clear = function (mask) {
      drew = true;
      clear.call(this, mask);
    };
    let raf = requestAnimationFrame(function count() {
      if (drew) frames++;
      drew = false;
      raf = requestAnimationFrame(count);
    });
    const timer = window.setInterval(() => {
      const now = performance.now();
      const fps = Math.round((frames * 1000) / (now - since));
      if (ref.current) ref.current.textContent = fps ? `${fps} fps` : "idle";
      frames = 0;
      since = now;
    }, 1000);
    return () => {
      proto.clear = clear;
      cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, []);
  return (
    <span ref={ref} id="fps" className="tabular-nums">
      measuring…
    </span>
  );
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

export default function Garden3DDemo() {
  const [members, setMembers] = useState(fakeMembers);
  const [{ total, first }, setFlowers] = useState<{
    total: number;
    first: number | null;
  }>({ total: 500, first: null });
  const kudos = useMemo(
    () => fakeKudos(members, total, first),
    [members, total, first],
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
  const species = unlockedAnimals(total);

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
        members={members}
        kudos={kudos}
        banner={banner}
        selectedId={selectedId}
        onSelectPlot={setSelectedId}
        onHoverFlower={() => {}}
        paused={paused}
      />
      <Tip kudos={kudos} />
      <GardenZoomControls
        paused={paused}
        onToggleMotion={() => setPaused((p) => !p)}
      />
      <div className="absolute right-20 bottom-4 left-4 flex flex-wrap items-center justify-end gap-2 text-sm">
        <span className="bg-white/85 px-2 py-1">
          {members.filter((m) => !m.hidden).length} people, {kudos.length}{" "}
          flowers
        </span>
        <div role="group" aria-label="Total flowers" className="flex gap-1">
          {TOTALS.map((n) => (
            <button
              key={n}
              type="button"
              className={`${button} aria-pressed:bg-ink aria-pressed:text-white`}
              aria-pressed={first === null && total === n}
              onClick={() => setFlowers({ total: n, first: null })}
            >
              {n}
            </button>
          ))}
        </div>
        <div
          role="group"
          aria-label="Flowers in the first plot"
          className="flex gap-1"
        >
          {FIRST_PLOT.map((n) => (
            <button
              key={n}
              type="button"
              className={`${button} aria-pressed:bg-ink aria-pressed:text-white`}
              aria-pressed={first === n}
              onClick={() => {
                setFlowers({ total: Math.max(total, n), first: n });
                setSelectedId(members[0]!.id);
              }}
            >
              Plot {n}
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
              {species.length ? "Choose a species" : "None unlocked"}
            </option>
            {species.map((animal) => (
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
        <Fps />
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
