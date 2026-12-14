"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  groupKudosByMember,
  type GardenKudos,
  type GardenMember,
} from "../../../features/garden2d/data";
import { RNG } from "../../../features/garden3d/engine/rng";
import type { AnimalPreview } from "../../../features/garden3d/stage";
import { useGarden3DStore } from "../../../features/garden3d/store";
import { PlotPanel } from "../../../features/plots/PlotPanel";
import { ANIMALS, unlockedAnimals } from "../../../features/garden3d/unlocks";
import { randomFlower } from "../../../lib/ai/flower";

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

/** 30 visible people, plus a hidden one whose spot stays lawn. */
function fakeGarden() {
  const members = Array.from({ length: 31 }, (_, i) => ({
    ...person(i),
    hidden: i === 7,
  }));
  const visible = members.filter((member) => !member.hidden);
  const rng = new RNG(42);
  const kudos: GardenKudos[] = Array.from({ length: 500 }, (_, i) => {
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
  // The first plot has one of each of the plants worth comparing.
  (["sunflower", "beanstalk", "tulip", "daisy"] as const).forEach(
    (species, i) => {
      kudos.push({
        id: `sample-${species}`,
        to_member: members[0]!.id,
        from_member: members[i + 1]!.id,
        note: `A ${species} for you`,
        flower: {
          ...randomFlower({
            seed: i + 3,
            kind: "thanks",
            palette: members[i]!.palette,
          }),
          species,
        },
        created_at: new Date(Date.UTC(2026, 5, 1, i)).toISOString(),
      });
    },
  );
  return { members, kudos };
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

/** Stand-in for the real overlay, to check the positions in the store. */
function Tags({
  members,
  kudos,
}: {
  members: GardenMember[];
  kudos: GardenKudos[];
}) {
  const { plots, hovered } = useGarden3DStore();
  const note = kudos.find((row) => row.id === hovered?.kudosId);
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden text-xs"
      aria-hidden="true"
    >
      {members.map((member) => {
        const point = plots.get(member.id);
        return (
          point?.visible && (
            <span
              key={member.id}
              className="absolute -translate-x-1/2 border border-ink bg-white/85 px-1 whitespace-nowrap"
              style={{ left: point.x, top: point.y }}
            >
              {member.display_name}
            </span>
          )
        );
      })}
      {hovered && note && (
        <span
          className="absolute -translate-x-1/2 -translate-y-[150%] bg-ink px-2 py-1 whitespace-nowrap text-white"
          style={{ left: hovered.x, top: hovered.y }}
        >
          {note.note}
        </span>
      )}
    </div>
  );
}

const button = "border border-ink bg-white/85 px-3 py-2";

export default function Garden3DDemo() {
  const [{ members, kudos }, setGarden] = useState(fakeGarden);
  const [selectedId, setSelectedId] = useState<string>();
  const [paused, setPaused] = useState(false);
  const [plotOpen, setPlotOpen] = useState(false);
  const plotMember = members.find((member) => member.id === selectedId);
  const [total, setTotal] = useState(500);
  const garden = useRef<HTMLElement>(null);
  const species = unlockedAnimals(total);

  function preview(detail: AnimalPreview) {
    garden.current
      ?.querySelector("canvas")
      ?.dispatchEvent(
        new CustomEvent<AnimalPreview>("garden-animal-preview", { detail }),
      );
  }

  return (
    <main
      ref={garden}
      className="fixed inset-0"
      data-animal-flower-count={total}
    >
      <Garden3D
        members={members}
        kudos={kudos}
        selectedId={selectedId}
        onSelectPlot={setSelectedId}
        onHoverFlower={() => {}}
        paused={paused}
      />
      <Tags members={members} kudos={kudos} />
      <div className="absolute right-4 bottom-4 left-4 flex flex-wrap items-center justify-end gap-2 text-sm">
        <span className="bg-white/85 px-2 py-1">
          {members.filter((m) => !m.hidden).length} people, {kudos.length}{" "}
          flowers drawn
        </span>
        <label className={button}>
          Total flowers for animal unlocks{" "}
          <input
            type="number"
            min={0}
            max={500}
            value={total}
            className="ml-1 w-16 border border-ink bg-white px-1 tabular-nums"
            onChange={(event) => {
              const count = Math.max(
                0,
                Math.min(500, Math.floor(event.target.valueAsNumber || 0)),
              );
              setTotal(count);
              preview({ total: count });
            }}
          />
        </label>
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
          onClick={() =>
            setGarden((g) => ({
              ...g,
              members: [...g.members, person(g.members.length)],
            }))
          }
        >
          Add person
        </button>
        <button
          type="button"
          className={button}
          onClick={() =>
            setGarden((g) => ({
              ...g,
              kudos: [
                ...g.kudos,
                {
                  ...g.kudos[0]!,
                  id: `new-${g.kudos.length}`,
                  to_member: selectedId ?? g.members[0]!.id,
                  flower: randomFlower({
                    seed: g.kudos.length,
                    kind: "thanks",
                    palette: PALETTES[1]!,
                  }),
                  created_at: new Date().toISOString(),
                },
              ],
            }))
          }
        >
          Add flower
        </button>
        <button
          type="button"
          className={button}
          onClick={() => setPlotOpen(true)}
          disabled={!selectedId}
        >
          Open plot panel
        </button>
        <button
          type="button"
          className={button}
          onClick={() => setSelectedId(members[0]!.id)}
        >
          First plot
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
