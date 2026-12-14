"use client";

import { useMemo } from "react";
import type { GardenKudos } from "@/features/garden2d/data";
import {
  useGarden3DStore,
  setMood,
  useGardenReducedMotion,
} from "@/features/garden3d/store";
import { FlowerSchema } from "@/lib/ai/flower";
import { FlowerTooltip, GardenZoom } from "./GardenChrome";
import { MoodPicker } from "./MoodPicker";

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function GardenOverlays({
  kudos,
  namesById,
}: {
  kudos: GardenKudos[];
  namesById: ReadonlyMap<string, string>;
}) {
  const hovered = useGarden3DStore((state) => state.hovered);
  const kudosById = useMemo(
    () => new Map(kudos.map((row) => [row.id, row])),
    [kudos],
  );
  const row = hovered?.visible ? kudosById.get(hovered.kudosId) : undefined;
  const flower = useMemo(
    () => row && FlowerSchema.safeParse(row.flower),
    [row],
  );

  return (
    <>
      <FlowerTooltip
        flower={
          row && hovered
            ? {
                x: hovered.x,
                y: hovered.y,
                name: flower?.success ? flower.data.species : "Flower",
                from: namesById.get(row.from_member) ?? "Someone",
                date: {
                  value: row.created_at,
                  label: dateFormat.format(new Date(row.created_at)),
                },
                note: row.note ?? undefined,
              }
            : undefined
        }
      />
    </>
  );
}

export function GardenZoomControls({
  paused,
  onToggleMotion,
}: {
  paused: boolean;
  onToggleMotion: () => void;
}) {
  const zoom = useGarden3DStore((state) => state.zoom);
  const reducedMotion = useGardenReducedMotion();
  const mood = useGarden3DStore((state) => state.mood);
  if (!zoom) return null;
  return (
    <GardenZoom
      paused={paused || reducedMotion}
      reducedMotion={reducedMotion}
      onZoomIn={() => zoom("+")}
      onZoomOut={() => zoom("-")}
      onToggleMotion={onToggleMotion}
    >
      <MoodPicker mood={mood} onChange={setMood} />
    </GardenZoom>
  );
}
